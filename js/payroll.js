// MIZANE — Interface de gestion de la paie.
import { COUNTRIES, getCountry } from "./countries.js";
import { postEntry } from "./accounting.js";
import { saveStore } from "./db.js";
import { printHTML } from "./print.js";
import { store, planAccounts, $app, $modalContent, toast, esc, openModal, closeModal } from "./state.js";
import {
  createPayrollState, normalizePayrollState, validateEmployee, buildPayrollRun,
  approvePayrollRun, markPayrollRunPaid, buildPayrollAccountingEntry, PAYROLL_RULE_STATUSES,
} from "./payroll-core.js";
import { loadPayrollState, savePayrollState } from "./payroll-cloud.js";

let payrollState = createPayrollState();
let payrollContext = null;
let payrollLoadError = "";
let persistedPayrollState = createPayrollState();
const clonePayroll = value => JSON.parse(JSON.stringify(value));
let activeTab = "dashboard";
let payrollPersisting = false;

const currentPeriod = () => new Date().toISOString().slice(0, 7);
const fmt = (value, currency = store.settings.currency) => {
  try { return new Intl.NumberFormat(store.settings.locale || "fr-FR", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value || 0)); }
  catch { return Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " " + currency; }
};
const countryName = code => getCountry(code)?.name || code;
const statusLabel = status => ({ draft: "Brouillon", approved: "Validée", paid: "Payée", cancelled: "Annulée" }[status] || status);
const statusClass = status => status === "paid" ? "payroll-status-success" : status === "approved" ? "payroll-status-approved" : "payroll-status-draft";
const accountOptions = (selected, type = "") => '<option value="">— Choisir un compte —</option>' + planAccounts.filter(account => !type || account.type === type).map(account =>
  '<option value="' + esc(account.code) + '"' + (String(selected || "") === String(account.code) ? " selected" : "") + '>' + esc(account.code + " · " + account.label) + '</option>'
).join("");

export async function initPayroll() {
  payrollLoadError = "";
  try {
    const result = await loadPayrollState(store.settings.country);
    payrollState = normalizePayrollState(result.state, store.settings.country);
    payrollContext = result.context;
    if (payrollContext.mode === "local") store.payroll = payrollState;
    else if (Object.prototype.hasOwnProperty.call(store, "payroll")) { delete store.payroll; saveStore(store); }
    persistedPayrollState = clonePayroll(payrollState);
  } catch (error) {
    payrollLoadError = error?.message || "Chargement des données de paie impossible.";
    payrollContext = null;
  }
}

async function persistPayroll(message = "Modifications de paie enregistrées.") {
  if (payrollPersisting) return false;
  payrollPersisting = true;
  try {
    const result = await savePayrollState(payrollState, payrollContext);
    if (result?.version != null && payrollContext) payrollContext.version = result.version;
    if (payrollContext?.mode === "local") store.payroll = payrollState;
    persistedPayrollState = clonePayroll(payrollState);
    toast(message);
    renderPayroll();
    return true;
  } catch (error) {
    toast("Enregistrement refusé : " + (error?.message || "erreur inconnue"), 6000);
    if (payrollContext?.mode === "cloud") await initPayroll();
    else { payrollState = clonePayroll(persistedPayrollState); store.payroll = payrollState; }
    renderPayroll();
    return false;
  } finally {
    payrollPersisting = false;
  }
}

export async function refreshPayrollFromCloud() {
  if (payrollPersisting) return false;
  await initPayroll();
  return true;
}

function countryRule() {
  const code = store.settings.country || payrollState.countryCode || "SN";
  const existing = payrollState.countryRules[code] || {};
  return {
    countryCode: code,
    status: existing.status || "research_required",
    effectiveFrom: existing.effectiveFrom || "",
    sourceReference: existing.sourceReference || "",
    reviewerNote: existing.reviewerNote || "",
  };
}

function payrollHeader() {
  const country = countryName(store.settings.country);
  return `
    <div class="payroll-heading">
      <div><p class="eyebrow">Gestion des ressources humaines et rémunérations</p><h1>Paie</h1><p class="muted">Dossier de paie de <strong>${esc(store.settings.companyName)}</strong> · ${esc(country)} · ${esc(store.settings.currency)}</p></div>
      <div class="payroll-heading-meta"><span class="tag">Multi-pays</span><span class="tag">Données confidentielles</span></div>
    </div>
    <nav class="payroll-tabs" aria-label="Navigation du module Paie">
      ${[["dashboard","Vue d'ensemble"],["employees","Employés"],["runs","Préparation de la paie"],["absences","Absences et congés"],["settings","Paramètres"]].map(([id,label]) => '<button type="button" data-payroll-tab="' + id + '" class="' + (activeTab === id ? "active" : "") + '">' + label + '</button>').join("")}
    </nav>`;
}

function dashboardView() {
  const employees = payrollState.employees.filter(item => item.active !== false);
  const runs = [...payrollState.runs].sort((a,b) => String(b.period).localeCompare(String(a.period)));
  const latest = runs[0];
  const totals = latest?.totals || { gross:0, net:0, employerCost:0, headcount:0 };
  const rule = countryRule();
  const pending = payrollState.absences.filter(item => item.status === "pending").length;
  return `
    <div class="grid cols-3 payroll-kpis">
      <section class="card kpi"><div class="value">${employees.length}</div><div class="label">Employés actifs</div></section>
      <section class="card kpi"><div class="value">${runs.length}</div><div class="label">Périodes préparées</div></section>
      <section class="card kpi"><div class="value">${pending}</div><div class="label">Absences à valider</div></section>
    </div>
    <section class="card payroll-legal-alert">
      <div class="payroll-card-head"><div><p class="eyebrow">Conformité nationale</p><h2>${esc(countryName(rule.countryCode))}</h2></div><span class="tag amber">${esc(PAYROLL_RULE_STATUSES[rule.status] || PAYROLL_RULE_STATUSES.research_required)}</span></div>
      <p>Le profil de paie de ce pays est présent dans MIZANE, mais aucun barème légal n'est appliqué automatiquement tant que les textes, taux, plafonds et dates d'effet ne sont pas vérifiés et documentés.</p>
      <button type="button" class="secondary small" data-payroll-tab="settings">Consulter les paramètres nationaux</button>
    </section>
    <section class="card">
      <div class="payroll-card-head"><div><p class="eyebrow">Dernière période</p><h2>${latest ? "Paie de " + esc(latest.period) : "Aucune paie préparée"}</h2></div>${latest ? '<span class="payroll-status ' + statusClass(latest.status) + '">' + statusLabel(latest.status) + '</span>' : ""}</div>
      ${latest ? '<div class="grid cols-3"><div><span class="muted">Brut</span><strong class="payroll-metric">' + fmt(totals.gross, latest.currency) + '</strong></div><div><span class="muted">Net à payer</span><strong class="payroll-metric">' + fmt(totals.net, latest.currency) + '</strong></div><div><span class="muted">Coût employeur</span><strong class="payroll-metric">' + fmt(totals.employerCost, latest.currency) + '</strong></div></div><p class="muted">' + totals.headcount + ' salarié(s) · ' + esc(latest.legalNotice || "") + '</p>' : '<p class="muted">Ajoutez les salariés puis préparez la première période de paie.</p>'}
      <div class="actions"><button type="button" data-payroll-tab="employees">Gérer les employés</button><button type="button" class="secondary" data-payroll-tab="runs">Préparer une paie</button></div>
    </section>
    <section class="card"><h2>Historique récent</h2>${runs.length ? '<div class="table-wrap"><table><thead><tr><th>Période</th><th>Effectif</th><th>Brut</th><th>Net à payer</th><th>État</th></tr></thead><tbody>' + runs.slice(0,6).map(run => '<tr><td>' + esc(run.period) + '</td><td>' + run.totals.headcount + '</td><td class="num">' + fmt(run.totals.gross,run.currency) + '</td><td class="num">' + fmt(run.totals.net,run.currency) + '</td><td><span class="payroll-status ' + statusClass(run.status) + '">' + statusLabel(run.status) + '</span></td></tr>').join("") + '</tbody></table></div>' : '<p class="muted">Aucun historique pour cette société.</p>'}</section>`;
}

function employeeView() {
  const employees = [...payrollState.employees].sort((a,b) => String(a.lastName).localeCompare(String(b.lastName)));
  return `
    <section class="card"><div class="payroll-card-head"><div><p class="eyebrow">Registre du personnel</p><h2>Employés</h2></div><button type="button" data-payroll-add-employee>+ Ajouter un employé</button></div>
    <p class="muted">Les informations individuelles sont accessibles uniquement aux rôles autorisés sur cette société.</p>
    ${employees.length ? '<div class="table-wrap"><table><thead><tr><th>Matricule</th><th>Nom</th><th>Fonction</th><th>Embauche</th><th class="num">Salaire de base</th><th>Statut</th><th>Actions</th></tr></thead><tbody>' + employees.map(employee => '<tr><td>' + esc(employee.employeeNo) + '</td><td><strong>' + esc(employee.firstName + " " + employee.lastName) + '</strong><br><span class="muted">' + esc(employee.email || "") + '</span></td><td>' + esc(employee.position || "—") + '</td><td>' + esc(employee.hireDate || "—") + '</td><td class="num">' + fmt(employee.baseSalary,employee.currency) + '</td><td>' + (employee.active === false ? '<span class="tag red">Inactif</span>' : '<span class="tag">Actif</span>') + '</td><td><button type="button" class="secondary small" data-payroll-edit-employee="' + esc(employee.id) + '">Modifier</button> <button type="button" class="secondary small" data-payroll-toggle-employee="' + esc(employee.id) + '">' + (employee.active === false ? "Réactiver" : "Désactiver") + '</button> <button type="button" class="secondary small danger" data-payroll-delete-employee="' + esc(employee.id) + '">Supprimer</button></td></tr>').join("") + '</tbody></table></div>' : '<p class="muted">Aucun employé enregistré. Ajoutez le premier dossier pour commencer.</p>'}
    </section>`;
}

function runsView() {
  const runs = [...payrollState.runs].sort((a,b) => String(b.period).localeCompare(String(a.period)));
  const employees = payrollState.employees.filter(item => item.active !== false);
  return `
    <section class="card"><p class="eyebrow">Cycle mensuel</p><h2>Préparer une période de paie</h2>
      <p class="muted">MIZANE calcule les éléments contractuels saisis et les retenues manuelles validées. Les barèmes sociaux et fiscaux nationaux non vérifiés restent désactivés.</p>
      <p class="muted">Avant la première comptabilisation, configurez les cinq comptes de paie dans les paramètres comptables.</p>
      <div class="actions"><button type="button" class="secondary small" data-payroll-tab="settings">Configurer les comptes comptables</button></div>
      <form id="payroll-run-form" class="row"><div><label for="payroll-period">Période</label><input id="payroll-period" name="period" type="month" value="${currentPeriod()}" required></div><div><label>Salariés actifs</label><input value="${employees.length}" disabled></div><div class="nogrow"><button type="submit" ${employees.length ? "" : "disabled"}>Préparer la paie</button></div></form>
    </section>
    <section class="card"><h2>Historique des paies</h2>
      ${runs.length ? runs.map(run => `
        <article class="payroll-run-card">
          <div class="payroll-card-head"><div><h3>Paie ${esc(run.period)}</h3><span class="muted">${run.totals.headcount} salarié(s) · ${esc(run.countryCode)} · ${esc(run.currency)}</span></div><span class="payroll-status ${statusClass(run.status)}">${statusLabel(run.status)}</span></div>
          <div class="grid cols-3"><div><span class="muted">Brut</span><strong>${fmt(run.totals.gross,run.currency)}</strong></div><div><span class="muted">Net</span><strong>${fmt(run.totals.net,run.currency)}</strong></div><div><span class="muted">Coût employeur</span><strong>${fmt(run.totals.employerCost,run.currency)}</strong></div></div>
          <p class="muted">${esc(run.legalNotice || "")}</p>
          <div class="actions">
            <button type="button" class="secondary small" data-payroll-run-details="${esc(run.id)}">Détail et bulletins</button><button type="button" class="secondary small" data-payroll-export="${esc(run.id)}">Exporter l’état CSV</button><button type="button" class="secondary small" data-payroll-print-run="${esc(run.id)}">Imprimer l’état</button>
            ${run.status === "draft" ? '<button type="button" class="small" data-payroll-approve="' + esc(run.id) + '">Valider la paie</button>' : ""}
            ${run.status === "approved" ? '<button type="button" class="small" data-payroll-paid="' + esc(run.id) + '">Marquer comme payée</button>' : ""}
            ${["approved","paid"].includes(run.status) && !run.accountingEntryId ? '<button type="button" class="secondary small" data-payroll-account="' + esc(run.id) + '">Comptabiliser</button>' : ""}
            ${run.accountingEntryId ? '<span class="tag">Écriture #' + esc(run.accountingEntryId) + '</span>' : ""}
          </div>
        </article>`).join("") : '<p class="muted">Aucune paie. Choisissez une période pour générer un premier brouillon.</p>'}
    </section>`;
}

function absencesView() {
  const employees = payrollState.employees.filter(item => item.active !== false);
  const rows = [...payrollState.absences].sort((a,b) => String(b.startDate).localeCompare(String(a.startDate)));
  return `
    <section class="card"><p class="eyebrow">Suivi du temps</p><h2>Enregistrer une absence ou un congé</h2>
      <form id="payroll-absence-form">
        <div class="row"><div><label for="absence-employee">Employé</label><select id="absence-employee" name="employeeId" required><option value="">— Sélectionner —</option>${employees.map(employee => '<option value="' + esc(employee.id) + '">' + esc(employee.employeeNo + " · " + employee.firstName + " " + employee.lastName) + '</option>').join("")}</select></div><div><label for="absence-type">Type</label><select id="absence-type" name="type"><option value="annual">Congé annuel</option><option value="sick">Maladie</option><option value="unpaid">Absence non rémunérée</option><option value="other">Autre</option></select></div><div><label for="absence-date">Date de début</label><input id="absence-date" name="startDate" type="date" required></div><div><label for="absence-period">Période de paie concernée</label><input id="absence-period" name="period" type="month" value="${currentPeriod()}" required></div></div>
        <div class="row"><div><label for="absence-days">Nombre de jours</label><input id="absence-days" name="days" type="number" min="0.5" step="0.5" value="1" required></div><div><label for="absence-deduction">Retenue à appliquer (montant)</label><input id="absence-deduction" name="deductionAmount" type="number" min="0" step="0.01" value="0" required></div><div><label for="absence-status">Validation</label><select id="absence-status" name="status"><option value="pending">En attente</option><option value="approved">Approuvée</option></select></div></div>
        <label for="absence-note">Motif / référence</label><input id="absence-note" name="note" maxlength="240" placeholder="Référence interne ou observation">
        <div class="actions"><button type="submit" ${employees.length ? "" : "disabled"}>Enregistrer l'absence</button></div>
      </form>
      <p class="warn">Aucune retenue n'est calculée automatiquement à partir du nombre de jours : le montant est saisi et validé par le gestionnaire selon les règles applicables.</p>
    </section>
    <section class="card"><h2>Historique des absences</h2>
      ${rows.length ? '<div class="table-wrap"><table><thead><tr><th>Employé</th><th>Type</th><th>Date</th><th>Jours</th><th class="num">Retenue</th><th>État</th><th></th></tr></thead><tbody>' + rows.map(item => { const employee=payrollState.employees.find(e=>e.id===item.employeeId); return '<tr><td>' + esc(employee ? employee.firstName + " " + employee.lastName : "Employé archivé") + '</td><td>' + esc(item.type) + '</td><td>' + esc(item.startDate) + '</td><td>' + esc(item.days) + '</td><td class="num">' + fmt(item.deductionAmount) + '</td><td>' + (item.status === "approved" ? '<span class="tag">Approuvée</span>' : '<span class="tag amber">En attente</span>') + '</td><td>' + (item.status === "pending" ? '<button class="secondary small" type="button" data-payroll-approve-absence="' + esc(item.id) + '">Approuver</button>' : "") + '</td></tr>'; }).join("") + '</tbody></table></div>' : '<p class="muted">Aucune absence enregistrée.</p>'}
    </section>`;
}

function settingsView() {
  const rule = countryRule();
  const mapping = payrollState.accounting;
  return `
    <section class="card"><p class="eyebrow">Profil national</p><h2>Règles sociales et fiscales</h2>
      <p class="muted">Le profil sélectionné suit le pays de la société. Les barèmes sont désactivés par défaut et doivent être documentés pour chaque période d'application.</p>
      <div class="row"><div><label>Pays de la société</label><input value="${esc(countryName(rule.countryCode))} (${esc(rule.countryCode)})" disabled></div><div><label>État du dossier</label><select id="payroll-rule-status">${Object.entries(PAYROLL_RULE_STATUSES).map(([value,label]) => '<option value="' + value + '"' + (rule.status === value ? " selected" : "") + '>' + esc(label) + '</option>').join("")}</select></div><div><label>Date d'effet documentée</label><input id="payroll-rule-date" type="date" value="${esc(rule.effectiveFrom)}"></div></div>
      <label>Référence juridique (URL ou référence officielle)</label><input id="payroll-rule-source" maxlength="500" value="${esc(rule.sourceReference)}" placeholder="Texte officiel, administration, bulletin ou URL">
      <label>Note de validation interne</label><textarea id="payroll-rule-note" rows="3" maxlength="2000" placeholder="Périmètre, date de consultation, dispositions vérifiées…">${esc(rule.reviewerNote)}</textarea>
      <p class="warn">Le statut « validé en interne » documente une revue par l'entreprise ; il ne remplace pas un avis juridique et n'active pas, à lui seul, des taux automatiques dans le moteur.</p>
      <button type="button" data-payroll-save-rule>Enregistrer le dossier national</button>
    </section>
    <section class="card"><p class="eyebrow">Intégration comptable</p><h2>Comptes de paie</h2>
      <p class="muted">Les comptes doivent être sélectionnés dans le plan comptable actif. Aucun numéro de compte n'est imposé par MIZANE.</p>
      <div class="grid cols-2">
        <div><label>Charges de salaires</label><select id="payroll-account-salary">${accountOptions(mapping.salaryExpense, "expense")}</select></div>
        <div><label>Charges patronales</label><select id="payroll-account-employer-expense">${accountOptions(mapping.employerChargeExpense, "expense")}</select></div>
        <div><label>Net à payer aux salariés</label><select id="payroll-account-payable">${accountOptions(mapping.employeePayable, "liability")}</select></div>
        <div><label>Retenues salariales à reverser</label><select id="payroll-account-deductions">${accountOptions(mapping.employeeDeductionsPayable, "liability")}</select></div>
        <div><label>Cotisations patronales à reverser</label><select id="payroll-account-employer-payable">${accountOptions(mapping.employerContributionsPayable, "liability")}</select></div>
        <div><label>Journal</label><select id="payroll-account-journal">${["OD","BAN","CAI"].map(value => '<option value="' + value + '"' + (mapping.journal === value ? " selected" : "") + '>' + value + '</option>').join("")}</select></div>
      </div>
      <button type="button" data-payroll-save-accounting>Enregistrer les comptes</button>
    </section>
    <section class="card"><h2>Protection et portée</h2><p>Mode de stockage : <strong>${payrollContext?.mode === "cloud" ? "Coffre privé de l'entreprise (Supabase)" : "Stockage local de cet appareil"}</strong>.</p><p class="muted">Les données cloud sont réservées aux membres actifs ayant le rôle Administrateur ou Comptable. Le rôle Lecteur ne peut ni ouvrir cette rubrique ni lire les données de paie.</p><p class="muted">Pays disponibles dans le référentiel : ${COUNTRIES.filter(country => country.code !== "OTHER").length}. Chaque pays démarre avec un dossier juridique à vérifier.</p></section>`;
}

function exportPayrollRun(run) {
  if (!run) return;
  const columns = ["periode","pays","matricule","salarie","brut","retenues","charges_patronales","net_a_payer","devise","statut"];
  const rows = run.items.map(item => [
    run.period, run.countryCode, item.employeeNo, item.employeeName,
    item.grossEarnings, item.employeeDeductions, item.employerCharges,
    item.netPay, run.currency, statusLabel(run.status),
  ]);
  const quote = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
  const csv = [columns.map(quote).join(";"), ...rows.map(row => row.map(quote).join(";"))].join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "mizane-etat-paie-" + run.period + ".csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function printPayrollRun(run) {
  if (!run) return;
  const rows = run.items.map(item => '<tr><td>' + esc(item.employeeNo) + '</td><td>' + esc(item.employeeName) + '</td><td class="num">' + fmt(item.grossEarnings,run.currency) + '</td><td class="num">' + fmt(item.employeeDeductions,run.currency) + '</td><td class="num">' + fmt(item.employerCharges,run.currency) + '</td><td class="num">' + fmt(item.netPay,run.currency) + '</td></tr>').join("");
  const html = `
    <div class="print-doc payroll-run-print">
      <div class="print-head">${esc(store.settings.companyName)} — État récapitulatif de paie</div>
      <p><strong>Période :</strong> ${esc(run.period)} · <strong>Pays :</strong> ${esc(countryName(run.countryCode))} · <strong>Devise :</strong> ${esc(run.currency)}</p>
      <p><strong>Statut :</strong> ${esc(statusLabel(run.status))} · <strong>Effectif :</strong> ${run.totals.headcount}</p>
      <table><thead><tr><th>Matricule</th><th>Salarié</th><th class="num">Brut</th><th class="num">Retenues</th><th class="num">Charges patronales</th><th class="num">Net à payer</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><th colspan="2">Totaux</th><th class="num">${fmt(run.totals.gross,run.currency)}</th><th class="num">${fmt(run.totals.deductions,run.currency)}</th><th class="num">${fmt(run.totals.employerCharges,run.currency)}</th><th class="num">${fmt(run.totals.net,run.currency)}</th></tr></tfoot></table>
      <p><strong>Coût total employeur :</strong> ${fmt(run.totals.employerCost,run.currency)}</p>
      <p class="warn">${esc(run.legalNotice || "État établi à partir des éléments enregistrés dans MIZANE.")}</p>
      <p class="print-foot">Document interne · Généré le ${new Date().toLocaleDateString("fr-FR")}</p>
    </div>`;
  printHTML("État de paie " + run.period, html);
}

function runDetails(run) {
  if (!run) return;
  const rows = run.items.map(item => '<tr><td>' + esc(item.employeeNo) + '</td><td>' + esc(item.employeeName) + '</td><td class="num">' + fmt(item.grossEarnings,run.currency) + '</td><td class="num">' + fmt(item.employeeDeductions,run.currency) + '</td><td class="num">' + fmt(item.employerCharges,run.currency) + '</td><td class="num"><strong>' + fmt(item.netPay,run.currency) + '</strong></td><td><button type="button" class="secondary small" data-payroll-slip="' + esc(run.id) + '" data-payroll-employee="' + esc(item.employeeId) + '">Bulletin</button></td></tr>').join("");
  openModal(`
    <div class="payroll-modal-head"><div><p class="eyebrow">État de paie</p><h2>Paie ${esc(run.period)}</h2></div><button type="button" class="secondary small" data-close>Fermer</button></div>
    <p class="muted">${esc(run.legalNotice || "")}</p>
    <div class="table-wrap"><table><thead><tr><th>Matricule</th><th>Salarié</th><th class="num">Brut</th><th class="num">Retenues</th><th class="num">Charges patronales</th><th class="num">Net</th><th>Bulletin</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="grid cols-3"><div><span class="muted">Brut</span><strong>${fmt(run.totals.gross,run.currency)}</strong></div><div><span class="muted">Net</span><strong>${fmt(run.totals.net,run.currency)}</strong></div><div><span class="muted">Coût employeur</span><strong>${fmt(run.totals.employerCost,run.currency)}</strong></div></div>`);
}

function printPayslip(run, item) {
  const employee = payrollState.employees.find(value => value.id === item.employeeId) || {};
  const elementRows = (item.breakdown || []).map(line => '<tr><td>' + esc(line.label) + '</td><td>' + esc(line.kind === "earning" ? "Gain" : line.kind === "deduction" ? "Retenue" : "Charge patronale") + '</td><td class="num">' + fmt(line.amount,run.currency) + '</td></tr>').join("");
  const html = `
    <div class="print-doc payroll-slip">
      <div class="print-head">${esc(store.settings.companyName)} — Bulletin de paie</div>
      <p><strong>Période :</strong> ${esc(run.period)} · <strong>Pays :</strong> ${esc(countryName(run.countryCode))}</p>
      <table><tbody><tr><th>Matricule</th><td>${esc(item.employeeNo)}</td><th>Salarié</th><td>${esc(item.employeeName)}</td></tr><tr><th>Fonction</th><td>${esc(employee.position || item.position || "—")}</td><th>Date d'embauche</th><td>${esc(employee.hireDate || "—")}</td></tr></tbody></table>
      <h2>Éléments de rémunération</h2><table><thead><tr><th>Libellé</th><th>Nature</th><th class="num">Montant</th></tr></thead><tbody><tr><td>Salaire de base</td><td>Gain</td><td class="num">${fmt(item.baseSalary,run.currency)}</td></tr>${elementRows}<tr class="total"><td colspan="2">Rémunération brute</td><td class="num">${fmt(item.grossEarnings,run.currency)}</td></tr><tr><td colspan="2">Total des retenues</td><td class="num">${fmt(item.employeeDeductions,run.currency)}</td></tr><tr class="total"><td colspan="2">Net à payer</td><td class="num">${fmt(item.netPay,run.currency)}</td></tr></tbody></table>
      <p class="warn">Document établi à partir des éléments saisis dans MIZANE. Les barèmes légaux non vérifiés n'ont pas été appliqués automatiquement. Vérifiez les obligations applicables dans ${esc(countryName(run.countryCode))}.</p>
      <p class="print-foot">Statut de la paie : ${statusLabel(run.status)} · Généré le ${new Date().toLocaleDateString("fr-FR")}</p>
    </div>`;
  printHTML("Bulletin de paie", html);
}

function employeeForm(employee = null) {
  const item = employee || {};
  const elements = item.elements || [];
  const first = kind => elements.find(element => element.kind === kind) || {};
  openModal(`
    <div class="payroll-modal-head"><div><p class="eyebrow">Dossier du personnel</p><h2>${employee ? "Modifier un salarié" : "Nouvel employé"}</h2></div><button type="button" class="secondary small" data-close>Fermer</button></div>
    <form id="payroll-employee-form" data-employee-id="${esc(item.id || "")}">
      <div class="row"><div><label>Matricule *</label><input name="employeeNo" required maxlength="40" value="${esc(item.employeeNo || "")}"></div><div><label>Prénom *</label><input name="firstName" required maxlength="100" value="${esc(item.firstName || "")}"></div><div><label>Nom *</label><input name="lastName" required maxlength="100" value="${esc(item.lastName || "")}"></div></div>
      <div class="row"><div><label>Fonction</label><input name="position" maxlength="120" value="${esc(item.position || "")}"></div><div><label>Service</label><input name="department" maxlength="120" value="${esc(item.department || "")}"></div><div><label>Date d'embauche *</label><input name="hireDate" type="date" required value="${esc(item.hireDate || "")}"></div></div>
      <div class="row"><div><label>E-mail</label><input name="email" type="email" maxlength="240" value="${esc(item.email || "")}"></div><div><label>Téléphone</label><input name="phone" maxlength="60" value="${esc(item.phone || "")}"></div><div><label>Type de contrat</label><select name="contractType"><option value="permanent" ${item.contractType === "permanent" || !item.contractType ? "selected" : ""}>CDI / Permanent</option><option value="fixed_term" ${item.contractType === "fixed_term" ? "selected" : ""}>CDD / Durée déterminée</option><option value="temporary" ${item.contractType === "temporary" ? "selected" : ""}>Temporaire</option><option value="intern" ${item.contractType === "intern" ? "selected" : ""}>Stage</option><option value="other" ${item.contractType === "other" ? "selected" : ""}>Autre</option></select></div></div>
      <div class="row"><div><label>Salaire de base *</label><input name="baseSalary" type="number" min="0.01" step="0.01" required value="${esc(item.baseSalary ?? "")}"></div><div><label>Périodicité</label><input value="Mensuelle" disabled></div><div><label>Devise de la société</label><input value="${esc(store.settings.currency)}" disabled></div></div>
      <h3>Éléments récurrents (montants fixes)</h3><p class="muted">Saisissez uniquement les éléments prévus au contrat ou validés par l'entreprise. Les montants légaux nationaux ne sont pas préremplis.</p>
      <div class="row"><div><label>Prime / avantage</label><input name="earningLabel" maxlength="100" value="${esc(first("earning").label || "")}" placeholder="Libellé"></div><div><label>Montant</label><input name="earningAmount" type="number" min="0" step="0.01" value="${esc(first("earning").amount ?? "")}"></div></div>
      <div class="row"><div><label>Retenue salariale</label><input name="deductionLabel" maxlength="100" value="${esc(first("deduction").label || "")}" placeholder="Libellé"></div><div><label>Montant</label><input name="deductionAmount" type="number" min="0" step="0.01" value="${esc(first("deduction").amount ?? "")}"></div></div>
      <div class="row"><div><label>Charge patronale</label><input name="employerLabel" maxlength="100" value="${esc(first("employer_charge").label || "")}" placeholder="Libellé"></div><div><label>Montant</label><input name="employerAmount" type="number" min="0" step="0.01" value="${esc(first("employer_charge").amount ?? "")}"></div></div>
      <p class="warn">Les données bancaires complètes ne sont pas collectées dans ce formulaire. Elles nécessitent un dispositif dédié de gestion et de protection des coordonnées de paiement.</p>
      <div class="actions"><button type="submit">Enregistrer le dossier</button><button type="button" class="secondary" data-close>Annuler</button></div>
    </form>`);
}

function renderPayroll() {
  if (payrollLoadError) {
    $app.innerHTML = payrollHeader() + '<section class="card"><h2>Accès au coffre de paie indisponible</h2><p class="errors">' + esc(payrollLoadError) + '</p><p class="muted">Aucune donnée de paie locale n’a été affichée en remplacement des données cloud.</p><button type="button" class="secondary" data-payroll-reload>Réessayer</button></section>';
    return;
  }
  const views = { dashboard: dashboardView, employees: employeeView, runs: runsView, absences: absencesView, settings: settingsView };
  $app.innerHTML = payrollHeader() + (views[activeTab] || dashboardView)();
  $app.onclick = handlePayrollClick;
  $app.onsubmit = handlePayrollSubmit;
  $modalContent.onclick = handlePayrollClick;
  $modalContent.onsubmit = handlePayrollSubmit;
}

export function viewPayroll() { renderPayroll(); }

async function handlePayrollClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.payrollTab) { activeTab = button.dataset.payrollTab; renderPayroll(); return; }
  if (button.hasAttribute("data-payroll-reload")) { await initPayroll(); renderPayroll(); return; }
  if (button.hasAttribute("data-payroll-add-employee")) { employeeForm(); return; }
  if (button.dataset.payrollEditEmployee) { employeeForm(payrollState.employees.find(item => item.id === button.dataset.payrollEditEmployee)); return; }
  if (button.dataset.payrollToggleEmployee) {
    const employee = payrollState.employees.find(item => item.id === button.dataset.payrollToggleEmployee);
    if (employee) { employee.active = employee.active === false; await persistPayroll("Statut du salarié mis à jour."); }
    return;
  }
  if (button.dataset.payrollDeleteEmployee) {
    const employee = payrollState.employees.find(item => item.id === button.dataset.payrollDeleteEmployee);
    if (!employee) return;
    const hasPayrollHistory = payrollState.runs.some(run => run.items?.some(item => item.employeeId === employee.id));
    const hasAbsenceHistory = payrollState.absences.some(item => item.employeeId === employee.id);
    if (hasPayrollHistory || hasAbsenceHistory) {
      return toast("Suppression impossible : ce salarié est lié à un historique de paie ou d’absence. Désactivez-le pour préserver les justificatifs et l’audit.");
    }
    if (!window.confirm("Supprimer définitivement le dossier de " + employee.firstName + " " + employee.lastName + " ? Cette action est irréversible.")) return;
    payrollState.employees = payrollState.employees.filter(item => item.id !== employee.id);
    await persistPayroll("Dossier salarié supprimé.");
    return;
  }
  if (button.dataset.payrollRunDetails) { runDetails(payrollState.runs.find(run => run.id === button.dataset.payrollRunDetails)); return; }
  if (button.dataset.payrollExport) { exportPayrollRun(payrollState.runs.find(run => run.id === button.dataset.payrollExport)); return; }
  if (button.dataset.payrollPrintRun) { printPayrollRun(payrollState.runs.find(run => run.id === button.dataset.payrollPrintRun)); return; }
  if (button.dataset.payrollApprove) {
    const run = payrollState.runs.find(item => item.id === button.dataset.payrollApprove);
    const result = approvePayrollRun(run, localStorage.getItem("mizane_active_user_v1") || "local");
    if (!result.ok) return toast(result.errors.join(" "));
    await persistPayroll("Paie validée. Les bulletins peuvent être édités.");
    return;
  }
  if (button.dataset.payrollPaid) {
    const run = payrollState.runs.find(item => item.id === button.dataset.payrollPaid);
    const reference = window.prompt("Référence de paiement (facultative) :", "") || "";
    const result = markPayrollRunPaid(run, reference);
    if (!result.ok) return toast(result.errors.join(" "));
    await persistPayroll("Paie marquée comme payée.");
    return;
  }
  if (button.dataset.payrollAccount) {
    const run = payrollState.runs.find(item => item.id === button.dataset.payrollAccount);
    const result = buildPayrollAccountingEntry(run, payrollState.accounting);
    if (!result.ok) {
      if (result.errors.some(message => message.startsWith("Comptes comptables manquants"))) {
        activeTab = "settings";
        renderPayroll();
        toast("Configurez les comptes de paie dans Paramètres, puis relancez la comptabilisation.", 7000);
      } else toast(result.errors.join(" "));
      return;
    }
    const posted = postEntry(store, result.entry);
    if (!posted.ok) return toast("Écriture refusée : " + posted.errors.join(" "));
    run.accountingEntryId = posted.entry.id;
    if (!saveStore(store)) { run.accountingEntryId = null; store.entries.pop(); store.nextId = Math.max(1, Number(store.nextId || 1) - 1); return toast("Écriture annulée : sauvegarde comptable impossible."); }
    const payrollSaved = await persistPayroll("Écriture comptable #" + posted.entry.id + " créée et liée à la paie.");
    if (!payrollSaved) {
      store.entries = (store.entries || []).filter(entry => Number(entry.id) !== Number(posted.entry.id));
      if (!saveStore(store)) {
        toast("La liaison de paie a échoué et l’écriture comptable n’a pas pu être annulée localement. Une synchronisation comptable est lancée pour préserver l’écriture.", 7000);
        window.dispatchEvent(new Event("mizane:billing-changed"));
      }
      return;
    }
    // La paie et son lien sont confirmés avant de pousser l’écriture comptable
    // vers le cloud via le circuit de synchronisation comptable existant.
    window.dispatchEvent(new Event("mizane:billing-changed"));
    return;
  }
  if (button.dataset.payrollSlip) {
    const run = payrollState.runs.find(item => item.id === button.dataset.payrollSlip);
    const item = run?.items.find(value => value.employeeId === button.dataset.payrollEmployee);
    if (run && item) printPayslip(run, item);
    return;
  }
  if (button.dataset.payrollApproveAbsence) {
    const absence = payrollState.absences.find(item => item.id === button.dataset.payrollApproveAbsence);
    if (absence) { absence.status = "approved"; await persistPayroll("Absence approuvée."); }
    return;
  }
  if (button.hasAttribute("data-payroll-save-rule")) {
    const code = store.settings.country || payrollState.countryCode;
    const status = document.getElementById("payroll-rule-status").value;
    const effectiveFrom = document.getElementById("payroll-rule-date").value;
    const sourceReference = document.getElementById("payroll-rule-source").value.trim();
    const reviewerNote = document.getElementById("payroll-rule-note").value.trim();
    if (status === "validated" && (!effectiveFrom || !sourceReference || !reviewerNote)) return toast("Pour marquer le dossier comme validé en interne, renseignez la date d'effet, la référence juridique et la note de validation.");
    payrollState.countryRules[code] = { status, effectiveFrom, sourceReference, reviewerNote, updatedAt: new Date().toISOString() };
    payrollState.countryCode = code;
    await persistPayroll("Dossier national enregistré. Aucun taux n'a été activé automatiquement.");
    return;
  }
  if (button.hasAttribute("data-payroll-save-accounting")) {
    payrollState.accounting = {
      salaryExpense: document.getElementById("payroll-account-salary").value,
      employerChargeExpense: document.getElementById("payroll-account-employer-expense").value,
      employeePayable: document.getElementById("payroll-account-payable").value,
      employeeDeductionsPayable: document.getElementById("payroll-account-deductions").value,
      employerContributionsPayable: document.getElementById("payroll-account-employer-payable").value,
      journal: document.getElementById("payroll-account-journal").value,
    };
    await persistPayroll("Comptes comptables de paie enregistrés.");
  }
}

async function handlePayrollSubmit(event) {
  event.preventDefault();
  const form = event.target;
  if (form.id === "payroll-employee-form") {
    const data = Object.fromEntries(new FormData(form).entries());
    const employeeId = form.dataset.employeeId;
    const existing = payrollState.employees.find(item => item.id === employeeId);
    const representedIds = ["earning","deduction","employer_charge"].map(kind => existing?.elements?.find(item => item.kind === kind)?.id).filter(Boolean);
    const elements = (existing?.elements || []).filter(item => !representedIds.includes(item.id));
    for (const [kind,labelKey,amountKey] of [["earning","earningLabel","earningAmount"],["deduction","deductionLabel","deductionAmount"],["employer_charge","employerLabel","employerAmount"]]) {
      const amount = Number(data[amountKey] || 0), label = String(data[labelKey] || "").trim();
      if (amount > 0 || label) elements.push({ id: globalThis.crypto?.randomUUID?.() || "el-" + Date.now() + "-" + kind, kind, label: label || (kind === "earning" ? "Prime" : kind === "deduction" ? "Retenue" : "Charge patronale"), amount, active: true });
    }
    const employee = {
      ...(existing || {}), id: existing?.id || globalThis.crypto?.randomUUID?.() || "emp-" + Date.now(),
      employeeNo: String(data.employeeNo || "").trim(), firstName: String(data.firstName || "").trim(),
      lastName: String(data.lastName || "").trim(), position: String(data.position || "").trim(),
      department: String(data.department || "").trim(), hireDate: data.hireDate,
      email: String(data.email || "").trim(), phone: String(data.phone || "").trim(),
      contractType: data.contractType, baseSalary: Number(data.baseSalary),
      payFrequency: "monthly", currency: String(store.settings.currency || "XXX").toUpperCase(),
      elements, active: existing?.active !== false, updatedAt: new Date().toISOString(),
    };
    const validation = validateEmployee(employee);
    if (!validation.ok) return toast(validation.errors.join(" "));
    if (payrollState.employees.some(item => item.employeeNo === employee.employeeNo && item.id !== employee.id)) return toast("Ce matricule existe déjà.");
    if (existing) payrollState.employees = payrollState.employees.map(item => item.id === employee.id ? employee : item);
    else payrollState.employees.push(employee);
    closeModal();
    await persistPayroll("Dossier salarié enregistré.");
    return;
  }
  if (form.id === "payroll-run-form") {
    const period = new FormData(form).get("period");
    const result = buildPayrollRun(payrollState, period, { countryCode: store.settings.country, currency: store.settings.currency });
    if (!result.ok) return toast(result.errors.join(" "));
    payrollState.runs.push(result.run);
    await persistPayroll("Brouillon de paie " + period + " préparé.");
    return;
  }
  if (form.id === "payroll-absence-form") {
    const data = Object.fromEntries(new FormData(form).entries());
    const absence = {
      id: globalThis.crypto?.randomUUID?.() || "abs-" + Date.now(),
      employeeId: data.employeeId, type: data.type, startDate: data.startDate, period: data.period,
      days: Number(data.days), deductionAmount: Number(data.deductionAmount),
      status: data.status, note: String(data.note || "").trim(), createdAt: new Date().toISOString(),
    };
    if (!absence.employeeId || !/^\d{4}-\d{2}-\d{2}$/.test(absence.startDate) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(absence.period) || !(absence.days > 0) || !(absence.deductionAmount >= 0)) return toast("Vérifiez les données de l'absence.");
    payrollState.absences.push(absence);
    await persistPayroll("Absence enregistrée.");
  }
}
