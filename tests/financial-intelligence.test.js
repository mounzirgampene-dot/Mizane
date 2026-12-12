import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { buildProjectComparison } from "../js/analytical-advanced-core.js";
import { buildFinancialIntelligenceSnapshot, buildFinancialNarrative, buildFinancialProjection, buildFinancialProfitability, evaluateFinancialAlerts, buildFinancialDecisionDashboard } from "../js/financial-intelligence-core.js";

const accounts = {
  "701": { code: "701", label: "Ventes", type: "income" },
  "601": { code: "601", label: "Achats", type: "expense" },
  "521": { code: "521", label: "Banque", type: "asset" },
  "101": { code: "101", label: "Capital", type: "equity" },
};
const store = {
  settings: { currency: "MAD", customAccounts: [], plan: "syscohada" },
  __accountCache: accounts,
  entries: [
    { id: 1, date: "2026-01-10", journal: "VTE", lines: [{ account: "521", debit: 1200, credit: 0 }, { account: "701", debit: 0, credit: 1200 }] },
    { id: 2, date: "2026-01-12", journal: "ACH", lines: [{ account: "601", debit: 500, credit: 0 }, { account: "521", debit: 0, credit: 500 }] },
    { id: 3, date: "2025-01-10", journal: "VTE", lines: [{ account: "521", debit: 900, credit: 0 }, { account: "701", debit: 0, credit: 900 }] },
  ],
};
const result = buildFinancialIntelligenceSnapshot(store, { startDate: "2026-01-01", endDate: "2026-12-31", previousStartDate: "2025-01-01", previousEndDate: "2025-12-31" });
assert.equal(result.revenue, 1200);
assert.equal(result.expenses, 500);
assert.equal(result.profit, 700);
assert.equal(result.marginPercent, 58.33);
assert.equal(result.entryCount, 2);
assert.equal(result.monthlyTrend.length, 12);
assert.equal(result.monthlyTrend[0].month, "2026-01");
assert.equal(result.monthlyTrend[0].revenue, 1200);
assert.equal(result.topExpenses[0].code, "601");
assert.equal(result.topProducts[0].code, "701");
assert.equal(result.changes.revenuePercent, 33.33);
assert.match(buildFinancialNarrative(result), /Produits/);
const empty = buildFinancialIntelligenceSnapshot({ settings: { currency: "XOF", customAccounts: [] }, entries: [] }, { startDate: "2026-01-01", endDate: "2026-01-31" });
assert.equal(empty.marginPercent, null);
assert.ok(empty.warnings.length);

const projected = buildFinancialProjection([
  { month: "2026-01", revenue: 1000, expenses: 600, entryCount: 2 },
  { month: "2026-02", revenue: 1200, expenses: 700, entryCount: 1 },
  { month: "2026-03", revenue: 800, expenses: 500, entryCount: 3 },
  { month: "2026-04", revenue: 0, expenses: 0, entryCount: 0 },
]);
assert.equal(projected.available, true);
assert.equal(projected.scenarios.length, 3);
assert.equal(projected.scenarios[1].projections.find(row => row.months === 3).revenue, 2250);
assert.equal(projected.scenarios[1].projections.find(row => row.months === 12).result, 3600);
assert.ok(projected.scenarios[0].projections[0].result < projected.scenarios[1].projections[0].result);
assert.equal(buildFinancialProjection([{ month: "2026-01", entryCount: 1 }, { month: "2026-02", entryCount: 1 }]).available, false);
assert.equal(buildFinancialProjection([{ month: "2026-01", entryCount: 1 }, { month: "2026-02", entryCount: 0 }, { month: "2026-03", entryCount: 1 }]).available, false);

const analyticalProfitability = buildFinancialProfitability({
  projects: [{ id: "p1", name: "Atelier", activity: "Production" }, { id: "p2", name: "Conseil", activity: "Services" }],
  allocations: [
    { id: "a1", entryId: 1, lineIndex: 0, projectId: "p1", percentage: 100 },
    { id: "a2", entryId: 1, lineIndex: 1, projectId: "p1", percentage: 100 },
    { id: "a3", entryId: 2, lineIndex: 0, projectId: "p2", percentage: 100 },
  ],
  entries: [
    { id: 1, date: "2026-01-10", currency: "MAD", lines: [{ account: "601", debit: 500, credit: 0 }, { account: "701", debit: 0, credit: 1200 }] },
    { id: 2, date: "2026-01-12", currency: "EUR", lines: [{ account: "601", debit: 100, credit: 0 }] },
  ],
  accountTypes: { "601": "expense", "701": "income" },
  startDate: "2026-01-01", endDate: "2026-01-31", baseCurrency: "MAD",
});
assert.equal(analyticalProfitability.projects.length, 2);
assert.equal(analyticalProfitability.projects.find(row => row.projectId === "p1").result, 700);
assert.equal(analyticalProfitability.activities.find(row => row.activity === "Production").marginPercent, 58.33);
assert.equal(analyticalProfitability.activities.some(row => row.currency === "EUR"), true);
const profitabilityComparison = buildProjectComparison({
  projects: [{ id: "p1", name: "Atelier", activity: "Production" }],
  allocations: [
    { id: "c1", entryId: "current", lineIndex: 0, projectId: "p1", percentage: 100 },
    { id: "p1a", entryId: "previous", lineIndex: 0, projectId: "p1", percentage: 100 },
  ],
  entries: [
    { id: "current", date: "2026-02-10", currency: "MAD", lines: [{ account: "701", debit: 0, credit: 1200 }] },
    { id: "previous", date: "2026-01-10", currency: "MAD", lines: [{ account: "701", debit: 0, credit: 900 }] },
  ],
  accountTypes: { "701": "income" },
  currentStart: "2026-02-01", currentEnd: "2026-02-28",
  compareStart: "2026-01-01", compareEnd: "2026-01-31",
});
assert.equal(profitabilityComparison.ok, true);
assert.equal(profitabilityComparison.rows[0].current.result, 1200);
assert.equal(profitabilityComparison.rows[0].comparison.result, 900);
assert.equal(profitabilityComparison.rows[0].variance, 300);
const alertResult = evaluateFinancialAlerts({
  profit: -10, marginPercent: 4, changes: { expensesPercent: 22 }, anomalyCount: 1,
}, { minimumMarginPercent: 8, maximumExpenseGrowthPercent: 15 });
assert.deepEqual(alertResult.alerts.map(row => row.id), ["deficit", "low-margin", "expense-growth", "anomalies"]);
assert.equal(evaluateFinancialAlerts({ profit: 10, marginPercent: 20, changes: { expensesPercent: 5 }, anomalyCount: 0 }, {}).alerts.length, 0);
const decisionDashboard = buildFinancialDecisionDashboard({
  snapshot: { entryCount: 8, previous: { profit: 100 }, marginPercent: 4 },
  alerts: alertResult.alerts,
  projection: { available: false },
  profitability: { unallocatedProjectLines: 2, issues: [] },
  profitabilityComparison: { ok: true, rows: [] },
});
assert.equal(decisionDashboard.level, "critical");
assert.equal(decisionDashboard.vigilanceIndex, 100);
assert.equal(decisionDashboard.criticalCount, 2);
assert.equal(decisionDashboard.actions.length, 4);
assert.equal(decisionDashboard.dataLimits.length, 2);
assert.match(decisionDashboard.disclaimer, /ne constitue ni une probabilité/);
const stableDecision = buildFinancialDecisionDashboard({
  snapshot: { entryCount: 3, previous: { profit: 20 }, marginPercent: 12 },
  alerts: [], projection: { available: true }, profitability: { unallocatedProjectLines: 0, issues: [] },
  profitabilityComparison: { ok: true },
});
assert.equal(stableDecision.level, "stable");
assert.equal(stableDecision.vigilanceIndex, 0);


console.log("Analyses financières MIZANE : tests réussis.");


const periodicAlertsMigration = readFileSync(new URL("../supabase/migrations/20261209210026_periodic_financial_alerts.sql", import.meta.url), "utf8");
const periodicAlertsThresholdFix = readFileSync(new URL("../supabase/migrations/20261209211142_fix_periodic_financial_alert_threshold_parsing.sql", import.meta.url), "utf8");
const zeroRevenueDeficitFix = readFileSync(new URL("../supabase/migrations/20261209211224_detect_deficit_without_revenue.sql", import.meta.url), "utf8");
assert.match(periodicAlertsMigration, /cron\.schedule\(['"]mizane-financial-alerts-hourly['"]/);
assert.match(periodicAlertsMigration, /company_financial_alert_runs/);
assert.match(periodicAlertsMigration, /recipient_user_id/);
assert.match(periodicAlertsThresholdFix, /minimumMarginPercent[\s\S]*\(\[\.\]\[0-9\]\+\)\?/);
assert.match(periodicAlertsThresholdFix, /maximumExpenseGrowthPercent[\s\S]*\(\[\.\]\[0-9\]\+\)\?/);
assert.doesNotMatch(periodicAlertsThresholdFix, /\\\\\\\\\./);
console.log("Alertes financières périodiques : migrations et seuils décimaux vérifiés.");

const storageCleanupCategoryMigration = readFileSync(new URL("../supabase/migrations/20261212194744_preserve_storage_cleanup_notification_category.sql", import.meta.url), "utf8");
assert.ok(storageCleanupCategoryMigration.includes("check (category in ('error','suspicious','storage_cleanup','financial'));"));
assert.match(storageCleanupCategoryMigration, /drop constraint if exists accounting_notifications_category_check/);
console.log("Catégories des notifications : nettoyage du stockage et alertes financières préservés.");
