// MIZANE — Lecture comptable cloud sécurisée pour le portail et l'assistant SaaS.
import { createClient } from "npm:@supabase/supabase-js@2";

// Client technique réutilisé par cette instance Edge.
// Aucun état de session utilisateur n'y est stocké : chaque JWT est fourni explicitement à getClaims().
const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const adminClient = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

const allowedOrigins = new Set([
  "https://mounzirgampene-dot.github.io",
  "https://mizane.ma",
  "https://www.mizane.ma",
  "http://localhost:8000",
]);

// Autorise les URL de prévisualisation Cloudflare Pages du projet DEV,
// sans ouvrir les fonctions à tous les sous-domaines pages.dev.
const isAllowedOrigin = (origin: string) =>
  allowedOrigins.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-preview\.pages\.dev$/.test(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/.test(origin);

const validUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

function redactSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (/^(?:aikey|aikeyenc|apikey|apikeyenc|providerapikey|providerapikeyenc|openaiapikey|openaiapikeyenc|mistralapikey|mistralapikeyenc|groqapikey|groqapikeyenc|googleapikey|googleapikeyenc|secret|accesstoken|refreshtoken)$/.test(normalizedKey)) continue;
    out[key] = redactSecrets(item);
  }
  return out;
}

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
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-region",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Expose-Headers": "Server-Timing",
  };
  let authDurationMs = 0;
  let rpcDurationMs = 0;
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json; charset=utf-8",
        "Server-Timing": `auth;dur=${authDurationMs.toFixed(2)}, rpc;dur=${rpcDurationMs.toFixed(2)}`,
      },
    });
  const fail = (status: number, message: string) => json(status, { error: message });

  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return fail(405, "Méthode non autorisée.");

  if (!adminClient) return fail(500, "Configuration serveur incomplète.");
  const admin = adminClient;

  const authorization = request.headers.get("Authorization") ?? "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt === authorization) return fail(401, "Authentification requise.");

  // Vérifie cryptographiquement le JWT. Avec une clé asymétrique, getClaims
  // utilise le JWKS mis en cache et évite un aller-retour Auth à chaque lecture.
  // Avec HS256, le SDK conserve la validation côté Auth : aucun affaiblissement.
  const authStartedAt = performance.now();
  const { data: claimsData, error: claimsError } = await admin.auth.getClaims(jwt);
  authDurationMs = performance.now() - authStartedAt;
  const actorId = claimsData?.claims?.sub;
  if (claimsError || typeof actorId !== "string" || !validUuid(actorId)) {
    return fail(401, "Session invalide ou expirée.");
  }

  let body: Record<string, unknown>;
  try {
    const raw = await readLimitedText(request, 16_000);
    if (raw === null) return fail(413, "Requête trop volumineuse.");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail(400, "Corps de requête invalide.");
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "JSON invalide.");
  }

  const companyId = body.company_id;
  if (!validUuid(companyId)) return fail(400, "Identifiant d'entreprise invalide.");
  const limit = Number.isInteger(body.limit) ? Math.min(200, Math.max(1, Number(body.limit))) : 100;
  const offset = Number.isInteger(body.offset) ? Math.max(0, Number(body.offset)) : 0;
  if (offset > 1_000_000) return fail(400, "Position de lecture invalide.");
  const changesSince = body.changes_since == null ? 0 : Number(body.changes_since);
  if (!Number.isSafeInteger(changesSince) || changesSince < 0) return fail(400, "Curseur de synchronisation invalide.");

  // Une seule RPC regroupe le contrôle d'appartenance et les lectures comptables.
  // La fonction SQL est SECURITY INVOKER et son EXECUTE est réservé à service_role.
  const rpcStartedAt = performance.now();
  const { data: snapshotData, error: snapshotError } = await admin.rpc("read_accounting_snapshot", {
    p_company_id: companyId,
    p_actor_user_id: actorId,
    p_offset: offset,
    p_limit: limit,
    p_changes_since: changesSince,
  });
  rpcDurationMs = performance.now() - rpcStartedAt;

  if (snapshotError) {
    console.error("read-accounting snapshot RPC:", snapshotError.message);
    return fail(500, "Impossible de lire les données comptables.");
  }
  if (!snapshotData || typeof snapshotData !== "object" || Array.isArray(snapshotData)) {
    return fail(500, "Réponse de lecture comptable invalide.");
  }

  const snapshot = snapshotData as Record<string, unknown>;
  if (snapshot.authorized !== true) {
    return fail(403, "Vous n'êtes pas autorisé à consulter cette comptabilité.");
  }

  if (snapshot.unchanged === true) {
    return json(200, {
      company_id: companyId,
      role: snapshot.role,
      unchanged: true,
      changes: [],
      changes_pagination: snapshot.changes_pagination,
    });
  }

  const cloudSettings = snapshot.settings
    ? redactSecrets(snapshot.settings) as Record<string, unknown>
    : null;
  // Les comptes personnalisés ont leur propre table et leur propre version.
  // Ne pas exposer la copie historique intégrée aux paramètres importés.
  if (cloudSettings?.settings && typeof cloudSettings.settings === "object" && !Array.isArray(cloudSettings.settings)) {
    const settings = cloudSettings.settings as Record<string, unknown>;
    delete settings.customAccounts;
    // Le logo reste stocké dans accounting_settings, mais n'est pas retransmis
    // pendant les synchronisations qui disposent déjà d'une copie locale valide.
    if (body.include_logo === false) {
      const branding = settings.documentBranding;
      if (branding && typeof branding === "object" && !Array.isArray(branding)) {
        delete (branding as Record<string, unknown>).logoDataUrl;
      }
    }
  }

  return json(200, {
    company_id: companyId,
    role: snapshot.role,
    unchanged: false,
    settings: cloudSettings,
    custom_accounts: snapshot.custom_accounts ?? [],
    thirds: snapshot.thirds ?? [],
    assets: snapshot.assets ?? [],
    entries: snapshot.entries ?? [],
    pagination: snapshot.pagination,
    changes: snapshot.changes ?? [],
    changes_pagination: snapshot.changes_pagination,
  });
});
