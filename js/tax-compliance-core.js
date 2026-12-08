// MIZANE — Conformité fiscale Maroc 2026, calculs traçables et paramétrables.
const round2 = value => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const amount = value => Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : NaN;
const validDate = value => {
  const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};

export const MOROCCO_TAX_VERSION = "2026.1";
export const MOROCCO_IR_BRACKETS = [
  { from: 0, to: 40000, rate: 0 },
  { from: 40000, to: 60000, rate: 10 },
  { from: 60000, to: 80000, rate: 20 },
  { from: 80000, to: 100000, rate: 30 },
  { from: 100000, to: 180000, rate: 34 },
  { from: 180000, to: Infinity, rate: 37 },
];
export const MOROCCO_WITHHOLDING_RULES = [
  { code: "MA_WHT_SERVICE_COMPANY_5", label: "Honoraires, commissions et loyers — personne morale éligible", rate: 5, taxType: "IS", legalReference: "CGI 2026, art. 19-IV-A, 15 bis et 15 ter", requiresEligibility: true },
  { code: "MA_WHT_NONRESIDENT_10", label: "Produits bruts versés à un non-résident", rate: 10, taxType: "IS_IR", legalReference: "CGI 2026, art. 19-IV-B et 73-II-B-1°", requiresTreatyReview: true },
  { code: "MA_WHT_DIVIDENDS_EXEMPT", label: "Dividendes versés à une société marocaine soumise à l'IS — exonération sous attestation", rate: 0, taxType: "IS", legalReference: "CGI 2026, art. 6-I-C-1°", requiresEligibility: true },
  { code: "MA_WHT_DIVIDENDS_2025", label: "Dividendes et produits de participation — 2025", rate: 12.5, taxType: "IS_IR", validFrom: "2025-01-01", validTo: "2025-12-31", legalReference: "CGI, art. 247-XXXVII-C", requiresEligibility: true },
  { code: "MA_WHT_DIVIDENDS_2026", label: "Dividendes et produits de participation — 2026", rate: 11.25, taxType: "IS_IR", validFrom: "2026-01-01", validTo: "2026-12-31", legalReference: "CGI 2026, art. 247-XXXVII-C", requiresEligibility: true },
  { code: "MA_WHT_DIVIDENDS_2027", label: "Dividendes et produits de participation — à compter de 2027", rate: 10, taxType: "IS_IR", validFrom: "2027-01-01", validTo: null, legalReference: "CGI 2026, art. 247-XXXVII-C", requiresEligibility: true },
  { code: "MA_WHT_FIXED_INCOME_20", label: "Produits de placements à revenu fixe / Sukuk", rate: 20, taxType: "IS", legalReference: "CGI 2026, art. 19-IV-C", requiresEligibility: true },
  { code: "MA_WHT_OCCASIONAL_30", label: "Rémunérations occasionnelles hors personnel salarié — cas visés", rate: 30, taxType: "IR", legalReference: "CGI 2026, art. 58-II-C et 73-II-G", requiresEligibility: true },
];

export function calculateMoroccoIS({
  accountingResult, additions = 0, deductions = 0, rateCategory = "standard",
  cmGeneralBase = 0, cmReducedBase = 0, cmRate = 0.25, cmExempt = false,
  priorYearCredits = 0, withholdingCredits = 0, advancePayments = 0,
} = {}) {
  const inputs = { accountingResult, additions, deductions, cmGeneralBase, cmReducedBase, cmRate, priorYearCredits, withholdingCredits, advancePayments };
  const errors = Object.entries(inputs).filter(([key, value]) => !Number.isFinite(Number(value)) || (key !== "accountingResult" && Number(value) < 0)).map(([key]) => key + " : montant invalide.");
  if (!["standard", "high_profit", "financial"].includes(rateCategory)) errors.push("Catégorie de taux IS invalide.");
  if (Number(cmRate) !== 0.25) errors.push("Le taux général de cotisation minimale est fixé à 0,25 % ; 0,15 % est réservé aux opérations éligibles.");
  if (errors.length) return { ok: false, errors };
  const fiscalProfit = round2(Number(accountingResult) + Number(additions) - Number(deductions));
  const taxableProfit = Math.max(0, fiscalProfit);
  const rate = rateCategory === "financial" ? 40 : rateCategory === "high_profit" ? 35 : 20;
  const calculatedIS = round2(taxableProfit * rate / 100);
  const cmBase = round2(Number(cmGeneralBase) + Number(cmReducedBase));
  const cm = cmExempt ? 0 : Math.max(3000, round2(Number(cmGeneralBase) * Number(cmRate) / 100 + Number(cmReducedBase) * 0.15 / 100));
  const grossDue = Math.max(calculatedIS, cm);
  const credits = round2(Number(priorYearCredits) + Number(withholdingCredits) + Number(advancePayments));
  const netDue = Math.max(0, round2(grossDue - credits));
  const warnings = [];
  if (rateCategory === "standard" && taxableProfit >= 100000000) warnings.push("Bénéfice fiscal atteignant 100 millions MAD : vérifier le taux de 35 % et les exclusions légales.");
  if (rateCategory === "standard" && taxableProfit < 100000000) warnings.push("Le taux de 20 % sous le seuil de 100 millions MAD est soumis à la condition de bénéfice inférieur à ce seuil pendant trois exercices consécutifs ; vérifier l'historique.");
  if (rateCategory === "high_profit" && taxableProfit < 100000000) warnings.push("Le taux de 35 % doit être vérifié au regard de la règle des trois exercices consécutifs et des exceptions de l'article 19-I-B.");
  if (rateCategory === "financial") warnings.push("Le taux de 40 % est réservé aux catégories d'établissements expressément visées à l'article 19-I-C.");
  if (cmReducedBase > 0) warnings.push("Le taux CM de 0,15 % ne concerne que les ventes éligibles de produits légalement énumérés.");
  if (cmExempt) warnings.push("Exonération de cotisation minimale sélectionnée : vérifier la période de 36 mois, la date de début d'exploitation et les exceptions.");
  return {
    ok: true, countryCode: "MA", rulesVersion: MOROCCO_TAX_VERSION, currency: "MAD",
    accountingResult: round2(accountingResult), additions: round2(additions), deductions: round2(deductions),
    fiscalProfit, taxableProfit, rate, calculatedIS, cmBase, minimumContribution: cm,
    grossTaxDue: grossDue, credits, netDue, warnings,
    legalReference: "CGI 2026, articles 9, 19, 20, 144, 169 et 170",
    disclaimer: "Simulation de liquidation : les retraitements fiscaux, exclusions, crédits, déficits reportables et conditions particulières doivent être validés avant déclaration.",
  };
}

export function calculateMoroccoIR({ annualNetTaxableIncome, dependents = 0 } = {}) {
  const income = amount(annualNetTaxableIncome);
  const count = Number(dependents);
  if (!Number.isFinite(income) || !Number.isInteger(count) || count < 0 || count > 100) return { ok: false, errors: ["Revenu annuel imposable ou nombre de personnes à charge invalide."] };
  let tax = 0;
  const breakdown = [];
  for (const bracket of MOROCCO_IR_BRACKETS) {
    const taxable = Math.max(0, Math.min(income, bracket.to) - bracket.from);
    const due = round2(taxable * bracket.rate / 100);
    if (taxable > 0) breakdown.push({ from: bracket.from, to: bracket.to, rate: bracket.rate, taxableBase: round2(taxable), tax: due });
    tax = round2(tax + due);
  }
  const familyReduction = Math.min(3600, count * 600);
  const annualTax = Math.max(0, round2(tax - familyReduction));
  return {
    ok: true, currency: "MAD", annualNetTaxableIncome: round2(income),
    grossAnnualTax: tax, dependents: count, familyReduction,
    annualTax, monthlyEquivalent: round2(annualTax / 12), effectiveRate: income ? round2(annualTax / income * 100) : 0,
    breakdown, legalReference: "CGI 2026, articles 59, 73-I et 74",
    disclaimer: "Le calcul porte sur le revenu net imposable annuel déjà déterminé après exonérations et déductions légales. Il ne remplace pas le calcul de la paie, des cotisations sociales ou des avantages en nature.",
  };
}


export function calculateMoroccoIRProfessional({
  fiscalProfit, additions = 0, deductions = 0, dependents = 0,
  minimumContributionBase = 0, cmRate = 0.25, cmExempt = false,
  credits = 0,
} = {}) {
  const values = { fiscalProfit, additions, deductions, minimumContributionBase, credits };
  const errors = Object.entries(values).filter(([key, value]) => !Number.isFinite(Number(value)) || (key !== "fiscalProfit" && Number(value) < 0)).map(([key]) => key + " : montant invalide.");
  if (![0.25, 0.15, 4].includes(Number(cmRate))) errors.push("Taux de cotisation minimale IR non autorisé.");
  if (errors.length) return { ok: false, errors };
  const profit = round2(Number(fiscalProfit) + Number(additions) - Number(deductions));
  const taxableProfit = Math.max(0, profit);
  const ir = calculateMoroccoIR({ annualNetTaxableIncome: taxableProfit, dependents });
  if (!ir.ok) return ir;
  const minimumContribution = cmExempt ? 0 : Math.max(1500, round2(Number(minimumContributionBase) * Number(cmRate) / 100));
  const grossDue = Math.max(ir.annualTax, minimumContribution);
  const netDue = Math.max(0, round2(grossDue - Number(credits)));
  const warnings = [];
  if (cmRate === 0.15) warnings.push("Le taux de 0,15 % est réservé aux ventes commerciales des produits légalement énumérés.");
  if (cmRate === 4) warnings.push("Le taux de 4 % ne concerne que les professions expressément visées aux articles 89-I-12° et 91-VI-1° du CGI.");
  if (cmExempt) warnings.push("L'exonération de cotisation minimale IR est limitée aux trois premiers exercices de l'activité professionnelle ou agricole, sous conditions.");
  return {
    ok: true, currency: "MAD", fiscalProfit: profit, taxableProfit,
    annualIR: ir.annualTax, grossAnnualIR: ir.grossAnnualTax,
    minimumContribution, grossDue, credits: round2(credits), netDue,
    cmRate: Number(cmRate), warnings,
    legalReference: "CGI 2026, articles 73, 74 et 144",
    disclaimer: "Simulation IR professionnel et cotisation minimale : vérifier le régime RNR/RNS, la nature de l'activité, les exonérations et les éléments de base avant déclaration.",
  };
}

export function calculateMoroccoWithholding({ ruleCode, baseAmount, customRate, customLegalReference, date, payerEligible = false, treatyRate, applyTreaty = false } = {}) {
  const base = amount(baseAmount);
  if (!Number.isFinite(base) || !validDate(date)) return { ok: false, errors: ["Base ou date de mise à disposition invalide."] };
  const rule = MOROCCO_WITHHOLDING_RULES.find(item => item.code === ruleCode);
  let rate = rule?.rate;
  if (ruleCode === "CUSTOM") {
    rate = Number(customRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100 || !String(customLegalReference || "").trim()) return { ok: false, errors: ["Un taux personnalisé valide et sa référence juridique sont obligatoires."] };
  } else if (!rule) return { ok: false, errors: ["Catégorie de retenue inconnue."] };
  if (rule?.code === "MA_WHT_SERVICE_COMPANY_5" && !payerEligible) return { ok: false, errors: ["Le taux de 5 % exige un payeur et un bénéficiaire répondant aux conditions de l'article 19-IV-A."] };
  if (rule?.validFrom && date < rule.validFrom || rule?.validTo && date > rule.validTo) return { ok: false, errors: ["Cette version du taux de retenue sur dividendes n'est pas applicable à la date choisie."] };
  const warnings = [];
  if (rule?.requiresTreatyReview) warnings.push("Vérifier la convention fiscale applicable, le bénéficiaire effectif et les justificatifs avant d'appliquer un taux conventionnel.");
  if (rule?.requiresEligibility) warnings.push("Vérifier le statut fiscal du bénéficiaire, la nature exacte du revenu et les conditions légales.");
  if (rule?.code === "MA_WHT_SERVICE_COMPANY_5") warnings.push("Vérifier le seuil transitoire de chiffre d'affaires du payeur : 500 M MAD à compter du 1er juillet 2026, 350 M en 2027, puis 200 M en 2028 (CGI, art. 247-XXXVI).");
  if (applyTreaty) {
    const treaty = treatyRate === "" || treatyRate == null ? NaN : Number(treatyRate);
    if (!Number.isFinite(treaty) || treaty < 0 || treaty > rate) return { ok: false, errors: ["Taux conventionnel invalide : justificatif et taux autorisé requis."] };
    rate = treaty;
    warnings.push("Taux conventionnel appliqué sur saisie expresse : conserver le certificat de résidence et les justificatifs.");
  }
  const taxAmount = round2(base * rate / 100);
  return { ok: true, currency: "MAD", ruleCode: rule?.code || "CUSTOM", label: rule?.label || "Taux personnalisé", rate, baseAmount: round2(base), taxAmount, netPayment: round2(base - taxAmount), date, legalReference: rule?.legalReference || String(customLegalReference), warnings };
}

export function buildMoroccoTaxCalendar({
  fiscalStart, fiscalEnd, year, vatRegime = "unconfirmed", includeIsAdvances = true,
  includePayrollAnnual = true, withholdingMonths = [], includeVat = true,
} = {}) {
  const errors = [];
  const validYear = Number(year);
  if (!validDate(fiscalEnd)) errors.push("Date de clôture d'exercice invalide.");
  if (fiscalStart && !validDate(fiscalStart)) errors.push("Date de début d'exercice invalide.");
  if (!Number.isInteger(validYear) || validYear < 2000 || validYear > 2200) errors.push("Année fiscale invalide.");
  if (!["monthly", "quarterly", "none", "unconfirmed"].includes(vatRegime)) errors.push("Périodicité TVA invalide.");
  if (errors.length) return { ok: false, errors, items: [] };

  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const date = (y, m, d) => y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  const endOfMonth = (y, m) => date(y, m, lastDay(y, m));
  const addMonthEnd = (value, count) => {
    const d = new Date(value + "T00:00:00Z");
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + count);
    return endOfMonth(d.getUTCFullYear(), d.getUTCMonth() + 1);
  };
  const items = [];
  if (includeVat && vatRegime === "monthly") {
    for (let month = 1; month <= 12; month++) {
      const period = date(validYear, month, 1).slice(0, 7);
      items.push({
        id: "VAT_MA_" + period, taxType: "TVA", title: "Déclaration et paiement TVA — régime mensuel",
        period, dueDate: addMonthEnd(period + "-01", 1), legalReference: "CGI 2026, articles 108 et 110",
        confidence: "statutory_online", channel: "SIMPL-TVA",
        requiredDocuments: ["Journal des ventes de la période", "Journal des achats et relevé des déductions", "Relevé des retenues à la source TVA, si applicable", "Factures et avoirs justificatifs"],
      });
    }
  } else if (includeVat && vatRegime === "quarterly") {
    for (let quarter = 1; quarter <= 4; quarter++) {
      const month = quarter * 3;
      const period = validYear + "-T" + quarter;
      items.push({
        id: "VAT_MA_" + period, taxType: "TVA", title: "Déclaration et paiement TVA — régime trimestriel",
        period, dueDate: addMonthEnd(date(validYear, month, 1), 1), legalReference: "CGI 2026, articles 108 et 111",
        confidence: "statutory_online", channel: "SIMPL-TVA",
        requiredDocuments: ["Journal des ventes du trimestre", "Journal des achats et relevé des déductions", "Relevé des retenues à la source TVA, si applicable", "Factures et avoirs justificatifs"],
      });
    }
  }
  const fiscalStartDate = fiscalStart || (Number(fiscalEnd.slice(0, 4)) + "-01-01");
  if (includeIsAdvances) {
    for (const month of [3, 6, 9, 12]) {
      const d = new Date(fiscalStartDate + "T00:00:00Z");
      d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + month - 1);
      const dueDate = endOfMonth(d.getUTCFullYear(), d.getUTCMonth() + 1);
      items.push({
        id: "IS_ADVANCE_" + dueDate, taxType: "IS", title: "Acompte provisionnel IS — échéance à contrôler",
        period: dueDate.slice(0, 4) + "-M" + String(month).padStart(2, "0"), dueDate,
        legalReference: "CGI 2026, article 170", confidence: "statutory_review",
        requiredDocuments: ["Dernière déclaration IS validée", "Calcul de l'impôt de référence", "Historique des acomptes versés", "Crédits et retenues imputables"],
      });
    }
  }
  const close = new Date(fiscalEnd + "T00:00:00Z");
  close.setUTCDate(1); close.setUTCMonth(close.getUTCMonth() + 3);
  const isDue = date(close.getUTCFullYear(), close.getUTCMonth() + 1,
    Math.min(Number(fiscalEnd.slice(8, 10)), lastDay(close.getUTCFullYear(), close.getUTCMonth() + 1)));
  items.push({
    id: "IS_ANNUAL_" + fiscalEnd.slice(0, 4), taxType: "IS", title: "Déclaration annuelle du résultat fiscal (IS)",
    period: fiscalStartDate + " → " + fiscalEnd, dueDate: isDue,
    legalReference: "CGI 2026, article 20-I", confidence: "statutory_review",
    requiredDocuments: ["États de synthèse définitifs", "Tableau de passage du résultat comptable au résultat fiscal", "Détail des réintégrations et déductions", "Justificatifs des acomptes et retenues imputables"],
  });
  if (includePayrollAnnual) {
    const payrollDue = date(validYear, 2, lastDay(validYear, 2));
    items.push({
      id: "PAYROLL_ANNUAL_" + validYear, taxType: "IR", title: "État annuel des traitements et salaires",
      period: String(validYear - 1), dueDate: payrollDue, legalReference: "CGI 2026, article 79-I",
      confidence: "statutory_review", channel: "SIMPL",
      requiredDocuments: ["État nominatif des salariés", "Récapitulatif annuel des rémunérations", "Retenues IR opérées et versées", "Justificatifs des avantages et exonérations"],
    });
  }
  for (const month of withholdingMonths) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month))) continue;
    const dueDate = addMonthEnd(String(month) + "-01", 1);
    items.push({
      id: "WHT_" + month, taxType: "WITHHOLDING",
      title: "Déclaration / versement des retenues à la source — qualifier la catégorie",
      period: month, dueDate, legalReference: "CGI 2026, articles 156 et 174",
      confidence: "review_required",
      requiredDocuments: ["État des paiements et bénéficiaires", "Calcul par catégorie de retenue", "Attestations fiscales et certificats de résidence, si requis", "Preuve du versement"],
    });
  }
  return {
    ok: true,
    items: items.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id)),
    disclaimer: "Calendrier marocain de préparation. Si la périodicité TVA est « à déterminer », aucune échéance TVA n’est générée. Les échéances en ligne TVA suivent la fin du mois légalement applicable ; vérifier les avis DGI, reports officiels, jours non ouvrables, régime réel et exercice de l'entreprise avant validation. Les retenues à la source sont proposées uniquement pour les mois où des opérations ont été enregistrées.",
  };
}


export const INTERNATIONAL_TAX_CALENDAR_VERSION = "2026.12.2";
export const INTERNATIONAL_TAX_CALENDAR_RULES = Object.freeze({
  GH: Object.freeze([
    { id:"GH_PAYE_MONTHLY", taxType:"PAYE", title:"Déclaration et paiement mensuels PAYE", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"GRA — PAYE, déclaration mensuelle au plus tard le 15 du mois suivant", sourceUrl:"https://gra.gov.gh/domestic-tax/tax-types/paye/", requiredDocuments:["État nominatif des salariés","Récapitulatif des rémunérations imposables","Calcul PAYE et déductions autorisées","Preuve de versement"] },
    { id:"GH_WHT_MONTHLY", taxType:"WITHHOLDING", title:"Versement des retenues à la source", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"GRA — Tax Calendar, paiement PAYE et Withholding Taxes le 15", sourceUrl:"https://gra.gov.gh/online-tools/tax-calendar/", requiredDocuments:["État des paiements et bénéficiaires","Calcul des retenues par catégorie","Certificats et justificatifs applicables","Preuve de versement"] },
    { id:"GH_VAT_MONTHLY", taxType:"VAT", title:"Déclaration et paiement VAT / NHIL / GETFund", frequency:"monthly", dueRule:"last_working_day_following_month", legalReference:"GRA — VAT Withholding / VAT returns : dernier jour ouvrable du mois suivant", sourceUrl:"https://gra.gov.gh/domestic-tax/tax-types/vat-withholding/", requiredDocuments:["Journal des ventes","Journal des achats et taxes déductibles","Crédits de taxe reportés","Factures et notes de crédit"] },
    { id:"GH_CIT_INSTALMENT", taxType:"CIT", title:"Acompte trimestriel d'impôt sur les sociétés", frequency:"quarterly", dueRule:"quarter_end", legalReference:"GRA — Corporate Income Tax : quatre acomptes au dernier jour de chaque trimestre", sourceUrl:"https://gra.gov.gh/domestic-tax/tax-types/corporate-income-tax/", requiredDocuments:["Estimation fiscale de l'exercice","Calcul du bénéfice imposable","Historique des acomptes et crédits"] },
    { id:"GH_CIT_ANNUAL", taxType:"CIT", title:"Déclaration annuelle d'impôt sur les sociétés", frequency:"annual", dueRule:"four_months_after_fiscal_end", legalReference:"GRA — Domestic Tax FAQ : déclaration au plus tard quatre mois après la fin de l'exercice", sourceUrl:"https://gra.gov.gh/income-tax-faq/", requiredDocuments:["États financiers définitifs","Déclaration annuelle de revenus","Calcul du revenu imposable","Certificats de retenues et acomptes versés"] },
  ]),

  GM: Object.freeze([
    { id:"GM_CIT_ANNUAL", periodYearOffset:-1, taxType:"CIT", title:"Déclaration annuelle d'impôt sur les sociétés", frequency:"annual", dueRule:"fixed_month_day", dueMonth:3, dueDay:31, scopeNote:"Déclaration relative à l’exercice précédent ; vérifier la date de clôture et toute dérogation.", legalReference:"GRA — Domestic Taxes Department : CIT annuel au 31 mars", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["États financiers annuels","Déclaration annuelle CIT","Calcul du bénéfice imposable"] },
    { id:"GM_PIT_ANNUAL", periodYearOffset:-1, taxType:"PIT", title:"Déclaration annuelle d'impôt sur le revenu", frequency:"annual", dueRule:"fixed_month_day", dueMonth:3, dueDay:31, scopeNote:"Déclaration relative à l’exercice précédent ; vérifier la situation du contribuable.", legalReference:"GRA — Domestic Taxes Department : PIT annuel au 31 mars", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["Revenus annuels","Déductions et justificatifs","Déclaration annuelle PIT"] },
    { id:"GM_PAYE_MONTHLY", taxType:"PAYE", title:"Déclaration mensuelle PAYE", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"GRA — Domestic Taxes Department : PAYE, 15 jours après la fin du mois", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["État nominatif des salariés","Récapitulatif des rémunérations","Calcul PAYE","Preuve de versement"] },
    { id:"GM_VAT_MONTHLY", taxType:"VAT", title:"Déclaration mensuelle VAT", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"GRA — Domestic Taxes Department : VAT, 15 jours après la fin du mois", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["Journal des ventes","Journal des achats","Calcul VAT","Factures et notes de crédit"] },
    { id:"GM_FBT_MONTHLY", taxType:"FBT", title:"Déclaration mensuelle Fringe Benefit Tax", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"GRA — Domestic Taxes Department : FBT, 15 jours après la fin du mois", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["Registre des avantages en nature","Évaluation des avantages","Calcul FBT"] },
    { id:"GM_WHT_MONTHLY", taxType:"WITHHOLDING", title:"Déclaration mensuelle des retenues à la source", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"GRA — Domestic Taxes Department : Withholding Tax, 15 jours après la fin du mois", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["État des paiements et bénéficiaires","Calcul des retenues par catégorie","Certificats de retenue","Preuve de versement"] },
    { id:"GM_QUARTERLY_TAX", taxType:"QUARTERLY", title:"Déclaration fiscale trimestrielle — obligations concernées", frequency:"quarterly", dueRule:"day_15_after_quarter_end", legalReference:"GRA — Domestic Taxes Department : Quarterly Tax Declaration Form, 15 jours après la fin du trimestre", sourceUrl:"https://www.gra.gm/dtd", requiredDocuments:["État des revenus du trimestre","Calcul de l'impôt dû","Justificatifs des acomptes"] },
  ]),
  LR: Object.freeze([
    { id:"LR_WHT_MONTHLY", taxType:"WITHHOLDING", title:"Reversement mensuel des retenues — salaires et paiements visés", frequency:"monthly", dueRule:"day_10_following_month", legalReference:"LRA — Tax Education : retenues visées au 10 du mois suivant", sourceUrl:"https://www.lra.gov.lr/domestic-tax/tax-education/", requiredDocuments:["État des paiements et bénéficiaires","Calcul des retenues par nature","TIN et attestations applicables","Preuve de reversement"] },
    { id:"LR_GST_MONTHLY", taxType:"GST", title:"Déclaration et paiement mensuels Goods and Services Tax", frequency:"monthly", dueRule:"day_21_following_month", legalReference:"LRA — Tax Education : GST au 21e jour après la fin du mois", sourceUrl:"https://www.lra.gov.lr/domestic-tax/tax-education/", requiredDocuments:["Journal des ventes","Journal des achats","Calcul GST","Factures et pièces justificatives"] },
    { id:"LR_EXCISE_MONTHLY", taxType:"EXCISE", title:"Déclaration et paiement mensuels des droits d'accise", frequency:"monthly", dueRule:"day_21_following_month", legalReference:"LRA — Tax Education : Excise Tax au 21e jour après la fin du mois", sourceUrl:"https://www.lra.gov.lr/domestic-tax/tax-education/", requiredDocuments:["Registre des produits soumis à accise","Volumes et valeurs","Calcul des droits","Preuve de paiement"] },
    { id:"LR_CIT_ANNUAL", periodYearOffset:-1, taxType:"CIT", title:"Déclaration annuelle Corporate Income Tax", frequency:"annual", dueRule:"fixed_month_day", dueMonth:3, dueDay:31, scopeNote:"La page LRA consultée est ancienne ; confirmer l’année d’imposition et le délai applicable dans les avis 2026.", legalReference:"LRA — Business Tax Kinds : CIT annuel au 31 mars", sourceUrl:"https://revenue.lra.gov.lr/domestic-tax-profile/businesstaxkinds/", requiredDocuments:["États financiers annuels","Déclaration CIT","Calcul du revenu imposable","Acomptes et crédits"] },
    { id:"LR_PIT_ANNUAL", periodYearOffset:-1, taxType:"PIT", title:"Déclaration annuelle Personal Income Tax", frequency:"annual", dueRule:"fixed_month_day", dueMonth:3, dueDay:31, scopeNote:"La page LRA consultée est ancienne ; confirmer l’année d’imposition et le délai applicable dans les avis 2026.", legalReference:"LRA — Business Tax Kinds : PIT annuel au 31 mars", sourceUrl:"https://revenue.lra.gov.lr/domestic-tax-profile/businesstaxkinds/", requiredDocuments:["Revenus annuels","Déductions et justificatifs","Déclaration PIT"] },
  ]),
  NG: Object.freeze([
    { id:"NG_VAT_MONTHLY", taxType:"VAT", title:"Déclaration mensuelle de TVA", frequency:"monthly", dueRule:"day_21_following_month", legalReference:"Nigeria Tax Administration Act 2025, section 21(1)", sourceUrl:"https://www.nrs.gov.ng/uploads/NIGERIA_TAX_ADMINISTRATION_ACT_2025_8c945071a7.pdf", scopeNote:"Exemption des petites entreprises selon la section 21(4)-(9), sauf option écrite ou activité exclue.", requiredDocuments:["Registre des ventes taxables","TVA collectée et taxe déductible","Factures fiscales","Preuve de paiement"] },
    { id:"NG_WHT_REMITTANCE_MONTHLY", taxType:"WITHHOLDING", title:"Reversement mensuel des retenues à la source", frequency:"monthly", dueRule:"day_21_following_month", legalReference:"Nigeria Tax Administration Act 2025, section 107(1)", sourceUrl:"https://www.nrs.gov.ng/uploads/NIGERIA_TAX_ADMINISTRATION_ACT_2025_8c945071a7.pdf", requiredDocuments:["État des retenues opérées","Identité/TIN des bénéficiaires","Certificats de retenue","Preuve de reversement"] },
  ]),
  SN: Object.freeze([
    { id:"SN_VAT_MONTHLY", taxType:"VAT", title:"Déclaration et paiement mensuels de TVA", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"DGID Sénégal — Échéances fiscales : TVA au 15 du mois", sourceUrl:"https://www.dgid.sn/", requiredDocuments:["Journal des ventes","Journal des achats et TVA déductible","Factures et avoirs","Preuve de paiement"] },
    { id:"SN_WHT_MONTHLY", taxType:"WITHHOLDING", title:"Déclaration mensuelle VRS/BRS et retenues sur loyers", frequency:"monthly", dueRule:"day_15_following_month", legalReference:"DGID Sénégal — Échéances fiscales : VRS, BRS et retenues sur loyers au 15 du mois", sourceUrl:"https://www.dgid.sn/", requiredDocuments:["État des paiements et bénéficiaires","Calcul des retenues","Attestations et certificats","Preuve de reversement"] },
    { id:"SN_IS_ANNUAL_DECLARATION", periodYearOffset:-1, taxType:"CIT", title:"Déclaration annuelle de résultat IS/IR", frequency:"annual", dueRule:"fixed_month_day", dueMonth:4, dueDay:30, scopeNote:"Échéance publiée pour la déclaration annuelle ; vérifier la date de clôture et les régimes particuliers.", legalReference:"DGID Sénégal — déclaration résultat IR/IS au 30 avril", sourceUrl:"https://www.dgid.sn/", requiredDocuments:["États financiers","Liasse fiscale","Calcul du résultat imposable","Justificatifs des crédits et acomptes"] },
    { id:"SN_IS_ADVANCE_1", taxType:"CIT_ADVANCE", title:"Premier acompte IS/IR", frequency:"annual", dueRule:"fixed_month_day", dueMonth:2, dueDay:15, legalReference:"DGID Sénégal — premier acompte IS/IR au 15 février", sourceUrl:"https://www.dgid.sn/", requiredDocuments:["Base de calcul de l'acompte","Déclaration ou avis de paiement","Preuve de paiement"] },
    { id:"SN_IS_ADVANCE_2", taxType:"CIT_ADVANCE", title:"Deuxième acompte IS/IR", frequency:"annual", dueRule:"fixed_month_day", dueMonth:4, dueDay:30, legalReference:"DGID Sénégal — deuxième acompte au 30 avril", sourceUrl:"https://www.dgid.sn/", requiredDocuments:["Base de calcul de l'acompte","Déclaration de résultat","Preuve de paiement"] },
    { id:"SN_IS_BALANCE", taxType:"CIT_BALANCE", title:"Solde IS/IR", frequency:"annual", dueRule:"fixed_month_day", dueMonth:6, dueDay:15, legalReference:"DGID Sénégal — solde IS/IR au 15 juin", sourceUrl:"https://www.dgid.sn/", requiredDocuments:["Liquidation définitive IS/IR","Acomptes imputés","Preuve de paiement"] },
  ]),
  BF: Object.freeze([
    { id:"BF_CIT_ANNUAL", periodYearOffset:-1, taxType:"CIT", title:"Déclaration annuelle du résultat imposable", frequency:"annual", dueRule:"fixed_month_day", dueMonth:4, dueDay:30, scopeNote:"Pour les sociétés clôturant au 31 décembre de l’exercice précédent.", legalReference:"CGI Burkina Faso 2026, art. 95 : déclaration au 30 avril pour les sociétés clôturant au 31 décembre", sourceUrl:"https://dgi.bf/verification/CGI", requiredDocuments:["États financiers annuels","Déclaration de résultat","Calcul du résultat imposable"] },
    { id:"BF_IRF_MONTHLY", taxType:"RENTAL_WITHHOLDING", title:"Déclaration et paiement mensuels de l'impôt sur les revenus fonciers", frequency:"monthly", dueRule:"day_10_following_month", legalReference:"CGI Burkina Faso, art. 127 et 215 à 219 : déclaration et paiement au 10 du mois suivant", sourceUrl:"https://dgi.bf/verification/CGI", requiredDocuments:["Contrats de bail","État des loyers échus","Calcul IRF et retenues locatives","Preuve de reversement"] },
  ]),
  TD: Object.freeze([
    { id:"TD_IS_ADVANCES", taxType:"CIT_ADVANCE", title:"Acomptes IS — entreprises clôturant au 31 décembre", frequency:"fixed_dates", dueRule:"fixed_month_days", dates:[{month:5,day:15},{month:8,day:15},{month:11,day:15}], legalReference:"CGI Tchad 2026, art. 843 ; extraction complète et règles de report à vérifier", sourceUrl:"https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf", requiredDocuments:["Calcul IS prévisionnel","Base de l'exercice précédent","Historique des acomptes","Preuve de paiement"] },
  ]),
});

const INTERNATIONAL_CALENDAR_JURISDICTIONS = Object.freeze(["BJ","BF","CV","CI","GM","GH","GN","GW","LR","ML","MR","NE","NG","SN","SL","TG","TD"]);
function calendarDate(year, month, day) {
  return String(year).padStart(4,"0")+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
}
function calendarLastDay(year, month) {
  return new Date(Date.UTC(year,month,0)).getUTCDate();
}
function calendarAddMonths(value, count) {
  const [year,month,day]=String(value).split("-").map(Number);
  const first=new Date(Date.UTC(year,month-1+count,1));
  return calendarDate(first.getUTCFullYear(),first.getUTCMonth()+1,Math.min(day,calendarLastDay(first.getUTCFullYear(),first.getUTCMonth()+1)));
}
function calendarLastWeekday(year, month) {
  let day=calendarLastDay(year,month);
  while([0,6].includes(new Date(Date.UTC(year,month-1,day)).getUTCDay())) day--;
  return calendarDate(year,month,day);
}
export function buildInternationalTaxCalendar({countryCode,year,fiscalStart,fiscalEnd}={}) {
  const code=String(countryCode||"").trim().toUpperCase(),validYear=Number(year);
  const errors=[];
  if(!INTERNATIONAL_CALENDAR_JURISDICTIONS.includes(code)) errors.push("Juridiction non comprise dans le périmètre fiscal international de la phase 1.");
  if(!Number.isInteger(validYear)||validYear<2000||validYear>2200) errors.push("Année fiscale invalide.");
  if(fiscalStart&&!validDate(fiscalStart)) errors.push("Date de début d'exercice invalide.");
  if(fiscalEnd&&!validDate(fiscalEnd)) errors.push("Date de clôture d'exercice invalide.");
  if(errors.length)return {ok:false,countryCode:code,items:[],errors};
  const rules=INTERNATIONAL_TAX_CALENDAR_RULES[code]||[];
  if(!rules.length)return {
    ok:true,countryCode:code,year:validYear,version:INTERNATIONAL_TAX_CALENDAR_VERSION,
    coverageStatus:"research_required",items:[],
    message:"Aucune échéance automatique n'est activée pour cette juridiction. Le registre déclaratif reste utilisable manuellement ; les dates officielles doivent être vérifiées à partir des textes et publications de l'administration fiscale.",
    disclaimer:"Aucune date, périodicité ou règle de report n'est déduite d'un autre pays. Ne pas considérer l'absence d'échéance pré-paramétrée comme une absence d'obligation.",
  };
  const items=[];
  const end=fiscalEnd||calendarDate(validYear,12,31);
  const start=fiscalStart||calendarDate(validYear,1,1);
  for(const rule of rules){
    if(rule.frequency==="monthly"){
      for(let month=1;month<=12;month++){
        const period=calendarDate(validYear,month,1).slice(0,7);
        const following=calendarAddMonths(period+"-01",1);
        const [fy,fm]=following.slice(0,7).split("-").map(Number);
        const dueDay=({day_10_following_month:10,day_15_following_month:15,day_21_following_month:21})[rule.dueRule];
        const dueDate=dueDay?calendarDate(fy,fm,dueDay):calendarLastWeekday(fy,fm);
        const weekend=[0,6].includes(new Date(dueDate+"T00:00:00Z").getUTCDay());
        items.push({id:rule.id+"_"+period,countryCode:code,taxType:rule.taxType,title:rule.title,period,dueDate,legalReference:rule.legalReference,sourceUrl:rule.sourceUrl,sourceCheckedAt:"2026-12-08",confidence:"official_source",status:"review_required",needsHolidayCheck:weekend||rule.dueRule==="last_working_day_following_month",dateRule:rule.dueRule,scopeNote:rule.scopeNote||null,requiredDocuments:rule.requiredDocuments});
      }
    } else if(rule.frequency==="quarterly"){
      for(let quarter=1;quarter<=4;quarter++){
        const month=quarter*3,period=validYear+"-Q"+quarter,quarterEnd=calendarDate(validYear,month,calendarLastDay(validYear,month)),nextMonth=calendarAddMonths(calendarDate(validYear,month,1),1),[nextYear,nextMonthNumber]=nextMonth.slice(0,7).split("-").map(Number),dueDate=rule.dueRule==="day_15_after_quarter_end"?calendarDate(nextYear,nextMonthNumber,15):quarterEnd;
        items.push({id:rule.id+"_"+period,countryCode:code,taxType:rule.taxType,title:rule.title,period,dueDate,legalReference:rule.legalReference,sourceUrl:rule.sourceUrl,sourceCheckedAt:"2026-12-08",confidence:"official_source",status:"review_required",needsHolidayCheck:[0,6].includes(new Date(dueDate+"T00:00:00Z").getUTCDay()),dateRule:rule.dueRule,requiredDocuments:rule.requiredDocuments});
      }
    } else if(rule.frequency==="annual"){
      const fixedAnnual=rule.dueRule==="fixed_month_day";
      const dueDate=fixedAnnual?calendarDate(validYear,rule.dueMonth,rule.dueDay):calendarAddMonths(end,4);
      const periodYear=validYear+Number(rule.periodYearOffset||0);
      const period=fixedAnnual?String(periodYear):start+" → "+end;
      items.push({id:rule.id+"_"+(fixedAnnual?period:end.slice(0,4)),countryCode:code,taxType:rule.taxType,title:rule.title,period,dueDate,legalReference:rule.legalReference,sourceUrl:rule.sourceUrl,sourceCheckedAt:"2026-12-08",confidence:"official_source",status:"review_required",needsHolidayCheck:[0,6].includes(new Date(dueDate+"T00:00:00Z").getUTCDay()),dateRule:rule.dueRule,scopeNote:rule.scopeNote||null,requiredDocuments:rule.requiredDocuments});
    } else if(rule.frequency==="fixed_dates"){
      for(const fixed of rule.dates||[]){
        const dueDate=calendarDate(validYear,fixed.month,fixed.day);
        items.push({id:rule.id+"_"+dueDate,countryCode:code,taxType:rule.taxType,title:rule.title,period:validYear.toString(),dueDate,legalReference:rule.legalReference,sourceUrl:rule.sourceUrl,sourceCheckedAt:"2026-12-08",confidence:"official_source",status:"review_required",needsHolidayCheck:[0,6].includes(new Date(dueDate+"T00:00:00Z").getUTCDay()),dateRule:rule.dueRule,requiredDocuments:rule.requiredDocuments});
      }
    }
  }
  return {
    ok:true,countryCode:code,year:validYear,version:INTERNATIONAL_TAX_CALENDAR_VERSION,coverageStatus:"partial",
    items:items.sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.id.localeCompare(b.id)),
    message:"Référentiel partiel : seules les obligations reliées à une source institutionnelle vérifiée sont proposées. Toutes les échéances sont créées en brouillon à examiner.",
    disclaimer:"Les dates proviennent des sources institutionnelles ou des textes cités pour GH, GM, LR, NG, SN, BF et TD. Elles restent toutes en review_required. Les pages LRA du Liberia nécessitent une confirmation 2026. Les jours fériés et reports exceptionnels ne sont pas intégrés ; les échéances marquées needsHolidayCheck doivent être confirmées avant dépôt ou paiement. Aucun dépôt ni paiement n'est exécuté.",
  };
}

export function reconcileTaxLedger({ entries = [], accounts = {}, declared = {}, startDate, endDate } = {}) {
  const results = [];
  for (const [taxType, accountCodes] of Object.entries(accounts || {})) {
    const codes = (Array.isArray(accountCodes) ? accountCodes : [accountCodes]).map(value => String(value || "").trim()).filter(Boolean);
    if (!codes.length) continue;
    let debit = 0, credit = 0;
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (startDate && validDate(startDate) && entry?.date < startDate) continue;
      if (endDate && validDate(endDate) && entry?.date > endDate) continue;
      for (const line of Array.isArray(entry?.lines) ? entry.lines : []) {
        if (!codes.includes(String(line?.account || ""))) continue;
        debit += Number(line.debit || 0);
        credit += Number(line.credit || 0);
      }
    }
    const ledgerBalance = round2(credit - debit);
    const declaredAmount = Number(declared?.[taxType]);
    results.push({
      taxType, accounts: codes, debit: round2(debit), credit: round2(credit), ledgerBalance,
      declaredAmount: Number.isFinite(declaredAmount) ? round2(declaredAmount) : null,
      difference: Number.isFinite(declaredAmount) ? round2(ledgerBalance - declaredAmount) : null,
      status: Number.isFinite(declaredAmount) ? Math.abs(ledgerBalance - declaredAmount) <= 0.01 ? "balanced" : "difference" : "missing_declaration",
    });
  }
  return { ok: true, results, disclaimer: "Rapprochement indicatif sur les comptes sélectionnés. Vérifier le sens du solde, les écritures de règlement, les extournes et le périmètre de période avant validation." };
}

export function validateTaxDeclaration(item) {
  const errors = [];
  if (!String(item?.taxType || "").trim()) errors.push("Type de déclaration obligatoire.");
  if (!String(item?.period || "").trim()) errors.push("Période obligatoire.");
  if (item?.dueDate && !validDate(item.dueDate)) errors.push("Échéance invalide.");
  if (!item?.dueDate && String(item?.status || "draft") !== "draft") errors.push("Une échéance vérifiée est requise avant validation ou dépôt.");
  if (!["draft", "reviewed", "filed", "paid"].includes(String(item?.status || "draft"))) errors.push("Statut de déclaration invalide.");
  if (item?.paymentDate && !validDate(item.paymentDate)) errors.push("Date de paiement invalide.");
  if (item?.amount !== "" && item?.amount != null && (!Number.isFinite(Number(item.amount)) || Number(item.amount) < 0)) errors.push("Montant déclaré invalide.");
  if (item?.status === "paid" && !item.paymentDate) errors.push("Une date de paiement est requise pour le statut payé.");
  return { ok: errors.length === 0, errors };
}
