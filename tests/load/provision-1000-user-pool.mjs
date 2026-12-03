import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const ANON_KEY = process.env.SUPABASE_ANON_KEY || "";
const SERVICE_KEY = process.env.MIZANE_SUPABASE_SERVICE_ROLE_KEY || "";
const COMPANY_IDS = (process.env.COMPANY_IDS || "").split(",").map((x) => x.trim()).filter(Boolean);
const USER_COUNT = Number(process.env.LOAD_TEST_USER_COUNT || 50);
const RUN_ID = String(process.env.GITHUB_RUN_ID || "local").replace(/[^a-zA-Z0-9-]/g, "");
const RUN_ATTEMPT = String(process.env.GITHUB_RUN_ATTEMPT || "1").replace(/[^0-9]/g, "");
const AUTH_DELAY_MS = Number(process.env.AUTH_LOGIN_DELAY_MS || 11_000);
const OUT_DIR = ".loadtest";
const MANIFEST_PATH = OUT_DIR + "/manifest.json";
const USERS_PATH = OUT_DIR + "/users.json";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function request(path, options = {}) {
  const method = options.method || "GET";
  const body = options.body;
  const admin = options.admin === true;
  const key = admin ? SERVICE_KEY : ANON_KEY;
  const response = await fetch(SUPABASE_URL + path, {
    method,
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20_000),
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!response.ok) {
    const message = data?.msg || data?.message || data?.error_description || data?.error || "HTTP " + response.status;
    throw new Error(method + " " + path + " failed: " + String(message).slice(0, 240));
  }
  return data;
}
async function persist(manifest, users) {
  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", { mode: 0o600 });
  await writeFile(USERS_PATH, JSON.stringify(users) + "\n", { mode: 0o600 });
}

assert(SUPABASE_URL === "https://rudsovhdvinvyrwjamfo.supabase.co", "Refus : le provisionnement est strictement limité au projet MIZANE-DEV.");
assert(ANON_KEY && SERVICE_KEY, "Secrets SUPABASE_ANON_KEY et MIZANE_SUPABASE_SERVICE_ROLE_KEY requis.");
assert(COMPANY_IDS.length === 2 && COMPANY_IDS.every((id) => /^[0-9a-f-]{36}$/i.test(id)), "Deux identifiants d'entreprises DEV sont requis.");
assert(Number.isInteger(USER_COUNT) && USER_COUNT >= 50 && USER_COUNT <= 100, "Le pool doit contenir entre 50 et 100 utilisateurs distincts.");
assert(Number.isFinite(AUTH_DELAY_MS) && AUTH_DELAY_MS >= 10_000, "AUTH_LOGIN_DELAY_MS doit être >= 10000 ms pour limiter la cadence Auth.");

await mkdir(OUT_DIR, { recursive: true, mode: 0o700 });
const manifest = [];
const users = [];
await persist(manifest, users);

for (let index = 0; index < USER_COUNT; index += 1) {
  const suffix = String(index + 1).padStart(3, "0");
  const email = "mizane-load-" + RUN_ID + "-" + RUN_ATTEMPT + "-" + suffix + "@example.invalid";
  const password = randomBytes(32).toString("hex");
  const companyId = COMPANY_IDS[index % COMPANY_IDS.length];

  const created = await request("/auth/v1/admin/users", {
    method: "POST",
    admin: true,
    body: {
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: "Load test " + suffix, mizane_load_test: true, run_id: RUN_ID },
    },
  });
  const userId = created?.id || created?.user?.id;
  assert(typeof userId === "string" && /^[0-9a-f-]{36}$/i.test(userId), "Supabase Auth n'a pas retourné un identifiant utilisateur valide.");
  manifest.push({ id: userId });
  await persist(manifest, users);

  await request("/rest/v1/company_memberships", {
    method: "POST",
    admin: true,
    body: { company_id: companyId, user_id: userId, role: "reader", status: "active" },
  });

  if (index > 0) await sleep(AUTH_DELAY_MS);
  const session = await request("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  assert(session?.user?.id === userId && typeof session?.access_token === "string", "La session Auth du compte de charge n'a pas pu être créée.");
  assert(Number(session.expires_in || 0) >= 1200, "La durée de validité du JWT est insuffisante pour la campagne.");
  users.push({
    user_id: userId,
    email,
    company_id: companyId,
    expected_role: "reader",
    access_token: session.access_token,
  });
  await persist(manifest, users);
}

assert(new Set(users.map((user) => user.user_id)).size === USER_COUNT, "Le pool contient des identités dupliquées.");
console.log("Pool DEV prêt : " + users.length + " identités distinctes, réparties sur deux entreprises. Aucun courriel n'a été envoyé.");
