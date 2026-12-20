// MIZANE TVA — sauvegarde cloud versionnée et isolée par entreprise.
import { getSupabaseClient } from "./cloud-sync.js";
import { getCompanyStorageStatus } from "./company-storage.js";
import { store } from "./state.js";
import { saveStore } from "./db.js";

const ACTIVE_COMPANY_KEY = "mizane_active_company_v1";
const ACTIVE_USER_KEY = "mizane_active_user_v1";

export function createVatWorkspace(countryCode = "MA") {
  return {
    schemaVersion: 1,
    countryCode: String(countryCode || "MA").toUpperCase(),
    settings: { regime: "standard", periodicity: "monthly" },
    importedDocuments: [],
    importHistory: [],
    declarations: [],
    withholdings: [],
    payments: [],
    updatedAt: null,
  };
}

export function normalizeVatWorkspace(value, countryCode = "MA") {
  const base = createVatWorkspace(countryCode);
  if (!value || typeof value !== "object" || Array.isArray(value)) return base;
  return {
    ...base,
    ...value,
    schemaVersion: 1,
    countryCode: String(value.countryCode || countryCode || "MA").toUpperCase(),
    settings: value.settings && typeof value.settings === "object" && !Array.isArray(value.settings)
      ? { ...base.settings, ...value.settings } : base.settings,
    importedDocuments: Array.isArray(value.importedDocuments) ? value.importedDocuments : [],
    importHistory: Array.isArray(value.importHistory) ? value.importHistory : [],
    declarations: Array.isArray(value.declarations) ? value.declarations : [],
    withholdings: Array.isArray(value.withholdings) ? value.withholdings : [],
    payments: Array.isArray(value.payments) ? value.payments : [],
    deadlines: Array.isArray(value.deadlines) ? value.deadlines : [],
  };
}

export async function loadVatWorkspace(countryCode = "MA") {
  const companyId = localStorage.getItem(ACTIVE_COMPANY_KEY) || "";
  if (!companyId) {
    return {
      state: normalizeVatWorkspace(store.settings?.vatWorkspace, countryCode),
      context: { mode: "local", version: 0, role: null, canWrite: true },
    };
  }

  const storage = getCompanyStorageStatus();
  const userId = localStorage.getItem(ACTIVE_USER_KEY);
  if (!storage.ok || storage.companyId !== companyId || !userId || storage.userId !== userId) {
    throw new Error("Espace TVA verrouillé : vérifiez l'entreprise active et reconnectez-vous avant d'accéder au registre fiscal.");
  }
  const supabase = await getSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionData?.session?.user;
  if (!user || user.id !== userId) throw new Error("Session non vérifiée : accès au registre TVA refusé.");

  const { data: membership, error: membershipError } = await supabase
    .from("company_memberships").select("role,status")
    .eq("company_id", companyId).eq("user_id", userId).maybeSingle();
  if (membershipError) throw membershipError;
  if (!membership || membership.status !== "active" || !["admin", "accountant", "reader"].includes(membership.role)) {
    throw new Error("Votre compte ne dispose pas d'un accès actif au registre TVA de cette entreprise.");
  }

  const { data, error } = await supabase.from("company_vat_workspace")
    .select("payload,version").eq("company_id", companyId).maybeSingle();
  if (error) throw error;
  return {
    state: normalizeVatWorkspace(data?.payload || null, countryCode),
    context: {
      mode: "cloud", companyId, userId, role: membership.role,
      canWrite: ["admin", "accountant"].includes(membership.role),
      version: Number(data?.version || 0), supabase,
    },
  };
}

export async function saveVatWorkspace(value, context) {
  const state = normalizeVatWorkspace(value, value?.countryCode || "MA");
  if (!context || context.mode === "local") {
    const nextStore = { ...store, settings: { ...(store.settings || {}), vatWorkspace: state } };
    if (!saveStore(nextStore)) throw new Error("Sauvegarde locale impossible : libérez de l'espace ou exportez une sauvegarde.");
    store.settings.vatWorkspace = state;
    return { version: 0, state };
  }
  if (!context.canWrite) throw new Error("Le rôle Lecteur peut consulter le registre TVA, mais ne peut pas le modifier.");
  const { data, error } = await context.supabase.rpc("save_company_vat_workspace", {
    p_company_id: context.companyId,
    p_expected_version: context.version,
    p_payload: state,
  });
  if (error) {
    if (error.code === "40001") throw new Error("Une autre personne a modifié le registre TVA. Rechargez le module avant de réessayer.");
    throw error;
  }
  const version = Number(data);
  if (!Number.isInteger(version) || version <= context.version) {
    throw new Error("Le serveur n'a pas confirmé la nouvelle version du registre TVA.");
  }
  context.version = version;
  store.settings.vatWorkspace = state;
  return { version, state };
}
