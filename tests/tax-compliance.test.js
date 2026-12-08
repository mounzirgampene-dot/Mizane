import { strict as assert } from "node:assert";
import {
  calculateMoroccoIS, calculateMoroccoIR, calculateMoroccoIRProfessional, calculateMoroccoWithholding,
  buildMoroccoTaxCalendar, buildInternationalTaxCalendar, reconcileTaxLedger, validateTaxDeclaration,
} from "../js/tax-compliance-core.js";

const is = calculateMoroccoIS({ accountingResult: 500000, additions: 20000, deductions: 10000, rateCategory: "standard", cmGeneralBase: 2000000, cmReducedBase: 100000, advancePayments: 20000 });
assert.equal(is.ok, true);
assert.equal(is.fiscalProfit, 510000);
assert.equal(is.calculatedIS, 102000);
assert.equal(is.minimumContribution, 5150);
assert.equal(is.netDue, 82000);
assert.equal(calculateMoroccoIS({ accountingResult: -50000, cmGeneralBase: 100000, rateCategory: "standard" }).minimumContribution, 3000);
assert.equal(calculateMoroccoIS({ accountingResult: 100000, cmRate: 0.15 }).ok, false);

const ir = calculateMoroccoIR({ annualNetTaxableIncome: 120000, dependents: 2 });
assert.equal(ir.ok, true);
assert.equal(ir.grossAnnualTax, 18800);
assert.equal(ir.familyReduction, 1200);
assert.equal(ir.annualTax, 17600);
assert.equal(ir.monthlyEquivalent, 1466.67);
assert.equal(calculateMoroccoIR({ annualNetTaxableIncome: -1 }).ok, false);
const irPro = calculateMoroccoIRProfessional({ fiscalProfit: 100000, minimumContributionBase: 500000, cmRate: 0.25, dependents: 1 });
assert.equal(irPro.ok, true);
assert.equal(irPro.annualIR, 11400);
assert.equal(irPro.minimumContribution, 1500);
assert.equal(irPro.netDue, 11400);
assert.equal(calculateMoroccoIRProfessional({ fiscalProfit: 10000, minimumContributionBase: 100000, cmRate: 4 }).minimumContribution, 4000);
assert.equal(calculateMoroccoIRProfessional({ fiscalProfit: 10000, minimumContributionBase: 100000, cmRate: 3 }).ok, false);

const wht = calculateMoroccoWithholding({ ruleCode: "MA_WHT_SERVICE_COMPANY_5", baseAmount: 10000, date: "2026-06-01", payerEligible: true });
assert.equal(wht.ok, true);
assert.equal(wht.taxAmount, 500);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_SERVICE_COMPANY_5", baseAmount: 10000, date: "2026-06-01" }).ok, false);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_DIVIDENDS_EXEMPT", baseAmount: 10000, date: "2026-06-01", payerEligible: true }).taxAmount, 0);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_DIVIDENDS_2025", baseAmount: 10000, date: "2025-06-01" }).taxAmount, 1250);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_DIVIDENDS_2026", baseAmount: 10000, date: "2026-06-01" }).taxAmount, 1125);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_DIVIDENDS_2027", baseAmount: 10000, date: "2027-06-01" }).taxAmount, 1000);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_DIVIDENDS_2026", baseAmount: 10000, date: "2027-06-01" }).ok, false);
assert.equal(calculateMoroccoWithholding({ ruleCode: "CUSTOM", baseAmount: 1000, date: "2026-01-01", customRate: 7 }).ok, false);
assert.equal(calculateMoroccoWithholding({ ruleCode: "MA_WHT_NONRESIDENT_10", baseAmount: 1000, date: "2026-01-01", applyTreaty: true, treatyRate: "" }).ok, false);

const calendar = buildMoroccoTaxCalendar({ fiscalStart: "2025-01-01", fiscalEnd: "2025-12-31", year: 2026, vatRegime: "none", includeIsAdvances: false, withholdingMonths: ["2026-01", "2026-12"] });
assert.equal(calendar.ok, true);
assert.equal(calendar.items.find(x => x.id === "IS_ANNUAL_2025").dueDate, "2026-03-31");
assert.equal(calendar.items.find(x => x.id === "PAYROLL_ANNUAL_2026").dueDate, "2026-02-28");
assert.equal(buildMoroccoTaxCalendar({ fiscalEnd: "2026-01-31", year: 2027, vatRegime: "none", includeIsAdvances: false, includePayrollAnnual: false }).items[0].dueDate, "2026-04-30");
assert.equal(calendar.items.find(x => x.id === "WHT_2026-01").dueDate, "2026-02-28");
assert.equal(calendar.items.find(x => x.id === "WHT_2026-12").dueDate, "2027-01-31");


const unconfirmedVatCalendar = buildMoroccoTaxCalendar({ fiscalEnd: "2026-12-31", year: 2026 });
assert.equal(unconfirmedVatCalendar.items.some(x => x.taxType === "TVA"), false);
const monthlyCalendar = buildMoroccoTaxCalendar({ fiscalStart: "2026-01-01", fiscalEnd: "2026-12-31", year: 2026, vatRegime: "monthly" });
assert.equal(monthlyCalendar.items.filter(x => x.taxType === "TVA").length, 12);
assert.equal(monthlyCalendar.items.find(x => x.id === "VAT_MA_2026-01").dueDate, "2026-02-28");
assert.equal(monthlyCalendar.items.find(x => x.id === "VAT_MA_2026-12").dueDate, "2027-01-31");
assert.equal(monthlyCalendar.items.find(x => x.id === "IS_ADVANCE_2026-03-31").dueDate, "2026-03-31");
assert.equal(monthlyCalendar.items.find(x => x.id === "IS_ADVANCE_2026-06-30").dueDate, "2026-06-30");
assert.equal(monthlyCalendar.items.find(x => x.id === "IS_ADVANCE_2026-09-30").dueDate, "2026-09-30");
assert.equal(monthlyCalendar.items.find(x => x.id === "IS_ADVANCE_2026-12-31").dueDate, "2026-12-31");
assert.equal(monthlyCalendar.items.find(x => x.id === "IS_ANNUAL_2026").dueDate, "2027-03-31");
assert.ok(monthlyCalendar.items.find(x => x.id === "VAT_MA_2026-01").requiredDocuments.length >= 3);
const quarterlyCalendar = buildMoroccoTaxCalendar({ fiscalStart: "2026-01-01", fiscalEnd: "2026-12-31", year: 2026, vatRegime: "quarterly", includeIsAdvances: false, includePayrollAnnual: false });
assert.equal(quarterlyCalendar.items.filter(x => x.taxType === "TVA").length, 4);
assert.equal(quarterlyCalendar.items.find(x => x.id === "VAT_MA_2026-T1").dueDate, "2026-04-30");
assert.equal(quarterlyCalendar.items.find(x => x.id === "VAT_MA_2026-T4").dueDate, "2027-01-31");
assert.equal(buildMoroccoTaxCalendar({ fiscalEnd: "2026-12-31", year: 2026, vatRegime: "yearly" }).ok, false);

const reconciliation = reconcileTaxLedger({ entries: [{ lines: [{ account: "4455", debit: 100, credit: 500 }] }], accounts: { TVA: ["4455"] }, declared: { TVA: 400 } });
assert.equal(reconciliation.results[0].ledgerBalance, 400);
assert.equal(reconciliation.results[0].status, "balanced");
assert.equal(validateTaxDeclaration({ taxType: "IS", period: "2025", dueDate: "2026-03-31", amount: 1000, status: "paid" }).ok, false);
assert.equal(validateTaxDeclaration({ taxType: "IS", period: "2025", dueDate: "2026-03-31", amount: 1000, status: "paid", paymentDate: "2026-03-20" }).ok, true);
assert.equal(validateTaxDeclaration({ taxType: "VAT", period: "2026-01", dueDate: null, amount: 0, status: "draft" }).ok, true);
assert.equal(validateTaxDeclaration({ taxType: "VAT", period: "2026-01", dueDate: null, amount: 0, status: "reviewed" }).ok, false);


const ghCalendar=buildInternationalTaxCalendar({countryCode:"GH",year:2026,fiscalStart:"2026-01-01",fiscalEnd:"2026-12-31"});
assert.equal(ghCalendar.ok,true);
assert.equal(ghCalendar.coverageStatus,"partial");
assert.equal(ghCalendar.items.length,41);
assert.equal(ghCalendar.items.find(x=>x.id==="GH_PAYE_MONTHLY_2026-01").dueDate,"2026-02-15");
assert.equal(ghCalendar.items.find(x=>x.id==="GH_WHT_MONTHLY_2026-12").dueDate,"2027-01-15");
assert.equal(ghCalendar.items.find(x=>x.id==="GH_VAT_MONTHLY_2026-01").dueDate,"2026-02-27");
assert.equal(ghCalendar.items.find(x=>x.id==="GH_CIT_INSTALMENT_2026-Q1").dueDate,"2026-03-31");
assert.equal(ghCalendar.items.find(x=>x.id==="GH_CIT_ANNUAL_2026").dueDate,"2027-04-30");
assert.ok(ghCalendar.items.every(x=>x.status==="review_required"&&x.sourceUrl&&x.requiredDocuments.length));
assert.ok(ghCalendar.items.find(x=>x.id==="GH_VAT_MONTHLY_2026-01").needsHolidayCheck);
const gmCalendar=buildInternationalTaxCalendar({countryCode:"GM",year:2026});
assert.equal(gmCalendar.ok,true);
assert.equal(gmCalendar.coverageStatus,"partial");
assert.equal(gmCalendar.items.length,54);
assert.equal(gmCalendar.items.find(x=>x.id==="GM_PAYE_MONTHLY_2026-01").dueDate,"2026-02-15");
assert.equal(gmCalendar.items.find(x=>x.id==="GM_CIT_ANNUAL_2025").dueDate,"2026-03-31");
assert.equal(gmCalendar.items.find(x=>x.id==="GM_CIT_ANNUAL_2025").period,"2025");
assert.match(gmCalendar.items.find(x=>x.id==="GM_CIT_ANNUAL_2025").scopeNote,/exercice précédent/);
assert.equal(gmCalendar.items.find(x=>x.id==="GM_QUARTERLY_TAX_2026-Q1").dueDate,"2026-04-15");

const lrCalendar=buildInternationalTaxCalendar({countryCode:"LR",year:2026});
assert.equal(lrCalendar.items.length,38);
assert.equal(lrCalendar.items.find(x=>x.id==="LR_WHT_MONTHLY_2026-01").dueDate,"2026-02-10");
assert.equal(lrCalendar.items.find(x=>x.id==="LR_GST_MONTHLY_2026-01").dueDate,"2026-02-21");
assert.equal(lrCalendar.items.find(x=>x.id==="LR_CIT_ANNUAL_2025").dueDate,"2026-03-31");
assert.match(lrCalendar.items.find(x=>x.id==="LR_CIT_ANNUAL_2025").scopeNote,/page LRA consultée est ancienne/);

const ngCalendar=buildInternationalTaxCalendar({countryCode:"NG",year:2026});
assert.equal(ngCalendar.items.length,24);
assert.equal(ngCalendar.items.find(x=>x.id==="NG_VAT_MONTHLY_2026-01").dueDate,"2026-02-21");
assert.match(ngCalendar.items.find(x=>x.id==="NG_VAT_MONTHLY_2026-01").scopeNote,/petites entreprises/);

const snCalendar=buildInternationalTaxCalendar({countryCode:"SN",year:2026});
assert.equal(snCalendar.items.length,28);
assert.equal(snCalendar.items.find(x=>x.id==="SN_VAT_MONTHLY_2026-01").dueDate,"2026-02-15");
assert.equal(snCalendar.items.find(x=>x.id==="SN_IS_ADVANCE_1_2026").dueDate,"2026-02-15");
assert.equal(snCalendar.items.find(x=>x.id==="SN_IS_ADVANCE_1_2026").period,"2026");
assert.equal(snCalendar.items.find(x=>x.id==="SN_IS_ANNUAL_DECLARATION_2025").dueDate,"2026-04-30");
assert.equal(snCalendar.items.find(x=>x.id==="SN_IS_BALANCE_2026").dueDate,"2026-06-15");
assert.equal(snCalendar.items.find(x=>x.id==="SN_IS_BALANCE_2026").period,"2026");

const bfCalendar=buildInternationalTaxCalendar({countryCode:"BF",year:2026});
assert.equal(bfCalendar.items.length,13);
assert.equal(bfCalendar.items.find(x=>x.id==="BF_IRF_MONTHLY_2026-01").dueDate,"2026-02-10");
assert.equal(bfCalendar.items.find(x=>x.id==="BF_CIT_ANNUAL_2025").dueDate,"2026-04-30");
assert.equal(bfCalendar.items.find(x=>x.id==="BF_CIT_ANNUAL_2025").period,"2025");

const tdCalendar=buildInternationalTaxCalendar({countryCode:"TD",year:2026});
assert.equal(tdCalendar.items.length,3);
assert.equal(tdCalendar.items.find(x=>x.id==="TD_IS_ADVANCES_2026-05-15").dueDate,"2026-05-15");
assert.equal(tdCalendar.items.find(x=>x.id==="TD_IS_ADVANCES_2026-08-15").dueDate,"2026-08-15");
assert.equal(tdCalendar.items.find(x=>x.id==="TD_IS_ADVANCES_2026-11-15").dueDate,"2026-11-15");

for (const calendar of [gmCalendar,lrCalendar,ngCalendar,snCalendar,bfCalendar,tdCalendar]) {
  assert.ok(calendar.items.every(x=>x.status==="review_required"&&x.sourceUrl&&x.requiredDocuments.length));
}

const unsupportedCalendar=buildInternationalTaxCalendar({countryCode:"CV",year:2026});
assert.equal(unsupportedCalendar.ok,true);
assert.equal(unsupportedCalendar.coverageStatus,"research_required");
assert.equal(unsupportedCalendar.items.length,0);
assert.match(unsupportedCalendar.disclaimer,/absence d'obligation/);
assert.equal(buildInternationalTaxCalendar({countryCode:"XX",year:2026}).ok,false);
assert.equal(buildInternationalTaxCalendar({countryCode:"GH",year:1999}).ok,false);

console.log("Lot 22 — conformité fiscale Maroc : OK");
