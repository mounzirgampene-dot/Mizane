// MIZANE Academy — issuance and public verification of completion certificates.
// Certificate records are private; public verification returns no learner identity.
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://mounzirgampene-dot.github.io",
  "http://localhost:8000",
]);
const courses = new Set([
  "start","company","accounting","commercial","stock","treasury",
  "analytics","management","ai","documents","payroll","financial-intelligence",
]);
const isAllowedOrigin = (origin: string) =>
  allowedOrigins.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(origin) ||
  origin === "https://mizane-test-preview.pages.dev";

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin") ?? "";
  const cors = {
    ...(origin && isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
    });
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json(405, { error: "Méthode non autorisée." });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json(500, { error: "Configuration serveur incomplète." });
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 16_000) return json(413, { error: "Requête trop volumineuse." });
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return json(400, { error: "Requête invalide." });
    body = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: "JSON invalide." });
  }

  if (body.action === "verify") {
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (!/^MIZ-[0-9A-F]{32}$/.test(code)) return json(200, { valid: false });
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
    const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const { data, error } = await admin.schema("private").from("academy_certificates")
      .select("course_id,score,total,issued_at,revoked_at")
      .eq("code_hash", hash).maybeSingle();
    if (error) {
      console.error("academy certificate verification failed:", error.code ?? "unknown");
      return json(500, { error: "Vérification momentanément indisponible." });
    }
    if (!data || data.revoked_at) return json(200, { valid: false });
    return json(200, {
      valid: true,
      course_id: data.course_id,
      score: data.score,
      total: data.total,
      issued_at: data.issued_at,
    });
  }

  if (body.action !== "issue") return json(400, { error: "Action inconnue." });
  const authorization = request.headers.get("Authorization") ?? "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt === authorization) return json(401, { error: "Connexion requise pour émettre une attestation." });
  const { data: authData, error: authError } = await admin.auth.getUser(jwt);
  if (authError || !authData.user) return json(401, { error: "Session invalide ou expirée." });

  const courseId = body.course_id;
  const score = body.score;
  const total = body.total;
  const completedLessons = body.completed_lessons;
  if (typeof courseId !== "string" || !courses.has(courseId) ||
      !Number.isInteger(score) || !Number.isInteger(total) ||
      Number(total) < 1 || Number(total) > 20 || Number(score) < Math.floor(Number(total) * 0.7) ||
      Number(score) > Number(total) || !Array.isArray(completedLessons) ||
      completedLessons.length !== 3 || completedLessons.some((value) => !["0","1","2"].includes(String(value)))) {
    return json(400, { error: "Les conditions de réussite du parcours ne sont pas réunies." });
  }

  const { error: revokeError } = await admin.schema("private").from("academy_certificates")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", authData.user.id).eq("course_id", courseId).is("revoked_at", null);
  if (revokeError) return json(500, { error: "Mise à jour du registre impossible." });

  const random = crypto.getRandomValues(new Uint8Array(16));
  const code = "MIZ-" + Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  const codeHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { data: inserted, error: insertError } = await admin.schema("private").from("academy_certificates")
    .insert({
      code_hash: codeHash,
      user_id: authData.user.id,
      course_id: courseId,
      score: Number(score),
      total: Number(total),
    })
    .select("course_id,score,total,issued_at").single();
  if (insertError) {
    console.error("academy certificate issuance failed:", insertError.code ?? "unknown");
    return json(500, { error: "Enregistrement sécurisé de l’attestation impossible." });
  }
  return json(201, { code, course_id: inserted.course_id, score: inserted.score, total: inserted.total, issued_at: inserted.issued_at });
});
