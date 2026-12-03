// MIZANE — Dépôt sécurisé des justificatifs comptables.
// Le binaire est vérifié côté serveur avant tout enregistrement dans le coffre privé.
import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "accounting-evidence";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 256 * 1024;
const MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const ALLOWED_ORIGINS = new Set(["https://mounzirgampene-dot.github.io",
  "https://mizane.ma",
  "https://www.mizane.ma", "http://localhost:8000"]);
const isAllowedOrigin = (origin: string) =>
  ALLOWED_ORIGINS.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-preview\.pages\.dev$/i.test(origin) ||
  origin === "https://mizane-test-preview.pages.dev" ||
  /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(origin);

function json(status: number, body: Record<string, unknown>, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

async function readLimitedBytes(request: Request, maxBytes: number): Promise<Uint8Array | null> {
  const declared = request.headers.get("content-length");
  if (declared && /^\d+$/.test(declared) && Number(declared) > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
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
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

function detectMime(bytes: Uint8Array): string {
  const starts = (signature: number[]) => signature.every((value, index) => bytes[index] === value);
  if (bytes.length >= 5 && new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-")) return "application/pdf";
  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytes.length >= 12 &&
      new TextDecoder().decode(bytes.subarray(0, 4)) === "RIFF" &&
      new TextDecoder().decode(bytes.subarray(8, 12)) === "WEBP") return "image/webp";
  return "";
}

function safeFileName(value: string): string {
  const name = value.split(/[\\/]/).pop() || "justificatif";
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120) || "justificatif";
}

function validUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin") || "";
  const cors = {
    ...(origin && isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json(405, { error: "Méthode non autorisée." }, cors);
  if (origin && !isAllowedOrigin(origin)) return json(403, { error: "Origine non autorisée." }, cors);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json(500, { error: "Configuration serveur incomplète." }, cors);

  const authorization = request.headers.get("Authorization") || "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt === authorization) return json(401, { error: "Authentification requise." }, cors);

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const userClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } = await admin.auth.getUser(jwt);
  const actor = authData.user;
  if (authError || !actor) return json(401, { error: "Session invalide ou expirée." }, cors);

  const { data: rateRows, error: rateError } = await admin.rpc("consume_mizane_rate_limit", {
    p_user_id: actor.id,
    p_action: "upload_accounting_document",
  });
  const rate = Array.isArray(rateRows) ? rateRows[0] : rateRows;
  if (rateError || !rate) {
    console.error("accounting document upload rate limit:", rateError?.message || "missing result");
    return json(503, { error: "Le contrôle de fréquence est temporairement indisponible. Réessayez plus tard." }, cors);
  }
  if (!rate.allowed) {
    return json(429, { error: "Limite de dépôts atteinte. Réessayez plus tard.", retry_after_seconds: rate.retry_after_seconds }, cors);
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data;")) {
    return json(415, { error: "Un formulaire de dépôt multipart est requis." }, cors);
  }
  const bytes = await readLimitedBytes(request, MAX_REQUEST_SIZE);
  if (!bytes) return json(413, { error: "Le fichier dépasse la taille maximale autorisée." }, cors);

  let form: FormData;
  try {
    const parsedRequest = new Request("http://localhost/upload", {
      method: "POST",
      headers: { "Content-Type": contentType },
      body: bytes,
    });
    form = await parsedRequest.formData();
  } catch {
    return json(400, { error: "Formulaire de dépôt illisible." }, cors);
  }

  const file = form.get("file");
  const metadataRaw = form.get("metadata");
  if (!(file instanceof File) || typeof metadataRaw !== "string") {
    return json(400, { error: "Fichier ou métadonnées manquants." }, cors);
  }

  let metadata: Record<string, unknown>;
  try {
    const parsed = JSON.parse(metadataRaw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid");
    metadata = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: "Métadonnées invalides." }, cors);
  }

  const companyId = metadata.company_id;
  const documentId = metadata.id;
  const entryIdsRaw = metadata.entry_ids;
  if (!validUuid(companyId) || !validUuid(documentId) ||
      !Array.isArray(entryIdsRaw) || entryIdsRaw.length < 1 || entryIdsRaw.length > 100 ||
      entryIdsRaw.some((id) => !validUuid(id))) {
    return json(400, { error: "Entreprise, justificatif ou écritures invalides." }, cors);
  }
  const entryIds = [...new Set(entryIdsRaw as string[])];
  if (entryIds.length !== entryIdsRaw.length) return json(400, { error: "Écritures dupliquées." }, cors);

  const { data: membership, error: membershipError } = await admin
    .from("company_memberships")
    .select("role,status")
    .eq("company_id", companyId)
    .eq("user_id", actor.id)
    .maybeSingle();
  if (membershipError) return json(500, { error: "Vérification des droits impossible." }, cors);
  if (!membership || membership.status !== "active" ||
      !["admin", "accountant"].includes(membership.role)) {
    return json(403, { error: "Seuls les administrateurs et comptables actifs peuvent déposer un justificatif." }, cors);
  }

  const { data: entries, error: entriesError } = await admin
    .from("accounting_entries")
    .select("id")
    .eq("company_id", companyId)
    .in("id", entryIds);
  if (entriesError) return json(500, { error: "Vérification des écritures impossible." }, cors);
  if ((entries || []).length !== entryIds.length) {
    return json(403, { error: "Une ou plusieurs écritures ne relèvent pas de cette entreprise." }, cors);
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
    return json(413, { error: "La taille maximale d’un document est de 20 Mo." }, cors);
  }
  const suppliedMime = String(file.type || "").toLowerCase();
  if (!MIME_TYPES.has(suppliedMime)) return json(415, { error: "Format refusé : PDF, JPEG, PNG ou WebP uniquement." }, cors);
  if (suppliedMime.startsWith("image/") && file.size > MAX_IMAGE_SIZE) {
    return json(413, { error: "La taille maximale d’une image est de 15 Mo." }, cors);
  }
  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const actualMime = detectMime(fileBytes);
  if (!actualMime || actualMime !== suppliedMime) {
    return json(415, { error: "Le contenu réel du fichier ne correspond pas à un PDF, JPEG, PNG ou WebP valide." }, cors);
  }

  const fileName = safeFileName(file.name || "justificatif");
  const path = companyId + "/" + documentId + "/" + fileName;

  const reservationId = crypto.randomUUID();
  const { data: quotaRows, error: quotaError } = await admin.rpc("reserve_accounting_document_storage", {
    p_company_id: companyId,
    p_actor_id: actor.id,
    p_reservation_id: reservationId,
    p_bytes: file.size,
  });
  const quota = Array.isArray(quotaRows) ? quotaRows[0] : quotaRows;
  if (quotaError || !quota) {
    console.error("accounting storage quota:", quotaError?.message || "missing result");
    return json(503, { error: "Le contrôle du quota de stockage est temporairement indisponible." }, cors);
  }
  if (!quota.allowed) {
    return json(409, {
      error: "Le quota de stockage de cette entreprise est atteint. Libérez de l’espace ou demandez une augmentation du quota.",
      used_bytes: quota.used_bytes,
      quota_bytes: quota.quota_bytes,
    }, cors);
  }
  const releaseStorageReservation = async () => {
    const { error } = await admin.rpc("release_accounting_document_storage_reservation", {
      p_reservation_id: reservationId,
    });
    if (error) console.error("storage reservation release failed:", error.message);
  };
  const documentType = ["supplier_invoice","customer_invoice","receipt","bank_statement","tax_document","contract","other"].includes(String(metadata.document_type))
    ? String(metadata.document_type) : "other";
  const date = typeof metadata.document_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(metadata.document_date)
    ? metadata.document_date : null;
  const counterparty = typeof metadata.counterparty === "string" ? metadata.counterparty.slice(0,160) : null;
  const reference = typeof metadata.document_reference === "string" ? metadata.document_reference.slice(0,120) : null;
  const journal = typeof metadata.journal_code === "string" ? metadata.journal_code.slice(0,12) : null;
  const notes = typeof metadata.notes === "string" ? metadata.notes.slice(0,500) : null;

  const { data: uploaded, error: uploadError } = await admin.storage.from(BUCKET).upload(path, fileBytes, {
    contentType: actualMime,
    cacheControl: "0",
    upsert: false,
  });
  if (uploadError || !uploaded) {
    await releaseStorageReservation();
    return json(uploadError?.message?.includes("already exists") ? 409 : 500,
      { error: uploadError?.message?.includes("already exists") ? "Ce justificatif existe déjà dans le coffre." : "Dépôt du fichier impossible." }, cors);
  }

  const { error: markerError } = await admin.rpc("register_accounting_document_upload_verification", {
    p_bucket_id: BUCKET,
    p_object_path: path,
    p_company_id: companyId,
    p_document_id: documentId,
    p_actor_id: actor.id,
    p_file_size: file.size,
    p_mime_type: actualMime,
  });
  if (markerError) {
    await admin.storage.from(BUCKET).remove([path]);
    await releaseStorageReservation();
    console.error("register upload verification:", markerError.message);
    return json(500, { error: "Validation serveur du dépôt impossible." }, cors);
  }

  const row = {
    id: documentId,
    company_id: companyId,
    file_name: fileName,
    mime_type: actualMime,
    file_size: file.size,
    storage_path: path,
    uploaded_by: actor.id,
    document_type: documentType,
    document_date: date,
    counterparty,
    document_reference: reference,
    journal_code: journal,
    notes,
  };
  const { error: insertError } = await userClient.from("accounting_documents").insert(row);
  if (insertError) {
    await admin.storage.from(BUCKET).remove([path]);
    await releaseStorageReservation();
    console.error("accounting_documents insert:", insertError.message);
    return json(insertError.code === "23505" ? 409 : 500,
      { error: insertError.code === "23505" ? "Ce justificatif existe déjà." : "Enregistrement des métadonnées impossible." }, cors);
  }

  const links = entryIds.map((entryId) => ({
    company_id: companyId,
    document_id: documentId,
    entry_id: entryId,
    uploaded_by: actor.id,
  }));
  const { error: linkError } = await userClient.from("accounting_document_entry_links").insert(links);
  if (linkError) {
    const { error: metadataCleanupError } = await userClient.from("accounting_documents")
      .delete().eq("company_id", companyId).eq("id", documentId);
    const { error: fileCleanupError } = await admin.storage.from(BUCKET).remove([path]);
    await releaseStorageReservation();
    console.error("accounting_document links:", linkError.message);
    if (metadataCleanupError || fileCleanupError) {
      return json(500, { error: "Association impossible et nettoyage incomplet. Conservez la copie locale et contactez un administrateur." }, cors);
    }
    return json(500, { error: "Association du justificatif aux écritures impossible." }, cors);
  }

  await releaseStorageReservation();
  return json(200, {
    id: documentId,
    fileName,
    mimeType: actualMime,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    storage: "supabase_storage",
  }, cors);
});
