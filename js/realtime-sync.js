// MIZANE — Notifications Realtime inter-appareils.
// Les événements ne transportent jamais les données métier : ils déclenchent
// une relecture via les moteurs cloud existants et leurs contrôles de version.
import { getSupabaseClient, getCurrentCompanyRole, syncCloudIfReady } from "./cloud-sync.js";
import { refreshPayrollFromCloud } from "./payroll.js";

const ACTIVE_COMPANY_KEY = "mizane_active_company_v1";
const SYNC_TABLES = ["accounting_entries", "company_billing", "company_payroll_data"];
let activeChannel = null;
let activeScope = "";
let clientRef = null;
let authSubscription = null;
const pendingTables = new Set();
let flushTimer = null;
let flushPromise = null;

function scheduleRefresh(table) {
  pendingTables.add(table);
  if (flushTimer !== null) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushRefreshes();
  }, 350);
}

async function flushRefreshes() {
  if (flushPromise) return flushPromise;
  const tables = new Set(pendingTables);
  pendingTables.clear();
  if (!tables.size) return;
  flushPromise = (async () => {
    const role = await getCurrentCompanyRole();
    if (!["admin", "accountant", "reader"].includes(role)) {
      await stopRealtimeSync();
      location.reload();
      return;
    }
    if (tables.has("accounting_entries") || tables.has("company_billing")) {
      await syncCloudIfReady();
    }
    if (tables.has("company_payroll_data") && role !== "reader") {
      const refreshed = await refreshPayrollFromCloud();
      if (refreshed && location.hash === "#payroll") {
        window.dispatchEvent(new CustomEvent("mizane:realtime-payroll-refreshed"));
      }
    }
  })().catch(error => {
    console.warn("Actualisation Realtime MIZANE impossible :", error?.message || error);
  }).finally(() => {
    flushPromise = null;
    if (pendingTables.size) void flushRefreshes();
  });
  return flushPromise;
}

export async function stopRealtimeSync() {
  if (flushTimer !== null) clearTimeout(flushTimer);
  flushTimer = null;
  pendingTables.clear();
  if (activeChannel && clientRef) {
    const channel = activeChannel;
    activeChannel = null;
    activeScope = "";
    await clientRef.removeChannel(channel);
  }
}

export async function initRealtimeSync() {
  const companyId = localStorage.getItem(ACTIVE_COMPANY_KEY);
  if (!companyId) {
    await stopRealtimeSync();
    return { subscribed: false, reason: "no-company" };
  }
  const role = await getCurrentCompanyRole();
  if (!["admin", "accountant", "reader"].includes(role)) {
    await stopRealtimeSync();
    return { subscribed: false, reason: "not-authorized" };
  }
  const supabase = await getSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const userId = sessionData?.session?.user?.id;
  if (!userId) {
    await stopRealtimeSync();
    return { subscribed: false, reason: "not-authenticated" };
  }
  const scope = companyId + ":" + userId;
  if (activeChannel && activeScope === scope) return { subscribed: true, reused: true };
  await stopRealtimeSync();
  clientRef = supabase;
  const channel = supabase.channel("mizane-company-sync:" + companyId + ":" + userId);
  for (const table of SYNC_TABLES) {
    for (const event of ["INSERT", "UPDATE"]) {
      channel.on("postgres_changes", {
        event,
        schema: "public",
        table,
        filter: "company_id=eq." + companyId,
      }, () => scheduleRefresh(table));
    }
  }
  activeChannel = channel;
  activeScope = scope;
  channel.subscribe((status, error) => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      console.warn("Canal Realtime MIZANE indisponible ; la synchronisation à la reprise reste active.", error?.message || status);
    }
  });
  if (!authSubscription) {
    authSubscription = supabase.auth.onAuthStateChange((event) => {
      if (["SIGNED_OUT", "SIGNED_IN", "TOKEN_REFRESHED", "USER_UPDATED"].includes(event)) {
        setTimeout(() => {
        void initRealtimeSync().catch(error => console.warn("Réinitialisation Realtime impossible :", error?.message || error));
      }, 0);
      }
    }).data.subscription;
  }
  return { subscribed: true, scope };
}
