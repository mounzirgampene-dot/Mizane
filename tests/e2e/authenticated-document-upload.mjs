import { chromium } from "playwright";

const SUPABASE_URL = "https://rudsovhdvinvyrwjamfo.supabase.co";
const ANON_KEY = "sb_publishable_5cImmW9yyPsBMz931gxAiA_U3D9sJaa";
const PREVIEW_URL = "https://feat-stock-integrated-dev.mizane-test-preview.pages.dev";
const email = process.env.MIZANE_ADMIN_TEST_EMAIL || process.env.MIZANE_TEST_EMAIL;
const password = process.env.MIZANE_ADMIN_TEST_PASSWORD || process.env.MIZANE_TEST_PASSWORD;
if (!email || !password) throw new Error("Secrets de compte de test absents.");

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
let accessToken = "";
let uploadedId = "";
let storagePath = "";
const cleanupErrors = [];
const api = async (path, options = {}) => page.evaluate(async ({ url, key, token, path, options }) => {
  const headers = { apikey: key, Authorization: `Bearer ${token}`, ...(options.headers || {}) };
  const response = await fetch(url + path, { ...options, headers });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: response.status, ok: response.ok, body };
}, { url: SUPABASE_URL, key: ANON_KEY, token: accessToken, path, options });

try {
  let loaded = false;
  for (let attempt = 0; attempt < 18; attempt++) {
    try {
      const response = await page.goto(PREVIEW_URL + "/espace.html", { waitUntil: "domcontentloaded", timeout: 20000 });
      if (response && response.ok()) { loaded = true; break; }
    } catch {}
    await page.waitForTimeout(5000);
  }
  if (!loaded) throw new Error("La prévisualisation n'est pas accessible.");
  await page.locator("#auth-form").waitFor({ state: "visible", timeout: 30000 });
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("#auth-form button[type=submit]").click();
  await page.getByRole("heading", { name: /Mes entreprises/i }).waitFor({ state: "visible", timeout: 30000 });

  const session = await page.evaluate(() => {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith("sb-") || !key.endsWith("-auth-token")) continue;
      try {
        const value = JSON.parse(localStorage.getItem(key) || "{}");
        if (value.access_token) return { key, access_token: value.access_token };
      } catch {}
    }
    return null;
  });
  if (!session) throw new Error("Session Supabase absente après connexion navigateur.");
  accessToken = session.access_token;

  const memberships = await api("/rest/v1/company_memberships?select=company_id,role,status&status=eq.active");
  if (!memberships.ok || !Array.isArray(memberships.body) || !memberships.body.length) {
    throw new Error("Le compte de test n'a aucune entreprise active.");
  }
  let selectedMembership = null;
  let entryId = crypto.randomUUID();
  // Choisir une entreprise où le compte financier possède réellement une écriture.
  // Les identifiants des écritures MIZANE sont des UUID.
  for (const membership of memberships.body.filter(row => ["admin", "accountant"].includes(row.role))) {
    const entries = await api(`/rest/v1/accounting_entries?select=id&company_id=eq.${membership.company_id}&order=id.desc&limit=1`);
    if (entries.ok && Array.isArray(entries.body) && entries.body.length &&
        typeof entries.body[0].id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entries.body[0].id)) {
      selectedMembership = membership;
      entryId = entries.body[0].id;
      break;
    }
  }
  // Si aucun espace financier ne contient d'écriture, vérifier au minimum le refus du rôle lecteur.
  if (!selectedMembership) {
    selectedMembership = memberships.body.find(row => row.role === "reader") || null;
  }
  if (!selectedMembership) {
    throw new Error("Aucun espace de test adapté : ajouter une écriture dans l'espace admin/comptable ou fournir un compte lecteur.");
  }
  const companyId = selectedMembership.company_id;
  // Refuser un fichier dont l'extension et le MIME déclarent un PDF, mais dont le contenu n'a aucune signature PDF.
  const invalidDocumentId = crypto.randomUUID();
  const invalidUpload = await page.evaluate(async ({ url, key, token, companyId, documentId, entryId }) => {
    const form = new FormData();
    form.append("file", new Blob(["ceci n'est pas un document PDF"], { type: "application/pdf" }), "faux-document.pdf");
    form.append("metadata", JSON.stringify({
      company_id: companyId,
      id: documentId,
      entry_ids: [entryId],
      document_type: "other"
    }));
    const response = await fetch(url + "/functions/v1/upload-accounting-document", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + token },
      body: form
    });
    const text = await response.text();
    let body; try { body = JSON.parse(text); } catch { body = text; }
    return { status: response.status, body };
  }, { url: SUPABASE_URL, key: ANON_KEY, token: accessToken, companyId, documentId: invalidDocumentId, entryId });
  if (selectedMembership.role === "reader") {
    if (invalidUpload.status !== 403) throw new Error("Le lecteur doit être bloqué avant tout traitement de fichier (403), reçu: " + invalidUpload.status);
  } else if (invalidUpload.status !== 415) {
    throw new Error("Un faux PDF doit être refusé pour signature invalide (415), reçu: " + invalidUpload.status);
  }
  const invalidMetadata = await api(`/rest/v1/accounting_documents?select=id&company_id=eq.${companyId}&id=eq.${invalidDocumentId}`);
  if (!invalidMetadata.ok || (Array.isArray(invalidMetadata.body) && invalidMetadata.body.length)) {
    throw new Error("Le fichier invalide a laissé des métadonnées.");
  }
  console.log("PASS: rejet du fichier à contenu incohérent sans création de métadonnées.");

  uploadedId = crypto.randomUUID();
  const uploadResult = await page.evaluate(async ({ url, key, token, companyId, documentId, entryId }) => {
    const form = new FormData();
    const pdf = new Blob(["%PDF-1.4\\n% MIZANE authenticated E2E test\\n1 0 obj<</Type/Catalog>>endobj\\n%%EOF"], { type: "application/pdf" });
    form.append("file", pdf, "mizane-e2e-justificatif.pdf");
    form.append("metadata", JSON.stringify({
      company_id: companyId,
      id: documentId,
      entry_ids: [entryId],
      document_type: "other",
      document_date: "2026-12-01",
      counterparty: "MIZANE E2E",
      document_reference: "E2E-" + documentId.slice(0, 8),
      journal_code: "OD",
      notes: "Document temporaire de test automatisé, supprimé après vérification."
    }));
    const response = await fetch(url + "/functions/v1/upload-accounting-document", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + token },
      body: form
    });
    const text = await response.text();
    let body; try { body = JSON.parse(text); } catch { body = text; }
    return { status: response.status, ok: response.ok, body };
  }, { url: SUPABASE_URL, key: ANON_KEY, token: accessToken, companyId, documentId: uploadedId, entryId });
  if (selectedMembership.role === "reader") {
    if (uploadResult.status !== 403) throw new Error("Le rôle lecteur aurait dû être bloqué (403), reçu: " + uploadResult.status);
    const forbiddenMetadata = await api(`/rest/v1/accounting_documents?select=id&company_id=eq.${companyId}&id=eq.${uploadedId}`);
    if (!forbiddenMetadata.ok || (Array.isArray(forbiddenMetadata.body) && forbiddenMetadata.body.length)) {
      throw new Error("La tentative refusée du lecteur a laissé des métadonnées.");
    }
    uploadedId = "";
    console.log("PASS: connexion navigateur et refus effectif du dépôt pour le rôle lecteur (403), sans document créé.");
  } else {
    if (!uploadResult.ok) throw new Error("Dépôt refusé (" + uploadResult.status + "): " + JSON.stringify(uploadResult.body));
    storagePath = companyId + "/" + uploadedId + "/mizane-e2e-justificatif.pdf";
  }

  if (selectedMembership.role !== "reader") {
  const metadata = await api(`/rest/v1/accounting_documents?select=id,file_name,mime_type,file_size,storage_path&company_id=eq.${companyId}&id=eq.${uploadedId}`);
  if (!metadata.ok || !Array.isArray(metadata.body) || metadata.body.length !== 1) {
    throw new Error("Métadonnées du justificatif non retrouvées.");
  }
  const links = await api(`/rest/v1/accounting_document_entry_links?select=entry_id&company_id=eq.${companyId}&document_id=eq.${uploadedId}`);
  if (!links.ok || !Array.isArray(links.body) || links.body.length !== 1 || String(links.body[0].entry_id) !== String(entryId)) {
    throw new Error("Lien justificatif-écriture absent ou incorrect.");
  }
  const download = await api("/storage/v1/object/authenticated/accounting-evidence/" + storagePath.split("/").map(encodeURIComponent).join("/"));
  if (!download.ok || typeof download.body !== "string" || !download.body.includes("%PDF-1.4")) {
    throw new Error("Lecture du fichier privé impossible ou contenu altéré.");
  }

  const deleteLinks = await api(`/rest/v1/accounting_document_entry_links?company_id=eq.${companyId}&document_id=eq.${uploadedId}`, { method: "DELETE" });
  if (!deleteLinks.ok) cleanupErrors.push("liens: " + JSON.stringify(deleteLinks.body));
  const deleteMetadata = await api(`/rest/v1/accounting_documents?company_id=eq.${companyId}&id=eq.${uploadedId}`, { method: "DELETE" });
  if (!deleteMetadata.ok) cleanupErrors.push("métadonnées: " + JSON.stringify(deleteMetadata.body));
  const deleteObject = await api("/storage/v1/object/accounting-evidence/" + storagePath.split("/").map(encodeURIComponent).join("/"), { method: "DELETE" });
  if (!deleteObject.ok) cleanupErrors.push("fichier: " + JSON.stringify(deleteObject.body));
  if (cleanupErrors.length) throw new Error("Parcours validé, mais nettoyage incomplet: " + cleanupErrors.join(" | "));
  uploadedId = "";

  console.log("PASS: connexion navigateur, rôle admin/comptable, dépôt PDF, contrôle de signature, métadonnées, lien à l'écriture, lecture privée et suppression complète.");
  }
} finally {
  if (uploadedId && storagePath && accessToken) {
    try {
      const companyId = storagePath.split("/")[0];
      await api(`/rest/v1/accounting_document_entry_links?company_id=eq.${companyId}&document_id=eq.${uploadedId}`, { method: "DELETE" });
      await api(`/rest/v1/accounting_documents?company_id=eq.${companyId}&id=eq.${uploadedId}`, { method: "DELETE" });
      await api("/storage/v1/object/accounting-evidence/" + storagePath.split("/").map(encodeURIComponent).join("/"), { method: "DELETE" });
    } catch (error) { console.error("Nettoyage de secours:", error); }
  }
  await browser.close();
}
