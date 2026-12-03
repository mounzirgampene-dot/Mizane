import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "accounting-evidence";
const json = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

const ALLOWED_ORIGINS = new Set(["https://mounzirgampene-dot.github.io",
  "https://mizane.ma",
  "https://www.mizane.ma", "http://localhost:8000"]);
const isAllowedOrigin = (origin: string) =>
  ALLOWED_ORIGINS.has(origin) ||
  /^https:\/\/[a-z0-9-]+\.mizane-preview\.pages\.dev$/i.test(origin) ||
  origin === "https://mizane-test-preview.pages.dev" ||
  /^https:\/\/[a-z0-9-]+\.mizane-test-preview\.pages\.dev$/i.test(origin);

function bearerToken(request: Request) {
  const value = request.headers.get("authorization") || "";
  return value.match(/^Bearer\s+(.+)$/i)?.[1] || "";
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin") || "";
  const cors = {
    ...(origin && isAllowedOrigin(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-mizane-cleanup-token",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const respond = (status: number, body: Record<string, unknown>) => json(status, body, cors);
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return respond(405, { error: "Method not allowed." });
  if (origin && !isAllowedOrigin(origin)) return respond(403, { error: "Origin not allowed." });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !serviceKey || !anonKey) return respond(500, { error: "Server configuration unavailable." });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return respond(400, { error: "Invalid JSON body." }); }
  const action = typeof body.action === "string" ? body.action : "list";
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  const token = bearerToken(request);
  const cleanupToken = request.headers.get("x-mizane-cleanup-token") || "";
  let cronAuthorized = false;
  if (cleanupToken.length >= 32 && cleanupToken.length <= 256) {
    const { data, error } = await admin.rpc("verify_mizane_document_cleanup_token", { p_token: cleanupToken });
    cronAuthorized = !error && data === true;
  }

  let userId: string | null = null;
  let companyId: string | null = null;
  if (token) {
    const authClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await authClient.auth.getUser(token);
    if (!error && data.user) userId = data.user.id;
  }

  const requireAdmin = async (requestedCompanyId: unknown) => {
    if (!userId) return { error: "Authentication required.", status: 401 as const };
    if (typeof requestedCompanyId !== "string" || !/^[0-9a-f-]{36}$/i.test(requestedCompanyId)) {
      return { error: "A valid company is required.", status: 400 as const };
    }
    const { data: membership, error } = await admin.from("company_memberships")
      .select("role,status").eq("company_id", requestedCompanyId).eq("user_id", userId).maybeSingle();
    if (error) return { error: "Unable to verify company permissions.", status: 500 as const };
    if (!membership || membership.status !== "active" || membership.role !== "admin") {
      return { error: "Only an active company administrator can manage document cleanup.", status: 403 as const };
    }
    return { error: null, status: 200 as const };
  };

  const runScan = async (targetCompanyId: string | null = null) => {
    const { data: objects, error: scanError } = await admin.rpc("list_orphan_accounting_document_objects", { p_limit: 500 });
    if (scanError) throw new Error("Orphan scan failed: " + scanError.message);
    const candidates = (objects || []).filter((item: any) => !targetCompanyId || item.company_id === targetCompanyId).map((item: any) => ({
      company_id: item.company_id,
      storage_path: item.object_path,
      file_name: String(item.object_path).split("/").pop() || "document",
      file_size: Number(item.file_size) || 0,
      object_created_at: item.object_created_at,
      status: "pending",
    }));
    if (candidates.length) {
      const { error } = await admin.from("accounting_document_cleanup_candidates")
        .upsert(candidates, { onConflict: "company_id,storage_path", ignoreDuplicates: true });
      if (error) throw new Error("Unable to register cleanup candidates: " + error.message);
    }
    const pendingQuery = admin.from("accounting_document_cleanup_candidates")
      .select("company_id").eq("status", "pending");
    const { data: pendingCompanies, error: companyError } = targetCompanyId
      ? await pendingQuery.eq("company_id", targetCompanyId).limit(5000)
      : await pendingQuery.limit(5000);
    if (companyError) throw new Error("Unable to group cleanup candidates: " + companyError.message);
    const companyIds = [...new Set((pendingCompanies || []).map((item: any) => item.company_id))];
    for (const id of companyIds) {
      const { error } = await admin.rpc("create_accounting_document_cleanup_notice", { p_company_id: id });
      if (error) throw new Error("Unable to create cleanup reminder: " + error.message);
    }
    return { inspected: candidates.length, companiesNotified: companyIds.length };
  };

  if (action === "scan") {
    if (!cronAuthorized) {
      const access = await requireAdmin(body.companyId);
      if (access.error) return respond(access.status, { error: access.error });
      companyId = String(body.companyId);
    }
    try {
      const result = await runScan(companyId);
      if (companyId) {
        const { data, error } = await admin.from("accounting_document_cleanup_candidates")
          .select("id,file_name,file_size,object_created_at,detected_at,status")
          .eq("company_id", companyId).eq("status", "pending")
          .order("detected_at", { ascending: false }).limit(200);
        if (error) throw error;
        return respond(200, { ...result, candidates: data || [] });
      }
      return respond(200, result);
    } catch (error) {
      console.error("document orphan scan failed:", error);
      return respond(500, { error: error instanceof Error ? error.message : "Document scan failed." });
    }
  }

  const requestedCompany = body.companyId;
  const access = await requireAdmin(requestedCompany);
  if (access.error) return respond(access.status, { error: access.error });
  companyId = String(requestedCompany);

  if (action === "list") {
    const { data, error } = await admin.from("accounting_document_cleanup_candidates")
      .select("id,file_name,file_size,object_created_at,detected_at,status")
      .eq("company_id", companyId).eq("status", "pending")
      .order("detected_at", { ascending: false }).limit(200);
    if (error) return respond(500, { error: "Unable to load cleanup candidates." });
    return respond(200, { candidates: data || [] });
  }

  const ids = Array.isArray(body.candidateIds)
    ? [...new Set(body.candidateIds.filter((id): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)))].slice(0, 100)
    : [];
  if (!ids.length) return respond(400, { error: "Select at least one valid candidate." });

  const { data: selected, error: selectedError } = await admin.from("accounting_document_cleanup_candidates")
    .select("id,company_id,storage_path,file_size,object_created_at,status")
    .eq("company_id", companyId).eq("status", "pending").in("id", ids);
  if (selectedError) return respond(500, { error: "Unable to verify selected files." });
  if (!selected?.length) return respond(404, { error: "No pending files were found for this selection." });

  if (action === "retain") {
    const { error } = await admin.from("accounting_document_cleanup_candidates")
      .update({ status: "retained", action_by: userId, action_at: new Date().toISOString() })
      .eq("company_id", companyId).eq("status", "pending").in("id", selected.map((item: any) => item.id));
    if (error) return respond(500, { error: "Unable to mark files as retained." });
    return respond(200, { retained: selected.length });
  }

  if (action !== "delete") return respond(400, { error: "Unsupported action." });

  let deleted = 0;
  let protectedCount = 0;
  const failures: string[] = [];
  for (const item of selected as any[]) {
    const now = new Date().toISOString();
    const { data: claim, error: claimError } = await admin.from("accounting_document_cleanup_candidates")
      .update({ status: "deleting", deletion_claimed_at: now, action_by: userId, action_at: now })
      .eq("id", item.id).eq("company_id", companyId).eq("status", "pending")
      .select("id").maybeSingle();
    if (claimError || !claim) { failures.push(item.file_name); continue; }

    const releaseClaim = async (status = "pending") => {
      await admin.from("accounting_document_cleanup_candidates")
        .update({ status, deletion_claimed_at: null, action_by: userId, action_at: new Date().toISOString() })
        .eq("id", item.id).eq("company_id", companyId).eq("status", "deleting");
    };

    const { data: linked, error: linkError } = await admin.from("accounting_documents")
      .select("id").eq("company_id", companyId).eq("storage_path", item.storage_path).maybeSingle();
    if (linkError) { await releaseClaim(); failures.push(item.file_name); continue; }
    if (linked) { await releaseClaim("protected"); protectedCount++; continue; }

    const parts = String(item.storage_path).split("/");
    if (parts.length !== 3 || parts[0] !== companyId) {
      await releaseClaim("protected");
      protectedCount++;
      continue;
    }
    const folder = parts.slice(0, 2).join("/");
    const fileName = parts[2];
    const { data: objects, error: objectError } = await admin.storage.from(BUCKET)
      .list(folder, { limit: 100, search: fileName });
    if (objectError) { await releaseClaim(); failures.push(item.file_name); continue; }
    const object = (objects || []).find((entry: any) => entry.name === fileName);
    if (!object) {
      await releaseClaim("deleted");
      deleted++;
      continue;
    }
    const createdAt = Date.parse(object.created_at || "");
    if (!Number.isFinite(createdAt) || createdAt > Date.now() - 24 * 60 * 60 * 1000) {
      await releaseClaim();
      failures.push(item.file_name);
      continue;
    }
    const { error: removeError } = await admin.storage.from(BUCKET).remove([item.storage_path]);
    if (removeError) { await releaseClaim(); failures.push(item.file_name); continue; }
    const { error: updateError } = await admin.from("accounting_document_cleanup_candidates")
      .update({ status: "deleted", deletion_claimed_at: null, action_by: userId, action_at: new Date().toISOString() })
      .eq("id", item.id).eq("company_id", companyId).eq("status", "deleting");
    if (updateError) failures.push(item.file_name);
    else deleted++;
  }

  return respond(failures.length ? 207 : 200, {
    deleted,
    protected: protectedCount,
    failed: failures.length,
    failedFiles: failures.slice(0, 20),
  });
});
