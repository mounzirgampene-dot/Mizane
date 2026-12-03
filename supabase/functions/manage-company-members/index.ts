// MIZANE — Gestion sécurisée des membres d'une entreprise.
// Déployer comme fonction Supabase : manage-company-members
// Secrets requis côté Supabase : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://mounzirgampene-dot.github.io",
  "https://mizane.ma",
  "https://www.mizane.ma",
  // Serveur local de développement : autorisé uniquement dans MIZANE-DEV.
  "http://localhost:8000",
]);

const validUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const normalizeEmail = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const hashToken = async (token: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const makeToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  const isAllowedOrigin = (value: string) =>
    allowedOrigins.has(value) ||
    /^https:\/\/[a-z0-9-]+\.mizane-preview\.pages\.dev$/.test(value) ||
    value === "https://mizane-test-preview.pages.dev" ||
    /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(value);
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
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return fail(400, "Corps de requête invalide.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "JSON invalide.");
  }

  const action = body.action;

  // L'acceptation repose sur le jeton et l'e-mail authentifié, pas sur un rôle admin.
  if (action === "accept_invitation") {
    const token = typeof body.invitation_token === "string" ? body.invitation_token.trim() : "";
    const email = normalizeEmail(actor.email);
    if (!token || token.length !== 64 || !email) {
      return fail(400, "Invitation ou adresse e-mail invalide.");
    }
    const tokenHash = await hashToken(token);
    const { data: result, error } = await adminClient.rpc("accept_company_invitation", {
      p_token_hash: tokenHash,
      p_user_id: actor.id,
      p_email: email,
    });
    if (error) {
      if (error.code === "P0002") return fail(400, "Invitation invalide, expirée ou révoquée.");
      if (error.code === "23505") return fail(409, "Vous êtes déjà membre de cette entreprise.");
      if (error.code === "42501") return fail(403, "Votre accès à cette entreprise a été suspendu par un administrateur.");
      if (error.code === "22023") return fail(400, "Invitation destinée à une autre adresse ou invalide.");
      console.error("accept_company_invitation:", error.message);
      return fail(500, "Impossible d'accepter cette invitation.");
    }
    return json(200, result as Record<string, unknown>);
  }

  const companyId = body.company_id;
  if (!validUuid(companyId)) return fail(400, "Identifiant d'entreprise invalide.");

  // Le contrôle d'administration est refait côté serveur à chaque requête.
  const { data: actorMembership, error: membershipError } = await adminClient
    .from("company_memberships")
    .select("role,status")
    .eq("company_id", companyId)
    .eq("user_id", actor.id)
    .maybeSingle();

  if (membershipError) return fail(500, "Impossible de vérifier les droits.");
  const historyRead = action === "list_audit_history";
  if (!actorMembership || actorMembership.status !== "active" ||
      (actorMembership.role !== "admin" && !(historyRead && actorMembership.role === "accountant"))) {
    return fail(403, historyRead ? "L’historique est réservé à l’administrateur et au comptable." : "Seul un administrateur actif de cette entreprise peut effectuer cette action.");
  }

  if (action === "delete_company") {
    // Supabase Storage objects are not removed by the company FK cascade.
    // Remove private tax evidence first; keep the company row if cleanup fails.
    const storagePaths: string[] = [];
    let offset = 0;
    while (true) {
      const { data: documents, error: documentsError } = await adminClient
        .from("company_tax_documents")
        .select("storage_path")
        .eq("company_id", companyId)
        .range(offset, offset + 199);
      if (documentsError) {
        console.error("company tax evidence lookup:", documentsError.message);
        return fail(500, "Impossible de préparer la suppression des justificatifs. L'entreprise n'a pas été supprimée.");
      }
      for (const document of documents ?? []) {
        if (typeof document.storage_path === "string") storagePaths.push(document.storage_path);
      }
      if (!documents || documents.length < 200) break;
      offset += 200;
    }
    for (let index = 0; index < storagePaths.length; index += 100) {
      const { error: storageError } = await adminClient.storage
        .from("tax-evidence")
        .remove(storagePaths.slice(index, index + 100));
      if (storageError) {
        console.error("company tax evidence cleanup:", storageError.message);
        return fail(500, "Impossible de supprimer tous les justificatifs. L'entreprise est conservée ; réessayez après vérification du coffre.");
      }
    }
    const { data: result, error } = await adminClient.rpc("mizane_delete_company", {
      p_company_id: companyId,
      p_actor_user_id: actor.id,
    });
    if (error) {
      if (error.code === "42501") return fail(403, "Seul un administrateur actif peut supprimer cette entreprise.");
      if (error.code === "P0002") return fail(404, "Entreprise introuvable.");
      console.error("mizane_delete_company:", error.message);
      return fail(500, "Impossible de supprimer cette entreprise. Aucune autre entreprise n'a été modifiée.");
    }
    return json(200, { deleted: true, company_name: result?.company_name ?? null });
  }

  const audit = async (event: string, entityType: string, entityId: string, details = {}) => {
    const { error } = await adminClient.from("audit_logs").insert({
      company_id: companyId,
      actor_user_id: actor.id,
      action: event,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
    if (error) throw new Error("Échec de l'enregistrement du journal d'audit.");
  };

  try {
    if (action === "list_audit_history") {
      const scope = body.scope === "mine" ? "mine" : "all";
      let query = adminClient.from("audit_logs")
        .select("id,actor_user_id,action,entity_type,entity_id,details,created_at")
        .eq("company_id", companyId).order("created_at", { ascending: false }).limit(100);
      if (scope === "mine") query = query.eq("actor_user_id", actor.id);
      const { data: logs, error } = await query;
      if (error) return fail(500, "Impossible de charger l’historique de l’entreprise.");
      const actorIds = [...new Set((logs ?? []).map((row) => row.actor_user_id).filter((id): id is string => Boolean(id)))];
      const { data: profiles, error: profilesError } = actorIds.length
        ? await adminClient.from("profiles").select("id,display_name").in("id", actorIds)
        : { data: [], error: null };
      if (profilesError) return fail(500, "Impossible de charger les noms des collaborateurs.");
      const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
      const actors: Array<[string, string | null]> = await Promise.all(actorIds.map(async (id) => {
        const { data } = await adminClient.auth.admin.getUserById(id);
        return [id, data.user?.email ?? null] as [string, string | null];
      }));
      const emailById = new Map(actors);
      return json(200, { logs: (logs ?? []).map((row) => ({
        ...row,
        actor_name: row.actor_user_id ? profileById.get(row.actor_user_id)?.display_name ?? null : null,
        actor_email: row.actor_user_id ? emailById.get(row.actor_user_id) ?? null : null,
      })) });
    }
    if (action === "list_company_members") {
      const { data: rows, error } = await adminClient.from("company_memberships")
        .select("user_id,role,status,created_at")
        .eq("company_id", companyId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) return fail(500, "Impossible de charger les membres.");
      const ids = (rows ?? []).map((row) => row.user_id);
      const { data: profiles, error: profileError } = ids.length
        ? await adminClient.from("profiles").select("id,display_name").in("id", ids)
        : { data: [], error: null };
      if (profileError) return fail(500, "Impossible de charger les profils des membres.");
      const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
      const members = await Promise.all((rows ?? []).map(async (row) => {
        const { data } = await adminClient.auth.admin.getUserById(row.user_id);
        const profile = profileById.get(row.user_id);
        return {
          user_id: row.user_id,
          email: data.user?.email ?? null,
          display_name: profile?.display_name ?? null,
          role: row.role,
          status: row.status,
          created_at: row.created_at,
        };
      }));
      return json(200, { members });
    }

    if (action === "list_company_invitations") {
      const { data, error } = await adminClient.from("company_invitations")
        .select("id,email,role,expires_at,created_at")
        .eq("company_id", companyId)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return fail(500, "Impossible de charger les invitations en attente.");
      return json(200, { invitations: data ?? [] });
    }

    if (action === "create_invitation") {
      const email = normalizeEmail(body.email);
      const role = body.role;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
        return fail(400, "Adresse e-mail invalide.");
      }
      if (role !== "accountant" && role !== "reader") {
        return fail(400, "Le rôle d'invitation doit être comptable ou lecteur.");
      }

      // Limitation serveur par utilisateur : 10 invitations/heure et 30/jour.
      const { data: rateRows, error: rateError } = await adminClient.rpc("consume_mizane_rate_limit", {
        p_user_id: actor.id,
        p_action: "create_invitation",
      });
      if (rateError) {
        console.error("Invitation rate limit check:", rateError.message);
        return fail(503, "La protection anti-abus est momentanément indisponible. Réessayez plus tard.");
      }
      const rate = Array.isArray(rateRows) ? rateRows[0] : rateRows;
      if (!rate) return fail(503, "La protection anti-abus n'a pas confirmé la requête.");
      if (!rate.allowed) {
        return new Response(JSON.stringify({
          error: "Limite d'invitations atteinte. Réessayez après le délai indiqué.",
          retryable: true,
        }), {
          status: 429,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json; charset=utf-8",
            "Retry-After": String(rate.retry_after_seconds || 3600),
          },
        });
      }

      const token = makeToken();
      const tokenHash = await hashToken(token);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const appUrl = Deno.env.get("MIZANE_APP_URL")?.trim() || "https://mounzirgampene-dot.github.io/Mizane/";
      const resendKey = Deno.env.get("RESEND_API_KEY");
      const emailFrom = Deno.env.get("MIZANE_EMAIL_FROM")?.trim() || "MIZANE <onboarding@resend.dev>";
      // Par défaut, l'administrateur reçoit un lien à transmettre manuellement.
      // L'envoi par e-mail reste disponible uniquement sur demande explicite.
      const delivery = body.delivery === "email" ? "email" : "manual";
      if (!appUrl || !appUrl.startsWith("https://")) {
        return fail(503, "L'URL publique de MIZANE n'est pas configurée sur le serveur.");
      }
      if (delivery === "email" && !resendKey) {
        return fail(503, "L'envoi par e-mail n'est pas configuré. Choisissez le partage manuel du lien.");
      }
      let appBaseUrl: URL;
      try {
        appBaseUrl = new URL(appUrl.endsWith("/") ? appUrl : appUrl + "/");
        if (appBaseUrl.protocol !== "https:") throw new Error("HTTPS requis");
      } catch {
        return fail(500, "L'URL de l'application configurée sur le serveur est invalide.");
      }

      const { data: company, error: companyError } = await adminClient
        .from("companies").select("legal_name").eq("id", companyId).single();
      if (companyError || !company) return fail(500, "Impossible de retrouver l'entreprise.");

      const { data: invitationResult, error } = await adminClient.rpc("create_company_invitation", {
        p_company_id: companyId,
        p_invited_by: actor.id,
        p_email: email,
        p_role: role,
        p_token_hash: tokenHash,
        p_expires_at: expiresAt,
      });
      if (error) {
        if (error.code === "P0001") return fail(409, "Une invitation active existe déjà pour cette adresse.");
        if (error.code === "42501") return fail(403, "Seul un administrateur actif peut inviter un collaborateur.");
        if (error.code === "22023") return fail(400, "Paramètres d'invitation invalides.");
        console.error("create_company_invitation:", error.message);
        return fail(500, "Impossible de créer l'invitation.");
      }
      const invitation = invitationResult as {
        id: string;
        email: string;
        role: string;
        expires_at: string;
      } | null;
      if (!invitation?.id) return fail(500, "Impossible de créer l'invitation.");

      const invitationUrl = new URL("espace.html", appBaseUrl);
      invitationUrl.hash = new URLSearchParams({ invitation: token }).toString();
      const roleName = role === "accountant" ? "Comptable" : "Lecteur";
      const safeCompany = escapeHtml(company.legal_name);
      const safeUrl = escapeHtml(invitationUrl.toString());
      if (delivery === "email") {
        let emailResponse: Response;
        try {
          emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: emailFrom,
            to: [email],
            subject: `Invitation à rejoindre ${company.legal_name} sur MIZANE`,
            html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#17202a"><h1>Invitation MIZANE</h1><p>Vous êtes invité(e) à rejoindre l’espace <strong>${safeCompany}</strong> en qualité de <strong>${roleName}</strong>.</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#0f766e;color:#fff;text-decoration:none;border-radius:6px">Accepter l’invitation</a></p><p>Ce lien est personnel, valable 7 jours et ne peut être utilisé qu’une seule fois. Connectez-vous ou créez votre compte avec cette adresse e-mail : ${escapeHtml(email)}.</p><p>Si vous n’attendiez pas cette invitation, ignorez ce message.</p></div>`,
            text: `Vous êtes invité(e) à rejoindre ${company.legal_name} sur MIZANE comme ${roleName}. Ouvrez ce lien : ${invitationUrl.toString()}. Le lien expire dans 7 jours et doit être utilisé avec ${email}.`,
          }),
          });
        } catch (sendError) {
          await adminClient.from("company_invitations").delete().eq("id", invitation.id);
          console.error("Resend invitation request failed:", sendError instanceof Error ? sendError.message : "network error");
          return fail(502, "Le service d'e-mail est momentanément inaccessible. Aucune invitation active n'a été conservée.");
        }

        if (!emailResponse.ok) {
          await adminClient.from("company_invitations").delete().eq("id", invitation.id);
          console.error("Resend invitation delivery failed:", emailResponse.status);
          return fail(502, "L'e-mail n'a pas pu être envoyé. Vérifiez la configuration du service d'envoi et réessayez.");
        }
      }

      try {
        await audit("invitation.created", "company_invitation", invitation.id, { email, role, delivery });
      } catch (auditError) {
        // L'e-mail est déjà parti : ne pas annoncer un échec qui inciterait à renvoyer un doublon.
        console.error("Invitation audit write failed:", auditError instanceof Error ? auditError.message : "unknown error");
      }
      return json(201, {
        invitation,
        email_sent: delivery === "email",
        delivery,
        invitation_url: delivery === "manual" ? invitationUrl.toString() : null,
      });
    }


    if (action === "revoke_invitation") {
      if (!validUuid(body.invitation_id)) return fail(400, "Identifiant d'invitation invalide.");
      const { data, error } = await adminClient
        .from("company_invitations")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", body.invitation_id)
        .eq("company_id", companyId)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .select("id")
        .maybeSingle();
      if (error) return fail(500, "Impossible de révoquer l'invitation.");
      if (!data) return fail(404, "Invitation active introuvable.");
      await audit("invitation.revoked", "company_invitation", data.id);
      return json(200, { revoked: true });
    }

    if (action === "set_member_role" || action === "set_member_status" || action === "remove_member") {
      const memberId = body.user_id;
      if (!validUuid(memberId)) return fail(400, "Identifiant de membre invalide.");
      if (memberId === actor.id) {
        return fail(400, "Un administrateur ne peut pas modifier son propre rôle, se suspendre ou se retirer depuis cette fonction.");
      }

      let rpcAction: string;
      let rpcRole: string | null = null;
      let rpcStatus: string | null = null;
      if (action === "set_member_role") {
        if (!["admin", "accountant", "reader"].includes(String(body.role))) return fail(400, "Rôle inconnu.");
        rpcAction = "set_role";
        rpcRole = String(body.role);
      } else if (action === "set_member_status") {
        if (body.status !== "active" && body.status !== "suspended") return fail(400, "Statut inconnu.");
        rpcAction = "set_status";
        rpcStatus = String(body.status);
      } else {
        rpcAction = "remove";
      }

      // La transaction SQL sérialise les changements par entreprise et protège
      // le dernier administrateur même en cas de requêtes concurrentes.
      const { data: result, error: rpcError } = await adminClient.rpc("manage_company_member", {
        p_company_id: companyId,
        p_user_id: memberId,
        p_action: rpcAction,
        p_role: rpcRole,
        p_status: rpcStatus,
      });
      if (rpcError) {
        if (rpcError.code === "P0002") return fail(404, "Membre introuvable.");
        if (rpcError.code === "23514") return fail(409, rpcError.message);
        if (rpcError.code === "22023") return fail(400, rpcError.message);
        console.error("manage_company_member:", rpcError.message);
        return fail(500, "Impossible de modifier ce membre.");
      }

      if (action === "set_member_role") {
        await audit("member.role_changed", "company_membership", memberId, {
          from: result.previous_role, to: rpcRole,
        });
        return json(200, { updated: true, role: rpcRole });
      }
      if (action === "set_member_status") {
        await audit(rpcStatus === "suspended" ? "member.suspended" : "member.reactivated",
          "company_membership", memberId, { previous_status: result.previous_status });
        return json(200, { updated: true, status: rpcStatus });
      }
      await audit("member.removed", "company_membership", memberId, {
        previous_role: result.previous_role,
      });
      return json(200, { removed: true });
    }
    return fail(400, "Action inconnue.");
  } catch (error) {
    console.error("manage-company-members:", error);
    return fail(500, "Une erreur interne est survenue. Veuillez réessayer.");
  }
});
