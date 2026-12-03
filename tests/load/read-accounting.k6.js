import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";

const supabaseUrl = (__ENV.SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = __ENV.SUPABASE_ANON_KEY || "";
const testEmail = __ENV.MIZANE_TEST_EMAIL || "";
const testPassword = __ENV.MIZANE_TEST_PASSWORD || "";
const companyId = __ENV.COMPANY_ID || "";
const includeLogo = __ENV.INCLUDE_LOGO === "true";
const peakVus = Math.max(1, Number(__ENV.MAX_VUS || 25));

const statusCounts = new Counter("read_accounting_status_count");
const responseBytes = new Trend("read_accounting_response_bytes");
const edgeExecutionMs = new Trend("read_accounting_edge_execution_ms", true);
const serverAuthMs = new Trend("read_accounting_server_auth_ms", true);
const serverRpcMs = new Trend("read_accounting_server_rpc_ms", true);
const failureDetails = new Counter("read_accounting_failure_details");
const fastPathCount = new Counter("read_accounting_fast_path_count");
const httpBlockedMs = new Trend("read_accounting_http_blocked_ms", true);
const httpConnectingMs = new Trend("read_accounting_http_connecting_ms", true);
const httpTlsMs = new Trend("read_accounting_http_tls_ms", true);
const httpSendingMs = new Trend("read_accounting_http_sending_ms", true);
const httpWaitingMs = new Trend("read_accounting_http_waiting_ms", true);
const httpReceivingMs = new Trend("read_accounting_http_receiving_ms", true);

export const options = {
  setupTimeout: "30s",
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
  // Décompose la latence HTTP pour distinguer attente, connexion, TLS et transfert.
  // Ces métriques sont essentielles lorsque le temps Edge est inférieur au temps client.

  stages: [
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

export function setup() {
  if (!supabaseUrl || !anonKey || !testEmail || !testPassword || !companyId) {
    throw new Error(
      "Définir SUPABASE_URL, SUPABASE_ANON_KEY, MIZANE_TEST_EMAIL, MIZANE_TEST_PASSWORD et COMPANY_ID.",
    );
  }
  if (!/^https:\/\//.test(supabaseUrl)) {
    throw new Error("SUPABASE_URL doit être une URL HTTPS.");
  }

  // Fresh login at every test start: no manually copied or stale ACCESS_TOKEN.
  const authResponse = http.post(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: testEmail, password: testPassword }),
    {
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
      },
      timeout: "15s",
      tags: { endpoint: "supabase-auth", scenario: "setup" },
    },
  );

  let authData = null;
  try {
    authData = authResponse.json();
  } catch {
    // Do not expose credentials or response internals in test output.
  }
  if (authResponse.status !== 200 || !authData?.access_token) {
    const reason = authData?.msg || authData?.message || authData?.error_description || "identifiants refusés";
    throw new Error(`Connexion de test Supabase impossible (HTTP ${authResponse.status}) : ${reason}`);
  }
  if (Number(authData.expires_in || 0) < 600) {
    throw new Error("Le jeton obtenu expire trop tôt pour ce test ; vérifiez la configuration Auth.");
  }

  const primeResponse = http.post(
    `${supabaseUrl}/functions/v1/read-accounting`,
    JSON.stringify({ company_id: companyId, limit: 100, offset: 0, changes_since: 0, include_logo: includeLogo }),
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
  let primeData = null;
  try { primeData = primeResponse.json(); } catch {}
  if (primeResponse.status !== 200 || !primeData?.settings) {
    throw new Error(`Initialisation du test de lecture impossible (HTTP ${primeResponse.status}).`);
  }
  const changeCursor = Number(primeData.changes_pagination?.next_cursor || 0);
  if (!Number.isSafeInteger(changeCursor) || changeCursor < 0) throw new Error("Curseur initial de synchronisation invalide.");
  return { accessToken: authData.access_token, changeCursor };
}

export default function (data) {
  const response = http.post(
    `${supabaseUrl}/functions/v1/read-accounting`,
    JSON.stringify({ company_id: companyId, limit: 100, offset: 0, changes_since: data.changeCursor, include_logo: includeLogo }),
    {
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${data.accessToken}`,
        "x-region": "eu-west-2",
      },
      tags: { endpoint: "read-accounting", scenario: "concurrent-read" },
      timeout: "20s",
    },
  );

  statusCounts.add(1, { status: String(response.status) });
  if (response.status !== 200 || response.error_code) {
    failureDetails.add(1, {
      status: String(response.status),
      error_code: response.error_code ? String(response.error_code) : "none",
    });
    // Log only transport/status diagnostics; never log response bodies or credentials.
    const t = response.timings || {};
    console.warn(
      `[read-accounting failure] at=${new Date().toISOString()} status=${response.status} error_code=${response.error_code || "none"} error=${String(response.error || "").slice(0, 240)} blocked=${t.blocked ?? 0} connect=${t.connecting ?? 0} tls=${t.tls_handshaking ?? 0} waiting=${t.waiting ?? 0} receiving=${t.receiving ?? 0} cf_ray=${response.headers["Cf-Ray"] || response.headers["cf-ray"] || "none"} request_id=${response.headers["Sb-Request-Id"] || response.headers["sb-request-id"] || response.headers["X-Request-Id"] || "none"} server_timing=${response.headers["Server-Timing"] || response.headers["server-timing"] || "none"}`,
    );
  }
  responseBytes.add(response.body ? response.body.length : 0);
  if (response.status === 200) {
    try {
      if (response.json().unchanged === true) fastPathCount.add(1);
    } catch {
      // The regular HTTP/JSON checks below report malformed responses.
    }
  }

  // Explicit phase metrics: k6's compact default summary may omit these built-in trends.
  const timings = response.timings || {};
  if (Number.isFinite(timings.blocked)) httpBlockedMs.add(timings.blocked);
  if (Number.isFinite(timings.connecting)) httpConnectingMs.add(timings.connecting);
  if (Number.isFinite(timings.tls_handshaking)) httpTlsMs.add(timings.tls_handshaking);
  if (Number.isFinite(timings.sending)) httpSendingMs.add(timings.sending);
  if (Number.isFinite(timings.waiting)) httpWaitingMs.add(timings.waiting);
  if (Number.isFinite(timings.receiving)) httpReceivingMs.add(timings.receiving);

  const serverTiming = String(response.headers["Server-Timing"] || response.headers["server-timing"] || "");
  const authMatch = serverTiming.match(/auth;dur=([0-9.]+)/i);
  const rpcMatch = serverTiming.match(/rpc;dur=([0-9.]+)/i);
  if (authMatch) serverAuthMs.add(Number(authMatch[1]));
  if (rpcMatch) serverRpcMs.add(Number(rpcMatch[1]));

  const upstreamTime = Number(
    response.headers["X-Envoy-Upstream-Service-Time"] ||
    response.headers["x-envoy-upstream-service-time"] ||
    0,
  );
  if (upstreamTime > 0) edgeExecutionMs.add(upstreamTime);

  check(response, {
    "lecture cloud répond HTTP 200": (r) => r.status === 200,
    "lecture cloud renvoie du JSON": (r) =>
      r.status === 200 && (r.headers["Content-Type"] || "").includes("application/json"),
  });

  sleep(1);
}
