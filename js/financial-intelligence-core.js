// MIZANE — Indicateurs financiers déterministes, sans mélange de devises.
import { incomeStatement, balanceSheet, cashBalance, checkAnomalies } from "./accounting.js";
import { buildProjectAnalyticalReport } from "./analytical-advanced-core.js";

const round = value => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
const inRange = (date, start, end) => validDate(date) && (!start || date >= start) && (!end || date <= end);

export function buildFinancialIntelligenceSnapshot(store, { startDate = "", endDate = "", previousStartDate = "", previousEndDate = "" } = {}) {
  const entries = (Array.isArray(store?.entries) ? store.entries : []).filter(entry => inRange(entry.date, startDate, endDate));
  const previousEntries = (Array.isArray(store?.entries) ? store.entries : []).filter(entry => inRange(entry.date, previousStartDate, previousEndDate));
  const scoped = { ...store, entries };
  const previous = { ...store, entries: previousEntries };
  const income = incomeStatement(scoped, startDate, endDate);
  const balance = balanceSheet(scoped, startDate, endDate);
  const priorIncome = previousEntries.length ? incomeStatement(previous, previousStartDate, previousEndDate) : null;
  const priorBalance = previousEntries.length ? balanceSheet(previous, previousStartDate, previousEndDate) : null;
  const currency = String(store?.settings?.currency || "—").toUpperCase();
  const revenue = round(income.totProduits);
  const expenses = round(income.totCharges);
  const profit = round(income.resultat);
  const margin = revenue > 0 ? round(profit / revenue * 100) : null;
  const currentCash = cashBalance(scoped, startDate, endDate);
  const currentAssets = round(balance.totActif);
  const currentLiabilities = round(balance.totPassif);
  // Les soldes d’ouverture ne sont pas disponibles : un ratio calculé sur les mouvements serait trompeur.
  const anomalyCount = checkAnomalies(scoped).length;
  const compare = (current, prior) => prior == null || prior === 0 ? null : round((current - prior) / Math.abs(prior) * 100);
  const changes = priorIncome ? {
    revenuePercent: compare(revenue, priorIncome.totProduits),
    expensesPercent: compare(expenses, priorIncome.totCharges),
    profitPercent: compare(profit, priorIncome.resultat),
  } : null;
  const monthKeys = [];
  if (validDate(startDate) && validDate(endDate) && endDate >= startDate) {
    let cursor = new Date(startDate.slice(0, 7) + "-01T00:00:00Z");
    const finish = new Date(endDate.slice(0, 7) + "-01T00:00:00Z");
    const spanMonths = (finish.getUTCFullYear() - cursor.getUTCFullYear()) * 12 + finish.getUTCMonth() - cursor.getUTCMonth();
    if (spanMonths > 23) { cursor = new Date(finish); cursor.setUTCMonth(cursor.getUTCMonth() - 23); }
    while (cursor <= finish && monthKeys.length < 24) {
      monthKeys.push(cursor.toISOString().slice(0, 7));
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
  }
  const monthlyTrend = monthKeys.map(month => {
    const monthStart = month + "-01";
    const monthEnd = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
    const statement = incomeStatement(store, monthStart < startDate ? startDate : monthStart, monthEnd > endDate ? endDate : monthEnd);
    return { month, revenue: round(statement.totProduits), expenses: round(statement.totCharges), profit: round(statement.resultat), entryCount: entries.filter(entry => String(entry.date || "").slice(0, 7) === month).length };
  });
  const topExpenses = [...income.charges].filter(row => Number(row.solde) > 0).sort((a, b) => b.solde - a.solde).slice(0, 5).map(row => ({ code: row.code, label: row.label, amount: round(row.solde) }));
  const topProducts = [...income.produits].filter(row => Number(row.solde) > 0).sort((a, b) => b.solde - a.solde).slice(0, 5).map(row => ({ code: row.code, label: row.label, amount: round(row.solde) }));
  const warnings = [];
  if (!entries.length) warnings.push("Aucune écriture comptable n'est enregistrée dans la période sélectionnée.");
  if (revenue <= 0) warnings.push("Le chiffre d'affaires ou les produits sont nuls ou négatifs : la marge en pourcentage n'est pas calculable.");
  if (profit < 0) warnings.push("Le résultat de la période est déficitaire.");
  if (balance.ecart !== 0) warnings.push("Les mouvements des comptes d’actif et de passif présentent un écart de " + round(balance.ecart) + " " + currency + " ; vérifier le classement des comptes et les mouvements de la période.");
  if (anomalyCount) warnings.push(anomalyCount + " anomalie(s) comptable(s) détectée(s) par les contrôles locaux.");
  if (changes?.expensesPercent != null && changes?.revenuePercent != null && changes.expensesPercent > changes.revenuePercent) {
    warnings.push("Les charges progressent plus vite que les produits sur la période comparée.");
  }
  return {
    currency, period: { startDate, endDate }, entryCount: entries.length,
    revenue, expenses, profit, marginPercent: margin, cashMovement: currentCash,
    assets: currentAssets, liabilitiesAndEquity: currentLiabilities,
    balanceDifference: round(balance.ecart), anomalyCount, warnings, changes, monthlyTrend, topExpenses, topProducts,
    previous: priorIncome ? { revenue: round(priorIncome.totProduits), expenses: round(priorIncome.totCharges), profit: round(priorIncome.resultat), balanceDifference: round(priorBalance?.ecart) } : null,
    source: "écritures comptables de la période",
  };
}

export function buildFinancialNarrative(snapshot) {
  const lines = [];
  lines.push("Période : " + (snapshot.period.startDate || "début non défini") + " au " + (snapshot.period.endDate || "fin non définie") + ".");
  lines.push("Produits : " + snapshot.revenue + " " + snapshot.currency + " ; charges : " + snapshot.expenses + " " + snapshot.currency + " ; résultat : " + snapshot.profit + " " + snapshot.currency + ".");
  lines.push("Marge nette : " + (snapshot.marginPercent == null ? "non calculable" : snapshot.marginPercent + "%") + " ; mouvement net des comptes de trésorerie : " + snapshot.cashMovement + " " + snapshot.currency + ".");
  if (snapshot.changes) lines.push("Variation par rapport à la période précédente : produits " + (snapshot.changes.revenuePercent == null ? "non calculable" : snapshot.changes.revenuePercent + "%") + ", charges " + (snapshot.changes.expensesPercent == null ? "non calculable" : snapshot.changes.expensesPercent + "%") + ", résultat " + (snapshot.changes.profitPercent == null ? "non calculable" : snapshot.changes.profitPercent + "%") + ".");
  if (snapshot.monthlyTrend?.length) lines.push("Tendance mensuelle (mois, produits, charges, résultat) : " + snapshot.monthlyTrend.map(row => row.month + " : " + row.revenue + ", " + row.expenses + ", " + row.profit).join(" ; ") + ".");
  if (snapshot.topExpenses?.length) lines.push("Principaux comptes de charges : " + snapshot.topExpenses.slice(0, 3).map(row => row.code + " " + row.label + " (" + row.amount + ")").join(" ; ") + ".");
  if (snapshot.topProducts?.length) lines.push("Principaux comptes de produits : " + snapshot.topProducts.slice(0, 3).map(row => row.code + " " + row.label + " (" + row.amount + ")").join(" ; ") + ".");
  if (snapshot.warnings.length) lines.push("Points de vigilance : " + snapshot.warnings.join(" "));
  else lines.push("Aucun signal d'alerte parmi les contrôles déterministes exécutés.");
  lines.push("Ces indicateurs décrivent les écritures disponibles ; ils ne constituent pas une certification des comptes ni une prévision.");
  return lines.join("\n");
}


export function buildFinancialProjection(monthlyTrend = [], { horizons = [3, 6, 12], minimumActiveMonths = 3 } = {}) {
  const months = (Array.isArray(monthlyTrend) ? monthlyTrend : []).slice(-12);
  const activeMonths = months.filter(row => Number(row.entryCount) > 0).length;
  if (months.length < 3 || activeMonths < minimumActiveMonths) {
    return { available: false, reason: "Au moins trois mois distincts avec des écritures sont nécessaires pour produire une projection indicative.", historyMonths: months.length, activeMonths, scenarios: [] };
  }
  const averageRevenue = round(months.reduce((sum, row) => sum + Math.max(0, Number(row.revenue) || 0), 0) / months.length);
  const averageExpenses = round(months.reduce((sum, row) => sum + Math.max(0, Number(row.expenses) || 0), 0) / months.length);
  const definitions = [
    { id: "prudent", label: "Prudent", revenueFactor: 0.9, expenseFactor: 1.1 },
    { id: "central", label: "Central", revenueFactor: 1, expenseFactor: 1 },
    { id: "favorable", label: "Favorable", revenueFactor: 1.1, expenseFactor: 0.95 },
  ];
  const validHorizons = [...new Set((Array.isArray(horizons) ? horizons : []).filter(value => Number.isInteger(value) && [3, 6, 12].includes(value)))].sort((a, b) => a - b);
  const scenarios = definitions.map(definition => ({
    ...definition,
    monthlyRevenue: round(averageRevenue * definition.revenueFactor),
    monthlyExpenses: round(averageExpenses * definition.expenseFactor),
    projections: validHorizons.map(monthCount => {
      const revenue = round(averageRevenue * definition.revenueFactor * monthCount);
      const expenses = round(averageExpenses * definition.expenseFactor * monthCount);
      return { months: monthCount, revenue, expenses, result: round(revenue - expenses) };
    }),
  }));
  return {
    available: true, historyMonths: months.length, activeMonths,
    assumptions: { averageRevenue, averageExpenses, method: "Moyenne mensuelle simple des 12 derniers mois disponibles, mois sans écriture inclus." },
    scenarios,
    disclaimer: "Projection indicative fondée sur l'historique disponible. Elle ne tient pas compte de la saisonnalité, des contrats futurs, des événements exceptionnels ni des changements de prix ou de coûts.",
  };
}


export function buildFinancialProfitability({ projects = [], allocations = [], entries = [], accountTypes = {}, startDate = "", endDate = "", baseCurrency = "MAD" } = {}) {
  const report = buildProjectAnalyticalReport({ projects, allocations, entries, accountTypes, startDate, endDate, baseCurrency });
  const byActivity = new Map();
  for (const row of report.rows) {
    const activity = String(row.activity || "").trim() || "Activité non renseignée";
    const key = activity + "::" + row.currency;
    if (!byActivity.has(key)) byActivity.set(key, { activity, currency: row.currency, income: 0, expenses: 0, result: 0, projectCount: 0, allocations: 0 });
    const target = byActivity.get(key);
    target.income = round(target.income + row.income);
    target.expenses = round(target.expenses + row.expenses);
    target.result = round(target.result + row.result);
    target.projectCount += 1;
    target.allocations += row.allocations;
  }
  const activities = [...byActivity.values()].map(row => ({
    ...row, marginPercent: row.income > 0 ? round(row.result / row.income * 100) : null,
  })).sort((a, b) => a.currency.localeCompare(b.currency) || b.result - a.result);
  return {
    projects: report.rows.map(row => ({ ...row, marginPercent: row.marginRate })),
    activities, issues: report.issues,
    unallocatedProjectLines: allocations.filter(item => !item.projectId).length,
  };
}

// Synthèse décisionnelle déterministe : indice de vigilance, actions proposées
// et limites de données. Cet indice n'est ni une probabilité ni une notation de crédit.
export function buildFinancialDecisionDashboard({ snapshot = {}, alerts = [], projection = null, profitability = null, profitabilityComparison = null } = {}) {
  const alertList = Array.isArray(alerts) ? alerts : [];
  const severityWeight = { critical: 35, warning: 15, info: 5 };
  const vigilanceIndex = Math.min(100, alertList.reduce((sum, alert) => sum + (severityWeight[alert?.severity] || 0), 0));
  const level = alertList.some(alert => alert?.severity === "critical") ? "critical"
    : alertList.length ? "watch" : "stable";
  const actionsById = {
    deficit: { priority: "Haute", action: "Examiner les principales charges et les produits de la période, puis vérifier les écritures inhabituelles avant toute décision." },
    "low-margin": { priority: "Moyenne", action: "Analyser les prix de vente, les coûts directs et les charges affectées ; comparer les marges par activité lorsque les affectations existent." },
    "expense-growth": { priority: "Moyenne", action: "Identifier les comptes de charges qui expliquent la progression et vérifier s'il s'agit de dépenses ponctuelles ou récurrentes." },
    anomalies: { priority: "Haute", action: "Ouvrir le contrôle des anomalies comptables, examiner chaque signalement et corriger uniquement après vérification des pièces." },
  };
  const actions = alertList.map(alert => ({
    id: alert.id, title: alert.title, severity: alert.severity,
    priority: actionsById[alert.id]?.priority || "À examiner",
    action: actionsById[alert.id]?.action || "Examiner le signalement et confirmer les données sources.",
  })).sort((a, b) => (a.priority === "Haute" ? 0 : 1) - (b.priority === "Haute" ? 0 : 1));
  const dataLimits = [];
  if (!(Number(snapshot.entryCount) > 0)) dataLimits.push("Aucune écriture sur la période : les indicateurs ne permettent pas de conclure.");
  if (!snapshot.previous) dataLimits.push("Aucune période précédente exploitable pour mesurer les évolutions.");
  if (snapshot.marginPercent == null) dataLimits.push("Marge non calculable : les produits sont nuls, négatifs ou indisponibles.");
  if (!projection?.available) dataLimits.push("Historique insuffisant pour une projection indicative.");
  if (profitability && Number(profitability.unallocatedProjectLines) > 0) dataLimits.push("Certaines lignes ne sont pas affectées à un projet analytique.");
  if (profitability && Array.isArray(profitability.issues) && profitability.issues.length) dataLimits.push("Des affectations analytiques nécessitent une vérification.");
  if (profitabilityComparison && profitabilityComparison.ok === false) dataLimits.push("Comparaison analytique indisponible pour les périodes sélectionnées.");
  return {
    level, vigilanceIndex, alertCount: alertList.length,
    criticalCount: alertList.filter(alert => alert?.severity === "critical").length,
    warningCount: alertList.filter(alert => alert?.severity === "warning").length,
    actions, dataLimits,
    statusLabel: level === "critical" ? "Vigilance élevée" : level === "watch" ? "Points à surveiller" : "Aucune alerte configurée déclenchée",
    disclaimer: "Indice de vigilance interne fondé sur les alertes configurées ; il ne constitue ni une probabilité de défaut ni une recommandation automatique d'investissement ou de crédit.",
  };
}


export function evaluateFinancialAlerts(snapshot, settings = {}) {
  const threshold = (value, fallback, min, max) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };
  const config = {
    minimumMarginPercent: threshold(settings.minimumMarginPercent, 10, -100, 100),
    maximumExpenseGrowthPercent: threshold(settings.maximumExpenseGrowthPercent, 15, 0, 1000),
    alertOnDeficit: settings.alertOnDeficit !== false,
    alertOnAnomalies: settings.alertOnAnomalies !== false,
  };
  const alerts = [];
  if (config.alertOnDeficit && Number(snapshot?.profit) < 0) alerts.push({ id: "deficit", severity: "critical", title: "Résultat déficitaire", detail: "Le résultat de la période est négatif." });
  if (snapshot?.marginPercent != null && snapshot.marginPercent < config.minimumMarginPercent) alerts.push({ id: "low-margin", severity: "warning", title: "Marge sous le seuil", detail: "Marge observée : " + snapshot.marginPercent + " % ; seuil configuré : " + config.minimumMarginPercent + " %." });
  if (snapshot?.changes?.expensesPercent != null && snapshot.changes.expensesPercent > config.maximumExpenseGrowthPercent) alerts.push({ id: "expense-growth", severity: "warning", title: "Progression élevée des charges", detail: "Les charges progressent de " + snapshot.changes.expensesPercent + " %, au-delà du seuil de " + config.maximumExpenseGrowthPercent + " %." });
  if (config.alertOnAnomalies && Number(snapshot?.anomalyCount) > 0) alerts.push({ id: "anomalies", severity: "critical", title: "Anomalies comptables détectées", detail: snapshot.anomalyCount + " anomalie(s) signalée(s) par les contrôles comptables." });
  return { config, alerts };
}
