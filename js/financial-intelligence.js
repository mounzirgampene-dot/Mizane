// MIZANE — Analyses financières et assistant d'intelligence financière.
import { buildFinancialIntelligenceSnapshot, buildFinancialNarrative, buildFinancialProjection, buildFinancialProfitability, evaluateFinancialAlerts, buildFinancialDecisionDashboard } from "./financial-intelligence-core.js";
import { chat, localAssist } from "./ai.js";
import { printHTML } from "./print.js";
import { store, planAccounts, $app, esc, money, toast } from "./state.js";
import { saveStore } from "./db.js";
import { getCurrentCompanyRole } from "./cloud-sync.js";
import { buildProjectComparison } from "./analytical-advanced-core.js";

const today = () => new Date().toISOString().slice(0, 10);
const yearStart = () => String(new Date().getFullYear()) + "-01-01";
const fmt = value => money(Number(value || 0));
const fmtCurrency = (value, currency) => { try { return new Intl.NumberFormat(store.settings.locale || "fr-FR", { style: "currency", currency }).format(Number(value || 0)); } catch { return String(value ?? 0) + " " + currency; } };
const previousPeriod = (start, end) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || end < start) return {};
  const first = new Date(start + "T00:00:00Z"), last = new Date(end + "T00:00:00Z");
  const days = Math.round((last - first) / 86400000) + 1;
  const priorEnd = new Date(first.getTime() - 86400000);
  const priorStart = new Date(priorEnd.getTime() - (days - 1) * 86400000);
  return { previousStartDate: priorStart.toISOString().slice(0, 10), previousEndDate: priorEnd.toISOString().slice(0, 10) };
};
const renderBars = (rows, key, title) => {
  const max = Math.max(1, ...rows.map(row => Math.abs(Number(row[key] || 0))));
  return '<section class="card"><h3>' + esc(title) + '</h3>' + (rows.length ? rows.map(row => {
    const amount = Number(row[key] || 0);
    const width = Math.max(0, Math.min(100, Math.abs(amount) / max * 100));
    return '<div class="fi-bar-row"><div class="fi-bar-label">' + esc(row.month || row.label || row.code) + '</div><div class="fi-bar-track"><span class="fi-bar-fill" style="width:' + width.toFixed(1) + '%"></span></div><strong>' + esc(fmt(amount)) + '</strong></div>';
  }).join('') : '<p class="muted">Données insuffisantes sur cette période.</p>') + '</section>';
};
const kpi = (label, value, note = "") => '<article class="card kpi"><div class="label">' + esc(label) + '</div><div class="value">' + esc(value) + '</div>' + (note ? '<p class="muted">' + esc(note) + '</p>' : '') + '</article>';

export function viewFinancialIntelligence() {
  const companyId = localStorage.getItem("mizane_active_company_v1") || "local";
  const historyKey = "mizane-financial-ai:" + companyId;
  let conversation = [];
  try { conversation = JSON.parse(sessionStorage.getItem(historyKey) || "[]"); } catch { conversation = []; }
  const start = document.getElementById("fi-start")?.value || store.settings.exerciceStart || yearStart();
  const end = document.getElementById("fi-end")?.value || today();
  const snapshot = buildFinancialIntelligenceSnapshot(store, { startDate: start, endDate: end, ...previousPeriod(start, end) });
  const narrative = buildFinancialNarrative(snapshot);
  const projection = buildFinancialProjection(snapshot.monthlyTrend);
  const accountTypes = Object.fromEntries([...planAccounts, ...(store.settings.customAccounts || [])].map(item => [String(item.code), item.type]));
  const profitability = buildFinancialProfitability({
    projects: store.settings.analyticalProjects || [],
    allocations: store.settings.analyticalAllocations || [],
    entries: store.entries || [],
    accountTypes, startDate: start, endDate: end, baseCurrency: store.settings.currency || "MAD",
  });
  const comparisonPeriod = previousPeriod(start, end);
  const profitabilityComparison = buildProjectComparison({
    projects: store.settings.analyticalProjects || [],
    allocations: store.settings.analyticalAllocations || [],
    entries: store.entries || [],
    accountTypes,
    currentStart: start,
    currentEnd: end,
    compareStart: comparisonPeriod.previousStartDate || "",
    compareEnd: comparisonPeriod.previousEndDate || "",
    baseCurrency: store.settings.currency || "MAD",
  });
  const profitabilityComparisonRows = profitabilityComparison.ok ? profitabilityComparison.rows.map(row =>
    '<tr><td>' + esc(row.name) + '</td><td>' + esc(row.currency) + '</td>' +
    '<td class="num">' + esc(fmtCurrency(row.current.result, row.currency)) + '</td>' +
    '<td class="num">' + esc(fmtCurrency(row.comparison.result, row.currency)) + '</td>' +
    '<td class="num">' + esc(fmtCurrency(row.variance, row.currency)) + '</td></tr>'
  ).join('') : '';
  const alertSettings = store.settings.financialAlertSettings || {};
  const alertReport = evaluateFinancialAlerts(snapshot, alertSettings);
  const alertRows = alertReport.alerts.length
    ? '<ul class="warn-list">' + alertReport.alerts.map(item => '<li><strong>' + esc(item.title) + ' :</strong> ' + esc(item.detail) + '</li>').join('') + '</ul>'
    : '<p class="ok-msg">Aucune alerte ne dépasse actuellement les seuils configurés.</p>';
  const activityRows = profitability.activities.map(row => '<tr><td>' + esc(row.activity) + '</td><td>' + esc(row.currency) + '</td><td class="num">' + esc(fmtCurrency(row.income, row.currency)) + '</td><td class="num">' + esc(fmtCurrency(row.expenses, row.currency)) + '</td><td class="num">' + esc(fmtCurrency(row.result, row.currency)) + '</td><td class="num">' + (row.marginPercent == null ? '—' : esc(row.marginPercent + ' %')) + '</td><td class="num">' + row.projectCount + '</td></tr>').join('');
  const projectRows = profitability.projects.map(row => '<tr><td>' + esc(row.name) + '</td><td>' + esc(row.activity || '—') + '</td><td>' + esc(row.currency) + '</td><td class="num">' + esc(fmtCurrency(row.income, row.currency)) + '</td><td class="num">' + esc(fmtCurrency(row.expenses, row.currency)) + '</td><td class="num">' + esc(fmtCurrency(row.result, row.currency)) + '</td><td class="num">' + (row.marginPercent == null ? '—' : esc(row.marginPercent + ' %')) + '</td></tr>').join('');
  const profitabilityIssues = profitability.issues.length ? '<p class="warn">' + profitability.issues.length + ' affectation(s) analytique(s) nécessitent une vérification.</p>' : '';
  const warnings = snapshot.warnings.length
    ? '<ul class="warn-list">' + snapshot.warnings.map(item => '<li>' + esc(item) + '</li>').join("") + '</ul>'
    : '<p class="ok-msg">Aucun signal d’alerte déterministe détecté sur cette période.</p>';
  const decision = buildFinancialDecisionDashboard({
    snapshot, alerts: alertReport.alerts, projection, profitability, profitabilityComparison,
  });
  const decisionActions = decision.actions.length
    ? '<ol>' + decision.actions.map(item => '<li><strong>' + esc(item.priority) + ' — ' + esc(item.title) + ' :</strong> ' + esc(item.action) + '</li>').join('') + '</ol>'
    : '<p class="ok-msg">Aucune action prioritaire générée par les seuils actuels.</p>';
  const decisionLimits = decision.dataLimits.length
    ? '<ul class="muted">' + decision.dataLimits.map(item => '<li>' + esc(item) + '</li>').join('') + '</ul>'
    : '<p class="ok-msg">Les contrôles de disponibilité des données n’ont pas relevé de limite majeure.</p>';
  $app.innerHTML = `
    <div class="page-heading"><div><p class="eyebrow">Pilotage et aide à la décision</p><h1>Analyses et statistiques financières</h1><p class="muted">Des indicateurs calculés à partir des écritures comptables de l’entreprise active.</p></div><button type="button" class="secondary" id="fi-print">Imprimer le rapport</button></div>
    <section class="card"><h2>Période d’analyse</h2><div class="row"><label>Du <input id="fi-start" type="date" value="${esc(start)}"></label><label>Au <input id="fi-end" type="date" value="${esc(end)}"></label><button type="button" id="fi-refresh">Actualiser</button></div><p class="muted">Les montants sont affichés dans la devise de la société. Les devises étrangères ne sont jamais additionnées sans conversion validée.</p></section>
    <section class="card"><h2>Tableau de décision</h2>
      <div class="grid cols-3">
        ${kpi("Niveau de vigilance", decision.statusLabel)}
        ${kpi("Indice de vigilance", decision.vigilanceIndex + " / 100", "Indice interne, pas une probabilité de risque")}
        ${kpi("Alertes", String(decision.alertCount), decision.criticalCount + " critique(s), " + decision.warningCount + " à surveiller")}
      </div>
      <h3>Actions proposées selon les alertes</h3>${decisionActions}
      <details><summary>Limites et disponibilité des données</summary>${decisionLimits}</details>
      <p class="muted">${esc(decision.disclaimer)}</p>
    </section>
    <div class="grid cols-3">
      ${kpi("Produits", fmt(snapshot.revenue))}
      ${kpi("Charges", fmt(snapshot.expenses))}
      ${kpi("Résultat", fmt(snapshot.profit), snapshot.profit < 0 ? "Résultat déficitaire" : "Résultat de la période")}
      ${kpi("Marge nette", snapshot.marginPercent == null ? "Non calculable" : snapshot.marginPercent + "%")}
      ${kpi("Mouvement de trésorerie", fmt(snapshot.cashMovement))}
      ${kpi("Écritures analysées", String(snapshot.entryCount))}
      ${kpi("Évolution des produits", snapshot.changes?.revenuePercent == null ? "N/D" : (snapshot.changes.revenuePercent > 0 ? "+" : "") + snapshot.changes.revenuePercent + "%", "Par rapport à la période précédente")}
      ${kpi("Évolution des charges", snapshot.changes?.expensesPercent == null ? "N/D" : (snapshot.changes.expensesPercent > 0 ? "+" : "") + snapshot.changes.expensesPercent + "%", "Par rapport à la période précédente")}
      ${kpi("Évolution du résultat", snapshot.changes?.profitPercent == null ? "N/D" : (snapshot.changes.profitPercent > 0 ? "+" : "") + snapshot.changes.profitPercent + "%", "Par rapport à la période précédente")}
    </div>
    <section class="card"><h2>Structure financière et contrôles</h2><div class="grid cols-3">
      ${kpi("Mouvements des comptes d’actif", fmt(snapshot.assets))}
      ${kpi("Mouvements des comptes de passif et capitaux", fmt(snapshot.liabilitiesAndEquity))}
      ${kpi("Écart actif / passif présenté", fmt(snapshot.balanceDifference), "Mouvements comptabilisés sur la période ; pas un bilan d’ouverture")}
    </div><p>Écart entre mouvements actif et passif : <strong>${esc(fmt(snapshot.balanceDifference))}</strong></p><p class="muted">Ces montants reflètent les mouvements comptabilisés dans la période. Ils ne remplacent pas les soldes d’ouverture ni un bilan arrêté.</p><p>Anomalies détectées : <strong>${snapshot.anomalyCount}</strong></p></section>
    <div class="grid cols-2">${renderBars(snapshot.monthlyTrend, "revenue", "Évolution mensuelle des produits")}${renderBars(snapshot.monthlyTrend, "expenses", "Évolution mensuelle des charges")}</div>
    <div class="grid cols-2">${renderBars(snapshot.topExpenses.map(row => ({ ...row, label: row.code + " — " + row.label })), "amount", "Principaux comptes de charges")}${renderBars(snapshot.topProducts.map(row => ({ ...row, label: row.code + " — " + row.label })), "amount", "Principaux comptes de produits")}</div>


    <section class="card"><h2>Rentabilité par activité et projet</h2>
      <p class="muted">Calcul établi exclusivement à partir des charges et produits explicitement affectés aux projets analytiques. Les devises sont conservées séparément ; les lignes non affectées ne sont pas réparties arbitrairement.</p>
      ${profitability.activities.length ? '<h3>Synthèse par activité</h3><div class="table-wrap"><table><thead><tr><th>Activité</th><th>Devise</th><th class="num">Produits affectés</th><th class="num">Charges affectées</th><th class="num">Résultat</th><th class="num">Marge</th><th class="num">Projets</th></tr></thead><tbody>' + activityRows + '</tbody></table></div>' : '<p class="muted">Aucune activité avec des affectations analytiques disponibles sur cette période.</p>'}
      ${profitability.projects.length ? '<h3>Rentabilité par projet / produit suivi</h3><div class="table-wrap"><table><thead><tr><th>Projet / produit suivi</th><th>Activité</th><th>Devise</th><th class="num">Produits</th><th class="num">Charges</th><th class="num">Résultat</th><th class="num">Marge</th></tr></thead><tbody>' + projectRows + '</tbody></table></div>' : ''}
      ${profitabilityIssues}
      <p class="muted">Lignes non rattachées à un projet : ${profitability.unallocatedProjectLines}. Leur montant n'est pas attribué à une activité.</p>
      <h3>Comparaison de rentabilité avec la période précédente</h3>
      <p class="muted">Période actuelle : ${esc(start)} au ${esc(end)}. Période comparée : ${esc(comparisonPeriod.previousStartDate || "—")} au ${esc(comparisonPeriod.previousEndDate || "—")}. Les résultats sont comparés projet par projet, sans mélanger les devises.</p>
      ${profitabilityComparison.ok && profitabilityComparison.rows.length ? '<div class="table-wrap"><table><thead><tr><th>Projet</th><th>Devise</th><th class="num">Résultat actuel</th><th class="num">Résultat précédent</th><th class="num">Écart</th></tr></thead><tbody>' + profitabilityComparisonRows + '</tbody></table></div>' : '<p class="muted">Aucune affectation de projet comparable n’est disponible sur les deux périodes ou les dates ne permettent pas une comparaison.</p>'}
    </section>
    <section class="card"><h2>Alertes financières configurables</h2>
      ${alertRows}
      <p class="muted">Les seuils sont enregistrés dans les paramètres de la comptabilité de la société. La modification est réservée à l’Administrateur et au Comptable.</p>
      <div class="grid cols-2">
        <label>Marge minimale (%)<input id="fi-alert-margin" type="number" min="-100" max="100" step="0.5" value="${esc(alertReport.config.minimumMarginPercent)}"></label>
        <label>Hausse maximale des charges (%)<input id="fi-alert-expenses" type="number" min="0" max="1000" step="1" value="${esc(alertReport.config.maximumExpenseGrowthPercent)}"></label>
      </div>
      <div class="row"><label><input id="fi-alert-deficit" type="checkbox" ${alertReport.config.alertOnDeficit ? 'checked' : ''}> Alerter en cas de résultat déficitaire</label><label><input id="fi-alert-anomalies" type="checkbox" ${alertReport.config.alertOnAnomalies ? 'checked' : ''}> Alerter en cas d’anomalies comptables</label></div>
      <div class="grid cols-2">
        <label><input id="fi-alert-periodic" type="checkbox" ${alertSettings.periodicEnabled === true ? 'checked' : ''}> Activer les alertes automatiques périodiques</label>
        <label>Fréquence des contrôles
          <select id="fi-alert-frequency">
            <option value="daily" ${(alertSettings.frequency || 'daily') === 'daily' ? 'selected' : ''}>Quotidienne (veille)</option>
            <option value="weekly" ${alertSettings.frequency === 'weekly' ? 'selected' : ''}>Hebdomadaire (semaine précédente)</option>
            <option value="monthly" ${alertSettings.frequency === 'monthly' ? 'selected' : ''}>Mensuelle (mois précédent)</option>
          </select>
        </label>
      </div>
      <p class="muted">Les alertes automatiques sont envoyées dans la boîte Notifications aux Administrateurs et Comptables actifs. Elles sont désactivées par défaut. Les contrôles s’exécutent côté serveur, même si personne n’ouvre l’application.</p>
      <div class="row"><button type="button" id="fi-alert-save">Enregistrer les seuils et la fréquence</button></div>
    </section>

    <section class="card"><h2>Projections indicatives à 3, 6 et 12 mois</h2>
      <p class="muted">Estimations fondées sur la moyenne mensuelle des douze derniers mois disponibles. Elles ne constituent ni un budget approuvé ni une garantie de résultat.</p>
      ${projection.available ? projection.scenarios.map(scenario => '<article class="card"><h3>' + esc(scenario.label) + '</h3><p>Produits mensuels : ' + esc(fmt(scenario.monthlyRevenue)) + ' ; charges mensuelles : ' + esc(fmt(scenario.monthlyExpenses)) + '</p>' + scenario.projections.map(item => '<p><strong>' + item.months + ' mois</strong> — produits : ' + esc(fmt(item.revenue)) + ' ; charges : ' + esc(fmt(item.expenses)) + ' ; résultat : ' + esc(fmt(item.result)) + '</p>').join('') + '</article>').join('') + '<p class="muted">' + esc(projection.disclaimer) + '</p>' : '<p class="warn">' + esc(projection.reason) + '</p>'}
    </section>
    <section class="card"><h2>Diagnostic automatique</h2><p class="muted">Les constats ci-dessous sont issus de règles explicites, pas d'une génération libre de l'IA.</p>${warnings}<details><summary>Voir la base chiffrée du diagnostic</summary><pre class="financial-ai-data">${esc(narrative)}</pre></details></section>
    <section class="card"><h2>Assistant financier MIZANE</h2><p class="muted">"L’assistant tente la connexion sécurisée de l’entreprise active. Si aucun fournisseur n’est configuré ou si le service est indisponible, le mode local prend le relais."</p><div id="fi-chat" class="chat-box" aria-live="polite">${conversation.map(item => '<div class="chat-msg ' + (item.role === "user" ? "user" : "ai") + '">' + esc(item.content) + '</div>').join("")}</div><div class="row"><input id="fi-question" type="text" maxlength="1200" placeholder="Ex. : Pourquoi ma marge a-t-elle diminué ?"><button type="button" id="fi-send">Envoyer</button></div><p class="muted">L’assistant explique et recommande ; il ne modifie aucune écriture, paie ou opération financière.</p></section>
  `;
  document.getElementById("fi-refresh")?.addEventListener("click", () => viewFinancialIntelligence());
  const alertControls = ["#fi-alert-margin", "#fi-alert-expenses", "#fi-alert-deficit", "#fi-alert-anomalies", "#fi-alert-periodic", "#fi-alert-frequency", "#fi-alert-save"];
  const activeCompanyForAlerts = localStorage.getItem("mizane_active_company_v1");
  if (activeCompanyForAlerts) {
    getCurrentCompanyRole().then(role => {
      const allowed = ["admin", "accountant"].includes(role);
      alertControls.forEach(selector => { const control = document.querySelector(selector); if (control) control.disabled = !allowed; });
    }).catch(() => alertControls.forEach(selector => { const control = document.querySelector(selector); if (control) control.disabled = true; }));
  }
  document.getElementById("fi-alert-save")?.addEventListener("click", async () => {
    const companyId = localStorage.getItem("mizane_active_company_v1");
    if (companyId) {
      let role = null;
      try { role = await getCurrentCompanyRole(); }
      catch { return toast("Impossible de vérifier vos droits. Les seuils n'ont pas été enregistrés."); }
      if (!["admin", "accountant"].includes(role)) return toast("Seuls l’Administrateur et le Comptable peuvent modifier les seuils.");
    }
    const margin = Number(document.getElementById("fi-alert-margin")?.value);
    const expensesGrowth = Number(document.getElementById("fi-alert-expenses")?.value);
    if (!Number.isFinite(margin) || margin < -100 || margin > 100 || !Number.isFinite(expensesGrowth) || expensesGrowth < 0 || expensesGrowth > 1000) {
      return toast("Seuil invalide : marge entre -100 et 100 %, hausse des charges entre 0 et 1 000 %.");
    }
    store.settings.financialAlertSettings = {
      minimumMarginPercent: margin, maximumExpenseGrowthPercent: expensesGrowth,
      alertOnDeficit: Boolean(document.getElementById("fi-alert-deficit")?.checked),
      alertOnAnomalies: Boolean(document.getElementById("fi-alert-anomalies")?.checked),
      periodicEnabled: Boolean(document.getElementById("fi-alert-periodic")?.checked),
      frequency: ["daily", "weekly", "monthly"].includes(document.getElementById("fi-alert-frequency")?.value)
        ? document.getElementById("fi-alert-frequency").value : "daily",
    };
    saveStore(store);
    toast("Seuils d’alerte enregistrés.");
    viewFinancialIntelligence();
  });
  document.getElementById("fi-print")?.addEventListener("click", () => printHTML("Rapport d’analyses financières", '<h2>Tableau de décision</h2><pre>' + esc(JSON.stringify(decision, null, 2)) + '</pre><h2>Indicateurs</h2><pre>' + esc(narrative) + '</pre><h2>Alertes</h2>' + alertRows + '<h2>Rentabilité analytique</h2><pre>' + esc(JSON.stringify({ activities: profitability.activities, projects: profitability.projects, comparison: profitabilityComparison }, null, 2)) + '</pre><h2>Vigilance</h2>' + warnings));
  const send = async () => {
    const input = document.getElementById("fi-question");
    const question = String(input?.value || "").trim();
    if (!question) return;
    input.value = "";
    const history = conversation.slice(-12);
    const context = "Contexte financier calculé par MIZANE (données de l'entreprise active uniquement) :\n" + narrative + "\nRentabilité analytique (devises séparées) : " + JSON.stringify({ activities: profitability.activities.slice(0, 20), projects: profitability.projects.slice(0, 30) }) + "\nComparaison de rentabilité avec la période précédente : " + JSON.stringify(profitabilityComparison) + "\nTableau de décision : " + JSON.stringify(decision) + "\nAlertes calculées : " + JSON.stringify(alertReport.alerts) + "\nProjections indicatives : " + JSON.stringify(projection) + "\nRègles : cite les limites des données, ne fabrique aucun chiffre, distingue constat et hypothèse, ne donne pas de conseil fiscal/juridique non sourcé, ne modifie jamais les données.\nQuestion : " + question;
    conversation.push({ role: "user", content: question });
    const box = document.getElementById("fi-chat");
    box.insertAdjacentHTML("beforeend", '<div class="chat-msg user">' + esc(question) + '</div><div class="chat-msg ai">Analyse en cours…</div>');
    let reply;
    try { reply = companyId !== "local" ? await chat(store, history, context) : localAssist(store, context); }
    catch (error) { reply = "Assistant IA indisponible : " + (error?.message || "erreur inconnue") + "\n" + localAssist(store, context); }
    conversation.push({ role: "assistant", content: reply });
    conversation = conversation.slice(-20);
    try { sessionStorage.setItem(historyKey, JSON.stringify(conversation)); } catch {}
    const pending = box.querySelector(".chat-msg.ai:last-child");
    if (pending) pending.textContent = reply;
    box.scrollTop = box.scrollHeight;
  };
  document.getElementById("fi-send")?.addEventListener("click", send);
  document.getElementById("fi-question")?.addEventListener("keydown", event => { if (event.key === "Enter") send(); });
}
