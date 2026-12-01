import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";

const supabaseUrl = (__ENV.SUPABASE_URL || "").replace(/\/$/, "");
const anonKey = __ENV.SUPABASE_ANON_KEY || "";
const testEmail = __ENV.TEST_EMAIL || "";
const testPassword = __ENV.TEST_PASSWORD || "";
const companyId = __ENV.COMPANY_ID || "";
const knownSettingsVersion = Number(__ENV.KNOWN_SETTINGS_VERSION || 0);
const hasLocalDocumentLogo = __ENV.HAS_LOCAL_DOCUMENT_LOGO === "true";
const peakVus = Math.max(1, Number(__ENV.MAX_VUS || 25));
const plannedDurationSeconds = 100;

const failedRequests = new Counter("failed_requests");
const responsesByStatus = new Counter("responses_by_status");
const successfulRequestDuration = new Trend("successful_request_duration", true);
const failedRequestDuration = new Trend("failed_request_duration", true);
const responseBytes = new Trend("response_bytes", true);

export const options = {
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
  stages: [
    { duration: "10s", target: 1 },
    { duration: "20s", target: Math.max(1, Math.ceil(peakVus * 0.2)) },
    { duration: "30s", target: Math.max(1, Math.ceil(peakVus * 0.4)) },
    { duration: "30s", target: peakVus },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    successful_request_duration: ["p(95)<2000", "p(99)<5000"],
  },
};

export function setup() {
  if (!supabaseUrl || !anonKey || !testEmail || !testPassword || !companyId) {
    throw new Error(
      "Définir SUPABASE_URL, SUPABASE_ANON_KEY, TEST_EMAIL, TEST_PASSWORD et COMPANY_ID. Le script se connecte lui-même et n'utilise plus ACCESS_TOKEN.",
    );
  }
  if (!Number.isSafeInteger(knownSettingsVersion) || knownSettingsVersion < 0) {
    throw new Error("KNOWN_SETTINGS_VERSION doit être un entier positif ou nul.");
  }
  if (!/^https:\/\//.test(supabaseUrl)) {
    throw new Error("SUPABASE_URL doit être une URL HTTPS.");
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(companyId)) {
    throw new Error("COMPANY_ID doit être un UUID valide.");
  }

  const login = http.post(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: testEmail, password: testPassword }),
    {
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
      },
      tags: { endpoint: "auth", scenario: "test-setup" },
      timeout: "15s",
    },
  );

  if (login.status !== 200) {
    throw new Error(
      `Connexion de test impossible (HTTP ${login.status}). Vérifier TEST_EMAIL, TEST_PASSWORD et l'état du compte de test. Aucun test de charge n'a été lancé.`,
    );
  }

  let session;
  try {
    session = login.json();
  } catch {
    throw new Error("Supabase Auth n'a pas renvoyé une session JSON valide.");
  }

  if (!session?.access_token || !Number.isFinite(Number(session.expires_in))) {
    throw new Error("La réponse Supabase Auth ne contient pas de jeton ou de durée de validité.");
  }
  if (Number(session.expires_in) < plannedDurationSeconds + 60) {
    throw new Error("Le jeton reçu expire avant la fin prévue du test. Relancer l'authentification.");
  }

  return { accessToken: session.access_token };
}

export default function (data) {
  const response = http.post(
    `${supabaseUrl}/functions/v1/read-accounting`,
    JSON.stringify({ company_id: companyId, limit: 100, offset: 0, changes_since: 0, known_settings_version: knownSettingsVersion, has_local_document_logo: hasLocalDocumentLogo }),
    {
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${data.accessToken}`,
      },
      tags: { endpoint: "read-accounting", scenario: "concurrent-read" },
      timeout: "30s",
    },
  );

  const status = String(response.status);
  responsesByStatus.add(1, { status });
  responseBytes.add(response.body ? response.body.length : 0);

  if (response.status === 200) {
    successfulRequestDuration.add(response.timings.duration);
  } else {
    failedRequests.add(1, { status });
    failedRequestDuration.add(response.timings.duration);
  }

  check(response, {
    "lecture cloud répond HTTP 200": (r) => r.status === 200,
    "lecture cloud renvoie du JSON": (r) => {
      const contentType = r.headers["Content-Type"] || r.headers["content-type"] || "";
      return r.status === 200 &&
        contentType.toLowerCase().includes("application/json");
    },
  });

  sleep(1);
}
