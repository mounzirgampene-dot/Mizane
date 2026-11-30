// MIZANE — Moteur comptable en partie double.
import { isDateInClosedPeriod } from "./periods.js";
// Le store est un simple objet persisté (localStorage / export JSON).

export const JOURNALS = [
  { id: "ACH", name: "Journal des achats" },
  { id: "VTE", name: "Journal des ventes" },
  { id: "BAN", name: "Journal de banque" },
  { id: "CAI", name: "Journal de caisse" },
  { id: "OD", name: "Opérations diverses" },
];

export function newStore() {
  return {
    version: 1,
    settings: {
      companyName: "Ma société",
      country: "SN",
      plan: "syscohada",
      currency: "XOF",
      locale: "fr-SN",
      language: "fr",
      exerciceStart: new Date().getFullYear() + "-01-01",
      exerciceEnd: new Date().getFullYear() + "-12-31",
      closedPeriods: [],
      cashForecast: [],
      aiKey: "",
      aiModel: "gemini-3.8-flash",
      aiEndpoint: "https://generativelanguage.googleapis.com/v1beta",
      customAccounts: [],
      customPlans: [],
      planVersions: [],
      planMappings: [],
      planMigrationHistory: [],
    },
    thirds: [],
    entries: [],
    assets: [],
    nextId: 1,
  };
}

export function accountMap(store) {
  const map = {};
  for (const a of store.settings.customAccounts) map[a.code] = a;
  return map;
}

export function resolveAccount(store, code) {
  const c = String(code || "").trim();
  if (!c) return null;
  const custom = store.settings.customAccounts.find((a) => a.code === c);
  if (custom) return custom;
  // imported lazily by caller? keep local fallback: caller passes plan accounts via cache
  return store.__accountCache ? store.__accountCache[c] || null : null;
}

export function buildAccountCache(store, planAccounts) {
  const cache = {};
  for (const a of planAccounts) cache[a.code] = a;
  store.__accountCache = cache;
}

export function accountLabel(store, code) {
  const custom = store.settings.customAccounts.find((a) => a.code === String(code));
  if (custom) return custom.label;
  const a = resolveAccount(store, code);
  return a ? a.label : "Compte inconnu";
}

export function accountType(store, code) {
  const custom = store.settings.customAccounts.find((a) => a.code === String(code));
  if (custom) return custom.type;
  const a = resolveAccount(store, code);
  return a ? a.type : null;
}

export function entryTotals(entry) {
  let debit = 0, credit = 0;
  for (const l of entry.lines || []) {
    debit += Number(l.debit) || 0;
    credit += Number(l.credit) || 0;
  }
  return { debit: round2(debit), credit: round2(credit) };
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export const MAX_AMOUNT = 999999999999;

// Date réellement calendaire (rejette 2026-99-99, 2025-02-29…).
export function validDate(s) {
  const match = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

export function validateEntry(store, entry) {
  const errors = [];
  if (!entry.date) errors.push("La date est obligatoire.");
  else if (!validDate(entry.date)) errors.push("Date invalide (AAAA-MM-JJ, jour ou mois inexistant).");
  if (!entry.journal) errors.push("Le journal est obligatoire.");
  const lines = (entry.lines || []).filter((l) => l.account && (Number(l.debit) || Number(l.credit)));
  if (lines.length < 2) errors.push("Une écriture doit comporter au moins deux lignes comptabilisées.");
  for (const [i, l] of (entry.lines || []).entries()) {
    const num = (v) => (v === "" || v == null ? 0 : Number(v));
    const d = num(l.debit), c = num(l.credit);
    if (!l.account) errors.push(`Ligne ${i + 1} : compte manquant.`);
    else if (!accountType(store, l.account)) errors.push(`Ligne ${i + 1} : compte « ${l.account} » inconnu dans le plan.`);
    if (!Number.isFinite(d) || !Number.isFinite(c)) { errors.push(`Ligne ${i + 1} : montant invalide.`); continue; }
    if (d < 0 || c < 0) errors.push(`Ligne ${i + 1} : montants négatifs interdits.`);
    if (d > MAX_AMOUNT || c > MAX_AMOUNT) errors.push(`Ligne ${i + 1} : montant trop élevé (max 999 999 999 999).`);
    if (d > 0 && c > 0) errors.push(`Ligne ${i + 1} : débit et crédit simultanés interdits.`);
    if (d === 0 && c === 0) errors.push(`Ligne ${i + 1} : montant nul.`);
  }
  const t = entryTotals({ lines });
  if (lines.length >= 2 && Math.abs(t.debit - t.credit) > 0.001) {
    errors.push(`Écriture non équilibrée : débit ${t.debit} ≠ crédit ${t.credit}.`);
  }
  return { ok: errors.length === 0, errors, lines };
}

export function postEntry(store, entry) {
  if (isDateInClosedPeriod(entry?.date, (Array.isArray(store.settings?.closedPeriods) ? store.settings.closedPeriods : []))) {
    return { ok: false, errors: ["Période comptable clôturée : aucune nouvelle écriture ne peut être enregistrée à cette date."] };
  }
  const v = validateEntry(store, entry);
  if (!v.ok) return v;
  const e = {
    id: store.nextId++,
    date: entry.date,
    journal: entry.journal,
    reference: entry.reference || "",
    lines: v.lines.map((l) => ({
      account: String(l.account).trim(),
      label: l.label || "",
      third: l.third || "",
      debit: round2(Number(l.debit) || 0),
      credit: round2(Number(l.credit) || 0),
    })),
    reversed: false,
    reverseOf: entry.reverseOf || null,
    createdAt: new Date().toISOString(),
  };
  store.entries.push(e);
  return { ok: true, errors: [], entry: e };
}

export function reverseEntry(store, id, reversalDate = new Date().toISOString().slice(0, 10)) {
  const src = store.entries.find((e) => e.id === id);
  if (!src) return { ok: false, errors: ["Écriture introuvable."] };
  if (src.reversed) return { ok: false, errors: [`Écriture #${id} déjà contrepassée : opération refusée.`] };
  if (isDateInClosedPeriod(src.date, (Array.isArray(store.settings?.closedPeriods) ? store.settings.closedPeriods : []))) return { ok: false, errors: ["Période comptable clôturée : cette écriture ne peut pas être contrepassée."] };
  const rev = {
    date: reversalDate,
    journal: src.journal,
    reference: "Contrepassation #" + src.id,
    reverseOf: src.id,
    lines: src.lines.map((l) => ({ account: l.account, label: l.label, third: l.third, debit: l.credit, credit: l.debit })),
  };
  const res = postEntry(store, rev);
  if (res.ok) src.reversed = true;
  return res;
}

export function entriesInRange(store, start, end) {
  return store.entries.filter((e) => (!start || e.date >= start) && (!end || e.date <= end));
}

export function trialBalance(store, start, end) {
  const rows = {};
  for (const e of entriesInRange(store, start, end)) {
    for (const l of e.lines) {
      if (!rows[l.account]) rows[l.account] = { code: l.account, label: accountLabel(store, l.account), debit: 0, credit: 0 };
      rows[l.account].debit += Number(l.debit) || 0;
      rows[l.account].credit += Number(l.credit) || 0;
    }
  }
  const list = Object.values(rows).sort((a, b) => a.code.localeCompare(b.code));
  let totD = 0, totC = 0, totSD = 0, totSC = 0;
  for (const r of list) {
    r.debit = round2(r.debit); r.credit = round2(r.credit);
    const solde = round2(r.debit - r.credit);
    r.soldeDebit = solde > 0 ? solde : 0;
    r.soldeCredit = solde < 0 ? -solde : 0;
    totD += r.debit; totC += r.credit; totSD += r.soldeDebit; totSC += r.soldeCredit;
  }
  return { rows: list, totals: { debit: round2(totD), credit: round2(totC), soldeDebit: round2(totSD), soldeCredit: round2(totSC) } };
}

export function ledger(store, accountCode, start, end) {
  const rows = [];
  let totD = 0, totC = 0;
  for (const e of entriesInRange(store, start, end)) {
    for (const l of e.lines) {
      if (String(l.account) !== String(accountCode)) continue;
      rows.push({ entryId: e.id, date: e.date, journal: e.journal, reference: e.reference, label: l.label || e.reference || "", third: l.third || "", debit: Number(l.debit) || 0, credit: Number(l.credit) || 0 });
      totD += Number(l.debit) || 0;
      totC += Number(l.credit) || 0;
    }
  }
  return { rows, totals: { debit: round2(totD), credit: round2(totC), solde: round2(totD - totC) } };
}

export function incomeStatement(store, start, end) {
  const tb = trialBalance(store, start, end);
  const charges = [], produits = [];
  let totCharges = 0, totProduits = 0;
  for (const r of tb.rows) {
    const t = accountType(store, r.code);
    const solde = round2(r.debit - r.credit);
    if (t === "expense" && solde !== 0) { charges.push({ ...r, solde }); totCharges += solde; }
    if (t === "income" && solde !== 0) { produits.push({ ...r, solde: -solde }); totProduits += -solde; }
  }
  return { charges, produits, totCharges: round2(totCharges), totProduits: round2(totProduits), resultat: round2(totProduits - totCharges) };
}


function syscohadaAccountAmount(rows, prefixes, normalSide) {
  const matches = rows.filter(row => prefixes.some(prefix => String(row.code).startsWith(prefix)));
  return round2(matches.reduce((sum, row) => sum + (normalSide === "income"
    ? Number(row.credit || 0) - Number(row.debit || 0)
    : Number(row.debit || 0) - Number(row.credit || 0)), 0));
}

export function syscohadaSIG(store, start, end) {
  if (String(store.settings?.plan || "").toLowerCase() !== "syscohada") return { supported: false, rows: [], resultatNet: 0, reconciliationDifference: 0 };
  const rows = trialBalance(store, start, end).rows;
  const income = prefixes => syscohadaAccountAmount(rows, prefixes, "income");
  const expense = prefixes => syscohadaAccountAmount(rows, prefixes, "expense");
  const ventesMarchandises = income(["701"]);
  const achatsMarchandises = expense(["601"]);
  const variationMarchandises = expense(["6031"]);
  const margeCommerciale = round2(ventesMarchandises - achatsMarchandises - variationMarchandises);
  const chiffreAffaires = income(["70"]);
  const ventesProduitsEtServices = income(["702","703","704","705","706","707"]);
  const productionStockee = income(["73"]), productionImmobilisee = income(["72"]);
  const subventionsExploitation = income(["71"]), autresProduits = income(["75"]);
  const transfertsChargesExploitation = income(["781"]);
  const achatsMatieres = expense(["602"]), variationMatieres = expense(["6032"]);
  const autresAchats = expense(["604","605","608"]), variationApprovisionnements = expense(["6033"]);
  const transports = expense(["61"]), servicesExterieurs = expense(["62","63"]);
  const impotsTaxes = expense(["64"]), autresCharges = expense(["65"]);
  const valeurAjoutee = round2(margeCommerciale + ventesProduitsEtServices + productionStockee + productionImmobilisee +
    subventionsExploitation + autresProduits + transfertsChargesExploitation - achatsMatieres - variationMatieres -
    autresAchats - variationApprovisionnements - transports - servicesExterieurs - impotsTaxes - autresCharges);
  const chargesPersonnel = expense(["66"]), ebe = round2(valeurAjoutee - chargesPersonnel);
  const reprisesExploitation = income(["791","798","799"]), dotationsExploitation = expense(["681","691"]);
  const resultatExploitation = round2(ebe + reprisesExploitation - dotationsExploitation);
  const revenusFinanciers = income(["77","797","787"]), chargesFinancieres = expense(["67","697"]);
  const resultatFinancier = round2(revenusFinanciers - chargesFinancieres);
  const resultatActivitesOrdinaires = round2(resultatExploitation + resultatFinancier);
  const produitsHAO = income(["82","84","86","88"]), chargesHAO = expense(["81","83","85"]);
  const resultatHAO = round2(produitsHAO - chargesHAO);
  const participationTravailleurs = expense(["87"]), impotResultat = expense(["89"]);
  const resultatNet = round2(resultatActivitesOrdinaires + resultatHAO - participationTravailleurs - impotResultat);
  const accountResult = incomeStatement(store, start, end).resultat;
  const values = [["Marge commerciale",margeCommerciale],["Chiffre d’affaires",chiffreAffaires],["Valeur ajoutée",valeurAjoutee],
    ["Excédent brut d’exploitation (EBE)",ebe],["Résultat d’exploitation",resultatExploitation],["Résultat financier",resultatFinancier],
    ["Résultat des activités ordinaires",resultatActivitesOrdinaires],["Résultat hors activités ordinaires (HAO)",resultatHAO],["Résultat net",resultatNet]];
  return { supported:true, rows:values.map(([label,value])=>({label,value:round2(value),ratioCA:chiffreAffaires?round2(value/chiffreAffaires*100):null})),
    resultatNet,resultatCompte:accountResult,reconciliationDifference:round2(resultatNet-accountResult) };
}

export function balanceSheet(store, start, end) {
  const tb = trialBalance(store, start, end);
  const groups = {
    actif: { immobilisations: [], stocks: [], creances: [], tresorerie: [] },
    passif: { capitaux: [], dettes: [], tresorerie: [] },
  };
  let totActif = 0, totPassif = 0;
  for (const r of tb.rows) {
    const t = accountType(store, r.code);
    const solde = round2(r.debit - r.credit);
    if (solde === 0) continue;
    const c = String(r.code);
    if (t === "asset") {
      let g;
      if (c.startsWith("2")) g = "immobilisations";
      else if (c.startsWith("3")) g = "stocks";
      else if (c.startsWith("5")) g = "tresorerie";
      else g = "creances";
      groups.actif[g].push({ ...r, solde });
      totActif += solde;
    } else if (t === "liability") {
      const g = c.startsWith("5") ? "tresorerie" : "dettes";
      groups.passif[g].push({ ...r, solde: -solde });
      totPassif += -solde;
    } else if (t === "equity") {
      groups.passif.capitaux.push({ ...r, solde: -solde });
      totPassif += -solde;
    }
  }
  const is = incomeStatement(store, start, end);
  groups.passif.capitaux.push({ code: "—", label: "Résultat de l'exercice", solde: is.resultat });
  totPassif += is.resultat;
  return { ...groups, totActif: round2(totActif), totPassif: round2(totPassif), ecart: round2(totActif - totPassif), resultat: is.resultat };
}

export function checkAnomalies(store) {
  const warnings = [];
  const seen = new Map();
  for (const e of store.entries) {
    const t = entryTotals(e);
    if (Math.abs(t.debit - t.credit) > 0.001) warnings.push({ entryId: e.id, type: "desequilibre", message: `Écriture #${e.id} non équilibrée (${t.debit} / ${t.credit}).` });
    for (const l of e.lines) {
      if (!accountType(store, l.account)) warnings.push({ entryId: e.id, type: "compte_inconnu", message: `Écriture #${e.id} : compte « ${l.account} » absent du plan.` });
    }
    const key = e.date + "|" + e.journal + "|" + t.debit + "|" + t.credit + "|" + e.lines.map((l) => l.account + (l.debit || l.credit)).join(",");
    if (seen.has(key)) warnings.push({ entryId: e.id, type: "doublon", message: `Écriture #${e.id} identique à l'écriture #${seen.get(key)} (possible doublon).` });
    else seen.set(key, e.id);
  }
  return warnings;
}

export function cashBalance(store, start, end) {
  let total = 0;
  for (const e of entriesInRange(store, start, end)) {
    for (const l of e.lines) {
      const t = accountType(store, l.account);
      if (t === "asset" && String(l.account).startsWith("5")) total += (Number(l.debit) || 0) - (Number(l.credit) || 0);
    }
  }
  return round2(total);
}

export function toCSV(rows) {
  if (!rows.length) return "";
  const esc = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
  const head = Object.keys(rows[0]);
  return [head.join(";"), ...rows.map((r) => head.map((k) => esc(r[k])).join(";"))].join("\n");
}
