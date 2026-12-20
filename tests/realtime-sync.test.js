import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const realtime = readFileSync(new URL("../js/realtime-sync.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../supabase/migrations/20261220123000_company_realtime_sync.sql", import.meta.url), "utf8");
const privateMigration = readFileSync(new URL("../supabase/migrations/20261220124500_company_realtime_private_broadcast.sql", import.meta.url), "utf8");
const deleteMigration = readFileSync(new URL("../supabase/migrations/20261220130000_company_realtime_delete_broadcast.sql", import.meta.url), "utf8");
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const serviceWorker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");

for (const table of ["accounting_entries", "company_billing", "company_payroll_data"]) {
  assert.ok(realtime.includes('"' + table + '"'), "Table Realtime manquante : " + table);
  assert.ok(migration.includes("'" + table + "'"), "Table absente de la migration initiale : " + table);
  assert.ok(privateMigration.includes("'" + table + "'"), "Table absente de la migration Broadcast : " + table);
}
assert.ok(realtime.includes("config: { private: true }"), "Le canal Realtime doit être privé.");
assert.ok(realtime.includes('event: "company_changed"'), "Le client doit écouter le Broadcast minimal.");
assert.ok(realtime.includes("message?.payload?.table"), "Le client doit lire uniquement le nom de table diffusé.");
assert.doesNotMatch(realtime, /postgres_changes/, "Les lignes métier ne doivent pas être diffusées directement.");
assert.ok(realtime.includes("await syncCloudIfReady()"), "Les changements comptables/facturation doivent utiliser le moteur cloud existant.");
assert.ok(realtime.includes("await refreshPayrollFromCloud()"), "Les changements de paie doivent relire le coffre cloud.");
assert.ok(app.includes("initRealtimeSync()"), "Le canal Realtime doit être initialisé au démarrage.");
assert.ok(migration.includes("alter publication supabase_realtime add table"), "La migration initiale doit être explicite.");
assert.ok(privateMigration.includes("realtime.send("), "La migration doit utiliser Broadcast.");
assert.ok(privateMigration.includes("jsonb_build_object('table', tg_table_name)"), "Le Broadcast ne doit contenir que le nom de table.");
assert.ok(privateMigration.includes("membership.status::text = 'active'"), "La réception doit être réservée aux membres actifs.");
assert.ok(deleteMigration.includes("target_company_id := old.company_id"), "Les suppressions doivent notifier l'entreprise d'origine.");
assert.equal((deleteMigration.match(/after insert or update or delete on public\./g) || []).length, 3, "Les trois tables doivent notifier les suppressions.");
assert.ok(serviceWorker.includes('"js/realtime-sync.js"'), "Le module Realtime doit être inclus dans le cache PWA.");

console.log("Realtime cross-device sync: garde-fous vérifiés.");
