import assert from "node:assert/strict";
import {
  createPayrollState, validateEmployee, buildPayrollRun, approvePayrollRun,
  markPayrollRunPaid, buildPayrollAccountingEntry, summarizePayrollItems,
} from "../js/payroll-core.js";

console.log("— Module Paie —");
const state = createPayrollState("MA");
const employee = {
  id: "emp-1", employeeNo: "MZ-001", firstName: "Amina", lastName: "Test",
  hireDate: "2025-01-15", baseSalary: 10000, currency: "MAD", active: true,
  elements: [
    { id: "e1", label: "Prime mensuelle", kind: "earning", amount: 500 },
    { id: "e2", label: "Retenue contractuelle", kind: "deduction", amount: 250 },
    { id: "e3", label: "Charge employeur saisie", kind: "employer_charge", amount: 300 },
  ],
};
assert.equal(validateEmployee(employee).ok, true);
assert.equal(validateEmployee({ ...employee, baseSalary: -1 }).ok, false);
assert.equal(validateEmployee({ ...employee, payFrequency: "hourly" }).ok, false);
state.employees.push(employee);
state.absences.push({ id: "a1", employeeId: "emp-1", startDate: "2026-12-05", period: "2026-12", status: "approved", deductionAmount: 100 });
const result = buildPayrollRun(state, "2026-12", { countryCode: "MA", currency: "MAD" });
assert.equal(result.ok, true);
assert.equal(buildPayrollRun(state, "2026-12", { countryCode: "MA", currency: "XOF" }).ok, false, "une paie ne doit pas mélanger les devises");
assert.equal(result.run.totals.gross, 10500);
assert.equal(result.run.totals.deductions, 350);
assert.equal(result.run.totals.net, 10150);
assert.equal(result.run.totals.employerCharges, 300);
assert.equal(result.run.totals.employerCost, 10800);
state.runs.push(result.run);
assert.equal(summarizePayrollItems(result.run.items).headcount, 1);
assert.equal(approvePayrollRun(result.run, "admin").ok, true);
assert.equal(markPayrollRunPaid(result.run, "VIR-001").ok, true);
const accounting = buildPayrollAccountingEntry(result.run, {
  salaryExpense: "6171", employerChargeExpense: "6174", employeePayable: "4432",
  employeeDeductionsPayable: "4471", employerContributionsPayable: "4472", journal: "OD",
});
assert.equal(accounting.ok, true);
const debit = accounting.entry.lines.reduce((sum, line) => sum + line.debit, 0);
const credit = accounting.entry.lines.reduce((sum, line) => sum + line.credit, 0);
assert.equal(debit, credit);
assert.equal(buildPayrollRun(state, "2026-12").ok, false, "une seconde paie ne doit pas être créée pour la même période");
assert.equal(approvePayrollRun(result.run).ok, false, "une paie validée ne doit pas être validée deux fois");
assert.equal(markPayrollRunPaid({ status: "draft" }).ok, false);
assert.equal(buildPayrollAccountingEntry({ ...result.run, accountingEntryId: 4 }, { salaryExpense: "1", employeePayable: "2", journal: "OD" }).ok, false);
console.log("✓ Salariés, éléments de paie, absences, validation, paiement et équilibrage comptable vérifiés.");
