// MIZANE — Import initial de la comptabilité locale vers une entreprise cloud.
// Le JWT est vérifié par la plateforme et de nouveau résolu côté serveur.
// Le RPC SECURITY DEFINER n'est appelable que par service_role.
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://mounzirgampene-dot.github.io",
  "https://mizane.ma",
  "https://www.mizane.ma",
  "http://localhost:8000",
]);

// Autorise uniquement les prévisualisations Cloudflare Pages du projet DEV.
const isAllowedOrigin = (origin: string) =>
  allowedOrigins.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-preview\.pages\.dev$/.test(origin) ||
  origin === "https://mizane-test-preview.pages.dev" ||
  /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(origin);

const validUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

async function readLimitedText(request: Request, maxBytes: number): Promise<string | null> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    return null;
  }
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  const corsHeaders = {
    ...(origin && isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
    });
  const fail = (status: number, message: string) => json(status, { error: message });

  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return fail(405, "Méthode non autorisée.");

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return fail(500, "Configuration serveur incomplète.");

  const authorization = request.headers.get("Authorization") ?? "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt === authorization) return fail(401, "Authentification requise.");

  const adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await adminClient.auth.getUser(jwt);
  const actor = authData.user;
  if (authError || !actor) return fail(401, "Session invalide ou expirée.");

  let body: Record<string, unknown>;
  try {
    const raw = await readLimitedText(request, 4_200_000);
    if (raw === null) return fail(413, "La sauvegarde dépasse la taille maximale autorisée. Exportez-la et réduisez les pièces volumineuses.");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail(400, "Corps de requête invalide.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "JSON invalide.");
  }

  const companyId = body.company_id;
  const snapshot = body.snapshot;
  if (!validUuid(companyId)) return fail(400, "Identifiant d'entreprise invalide.");
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return fail(400, "Sauvegarde comptable absente ou invalide.");
  }

  const { data: membership, error: membershipError } = await adminClient
    .from("company_memberships")
    .select("role,status")
    .eq("company_id", companyId)
    .eq("user_id", actor.id)
    .maybeSingle();

  if (membershipError) {
    console.error("sync-accounting membership lookup:", membershipError.message);
    return fail(500, "Impossible de vérifier les autorisations.");
  }
  if (!membership || membership.status !== "active" ||
      !["admin", "accountant"].includes(membership.role)) {
    return fail(403, "Seuls un administrateur ou un comptable actif peuvent importer la comptabilité.");
  }

  const { data, error } = await adminClient.rpc("import_accounting_snapshot", {
    p_company_id: companyId,
    p_actor_user_id: actor.id,
    p_snapshot: snapshot,
  });

  if (error) {
    if (error.code === "42501") return fail(403, "Accès comptable refusé.");
    if (error.code === "23505") return fail(409, error.message);
    if (["22023", "23514", "23503", "22P02"].includes(error.code)) {
      return fail(422, error.message);
    }
    console.error("sync-accounting import:", error.code, error.message);
    return fail(500, "L'import comptable a échoué. Aucune donnée partielle n'a été conservée.");
  }

  return json(200, data as Record<string, unknown>);
});
