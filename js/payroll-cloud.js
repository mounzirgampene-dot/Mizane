// MIZANE — Stockage cloud privé des données de paie par entreprise.
import { getSupabaseClient } from "./cloud-sync.js";
import { getCompanyStorageStatus } from "./company-storage.js";
import { createPayrollState, normalizePayrollState } from "./payroll-core.js";
import { store } from "./state.js";
import { saveStore } from "./db.js";

const ACTIVE_COMPANY_KEY = "mizane_active_company_v1";
const ACTIVE_USER_KEY = "mizane_active_user_v1";

export async function loadPayrollState(countryCode = "SN") {
  const companyId = localStorage.getItem(ACTIVE_COMPANY_KEY);
  if (!companyId) {
    return { state: normalizePayrollState(store.payroll || null, countryCode), context: { mode: "local", version: 0 } };
  }

  const storage = getCompanyStorageStatus();
  const userId = localStorage.getItem(ACTIVE_USER_KEY);
  if (!storage.ok || storage.companyId !== companyId || !userId || storage.userId !== userId) {
    throw new Error("Espace de paie verrouillé : vérifiez la société et reconnectez-vous avant d'accéder aux salaires.");
  }
  const supabase = await getSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData?.session?.user?.id || sessionData.session.user.id !== userId) {
    throw new Error("Session non vérifiée : accès aux données de paie refusé.");
  }
  const { data: membership, error: membershipError } = await supabase
    .from("company_memberships").select("role,status")
    .eq("company_id", companyId).eq("user_id", userId).maybeSingle();
  if (membershipError) throw membershipError;
  if (!membership || membership.status !== "active" || !["admin", "accountant"].includes(membership.role)) {
    throw new Error("Accès refusé : la paie est réservée aux administrateurs et comptables autorisés.");
  }
  const { data, error } = await supabase.from("company_payroll_data")
    .select("payload,version").eq("company_id", companyId).maybeSingle();
  if (error) throw error;
  return {
    state: normalizePayrollState(data?.payload || createPayrollState(countryCode), countryCode),
    context: { mode: "cloud", companyId, userId, version: Number(data?.version || 0), supabase },
  };
}

export async function savePayrollState(state, context) {
  if (!context || context.mode === "local") {
    store.payroll = state;
    if (!saveStore(store)) throw new Error("Sauvegarde locale impossible : exportez une sauvegarde et libérez de l’espace.");
    return { version: 0 };
  }
  const { data, error } = await context.supabase.rpc("save_company_payroll_data", {
    p_company_id: context.companyId,
    p_expected_version: context.version,
    p_payload: state,
  });
  if (error) {
    if (error.code === "40001") throw new Error("Une autre personne a modifié la paie. Rechargez le module avant de réessayer.");
    throw error;
  }
  const version = Number(data);
  if (!Number.isInteger(version) || version <= context.version) throw new Error("Le serveur n'a pas confirmé la nouvelle version des données de paie.");
  context.version = version;
  return { version };
}
