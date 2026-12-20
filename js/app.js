// MIZANE — Contrôleur principal : navigation, routage, démarrage PWA.
import { allAccounts } from "./plans.js";
import { loadStore, demoData } from "./db.js";
import { store, $nav, $app, $modalContent, router, setRoute, currentRoute, initStore, saveNow, toast } from "./state.js";
import { setLang, applyI18n, t } from "./i18n.js";
import { viewDashboard, viewEntry, viewEntries, viewLedger } from "./views/core.js";
import { viewBalance, viewIncome, viewSheet, viewThirds } from "./views/reports.js";
import { viewAssistant, viewSettings } from "./views/assistant.js";
import { viewTools, viewCalculator } from "./views/ops.js";
import { viewFinancial } from "./views/financial.js";
import { viewFinancialIntelligence } from "./financial-intelligence.js";
import { viewBudget } from "./budget.js";
import { viewAnalytical } from "./analytical.js";
import { viewBilling } from "./billing.js";
import { viewStock } from "./stock.js";
import { viewPurchases } from "./purchases.js";
import { viewCommercialMargins } from "./commercial-margins.js";
import { viewCustomerFollowups } from "./customer-followups.js";
import { viewTax } from "./tax.js";
import { viewVat } from "./vat.js";
import { initPayroll, viewPayroll, refreshPayrollFromCloud } from "./payroll.js";
import { initWorkHistory, canAccessWorkHistory, viewActivityHistory, viewMyWork } from "./work-history.js";
import { syncCloudIfReady, getCurrentCompanyRole } from "./cloud-sync.js";
import { initRealtimeSync } from "./realtime-sync.js";
import { getCompanyStorageStatus } from "./company-storage.js";
import { initNotifications, getUnreadNotificationCount, notifySyncFailure, refreshUnreadCount, viewNotifications } from "./notifications.js";
import { initBoussole, setBoussoleContext } from "./boussole.js";
import { initAcademy } from "./academy.js";
import { initBoussoleEditor } from "./boussole-editor.js";

let currentCompanyRole = null;

async function refreshCompanyRole() {
  const companyId = localStorage.getItem("mizane_active_company_v1");
  if (!companyId) { currentCompanyRole = null; return true; }
  try {
    currentCompanyRole = await getCurrentCompanyRole();
    return ["admin", "accountant", "reader"].includes(currentCompanyRole);
  } catch (error) {
    console.warn("Vérification du rôle MIZANE impossible :", error?.message || error);
    currentCompanyRole = null;
    return false;
  }
}

const isReader = () => currentCompanyRole === "reader";
const readerRestrictedRoutes = ["entry", "tools", "financial", "billing", "stock", "purchases", "commercial-margins", "customer-followups", "budget", "analytical", "tax", "payroll", "notifications", "assistant", "settings"];

const NAV = [
  ["dashboard", "Tableau de bord"],
  ["entry", "Saisie"],
  ["entries", "Écritures"],
  ["ledger", "Grand livre"],
  ["balance", "Balance"],
  ["income", "Résultat"],
  ["sheet", "Bilan"],
  ["thirds", "Tiers"],
  ["financial", "Pilotage"],
  ["financial-intelligence", "Analyses financières"],
  ["billing", "Facturation"],
  ["customer-followups", "Relances clients"],
  ["stock", "Gestion de stock"],
  ["purchases", "Achats"],
  ["commercial-margins", "Marges commerciales"],
  ["budget", "Budget et écarts"],
  ["analytical", "Comptabilité analytique"],
  ["tax", "Fiscalité"],
  ["vat", "TVA"],
  ["payroll", "Paie"],
  ["tools", "Outils"],
  ["calculator", "Calculatrice"],
  ["assistant", "Assistant IA"],
  ["notifications", "Notifications"],
  ["settings", "Paramètres"],
];

const VIEWS = {
  dashboard: () => viewDashboard(isReader()), entry: viewEntry, entries: () => viewEntries(isReader()), ledger: viewLedger,
  balance: viewBalance, income: viewIncome, sheet: viewSheet, thirds: () => viewThirds(isReader()),
  tools: viewTools, financial: viewFinancial, "financial-intelligence": viewFinancialIntelligence, billing: viewBilling, stock: () => viewStock(isReader(), currentCompanyRole), purchases: () => viewPurchases(isReader(), currentCompanyRole), "commercial-margins": viewCommercialMargins, "customer-followups": viewCustomerFollowups, budget: viewBudget, analytical: viewAnalytical, tax: viewTax, vat: () => viewVat(isReader()), payroll: viewPayroll, calculator: viewCalculator,
  assistant: viewAssistant, settings: viewSettings,
  history: viewActivityHistory, "my-work": viewMyWork, notifications: viewNotifications,
};

function renderWorkSidebar() {
  const sidebar = document.getElementById("work-sidebar");
  const workspace = document.querySelector(".workspace");
  const enabled = canAccessWorkHistory();
  if (!sidebar || !workspace) return;
  sidebar.hidden = !enabled;
  workspace.classList.toggle("has-work-sidebar", enabled);
  if (!enabled) { sidebar.innerHTML = ""; return; }
  sidebar.innerHTML = `
    <p class="work-sidebar-title">Espace de travail</p>
    <button type="button" data-route="history" class="${currentRoute === "history" ? "active" : ""}">Historique des actions</button>
    <button type="button" data-route="my-work" class="${currentRoute === "my-work" ? "active" : ""}">Mes travaux</button>`;
}

function renderNav() {
  const visibleNav = NAV.filter(([id]) => !isReader() || !readerRestrictedRoutes.includes(id));
  $nav.innerHTML = visibleNav.map(([id, label]) => {
    const count = id === "notifications" ? getUnreadNotificationCount() : 0;
    return `<button data-route="${id}" class="${id === currentRoute ? "active" : ""}">${label}${count ? ` <span class="nav-notification-count">${count > 99 ? "99+" : count}</span>` : ""}</button>`;
  }).join("") + '<a class="account-nav-link" href="espace.html" aria-label="Ouvrir le compte utilisateur">Compte</a>';
}

function render() {
  renderWorkSidebar();
  setLang(store.settings.language);
  setBoussoleContext(currentRoute);
  document.getElementById("company-tag").textContent =
    `${store.settings.companyName} · ${store.settings.country} · ${store.settings.currency}`;
  (VIEWS[currentRoute] || viewDashboard)();
  applyI18n([$nav, $app, $modalContent]);
  document.title = t("MIZANE — Comptabilité générale");
}

function closeMobileNav() {
  const topbar = document.querySelector(".topbar");
  const toggle = document.getElementById("main-nav-toggle");
  topbar?.classList.remove("nav-open");
  toggle?.setAttribute("aria-expanded", "false");
  if (toggle) { toggle.textContent = "☰ Menu"; toggle.setAttribute("aria-label", "Ouvrir le menu de navigation"); }
}

function updateBackButton() {
  const button = document.getElementById("app-back-button");
  if (!button) return;
  const depth = Number(history.state?.mizaneDepth || 0);
  button.hidden = depth <= 0;
  button.disabled = depth <= 0;
}

function displayHistoryRoute(route) {
  if (!NAV.some(([id]) => id === route) && !["history", "my-work"].includes(route)) return;
  if (isReader() && readerRestrictedRoutes.includes(route)) {
    route = "dashboard";
    history.replaceState({ ...(history.state || {}), mizaneRoute: route }, "", "#dashboard");
  }
  if (["history", "my-work"].includes(route) && !canAccessWorkHistory()) route = "dashboard";
  closeMobileNav();
  setRoute(route);
  renderNav();
  render();
  updateBackButton();
  window.scrollTo(0, 0);
  void syncOnNavigation();
}

async function syncOnNavigation() {
  try {
    await syncCloudIfReady();
    await refreshPayrollIfVisible();
  } catch (error) {
    await handleSyncError(error, "Synchronisation cloud après navigation impossible : ");
  }
}

async function refreshPayrollIfVisible() {
  if (currentRoute !== "payroll" || isReader()) return;
  const refreshed = await refreshPayrollFromCloud();
  if (refreshed && currentRoute === "payroll") render();
}

function go(route) {
  closeMobileNav();
  if (isReader() && readerRestrictedRoutes.includes(route)) {
    toast("Accès réservé à l’administrateur et au comptable.");
    route = "dashboard";
  }
  if (["history", "my-work"].includes(route) && !canAccessWorkHistory()) route = "dashboard";
  if (route === currentRoute) return;
  const depth = Number(history.state?.mizaneDepth || 0) + 1;
  history.pushState({ mizaneRoute: route, mizaneDepth: depth }, "", "#" + route);
  displayHistoryRoute(route);
}

function goBack() {
  if (Number(history.state?.mizaneDepth || 0) > 0) history.back();
}

router.go = go;
router.render = render;

document.getElementById("app-back-button")?.addEventListener("click", goBack);

// Le bouton physique Android et les gestes Précédent/Suivant déclenchent popstate.
// Chaque navigation interne est donc restaurée dans le bon écran, sans sortir
// de l'application tant qu'il reste un écran MIZANE dans l'historique.
window.addEventListener("popstate", (event) => {
  const route = event.state?.mizaneRoute || location.hash.replace(/^#/, "").split("/")[0] || "dashboard";
  displayHistoryRoute(route);
});

// Compatibilité avec les liens hash externes/anciens favoris.
window.addEventListener("hashchange", () => {
  const route = location.hash.replace(/^#/, "").split("/")[0];
  if (route && route !== currentRoute) displayHistoryRoute(route);
});

async function handleSyncError(error, label) {
  try { await notifySyncFailure(error); }
  catch (notificationError) { console.warn("Création de la notification impossible :", notificationError?.message || notificationError); }
  toast(label + (error?.message || "erreur inconnue"), 5500);
}

window.addEventListener("mizane:notifications-changed", renderNav);

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem("mizane_theme", t);
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = t === "dark" ? "☀️" : "🌙";
}

document.addEventListener("click", (e) => {
  if (e.target.closest("#theme-toggle")) {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  }
});
applyTheme(localStorage.getItem("mizane_theme") ||
  (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

document.addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]");
  if (!act) return;
  if (act.dataset.act === "go-entry") go("entry");
  if (act.dataset.act === "go-assistant") go("assistant");
  if (act.dataset.act === "demo") {
    if (isReader()) return toast("Action refusée : le rôle Lecteur ne peut pas modifier les données comptables.");
    demoData(store);
    saveNow();
    go("dashboard");
  }
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-chart-toggle]");
  if (!button) return;
  const card = button.closest(".financial-chart");
  const visual = card?.querySelector(".chart-visual");
  if (!visual) return;
  visual.hidden = !visual.hidden;
  const expanded = !visual.hidden;
  button.setAttribute("aria-expanded", String(expanded));
  button.textContent = expanded ? "Masquer les graphiques" : "Afficher les graphiques";
});

$app.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-route]");
  if (btn) go(btn.dataset.route);
});

document.getElementById("main-nav-toggle")?.addEventListener("click", () => {
  const topbar = document.querySelector(".topbar");
  const toggle = document.getElementById("main-nav-toggle");
  const expanded = topbar?.classList.toggle("nav-open") || false;
  toggle?.setAttribute("aria-expanded", String(expanded));
  if (toggle) { toggle.textContent = expanded ? "✕ Fermer" : "☰ Menu"; toggle.setAttribute("aria-label", expanded ? "Fermer le menu de navigation" : "Ouvrir le menu de navigation"); }
});

$nav.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-route]");
  if (btn) go(btn.dataset.route);
});

document.getElementById("work-sidebar")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-route]");
  if (btn) go(btn.dataset.route);
});

async function start() {
  const roleVerified = await refreshCompanyRole();
  const activeCompanyId = localStorage.getItem("mizane_active_company_v1");
  const storageStatus = getCompanyStorageStatus();
  if (storageStatus.reason === "session-locked" || (activeCompanyId && (!roleVerified || !storageStatus.ok))) {
    $nav.innerHTML = "";
    document.getElementById("work-sidebar").hidden = true;
    document.getElementById("company-tag").textContent = "Espace professionnel";
    const locked = storageStatus.reason === "session-locked";
    $app.innerHTML = `<section class="panel"><p class="eyebrow">Protection des données</p><h1>${locked ? "Comptabilité locale verrouillée" : "Vérification de l’espace nécessaire"}</h1><p>${locked ? "Vous avez été déconnecté. Les données comptables restent conservées sur cet appareil, mais leur accès est verrouillé jusqu’à une nouvelle connexion avec le compte autorisé et la vérification de l’entreprise associée." : "Les données locales de cet appareil ne sont pas encore associées de manière vérifiée à l’entreprise sélectionnée, ou votre appartenance n’a pas pu être confirmée. Pour éviter qu’une comptabilité d’une autre entreprise soit affichée ou synchronisée, MIZANE a bloqué temporairement cet espace sur cet appareil."}</p><p>Ouvrez l’espace professionnel et reconnectez-vous avec le compte autorisé. Aucune donnée locale ne sera supprimée.</p><div class="actions"><a class="button" href="espace.html">Ouvrir l’espace professionnel</a><a class="button secondary" href="index.html">Réessayer</a></div></section>`;
    return;
  }
  const hash = location.hash.replace("#", "");
  const initialRoute = isReader() && readerRestrictedRoutes.includes(hash) ? "dashboard" : hash;
  setRoute(NAV.some(([id]) => id === initialRoute) ? initialRoute : "dashboard");
  initStore(loadStore(allAccounts("syscohada")));
  if (!isReader()) await initPayroll();
  const safeHash = isReader() && readerRestrictedRoutes.includes(hash) ? "dashboard" : hash;
  setRoute(NAV.some(([id]) => id === safeHash) ? safeHash : "dashboard");
  history.replaceState({ mizaneRoute: currentRoute, mizaneDepth: 0 }, "", "#" + currentRoute);
  renderNav();
  updateBackButton();
  render();
  initBoussole();
  initAcademy();
  void initBoussoleEditor();
  const historyAccess = await initWorkHistory();
  await initNotifications();
  if (historyAccess && ["history", "my-work"].includes(hash)) setRoute(hash);
  else if (!historyAccess && ["history", "my-work"].includes(hash)) setRoute("dashboard");
  renderNav();
  render();
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("sw.js"); } catch (_e) { /* PWA optionnel */ }
  }
  try {
    await syncCloudIfReady();
  } catch (error) {
    await handleSyncError(error, "Synchronisation cloud automatique impossible : ");
  }
  try {
    await initRealtimeSync();
  } catch (error) {
    console.warn("Initialisation Realtime MIZANE impossible ; la synchronisation à la reprise reste active :", error?.message || error);
  }
}

// Si le portail SaaS met à jour le stockage local dans un autre onglet,
 // recharger l'état en mémoire avant toute nouvelle sauvegarde comptable.
window.addEventListener("mizane:legacy-stock-loaded", (event) => {
  if (event.detail && typeof event.detail === "object") store.stock = event.detail;
  if (currentRoute === "stock") render();
});

window.addEventListener("storage", (event) => {
  if (["mizane_active_company_v1", "mizane_active_user_v1", "mizane_local_company_binding_v1", "mizane_v1"].includes(event.key)) {
    // Un changement d'espace ou de magasin impose une nouvelle vérification avant affichage.
    location.reload();
  }
});


window.addEventListener("mizane:billing-changed", () => {
  void syncCloudIfReady().catch(error => {
    void handleSyncError(error, "Synchronisation de la facturation impossible : ");
  });
});

window.addEventListener("mizane:realtime-payroll-refreshed", () => {
  if (currentRoute === "payroll") render();
});

window.addEventListener("mizane:cloud-synced", (event) => {
  if (!(Number(event.detail?.pulled) > 0)) return;
  try {
    initStore(loadStore(allAccounts("syscohada")));
    renderNav();
    // Ne pas reconstruire l’écran Paramètres pendant une interaction de fichier
    // (ex. retour du sélecteur de photos mobile) : cela détruirait l’aperçu en attente.
    if (currentRoute !== "settings") render();
    toast("Données actualisées depuis le cloud.");
  } catch (error) {
    toast("Données cloud reçues, mais actualisation impossible : " + (error?.message || "erreur inconnue"), 5000);
  }
});

async function syncWhenActive() {
  if (document.visibilityState !== "visible") return;
  const roleVerified = await refreshCompanyRole();
  if (localStorage.getItem("mizane_active_company_v1") && !roleVerified) {
    location.reload();
    return;
  }
  try { await refreshUnreadCount(); } catch (error) { console.warn("Actualisation des notifications impossible :", error?.message || error); }
  if (isReader() && readerRestrictedRoutes.includes(currentRoute)) setRoute("dashboard");
  renderNav();
  // Le retour du sélecteur de fichiers déclenche focus/visibilitychange sur mobile.
  // Garder le DOM des Paramètres intact pour préserver le logo temporairement sélectionné.
  if (currentRoute !== "settings") render();
  try {
    await syncCloudIfReady();
    await refreshPayrollIfVisible();
  } catch (error) {
    await handleSyncError(error, "Synchronisation cloud automatique impossible : ");
  }
}
window.addEventListener("focus", syncWhenActive);
document.addEventListener("visibilitychange", syncWhenActive);

start();
