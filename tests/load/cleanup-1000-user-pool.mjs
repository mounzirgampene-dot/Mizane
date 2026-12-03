import { readFile, unlink } from "node:fs/promises";

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.MIZANE_SUPABASE_SERVICE_ROLE_KEY || "";
const RUN_ID = String(process.env.GITHUB_RUN_ID || "").replace(/[^a-zA-Z0-9-]/g, "");
const RUN_ATTEMPT = String(process.env.GITHUB_RUN_ATTEMPT || "1").replace(/[^0-9]/g, "");
const MANIFEST_PATH = ".loadtest/manifest.json";

if (SUPABASE_URL !== "https://rudsovhdvinvyrwjamfo.supabase.co" || !SERVICE_KEY) {
  console.log("Nettoyage ignoré : URL DEV ou clé Admin absente. Vérifier le manifeste .loadtest/manifest.json.");
  process.exit(0);
}

async function adminRequest(path, method = "GET") {
  return fetch(SUPABASE_URL + path, {
    method,
    headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY },
    signal: AbortSignal.timeout(20_000),
  });
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let manifest = [];
try {
  manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
} catch {}

if (!Array.isArray(manifest) || manifest.length === 0) {
  if (RUN_ID) {
    const response = await adminRequest("/auth/v1/admin/users?page=1&per_page=1000");
    if (response.ok) {
      const data = await response.json();
      const prefix = "mizane-load-" + RUN_ID + "-" + RUN_ATTEMPT + "-";
      manifest = (data.users || [])
        .filter((user) => user?.user_metadata?.mizane_load_test === true && String(user.email || "").startsWith(prefix))
        .map((user) => ({ id: user.id }));
    }
  }
}

if (!manifest.length) {
  console.log("Aucun compte temporaire à nettoyer.");
  process.exit(0);
}

let failures = 0;
for (const user of [...manifest].reverse()) {
  if (!user?.id) continue;
  let deleted = false;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await adminRequest("/auth/v1/admin/users/" + encodeURIComponent(user.id), "DELETE");
      if (response.ok || response.status === 404) {
        deleted = true;
        break;
      }
      if (response.status < 500 && response.status !== 429) break;
    } catch {}
    await wait(attempt * 1000);
  }
  if (!deleted) {
    failures += 1;
    console.error("Suppression d'un compte temporaire non confirmée après trois tentatives.");
  }
}

if (failures === 0) {
  await Promise.all([
    unlink(MANIFEST_PATH).catch(() => {}),
    unlink(".loadtest/users.json").catch(() => {}),
  ]);
  console.log("Nettoyage terminé : " + manifest.length + " comptes temporaires supprimés.");
} else {
  console.error("Nettoyage incomplet : " + failures + " comptes restent à vérifier dans MIZANE-DEV.");
  process.exitCode = 1;
}
