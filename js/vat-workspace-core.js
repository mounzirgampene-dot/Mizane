// MIZANE TVA — normalisation des imports et agrégation par période.
// Les règles fiscales restent celles du moteur central versionné par juridiction.
import { buildVatReport, calculateTaxLine, getActiveTaxRules } from "./tax-core.js";

const round2 = value => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const validDate = value => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
};
const parseDate = value => {
  const raw = String(value ?? "").trim();
  if (validDate(raw)) return raw;
  const match = raw.match(/^(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})$/);
  if (!match) return "";
  const date = match[3] + "-" + match[2].padStart(2, "0") + "-" + match[1].padStart(2, "0");
  return validDate(date) ? date : "";
};
const parseAmount = value => {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  const raw = String(value ?? "").trim().replace(/[\s\u00a0]/g, "").replace(",", ".");
  if (!raw) return NaN;
  const number = Number(raw);
  return Number.isFinite(number) ? number : NaN;
};
const first = (row, keys) => {
  for (const key of keys) if (row?.[key] !== undefined && row?.[key] !== null && String(row[key]).trim() !== "") return row[key];
  return undefined;
};
const truthy = value => [true, 1, "1", "true", "oui", "yes", "vrai"].includes(typeof value === "string" ? value.trim().toLowerCase() : value);
const directionOf = value => {
  const direction = String(value || "").trim().toLowerCase();
  if (["sales", "sale", "vente", "ventes", "output", "collected"].includes(direction)) return "sales";
  if (["purchase", "purchases", "achat", "achats", "input", "deductible"].includes(direction)) return "purchases";
  return "";
};
const documentKey = (doc, direction) => [
  direction,
  String(doc?.reference ?? doc?.number ?? doc?.invoiceNumber ?? doc?.id ?? "").trim().toLowerCase(),
  String(doc?.date || ""),
  String(doc?.currency || "").toUpperCase(),
].join("|");


const VAT_IMPORT_FIELDS = {
 direction:["direction","sens","type_operation","operation","type","nature"],
 date:["date","invoice_date","date_facture","date_operation","jour"],
 reference:["reference","invoice_number","numero_facture","n_facture","document","numero","ref"],
 currency:["currency","devise","monnaie","code_devise"],
 baseAmount:["amount","montant","baseamount","base_amount","montant_ht","base_ht","ht","taxable_amount","amount_ht"],
 taxCode:["taxcode","tax_code","code_tva","code_tax","vat_code"],
 taxRate:["taxrate","tax_rate","taux_tva","taux","vat_rate","rate"],
 taxDeductible:["taxdeductible","tax_deductible","tva_deductible","deductible","deductibilite"],
 eligibilityConfirmed:["eligibilityconfirmed","eligibility_confirmed","eligible_confirmed","eligibilite_confirmee"]
};
const headerKey = value => String(value??"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
export function suggestVatColumnMapping(headers=[]) {
 const available=(Array.isArray(headers)?headers:[]).map(String), normalized=available.map(headerKey), mapping={};
 for(const [field,aliases] of Object.entries(VAT_IMPORT_FIELDS)){
   const index=normalized.findIndex(key=>aliases.some(alias=>headerKey(alias)===key));
   mapping[field]=index>=0?available[index]:"";
 }
 return mapping;
}
export function applyVatColumnMapping(rows=[],mapping={}) {
 return (Array.isArray(rows)?rows:[]).map(row=>{
   const output={...row};
   for(const field of Object.keys(VAT_IMPORT_FIELDS)){
     const source=String(mapping[field]||"");
     if(source&&Object.prototype.hasOwnProperty.call(row,source))output[field]=row[source];
   }
   return output;
 });
}
export function fingerprintVatImportRow(row={}) {
 return ["direction","date","reference","currency","baseAmount","taxCode","taxRate","taxDeductible"].map(key=>String(row[key]??"").trim().toLowerCase()).join("|");
}
export function suggestVatSettlementMatches(settlements=[], bankRows=[]) {
 const candidates=[];
 for(const bank of Array.isArray(bankRows)?bankRows:[]){
   const amount=round2(bank.amount),currency=String(bank.currency||"").toUpperCase(),date=String(bank.date||"");
   if(!Number.isFinite(amount)||amount<=0||!currency||!date)continue;
   const matches=(Array.isArray(settlements)?settlements:[]).filter(item=>item.status!=="reconciled"&&round2(item.amount)===amount&&String(item.currency||"").toUpperCase()===currency&&String(item.date||"")===date);
   if(matches.length===1)candidates.push({bankRow:bank,settlement:matches[0],confidence:"exact",reason:"Date, montant et devise identiques."});
   else if(matches.length>1)candidates.push({bankRow:bank,settlement:null,confidence:"ambiguous",reason:"Plusieurs règlements correspondent ; sélection manuelle requise.",candidateIds:matches.map(item=>item.id)});
 }
 return candidates;
}

export function normalizeVatImportRow(row, { countryCode, direction } = {}) {
  const errors = [];
  const warnings = [];
  if (!row || typeof row !== "object" || Array.isArray(row)) return { ok: false, errors: ["Ligne d'importation invalide."], warnings };
  const resolvedDirection = directionOf(direction || first(row, ["direction", "sens", "type_operation", "operation"]));
  const date = parseDate(first(row, ["date", "invoice_date", "date_facture", "date_operation"]));
  const reference = String(first(row, ["reference", "invoice_number", "numero_facture", "n_facture", "document"]) || "").trim();
  const currency = String(first(row, ["currency", "devise", "monnaie"]) || "").trim().toUpperCase();
  const baseAmount = parseAmount(first(row, ["baseAmount", "base_amount", "montant_ht", "base_ht", "ht", "taxable_base"]));
  const rawRate = first(row, ["taxRate", "tax_rate", "taux_tva", "tva_rate", "rate"]);
  const rate = rawRate === undefined ? NaN : parseAmount(rawRate);
  const taxCode = String(first(row, ["taxCode", "tax_code", "code_tva", "code_tax"]) || "").trim();
  const taxDeductible = truthy(first(row, ["taxDeductible", "tax_deductible", "tva_deductible", "deductible"]));
  const eligibilityConfirmed = truthy(first(row, ["eligibilityConfirmed", "eligibility_confirmed", "eligible"]));

  if (!resolvedDirection) errors.push("Sens absent ou invalide : vente ou achat attendu.");
  if (!date) errors.push("Date absente ou invalide.");
  if (!reference) errors.push("Référence de facture obligatoire.");
  if (!/^[A-Z]{3}$/.test(currency)) errors.push("Devise ISO 4217 invalide ou absente.");
  if (!Number.isFinite(baseAmount) || baseAmount < 0) errors.push("Montant HT invalide.");
  if (rawRate !== undefined && (!Number.isFinite(rate) || rate < 0 || rate > 100)) errors.push("Taux de TVA invalide.");
  if (errors.length) return { ok: false, errors, warnings };

  const rules = getActiveTaxRules(countryCode, "VAT", date);
  let rule = taxCode ? rules.find(item => item.code === taxCode) : null;
  if (taxCode && !rule) errors.push("Code TVA inconnu ou non applicable à la date de la facture.");
  if (!rule && Number.isFinite(rate)) {
    const matches = rules.filter(item => Math.abs(Number(item.rate) - rate) < 0.0001);
    if (matches.length === 1) rule = matches[0];
    else if (matches.length > 1 || rate === 0) errors.push("Le taux ne suffit pas à qualifier cette opération : choisissez un code TVA précis.");
  }
  if (!rule) errors.push("Aucune règle TVA active ne correspond à cette ligne.");
  if (rule && Number.isFinite(rate) && Math.abs(Number(rule.rate) - rate) > 0.0001) errors.push("Le taux ne correspond pas au code TVA sélectionné.");
  if (rule?.eligibilityRequired && !eligibilityConfirmed) errors.push("L'éligibilité au taux sélectionné doit être confirmée.");
  if (resolvedDirection === "purchases" && !taxDeductible) warnings.push("TVA non déductible ou non confirmée : elle ne sera pas retranchée de la TVA nette.");
  if (resolvedDirection === "sales" && taxDeductible) warnings.push("La propriété de déductibilité est ignorée pour une vente.");

  if (errors.length) return { ok: false, errors, warnings };
  const calculated = calculateTaxLine({ baseAmount, taxCode: rule.code, countryCode, date, eligibilityConfirmed });
  if (!calculated.ok) return { ok: false, errors: calculated.errors, warnings };
  return {
    ok: true, errors: [], warnings: [...warnings, ...(calculated.warnings || [])],
    direction: resolvedDirection, date, reference, currency, baseAmount: round2(baseAmount),
    taxCode: rule.code, taxRate: rule.rate, taxDeductible: resolvedDirection === "purchases" && taxDeductible,
    eligibilityConfirmed, taxAmount: calculated.taxAmount, totalAmount: calculated.totalAmount,
    taxRuleSnapshot: calculated.ruleSnapshot,
  };
}

export function importVatRows(rows, { countryCode, direction, existingDocuments = [] } = {}) {
  if (!Array.isArray(rows)) return { ok: false, documents: [], errors: ["Le fichier ne contient pas une liste de lignes."], warnings: [], importedRows: 0, skippedRows: 0 };
  const documents = new Map();
  const errors = [];
  const warnings = [];
  let importedRows = 0;
  let skippedRows = 0;
  const existingKeys = new Set();
  const seenRows = new Set();
  for (const doc of Array.isArray(existingDocuments) ? existingDocuments : []) {
    const dir = doc?.type === "credit_note" ? "credit_note" : directionOf(doc?.direction) || (doc?.source === "purchase" ? "purchases" : "sales");
    existingKeys.add(documentKey(doc, dir));
  }
  rows.forEach((row, index) => {
    const normalized = normalizeVatImportRow(row, { countryCode, direction });
    if (!normalized.ok) {
      skippedRows += 1;
      errors.push({ row: index + 2, messages: normalized.errors });
      return;
    }
    warnings.push(...normalized.warnings.map(message => ({ row: index + 2, message })));
    const key = documentKey(normalized, normalized.direction);
    const rowFingerprint = fingerprintVatImportRow(normalized);
    if (existingKeys.has(key)) {
      skippedRows += 1;
      warnings.push({ row: index + 2, message: "Facture déjà présente : doublon ignoré." });
      return;
    }
    if (seenRows.has(rowFingerprint)) {
      skippedRows += 1;
      warnings.push({ row: index + 2, message: "Ligne identique déjà présente dans ce fichier : doublon ignoré." });
      return;
    }
    seenRows.add(rowFingerprint);
    const docKey = normalized.direction + "|" + normalized.reference + "|" + normalized.date + "|" + normalized.currency;
    let document = documents.get(docKey);
    if (!document) {
      document = {
        id: "vat-import-" + docKey,
        type: "invoice",
        status: "validated",
        direction: normalized.direction,
        source: "vat_import",
        reference: normalized.reference,
        number: normalized.reference,
        date: normalized.date,
        currency: normalized.currency,
        lines: [],
      };
      documents.set(docKey, document);
    }
    document.lines.push({
      amount: normalized.baseAmount,
      taxRate: normalized.taxRate,
      taxCode: normalized.taxCode,
      taxDeductible: normalized.taxDeductible,
      eligibilityConfirmed: normalized.eligibilityConfirmed,
      taxRuleSnapshot: normalized.taxRuleSnapshot,
    });
    importedRows += 1;
  });
  const output = [...documents.values()];
  const hasErrors = errors.length > 0;
  return {
    ok: output.length > 0 && !hasErrors,
    documents: output,
    errors,
    warnings,
    importedRows,
    skippedRows,
    documentCount: output.length,
    requiresReview: hasErrors || warnings.length > 0,
    message: hasErrors ? "Import partiel : corrigez les lignes signalées avant validation." : output.length ? "Aperçu prêt : vérifiez les doublons et les avertissements avant d'enregistrer." : "Aucune ligne exploitable détectée.",
  };
}

export function buildVatWorkspaceReport({ countryCode, startDate, endDate, salesDocuments = [], purchaseDocuments = [], importedDocuments = [] } = {}) {
  const integrated = [
    ...(Array.isArray(salesDocuments) ? salesDocuments.map(doc => ({ ...doc, direction: "sales" })) : []),
    ...(Array.isArray(purchaseDocuments) ? purchaseDocuments.map(doc => ({ ...doc, direction: "purchases" })) : []),
  ];
  const seen = new Set(integrated.map(doc => documentKey(doc, doc.direction)));
  const imports = [];
  for (const doc of Array.isArray(importedDocuments) ? importedDocuments : []) {
    const direction = directionOf(doc?.direction);
    if (!direction) continue;
    const key = documentKey(doc, direction);
    if (seen.has(key)) continue;
    seen.add(key);
    imports.push(doc);
  }
  return buildVatReport({
    countryCode, startDate, endDate,
    salesDocuments: [...integrated.filter(doc => doc.direction === "sales"), ...imports.filter(doc => doc.direction === "sales")],
    purchaseDocuments: [...integrated.filter(doc => doc.direction === "purchases"), ...imports.filter(doc => doc.direction === "purchases")],
  });
}

export function buildVatMonthlySeries({ countryCode, year, salesDocuments = [], purchaseDocuments = [], importedDocuments = [] } = {}) {
  const fiscalYear = Number(year);
  if (!Number.isInteger(fiscalYear) || fiscalYear < 1900 || fiscalYear > 9999) return { ok: false, months: [], errors: ["Année invalide."] };
  const months = [];
  for (let month = 1; month <= 12; month += 1) {
    const startDate = fiscalYear + "-" + String(month).padStart(2, "0") + "-01";
    const endDay = new Date(Date.UTC(fiscalYear, month, 0)).getUTCDate();
    const endDate = fiscalYear + "-" + String(month).padStart(2, "0") + "-" + String(endDay).padStart(2, "0");
    const report = buildVatWorkspaceReport({ countryCode, startDate, endDate, salesDocuments, purchaseDocuments, importedDocuments });
    if (!report.ok) return { ok: false, months: [], errors: report.errors || ["Calcul mensuel impossible."] };
    const byCurrency = {};
    for (const [currency, totals] of Object.entries(report.byCurrency || {})) {
      byCurrency[currency] = {
        outputVat: totals.outputVat,
        deductibleInputVat: totals.deductibleInputVat,
        netVatPayable: totals.netVatPayable,
        salesBase: totals.salesBase,
        purchaseBase: totals.purchaseBase,
      };
    }
    months.push({ month: startDate.slice(0, 7), byCurrency, warnings: report.warnings });
  }
  return { ok: true, year: fiscalYear, months, errors: [] };
}
