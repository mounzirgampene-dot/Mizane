import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const charts = read("../js/charts.js");
const entries = read("../js/views/core.js");
const accountingSync = read("../js/accounting-sync.js");
const appSource = read("../js/app.js");
const cloudDocuments = read("../js/accounting-documents-cloud.js");

console.log("— Régressions UI et permissions —");

assert.match(charts, /data-chart-mode="table"/);
assert.match(charts, /data-chart-mode="chart"/);
assert.match(charts, /aria-pressed="true"/);
assert.match(charts, /table\.hidden = showChart/);
assert.match(charts, /chart\.hidden = !showChart/);

for (const [path, id] of [
  ["../js/customer-followups.js", "followups"],
  ["../js/commercial-margins.js", "margins"],
  ["../js/budget.js", "budget"],
  ["../js/analytical.js", "analytical"],
  ["../js/stock.js", "stock"],
]) {
  const source = read(path);
  assert.ok(source.includes(`chartModeControls("${id}")`) || source.includes(`chartModeControls('${id}')`), `${id}: contrôle Tableau/Graphiques présent`);
  assert.ok(source.includes(`bindChartMode("${id}")`) || source.includes(`bindChartMode('${id}')`), `${id}: bascule Tableau/Graphiques reliée`);
  assert.ok(source.includes(`${id}-table-view`), `${id}: conteneur tableau présent`);
  assert.ok(source.includes(`${id}-chart-view`), `${id}: conteneur graphique présent`);
}

const deleteHandler = entries.slice(entries.indexOf('$app.querySelectorAll("[data-delete-entry]")'), entries.indexOf('$app.querySelectorAll("[data-reverse]")'));
assert.ok(deleteHandler.length > 0, "gestionnaire de suppression des écritures présent");
assert.match(deleteHandler, /entry\.reversed\s*\|\|\s*entry\.reverseOf/);
assert.match(entries, /export function viewEntries\(readOnly = false\)/);
assert.match(entries, /Conservation sécurisée du justificatif sur cet appareil/);
assert.match(entries, /La copie locale est sécurisée/);
assert.match(entries, /Le fichier original reste conservé localement/);
assert.match(entries, /synchronisation automatique de l’écriture/);
assert.match(entries, /deleteLocalAccountingDocument\(id\)/);
assert.match(entries, /verifiedCloudDocuments=await listCloudAccountingDocumentsForEntry\(entryId\)/);
assert.match(entries, /Le serveur n'a pas confirmé la présence du justificatif/);
assert.match(entries, /Pièce justificative vérifiée dans le coffre privé de l’entreprise/);
assert.match(entries, /if\(readOnly\)return toast\("Suppression refusée : votre rôle est en lecture seule\."/);
assert.match(entries, /readOnly \? "disabled title=/);
assert.match(appSource, /entries: \(\) => viewEntries\(isReader\(\)\)/);
assert.match(appSource, /"tax", "payroll", "notifications", "assistant", "settings"\]/);
assert.match(appSource, /if \(isReader\(\)\) return toast\("Action refusée : le rôle Lecteur ne peut pas modifier les données comptables\."/);
assert.match(entries, /Aucune écriture\.\$\{readOnly \? "" :/);

assert.match(entries, /hasAccountingSyncBaseline\(activeCompanyId\)/);
assert.match(entries, /Suppression suspendue : synchronisez d’abord cette entreprise/);
assert.match(accountingSync, /export function hasAccountingSyncBaseline\(companyId\)/);
assert.match(accountingSync, /SHADOW_PREFIX \+ String\(companyId\)/);

assert.match(deleteHandler, /if\s*\(!confirmed\)\s*return/);
assert.match(deleteHandler, /store\.entries\.splice\(index,\s*1\)/);
assert.match(deleteHandler, /saveStore\(store\)/);
assert.match(deleteHandler, /if\s*\(!saveStore\(store\)\)/);
assert.match(deleteHandler, /store\.entries\.splice\(index,\s*0,\s*removedEntry\)/);
assert.match(deleteHandler, /Suppression annulée : la sauvegarde locale a échoué/);

assert.match(deleteHandler, /router\.render\(\)/);

assert.match(cloudDocuments, /membership\.status\s*!==\s*"active"/);
assert.match(cloudDocuments, /canWrite:\["admin","accountant"\]\.includes\(membership\.role\)/);
assert.match(cloudDocuments, /if\(!ctx\.canWrite\)throw new Error/);
const uploadFunction = read("../supabase/functions/upload-accounting-document/index.ts");
assert.match(uploadFunction, /upsert:\s*false/);
assert.match(cloudDocuments, /createAccountingDocumentMetadata/);
assert.match(cloudDocuments, /verifyAccountingDocumentFile\(file\)/);
assert.match(cloudDocuments, /await syncAccounting\(ctx\.supabase,ctx\.companyId,ctx\.role\)/);
assert.match(cloudDocuments, /from\("accounting_entries"\)\.select\("id,client_uid"\)/);
assert.match(cloudDocuments, /\.in\("client_uid",\[\.\.\.clientUids\.values\(\)\]\)/);
assert.doesNotMatch(cloudDocuments, /source_local_id/);
assert.match(cloudDocuments, /synchronisation préalable a échoué/i);
assert.match(cloudDocuments, /alreadyUploaded:true/);
assert.match(uploadFunction, /nettoyage incomplet/i);
const documentSource = read("../js/accounting-documents.js");
assert.match(documentSource, /export async function verifyAccountingDocumentFile/);
assert.match(documentSource, /Le contenu réel du fichier ne correspond pas à son type déclaré/);
assert.match(documentSource, /await verifyAccountingDocumentFile\(file\)/);


const settings = read("../js/views/assistant.js");
const companyStorage = read("../js/company-storage.js");
const portal = read("../js/saas-portal.js");
const app = read("../js/app.js");

assert.match(settings, /const hasPostedEntries = \(\) => Array\.isArray\(store\.entries\) && store\.entries\.length > 0/);
assert.match(settings, /Changement de plan bloqué/);
assert.match(settings, /Le pays a changé, mais le plan comptable actif est conservé/);
assert.match(settings, /Enregistrement refusé : une migration comptable contrôlée est obligatoire/);
assert.match(settings, /s\.country = c\.code/);
assert.match(settings, /s\.currency = document\.getElementById\("s-currency"\)\.value/);
assert.match(settings, /applyPlanMigration\(store, \{ sourcePlan: source, targetPlan: target, mapping \}\)/);

assert.match(companyStorage, /export function lockCompanyStorage/);
assert.match(companyStorage, /export function unlockCompanyStorage/);
assert.match(companyStorage, /reason: "session-locked"/);
assert.match(companyStorage, /lock\.companyId !== targetCompanyId/);
assert.match(companyStorage, /authorizedCompanyMember = false/);
assert.doesNotMatch(companyStorage, /removeItem\(["']mizane_v1["']\)/);
assert.match(portal, /\["admin","accountant","reader"\]\.includes\(lockedMembership\.role\)/);
assert.match(portal, /unlockCompanyStorage\(session\.user\.id,sessionLock\.companyId,\{authorizedCompanyMember:true\}\)/);
assert.match(app, /storageStatus\.reason === "session-locked"/);
assert.match(portal, /async function associateLocalAccounting\(button\)/);
assert.match(portal, /data-action="associate-local"/);
assert.match(portal, /syncAccounting\(supabase,activeCompanyId,active\.role\)/);
assert.match(portal, /const emptyLocal=entries===0&&thirds===0&&assets===0&&customAccounts===0/);
assert.match(portal, /restoreAccountingFromCloud\(supabase,activeCompanyId\)/);
assert.match(portal, /if\(!result\?\.restored\|\|!Number\(result\.entries\)\)/);

assert.match(portal, /bindCompanyStorage\(activeCompanyId,session\.user\.id\)/);
assert.match(portal, /href="index\.html"/);
assert.doesNotMatch(portal, /href="\/index\.html"/);
assert.match(portal, /Les données locales et cloud seront comparées/);
assert.match(portal, /récupérera la comptabilité cloud complète/);
assert.match(portal, /Aucune donnée comptable locale/);
assert.match(portal, /status\.reason==="mismatch"\|\|status\.reason==="session-locked"/);


console.log("✓ Bascule des vues, suppression synchronisée, coffre documentaire, verrouillage de session et protection pays/plan validés.");
const validPdf = new Uint8Array([37,80,68,70,45,49,46,55]);
const invalidPng = new Uint8Array([37,80,68,70,45,49,46,55]);
const mockFile = (bytes, type, name) => ({type,name,slice:()=>({arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)})});
const { verifyAccountingDocumentFile } = await import("../js/accounting-documents.js");
assert.equal(await verifyAccountingDocumentFile(mockFile(validPdf,"application/pdf","piece.pdf")),"application/pdf");
await assert.rejects(()=>verifyAccountingDocumentFile(mockFile(invalidPng,"image/png","piece.png")),/ne correspond pas/);
console.log("✓ Signature réelle PDF vérifiée et type MIME falsifié refusé.");
