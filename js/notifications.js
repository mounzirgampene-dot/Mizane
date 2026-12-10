// MIZANE — Notifications d'anomalies comptables.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";
import { $app, esc } from "./state.js";

const COMPANY_KEY = "mizane_active_company_v1";
let client = null;
let context = null;
let unreadCount = 0;
let lastAnomalySignature = "";

function getClient() {
  if (!client && SUPABASE_URL && SUPABASE_ANON_KEY) client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return client;
}

async function getContext(force = false) {
  const companyId = localStorage.getItem(COMPANY_KEY) || "";
  if (!companyId) { context = null; return null; }
  if (!force && context?.companyId === companyId) return context;
  context = null;
  const supabase = getClient();
  if (!supabase) return null;
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionData?.session?.user;
  if (!user) return null;
  const { data: membership, error } = await supabase
    .from("company_memberships")
    .select("role,status")
    .eq("company_id", companyId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!membership || membership.status !== "active" || !["admin","accountant"].includes(membership.role)) return null;
  context = { companyId, user, role: membership.role };
  return context;
}

export async function initNotifications() {
  try {
    await refreshUnreadCount();
    return Boolean(context);
  } catch (error) {
    console.warn("Notifications MIZANE indisponibles :", error?.message || error);
    return false;
  }
}

export function canAccessNotifications() {
  return Boolean(context && context.companyId === (localStorage.getItem(COMPANY_KEY) || "")
    && ["admin","accountant"].includes(context.role));
}

export function getUnreadNotificationCount() {
  return unreadCount;
}

export async function refreshUnreadCount() {
  const ctx = await getContext(true);
  if (!ctx) { unreadCount = 0; return 0; }
  const { count, error } = await getClient()
    .from("accounting_notifications")
    .select("id", { count: "exact", head: true })
    .eq("company_id", ctx.companyId)
    .is("read_at", null);
  if (error) throw error;
  unreadCount = Number(count) || 0;
  window.dispatchEvent(new CustomEvent("mizane:notifications-changed"));
  return unreadCount;
}

export async function notifySyncFailure(error) {
  const ctx = await getContext(true);
  if (!ctx || ctx.role !== "accountant") return false;
  const message = String(error?.message || error || "Une anomalie a bloqué l’enregistrement cloud.");
  if (/failed to fetch|network|réseau|timeout|timed out|429|502|503|504|session expirée|not authenticated/i.test(message)) return false;
  const throttleKey = `mizane:last-accounting-alert:${ctx.companyId}:${ctx.user.id}`;
  try {
    const previous = JSON.parse(localStorage.getItem(throttleKey) || "null");
    if (previous?.message === message && Date.now() - Number(previous.at || 0) < 120000) return false;
  } catch { /* stockage local indisponible : la base conserve la sécurité */ }
  const { error: rpcError } = await getClient().rpc("create_accounting_alert", {
    p_company_id: ctx.companyId,
    p_title: "Opération comptable bloquée",
    p_message: message.slice(0, 1800),
    p_entity_type: "accounting_sync",
    p_entity_id: null,
    p_details: { source: "cloud_sync_failure" },
  });
  if (rpcError) throw rpcError;
  try { localStorage.setItem(throttleKey, JSON.stringify({ message, at: Date.now() })); } catch { /* notification déjà créée côté serveur */ }
  await refreshUnreadCount();
  return true;
}

export async function notifyDetectedAnomalies(anomalies) {
  const ctx = await getContext(true);
  if (!ctx || ctx.role !== "accountant" || !Array.isArray(anomalies) || !anomalies.length) return false;
  const reported = anomalies.filter(item => item && item.entryId != null && item.type && item.message).slice(0, 50)
    .map(item => ({ entryId: String(item.entryId), type: String(item.type), message: String(item.message).slice(0, 1800) }));
  if (!reported.length) return false;
  const signature = ctx.companyId + ":" + ctx.user.id + ":" + JSON.stringify(reported);
  if (signature === lastAnomalySignature) return false;
  const { error } = await getClient().rpc("report_accounting_anomalies", { p_company_id: ctx.companyId, p_anomalies: reported });
  if (error) throw error;
  lastAnomalySignature = signature;
  await refreshUnreadCount();
  return true;
}

function dateLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date inconnue";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function statusLabel(row) {
  if (row.category === "financial") return "Alerte financière périodique";
  if (row.category === "storage_cleanup") return "Stockage à examiner";
  if (row.category === "error") return "Erreur détectée";
  if (row.review_status === "confirmed") return "Erreur confirmée";
  if (row.review_status === "dismissed") return "Alerte écartée";
  return "À vérifier";
}

function formatStorageSize(value) {
  const bytes = Math.max(0, Number(value) || 0);
  if (bytes >= 1024 ** 3) return (bytes / (1024 ** 3)).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " Gio";
  if (bytes >= 1024 ** 2) return (bytes / (1024 ** 2)).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " Mio";
  if (bytes >= 1024) return (bytes / 1024).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " Kio";
  return bytes + " octets";
}

async function cleanupRequest(action, companyId, candidateIds = []) {
  const { data, error } = await getClient().functions.invoke("cleanup-accounting-document-orphans", {
    body: { action, companyId, candidateIds },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data || {};
}

function renderCleanupCandidates(rows, role) {
  if (!rows?.length) return '<p class="muted">Aucun fichier à examiner. Les justificatifs rattachés aux écritures ne sont pas proposés.</p>';
  return `<div class="notification-cleanup-list">${rows.map(row => `
    <label class="notification-cleanup-row">
      <input type="checkbox" data-cleanup-candidate="${esc(row.id)}">
      <span class="notification-cleanup-file"><strong>${esc(row.file_name)}</strong><small class="muted">${esc(dateLabel(row.object_created_at))} · ${esc(formatStorageSize(row.file_size))}</small></span>
    </label>`).join("")}</div>
    ${role === "admin" ? '<div class="notification-actions"><button class="secondary small" type="button" data-cleanup-action="retain">Conserver la sélection</button><button class="danger small" type="button" data-cleanup-action="delete">Supprimer la sélection</button></div>' : ""}`;
}

async function loadCleanupPanel(target, ctx) {
  if (!target?.isConnected || !ctx || ctx.role !== "admin") return;
  target.innerHTML = '<p class="muted">Chargement des fichiers à examiner…</p>';
  try {
    const result = await cleanupRequest("list", ctx.companyId);
    if (!target.isConnected) return;
    const rows = Array.isArray(result.candidates) ? result.candidates : [];
    const totalBytes = rows.reduce((sum, row) => sum + (Number(row.file_size) || 0), 0);
    target.innerHTML = `
      <div class="row notification-heading"><div><h2>Nettoyage du stockage</h2><p class="muted">Fichiers non rattachés détectés depuis plus de 24 heures. Rien n'est supprimé automatiquement.</p></div>
        <button class="secondary small" type="button" data-cleanup-action="scan">Analyser maintenant</button></div>
      <p><strong>${rows.length}</strong> fichier(s) proposés · <strong>${formatStorageSize(totalBytes)}</strong></p>
      ${renderCleanupCandidates(rows, ctx.role)}
    `;
  } catch (error) {
    if (target.isConnected) target.innerHTML = `<p class="errors">${esc(error?.message || "Impossible de charger les fichiers à examiner.")}</p>`;
  }
}

function renderNotification(row) {
  const adminActions = context?.role === "admin" && row.category === "suspicious" && row.review_status === "pending"
    ? `<div class="notification-actions">
        <button class="primary small" type="button" data-notification-review="confirmed" data-notification-id="${esc(row.id)}">Confirmer l’erreur</button>
        <button class="secondary small" type="button" data-notification-review="dismissed" data-notification-id="${esc(row.id)}">Écarter l’alerte</button>
      </div>` : "";
  const markRead = !row.read_at
    ? `<button class="secondary small" type="button" data-notification-read="${esc(row.id)}">Marquer comme lue</button>` : "";
  return `<article class="notification-card ${row.read_at ? "" : "is-unread"}">
    <div class="notification-card-head"><strong>${esc(row.title)}</strong><span class="notification-status">${esc(statusLabel(row))}</span></div>
    <p>${esc(row.message)}</p>
    <small class="muted">${esc(dateLabel(row.created_at))} · ${row.category === "financial" ? "Contrôle financier automatique" : row.category === "error" ? "Blocage automatique" : row.category === "storage_cleanup" ? "Rappel de stockage — aucune suppression automatique" : "Contrôle après enregistrement"}</small>
    <div class="notification-actions">${markRead}${adminActions}</div>
  </article>`;
}

export async function viewNotifications() {
  $app.innerHTML = `
    <div class="row notification-heading"><div><h1>Notifications</h1><p class="muted">Anomalies détectées et opérations à vérifier.</p></div>
      <button class="secondary small" id="notifications-refresh" type="button">Actualiser</button></div>
    <section class="card"><div id="document-cleanup-panel"><p class="muted">Chargement du contrôle de stockage…</p></div></section>
    <section class="card"><div id="notifications-list"><p class="muted">Chargement des notifications…</p></div></section>`;
  const target = $app.querySelector("#notifications-list");
  const cleanupTarget = $app.querySelector("#document-cleanup-panel");
  const load = async () => {
    if (!target?.isConnected) return;
    target.innerHTML = '<p class="muted">Chargement…</p>';
    try {
      const ctx = await getContext(true);
      if (!ctx) throw new Error("Accès réservé à l’administrateur et au comptable d’une entreprise active.");
      if (ctx.role === "admin") await loadCleanupPanel(cleanupTarget, ctx);
      else if (cleanupTarget) cleanupTarget.closest(".card")?.remove();
      const { data, error } = await getClient()
        .from("accounting_notifications")
        .select("id,event_uid,category,title,message,review_status,read_at,created_at,entity_type,entity_id")
        .eq("company_id", ctx.companyId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      if (!target.isConnected) return;
      target.innerHTML = data?.length
        ? data.map(renderNotification).join("")
        : '<p class="muted">Aucune notification pour le moment.</p>';
      await refreshUnreadCount();
    } catch (error) {
      if (target.isConnected) target.innerHTML = `<p class="errors">${esc(error?.message || "Lecture des notifications impossible.")}</p>`;
    }
  };
  cleanupTarget?.addEventListener("click", async event => {
    const actionButton = event.target.closest("[data-cleanup-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.cleanupAction;
    try {
      if (action === "scan") {
        actionButton.disabled = true;
        await cleanupRequest("scan", context?.companyId);
      } else {
        const selected = [...cleanupTarget.querySelectorAll("[data-cleanup-candidate]:checked")]
          .map(input => input.dataset.cleanupCandidate);
        if (!selected.length) throw new Error("Sélectionnez au moins un fichier.");
        if (action === "delete" && !window.confirm("Confirmer la suppression définitive des " + selected.length + " fichier(s) sélectionné(s) ? Cette action est irréversible.")) return;
        if (action === "delete") {
          const result = await cleanupRequest("delete", context?.companyId, selected);
          if (result.protected) window.alert(result.protected + " fichier(s) ont été protégés car ils sont désormais rattachés à un justificatif comptable.");
          if (result.failed) window.alert(result.failed + " fichier(s) n'ont pas pu être supprimés. Ils restent disponibles pour un nouvel examen.");
        } else if (action === "retain") {
          await cleanupRequest("retain", context?.companyId, selected);
        }
      }
      await loadCleanupPanel(cleanupTarget, context);
      window.dispatchEvent(new CustomEvent("mizane:notifications-changed"));
    } catch (error) {
      const note = cleanupTarget.querySelector(".errors") || document.createElement("p");
      note.className = "errors";
      note.textContent = error?.message || "Action de nettoyage impossible.";
      if (!note.isConnected) cleanupTarget.prepend(note);
    } finally {
      if (actionButton.isConnected) actionButton.disabled = false;
    }
  });
  target.addEventListener("click", async event => {
    const readButton = event.target.closest("[data-notification-read]");
    const reviewButton = event.target.closest("[data-notification-review]");
    try {
      if (readButton) {
        const { error } = await getClient().from("accounting_notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("id", readButton.dataset.notificationRead);
        if (error) throw error;
      } else if (reviewButton && context?.role === "admin") {
        const { error } = await getClient().rpc("review_accounting_notification", {
          p_notification_id: reviewButton.dataset.notificationId,
          p_decision: reviewButton.dataset.notificationReview,
        });
        if (error) throw error;
      } else return;
      await load();
      window.dispatchEvent(new CustomEvent("mizane:notifications-changed"));
    } catch (error) {
      const note = target.querySelector(".errors") || document.createElement("p");
      note.className = "errors";
      note.textContent = error?.message || "Mise à jour impossible.";
      if (!note.isConnected) target.prepend(note);
    }
  });
  $app.querySelector("#notifications-refresh")?.addEventListener("click", load);
  await load();
}

