// MIZANE — Moteur de paie indépendant des barèmes nationaux non vérifiés.
export const PAYROLL_RULE_STATUSES = Object.freeze({
  research_required: "Recherche juridique requise",
  review_required: "Validation juridique requise",
  validated: "Paramètres documentés et validés en interne",
});

export function createPayrollState(countryCode = "SN") {
  return {
    version: 1,
    countryCode: String(countryCode || "SN").toUpperCase(),
    employees: [],
    absences: [],
    runs: [],
    accounting: {
      salaryExpense: "",
      employerChargeExpense: "",
      employeePayable: "",
      employeeDeductionsPayable: "",
      employerContributionsPayable: "",
      journal: "OD",
    },
    countryRules: {},
  };
}

export function normalizePayrollState(value, countryCode = "SN") {
  const base = createPayrollState(countryCode);
  if (!value || typeof value !== "object" || Array.isArray(value)) return base;
  return {
    ...base,
    ...value,
    version: 1,
    employees: Array.isArray(value.employees) ? value.employees : [],
    absences: Array.isArray(value.absences) ? value.absences : [],
    runs: Array.isArray(value.runs) ? value.runs : [],
    accounting: { ...base.accounting, ...(value.accounting || {}) },
    countryRules: value.countryRules && typeof value.countryRules === "object" ? value.countryRules : {},
  };
}

const round2 = value => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const nonNegative = value => Number.isFinite(Number(value)) && Number(value) >= 0;
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function validateEmployee(employee) {
  const errors = [];
  if (!String(employee?.firstName || "").trim()) errors.push("Le prénom est obligatoire.");
  if (!String(employee?.lastName || "").trim()) errors.push("Le nom est obligatoire.");
  if (!String(employee?.employeeNo || "").trim()) errors.push("Le matricule est obligatoire.");
  if (!validDate(employee?.hireDate)) errors.push("La date d'embauche doit être une date valide.");
  if (!nonNegative(employee?.baseSalary) || Number(employee.baseSalary) <= 0) errors.push("Le salaire de base doit être supérieur à zéro.");
  if ((employee?.payFrequency || "monthly") !== "monthly") errors.push("La périodicité mensuelle est la seule prise en charge dans cette version.");
  const elements = Array.isArray(employee?.elements) ? employee.elements : [];
  for (const [index, element] of elements.entries()) {
    if (!String(element.label || "").trim()) errors.push("Chaque élément de paie doit avoir un libellé.");
    if (!["earning", "deduction", "employer_charge"].includes(element.kind)) errors.push("Type d'élément de paie invalide.");
    if (!nonNegative(element.amount)) errors.push("Un montant d'élément de paie est invalide (ligne " + (index + 1) + ").");
  }
  return { ok: errors.length === 0, errors };
}

export function calculatePayrollEmployee(employee, { period, absences = [] } = {}) {
  const elements = (employee.elements || []).filter(item => item.active !== false);
  const earnings = elements.filter(item => item.kind === "earning").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const deductions = elements.filter(item => item.kind === "deduction").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const employerCharges = elements.filter(item => item.kind === "employer_charge").reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const approvedAbsenceDeduction = absences
    .filter(item => item.employeeId === employee.id && item.status === "approved" && item.period === period)
    .reduce((sum, item) => sum + Number(item.deductionAmount || 0), 0);
  const baseSalary = Number(employee.baseSalary || 0);
  const gross = round2(baseSalary + earnings);
  const employeeDeductions = round2(deductions + approvedAbsenceDeduction);
  return {
    employeeId: employee.id,
    employeeNo: employee.employeeNo,
    employeeName: [employee.firstName, employee.lastName].filter(Boolean).join(" "),
    position: employee.position || "",
    baseSalary: round2(baseSalary),
    additionalEarnings: round2(earnings),
    grossEarnings: gross,
    employeeDeductions,
    employerCharges: round2(employerCharges),
    netPay: round2(gross - employeeDeductions),
    currency: employee.currency || "XXX",
    breakdown: elements.map(item => ({ ...item })),
    absenceDeduction: round2(approvedAbsenceDeduction),
  };
}

export function buildPayrollRun(state, period, { countryCode, currency } = {}) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(period || ""))) {
    return { ok: false, errors: ["La période doit être au format AAAA-MM."] };
  }
  const employees = state.employees.filter(employee => employee.active !== false);
  if (!employees.length) return { ok: false, errors: ["Aucun salarié actif à inclure dans la paie."] };
  const errors = [];
  const expectedCurrency = String(currency || employees[0]?.currency || "XXX").toUpperCase();
  if (employees.some(employee => String(employee.currency || expectedCurrency).toUpperCase() !== expectedCurrency)) {
    errors.push("Tous les salariés d’une même paie doivent utiliser la devise de la société (" + expectedCurrency + ").");
  }
  const seen = new Set();
  for (const employee of employees) {
    const validation = validateEmployee(employee);
    errors.push(...validation.errors.map(message => employee.employeeNo + " : " + message));
    if (seen.has(employee.employeeNo)) errors.push("Matricule en doublon : " + employee.employeeNo + ".");
    seen.add(employee.employeeNo);
  }
  if (errors.length) return { ok: false, errors };
  if (state.runs.some(run => run.period === period && run.status !== "cancelled")) {
    return { ok: false, errors: ["Une paie existe déjà pour cette période. Ouvrez-la pour la consulter ou la compléter."] };
  }
  const items = employees.map(employee => calculatePayrollEmployee(employee, { period, absences: state.absences }));
  const totals = summarizePayrollItems(items);
  return {
    ok: true,
    run: {
      id: globalThis.crypto?.randomUUID?.() || "pay-" + Date.now() + "-" + Math.random().toString(16).slice(2),
      period,
      countryCode: String(countryCode || state.countryCode || "SN").toUpperCase(),
      currency: expectedCurrency,
      status: "draft",
      items,
      totals,
      createdAt: new Date().toISOString(),
      approvedAt: null,
      paidAt: null,
      accountingEntryId: null,
      legalNotice: "Calcul établi à partir des éléments saisis. Aucun barème légal national non validé n'a été appliqué.",
    },
  };
}

export function summarizePayrollItems(items = []) {
  return items.reduce((totals, item) => ({
    headcount: totals.headcount + 1,
    gross: round2(totals.gross + Number(item.grossEarnings || 0)),
    deductions: round2(totals.deductions + Number(item.employeeDeductions || 0)),
    employerCharges: round2(totals.employerCharges + Number(item.employerCharges || 0)),
    net: round2(totals.net + Number(item.netPay || 0)),
    employerCost: round2(totals.employerCost + Number(item.grossEarnings || 0) + Number(item.employerCharges || 0)),
  }), { headcount: 0, gross: 0, deductions: 0, employerCharges: 0, net: 0, employerCost: 0 });
}

export function approvePayrollRun(run, approvedBy = "") {
  if (!run || run.status !== "draft") return { ok: false, errors: ["Seule une paie en brouillon peut être validée."] };
  if (!Array.isArray(run.items) || !run.items.length) return { ok: false, errors: ["La paie ne contient aucun salarié."] };
  if (run.items.some(item => Number(item.netPay) < 0)) return { ok: false, errors: ["La paie contient un net négatif : validation refusée."] };
  run.status = "approved";
  run.approvedAt = new Date().toISOString();
  run.approvedBy = approvedBy || null;
  return { ok: true, run };
}

export function markPayrollRunPaid(run, paymentReference = "") {
  if (!run || run.status !== "approved") return { ok: false, errors: ["Seule une paie validée peut être marquée comme payée."] };
  run.status = "paid";
  run.paidAt = new Date().toISOString();
  run.paymentReference = String(paymentReference || "").trim();
  return { ok: true, run };
}

export function buildPayrollAccountingEntry(run, mapping) {
  const required = ["salaryExpense", "employeePayable", "journal"];
  const missing = required.filter(key => !String(mapping?.[key] || "").trim());
  if (run?.totals?.employerCharges > 0 && !String(mapping?.employerChargeExpense || "").trim()) missing.push("employerChargeExpense");
  if (run?.totals?.deductions > 0 && !String(mapping?.employeeDeductionsPayable || "").trim()) missing.push("employeeDeductionsPayable");
  if (run?.totals?.employerCharges > 0 && !String(mapping?.employerContributionsPayable || "").trim()) missing.push("employerContributionsPayable");
  if (missing.length) return { ok: false, errors: ["Comptes comptables manquants : " + missing.join(", ") + "."] };
  if (!run || !["approved", "paid"].includes(run.status)) return { ok: false, errors: ["La paie doit être validée avant sa comptabilisation."] };
  if (run.accountingEntryId) return { ok: false, errors: ["Cette paie est déjà liée à une écriture comptable."] };
  const lines = [];
  const add = (account, label, debit, credit) => {
    const d = round2(debit), c = round2(credit);
    if (d || c) lines.push({ account: String(account), label, debit: d, credit: c });
  };
  add(mapping.salaryExpense, "Salaires bruts — paie " + run.period, run.totals.gross, 0);
  add(mapping.employerChargeExpense, "Charges patronales — paie " + run.period, run.totals.employerCharges, 0);
  add(mapping.employeePayable, "Net à payer aux salariés — paie " + run.period, 0, run.totals.net);
  add(mapping.employeeDeductionsPayable, "Retenues salariales — paie " + run.period, 0, run.totals.deductions);
  add(mapping.employerContributionsPayable, "Cotisations patronales dues — paie " + run.period, 0, run.totals.employerCharges);
  return {
    ok: true,
    entry: {
      date: run.period + "-01",
      journal: mapping.journal,
      reference: "PAIE-" + run.period,
      lines,
    },
  };
}
