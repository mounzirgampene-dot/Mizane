import { readFile, unlink } from "node:fs/promises";

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SERVICE_KEY = process.env.MIZANE_SUPABASE_SERVICE_ROLE_KEY || "";
const MANIFEST_PATH = ".loadtest/manifest.json";

if (SUPABASE_URL !== "https://rudsovhdvinvyrwjamfo.supabase.co" || !SERVICE_KEY) {
  console.log("Nettoyage ignoré : URL DEV ou clé Admin absente. Vérifier le manifeste .loadtest/manifest.json.");
  process.exit(0);
}

let manifest = [];
try {
  manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
} catch {
  console.log("Aucun manifeste de comptes temporaires à nettoyer.");
  process.exit(0);
}

let failures = 0;
for (const user of [...manifest].reverse()) {
  if (!user?.id) continue;
  try {
    const response = await fetch(SUPABASE_URL + "/auth/v1/admin/users/" + encodeURIComponent(user.id), {
      method: "DELETE",
      headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok && response.status !== 404) {
      failures += 1;
      console.error("Suppression d'un compte temporaire refusée (HTTP " + response.status + ").");
    }
  } catch {
    failures += 1;
    console.error("Erreur réseau pendant la suppression d'un compte temporaire.");
  }
}
if (failures === 0) {
  await Promise.all([
    unlink(MANIFEST_PATH).catch(() => {}),
    unlink(".loadtest/users.json").catch(() => {}),
  ]);
  console.log("Nettoyage terminé : " + manifest.length + " comptes temporaires supprimés.");
} else {
  console.error("Nettoyage incomplet : " + failures + " comptes n'ont pas été supprimés. Conserver le manifeste pour reprise.");
  process.exitCode = 1;
}
