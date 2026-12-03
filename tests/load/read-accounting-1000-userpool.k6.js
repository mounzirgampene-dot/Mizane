import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";

const supabaseUrl = ( __ENV.SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = __ENV.SUPABASE_ANON_KEY || "";
const companyIds = (__ENV.COMPANY_IDS || "").split(",").map((value) => value.trim()).filter(Boolean);
const userPoolPath = __ENV.MIZANE_LOAD_TEST_USERS_FILE || "../../.loadtest/users.json";
const userPool = JSON.parse(open(userPoolPath));
const peakVus = Math.max(1, Number(__ENV.MAX_VUS || 1000));

const identityUsage = new Counter("load_test_identity_usage");
const tenantMismatch = new Counter("load_test_tenant_mismatch");
const roleMismatch = new Counter("load_test_role_mismatch");
const edgeExecutionMs = new Trend("load_test_edge_execution_ms", true);
const serverRpcMs = new Trend("load_test_server_rpc_ms", true);

export const options = {
  setupTimeout: "15m",
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
  stages: [
    { duration: "30s", target: Math.max(1, Math.ceil(peakVus * 0.1)) },
    { duration: "45s", target: Math.ceil(peakVus * 0.25) },
    { duration: "60s", target: Math.ceil(peakVus * 0.5) },
    { duration: "60s", target: Math.ceil(peakVus * 0.75) },
    { duration: "60s", target: peakVus },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    "http_req_failed{endpoint:read-accounting}": [{ threshold: "rate<0.01", abortOnFail: true, delayAbortEval: "20s" }],
    "http_req_duration{endpoint:read-accounting}": [
      { threshold: "p(95)<2000", abortOnFail: true, delayAbortEval: "30s" },
      { threshold: "p(99)<5000", abortOnFail: true, delayAbortEval: "30s" },
    ],
    checks: [{ threshold: "rate>0.999", abortOnFail: true, delayAbortEval: "20s" }],
    "load_test_tenant_mismatch": ["count==0"],
    "load_test_role_mismatch": ["count==0"],
  },
};

function parseJson(response) {
  try { return response.json(); } catch { return null; }
}

export function setup() {
  if (supabaseUrl !== "https://rudsovhdvinvyrwjamfo.supabase.co") {
    throw new Error("Refus : le test est strictement limité à MIZANE-DEV.");
  }
  if (!anonKey || companyIds.length !== 2 || userPool.length < 50) {
    throw new Error("Clé publique, deux entreprises et pool d'au moins 50 utilisateurs distincts requis.");
  }
  const ids = userPool.map((user) => user.user_id);
  const emails = userPool.map((user) => String(user.email || "").toLowerCase());
  if (new Set(ids).size !== userPool.length || new Set(emails).size !== userPool.length) {
    throw new Error("Le pool doit contenir des utilisateurs et des adresses distincts.");
  }
  if (userPool.some((user) => !companyIds.includes(user.company_id) || !user.access_token || user.expected_role !== "reader")) {
    throw new Error("Chaque identité doit être un lecteur actif affecté à une seule entreprise DEV.");
  }
  const perCompany = companyIds.map((id) => userPool.filter((user) => user.company_id === id).length);
  if (perCompany.some((count) => count < 10)) {
    throw new Error("Au moins 10 identités distinctes doivent être affectées à chacune des deux entreprises.");
  }

  for (const user of userPool) {
    const allowed = http.post(
      supabaseUrl + "/functions/v1/read-accounting",
      JSON.stringify({ company_id: user.company_id, limit: 100, offset: 0, changes_since: 0, include_logo: false }),
      {
        headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: "Bearer " + user.access_token, "x-region": "eu-west-2" },
        timeout: "20s",
        tags: { endpoint: "preflight-authorized" },
      },
    );
    const allowedBody = parseJson(allowed);
    if (allowed.status !== 200 || allowedBody?.company_id !== user.company_id || allowedBody?.role !== "reader" || !allowedBody?.settings) {
      throw new Error("Précontrôle autorisé refusé pour une identité du pool (HTTP " + allowed.status + ").");
    }

    const forbiddenCompany = companyIds.find((id) => id !== user.company_id);
    const denied = http.post(
      supabaseUrl + "/functions/v1/read-accounting",
      JSON.stringify({ company_id: forbiddenCompany, limit: 100, offset: 0, changes_since: 0, include_logo: false }),
      {
        headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: "Bearer " + user.access_token, "x-region": "eu-west-2" },
        timeout: "20s",
        tags: { endpoint: "preflight-cross-tenant" },
      },
    );
    if (denied.status !== 403) {
      throw new Error("Échec du contrôle d'isolation multi-entreprise : HTTP " + denied.status + " au lieu de 403.");
    }
  }
  console.log("Précontrôle réussi : " + userPool.length + " identités, " + perCompany[0] + " / " + perCompany[1] + " lecteurs, accès inter-entreprise refusé pour tous.");
  return { users: userPool };
}

export default function (data) {
  const user = data.users[(__VU - 1) % data.users.length];
  identityUsage.add(1, { identity: String((__VU - 1) % data.users.length + 1) });

  const response = http.post(
    supabaseUrl + "/functions/v1/read-accounting",
    JSON.stringify({ company_id: user.company_id, limit: 100, offset: 0, changes_since: 0, include_logo: false }),
    {
      headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: "Bearer " + user.access_token, "x-region": "eu-west-2" },
      tags: { endpoint: "read-accounting", scenario: "1000-vu-multi-user-read" },
      timeout: "20s",
    },
  );

  const body = response.status === 200 ? parseJson(response) : null;
  const companyOk = body?.company_id === user.company_id;
  const roleOk = body?.role === user.expected_role;
  if (response.status === 200 && !companyOk) tenantMismatch.add(1);
  if (response.status === 200 && !roleOk) roleMismatch.add(1);

  const serverTiming = String(response.headers["Server-Timing"] || response.headers["server-timing"] || "");
  const rpcMatch = serverTiming.match(/rpc;dur=([0-9.]+)/i);
  if (rpcMatch) serverRpcMs.add(Number(rpcMatch[1]));
  const upstream = Number(response.headers["X-Envoy-Upstream-Service-Time"] || response.headers["x-envoy-upstream-service-time"] || 0);
  if (upstream > 0) edgeExecutionMs.add(upstream);

  check(response, {
    "lecture comptable HTTP 200": (r) => r.status === 200,
    "entreprise de la réponse correcte": () => companyOk,
    "rôle lecteur conservé": () => roleOk,
    "JSON valide": (r) => (r.headers["Content-Type"] || "").includes("application/json"),
  });
  sleep(1);
}
