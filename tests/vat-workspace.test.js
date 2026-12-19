import { strict as assert } from "node:assert";
import { importVatRows, normalizeVatImportRow, buildVatWorkspaceReport, buildVatMonthlySeries } from "../js/vat-workspace-core.js";

const salesRows = [
  { direction: "vente", date: "15/01/2026", reference: "FAC-001", currency: "MAD", montant_ht: "1 000,00", taux_tva: "20" },
  { direction: "vente", date: "15/01/2026", reference: "FAC-001", currency: "MAD", montant_ht: "500,00", taux_tva: "10" },
  { direction: "achat", date: "20/01/2026", reference: "ACH-001", currency: "MAD", montant_ht: "200", taux_tva: "20", tva_deductible: "oui" },
];
const imported = importVatRows(salesRows, { countryCode: "MA" });
assert.equal(imported.ok, true);
assert.equal(imported.documentCount, 2);
assert.equal(imported.importedRows, 3);
assert.equal(imported.documents[0].lines.length, 2);
assert.equal(imported.documents[0].lines[0].taxRuleSnapshot.engineVersion, "1.0.0");
assert.equal(imported.documents[0].lines[0].taxRuleSnapshot.rulesVersion, "2026.1");
assert.equal(imported.documents[0].lines[0].taxRuleSnapshot.legalReference, "CGI 2026, article 99");
assert.equal(imported.documents.find(x => x.reference === "ACH-001").lines[0].taxDeductible, true);

const report = buildVatWorkspaceReport({
  countryCode: "MA", startDate: "2026-01-01", endDate: "2026-01-31",
  importedDocuments: imported.documents,
});
assert.equal(report.ok, true);
assert.equal(report.byCurrency.MAD.outputVat, 250);
assert.equal(report.byCurrency.MAD.deductibleInputVat, 40);
assert.equal(report.byCurrency.MAD.netVatPayable, 210);

const duplicate = importVatRows([{ direction: "vente", date: "2026-01-15", reference: "FAC-001", currency: "MAD", baseAmount: 1000, taxRate: 20 }], {
  countryCode: "MA", existingDocuments: [{ type: "invoice", reference: "FAC-001", date: "2026-01-15", currency: "MAD", direction: "sales" }],
});
assert.equal(duplicate.importedRows, 0);
assert.equal(duplicate.skippedRows, 1);
assert.match(duplicate.warnings[0].message, /doublon/);

const ambiguousZero = normalizeVatImportRow({ direction: "vente", date: "2026-01-15", reference: "FAC-0", currency: "MAD", baseAmount: 100, taxRate: 0 }, { countryCode: "MA" });
assert.equal(ambiguousZero.ok, false);
assert.match(ambiguousZero.errors.join(" "), /code TVA précis/);

const monthly = buildVatMonthlySeries({ countryCode: "MA", year: 2026, importedDocuments: imported.documents });
assert.equal(monthly.ok, true);
assert.equal(monthly.months.length, 12);
assert.equal(monthly.months[0].byCurrency.MAD.netVatPayable, 210);
assert.equal(monthly.months[1].byCurrency.MAD, undefined);
assert.equal(buildVatMonthlySeries({ countryCode: "MA", year: 2026.5 }).ok, false);


const exactDuplicateRows=importVatRows([
 {direction:"vente",date:"2026-01-15",reference:"DUP-1",currency:"MAD",baseAmount:100,taxCode:"MA_VAT_STANDARD"},
 {direction:"vente",date:"2026-01-15",reference:"DUP-1",currency:"MAD",baseAmount:100,taxCode:"MA_VAT_STANDARD"}
],{countryCode:"MA"});
assert.equal(exactDuplicateRows.importedRows,1);
assert.equal(exactDuplicateRows.skippedRows,1);
assert.match(exactDuplicateRows.warnings[0].message,/identique/);

console.log("MIZANE TVA — import normalisé, doublons, déductibilité et séries mensuelles : OK");
