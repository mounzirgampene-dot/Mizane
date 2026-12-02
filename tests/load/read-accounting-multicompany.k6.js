import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";

const supabaseUrl = (__ENV.SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = __ENV.SUPABASE_ANON_KEY || "";
const testEmail = __ENV.MIZANE_TEST_EMAIL || "";
const testPassword = __ENV.MIZANE_TEST_PASSWORD || "";
const companyIds = (__ENV.COMPANY_IDS || "").split(",").map((v) => v.trim()).filter(Boolean);
const peakVus = Math.max(1, Number(__ENV.MAX_VUS || 500));

const fastPathCount = new Counter("multi_company_fast_path_count");
const companySelection = new Counter("multi_company_vu_count");
const edgeExecutionMs = new Trend("multi_company_edge_execution_ms", true);
const serverAuthMs = new Trend("multi_company_server_auth_ms", true);
const serverRpcMs = new Trend("multi_company_server_rpc_ms", true);
const serverTimingMissing = new Counter("multi_company_server_timing_missing_count");

export const options = {
  setupTimeout: "240s",
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
  gracefulStop: "200s",\n  stages: [
    { duration: "20s", target: Math.max(1, Math.ceil(peakVus * 0.1)) },
    { duration: "30s", target: Math.ceil(peakVus * 0.5) },
    { duration: "60s", target: peakVus },
    { duration: "20s", target: 0 },
  ],
  thresholds: {
    "http_req_failed{endpoint:read-accounting}": ["rate<0.01"],
    "http_req_duration{endpoint:read-accounting}": ["p(95)<2000", "p(99)<5000"],
  },
};

function postWithRetry(url, payload, params, maxAttempts = 3) {
  let response;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    response = http.post(url, payload, params);
    if (response.status >= 200 && response.status < 500 && response.status !== 408 && response.status !== 425 && response.status !== 429) return response;
    if (attempt < maxAttempts - 1) sleep(1 + attempt);
  }
  return response;
}

export function setup() {
  if (!supabaseUrl || !anonKey || !testEmail || !testPassword || companyIds.length < 2) {
    throw new Error("Définir SUPABASE_URL, SUPABASE_ANON_KEY, MIZANE_TEST_EMAIL, MIZANE_TEST_PASSWORD et au moins deux COMPANY_IDS.");
  }
  if (!/^https:\/\//.test(supabaseUrl)) throw new Error("SUPABASE_URL doit être une URL HTTPS.");

  const authResponse = postWithRetry(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: testEmail, password: testPassword }),
    { headers: { "Content-Type": "application/json", apikey: anonKey }, timeout: "20s", tags: { endpoint: "supabase-auth", scenario: "setup" } },
  );

  let authData = null;
  try { authData = authResponse.json(); } catch {}
  if (authResponse.status !== 200 || !authData?.access_token) {
    throw new Error(`Connexion de test Supabase impossible (HTTP ${authResponse.status}).`);
  }
  if (Number(authData.expires_in || 0) < 600) throw new Error("Le jeton obtenu expire trop tôt pour ce test.");

  const cursors = {};
  for (const companyId of companyIds) {
    const prime = postWithRetry(
      `${supabaseUrl}/functions/v1/read-accounting`,
      JSON.stringify({ company_id: companyId, limit: 100, offset: 0, changes_since: 0, include_logo: false }),
      {
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
          Authorization: `Bearer ${authData.access_token}`,
          "x-region": "eu-west-2",
        },
        timeout: "20s",
        tags: { endpoint: "read-accounting-prime", scenario: "setup" },
      },
    );
    let data = null;
    try { data = prime.json(); } catch {}
    if (prime.status !== 200 || data?.company_id !== companyId || !data?.settings) {
      throw new Error(`Initialisation impossible pour l'une des entreprises (HTTP ${prime.status}). Vérifier les droits du compte de test.`);
    }
    const cursor = Number(data.changes_pagination?.next_cursor || 0);
    if (!Number.isSafeInteger(cursor) || cursor < 0) throw new Error("Curseur de synchronisation invalide.");
    cursors[companyId] = cursor;
  }
  return { accessToken: authData.access_token, cursors };
}

export default function (data) {
  const index = (__VU - 1) % companyIds.length;
  const companyId = companyIds[index];
  const cursor = data.cursors[companyId];
  companySelection.add(1, { company: String(index + 1) });

  const response = http.post(
    `${supabaseUrl}/functions/v1/read-accounting`,
    JSON.stringify({ company_id: companyId, limit: 100, offset: 0, changes_since: cursor, include_logo: false }),
    {
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${data.accessToken}`,
        "x-region": "eu-west-2",
      },
      tags: { endpoint: "read-accounting", scenario: "concurrent-multi-company" },
      timeout: "20s",
    },
  );

  const body = response.status === 200 ? (() => { try { return response.json(); } catch { return null; } })() : null;
  if (body?.unchanged === true) fastPathCount.add(1);
  const serverTiming = String(response.headers["Server-Timing"] || response.headers["server-timing"] || "");
  const authMatch = serverTiming.match(/auth;dur=([0-9.]+)/i);
  const rpcMatch = serverTiming.match(/rpc;dur=([0-9.]+)/i);
  if (authMatch) serverAuthMs.add(Number(authMatch[1]));
  if (rpcMatch) serverRpcMs.add(Number(rpcMatch[1]));
  if (!authMatch || !rpcMatch) serverTimingMissing.add(1);
  const upstream = Number(response.headers["X-Envoy-Upstream-Service-Time"] || response.headers["x-envoy-upstream-service-time"] || 0);
  if (upstream > 0) edgeExecutionMs.add(upstream);

  check(response, {
    "lecture multi-entreprise HTTP 200": (r) => r.status === 200,
    "réponse liée à l'entreprise demandée": () => body?.company_id === companyId,
    "rôle utilisateur présent": () => typeof body?.role === "string" && body.role.length > 0,
    "réponse JSON valide": (r) => (r.headers["Content-Type"] || "").includes("application/json"),
  });

  // L’application synchronise à l’ouverture, au retour au premier plan ou après une modification,\n  // pas à chaque seconde. Une seule lecture par VU modélise un utilisateur actif qui démarre sa session.\n  // Le délai dépasse la durée totale des stages pour empêcher les itérations artificielles répétées.\n  sleep(180);
}
