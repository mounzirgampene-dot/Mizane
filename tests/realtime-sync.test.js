import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const realtime = readFileSync(new URL("../js/realtime-sync.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261220123000_company_realtime_sync.sql", import.meta.url), "utf8");
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

for (const table of ["accounting_entries", "company_billing", "company_payroll_data"]) {
  assert.match(realtime, new RegExp('"' + table + '"'), "Table Realtime manquante : " + table);
  assert.match(migration, new RegExp("'" + table + "'"), "Table absente de la migration : " + table);
}
assert.match(realtime, /filter:\s*"company_id=eq\."\s*\+\s*companyId/, "Le canal doit être filtré par entreprise.");
assert.match(realtime, /for \(const event of \["INSERT", "UPDATE"\]\)/, "Les abonnements doivent rester limités aux insertions et mises à jour.");
assert.match(realtime, /await syncCloudIfReady\(\)/, "Les changements comptables/facturation doivent utiliser le moteur cloud existant.");
assert.match(realtime, /await refreshPayrollFromCloud\(\)/, "Les changements de paie doivent relire le coffre cloud.");
assert.match(app, /initRealtimeSync\(\)/, "Le canal Realtime doit être initialisé au démarrage.");
assert.match(migration, /alter publication supabase_realtime add table/, "La migration doit ajouter les tables à la publication Realtime.");
assert.match(serviceWorker, /"js\/realtime-sync\.js"/, "Le module Realtime doit être inclus dans le cache PWA.");

console.log("Realtime cross-device sync: garde-fous vérifiés.");
