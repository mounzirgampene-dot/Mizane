import assert from "node:assert/strict";

const SUPABASE_URL = "https://rudsovhdvinvyrwjamfo.supabase.co";
const ANON_KEY = "sb_publishable_5cImmW9yyPsBMz931gxAiA_U3D9sJaa";

const accounts = [
  { role: "admin", email: process.env.MIZANE_ADMIN_TEST_EMAIL, password: process.env.MIZANE_ADMIN_TEST_PASSWORD },
  { role: "accountant", email: process.env.MIZANE_ACCOUNTANT_TEST_EMAIL || process.env.MIZANE_TEST_EMAIL, password: process.env.MIZANE_ACCOUNTANT_TEST_PASSWORD || process.env.MIZANE_TEST_PASSWORD },
  { role: "reader", email: process.env.MIZANE_READER_TEST_EMAIL, password: process.env.MIZANE_READER_TEST_PASSWORD }
];

for (const account of accounts) {
  assert.ok(account.email && account.password, `Secrets manquants pour le rôle ${account.role}.`);
}

async function request(path, token, options = {}) {
  const response = await fetch(SUPABASE_URL + path, {
    ...options,
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  let body;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  return { status: response.status, ok: response.ok, body };
}

async function login(account) {
  const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
    method: "POST",
    headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email: account.email, password: account.password })
  });
  const body = await response.json().catch(() => ({}));
  assert.equal(response.status, 200, `Connexion impossible pour le rôle ${account.role} (HTTP ${response.status}).`);
  assert.ok(body.access_token, `Jeton absent pour le rôle ${account.role}.`);
  return body.access_token;
}

const sessions = {};
for (const account of accounts) {
  const token = await login(account);
  const result = await request("/rest/v1/company_memberships?select=company_id,role,status&status=eq.active", token);
  assert.equal(result.status, 200, `Lecture des adhésions impossible pour ${account.role}.`);
  assert.ok(Array.isArray(result.body), `Réponse d'adhésions invalide pour ${account.role}.`);
  assert.ok(result.body.some(row => row.role === account.role), `Le compte fourni ne possède pas le rôle attendu ${account.role}.`);
  sessions[account.role] = { token, companies: result.body.map(row => row.company_id) };
  console.log(`PASS: authentification et rôle réel vérifiés — ${account.role}.`);
}

const sharedCompanies = sessions.admin.companies.filter(id =>
  sessions.accountant.companies.includes(id) && sessions.reader.companies.includes(id)
);
assert.ok(sharedCompanies.length, "Les trois comptes doivent partager au moins une entreprise DEV pour tester les droits sur le même périmètre.");
const sharedCompanyId = sharedCompanies[0];

for (const role of ["admin", "accountant", "reader"]) {
  const membership = await request(
    `/rest/v1/company_memberships?select=company_id,role,status&company_id=eq.${encodeURIComponent(sharedCompanyId)}&status=eq.active`,
    sessions[role].token
  );
  assert.equal(membership.status, 200, `Accès aux adhésions de l'entreprise partagée refusé pour ${role}.`);
  assert.ok(membership.body.some(row => row.company_id === sharedCompanyId && row.role === role),
    `Rôle inattendu dans l'entreprise partagée pour ${role}.`);
  console.log(`PASS: entreprise partagée et périmètre d'adhésion — ${role}.`);
}

// A company visible to one account but absent from another must remain invisible under RLS.
const adminOnlyCompany = sessions.admin.companies.find(id =>
  !sessions.accountant.companies.includes(id) && !sessions.reader.companies.includes(id)
);
if (adminOnlyCompany) {
  const isolation = await request(
    `/rest/v1/accounting_entries?select=id&company_id=eq.${encodeURIComponent(adminOnlyCompany)}&limit=1`,
    sessions.reader.token
  );
  assert.equal(isolation.status, 200, "La requête d'isolation doit être filtrée par RLS, pas échouer.");
  assert.equal(isolation.body.length, 0, "Le lecteur voit des écritures d'une entreprise dont il n'est pas membre.");
  console.log("PASS: isolation interentreprises par RLS.");
} else {
  console.log("SKIP: aucune entreprise exclusive à l'administrateur pour un test interentreprises non ambigu.");
}

// Exercise the protected upload endpoint without creating any document or storage object.
const documentId = crypto.randomUUID();
const uploadStatuses = {};
for (const role of ["admin", "accountant", "reader"]) {
  const form = new FormData();
  form.append("file", new Blob(["contenu invalide pour un PDF"], { type: "application/pdf" }), "e2e-invalid.pdf");
  form.append("metadata", JSON.stringify({
    company_id: sharedCompanyId,
    id: documentId,
    entry_ids: [],
    document_type: "other"
  }));
  const response = await fetch(SUPABASE_URL + "/functions/v1/upload-accounting-document", {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${sessions[role].token}` },
    body: form
  });
  uploadStatuses[role] = response.status;
}
assert.equal(uploadStatuses.admin, 415, "L'administrateur doit passer le contrôle d'autorisation puis être bloqué sur le PDF invalide.");
assert.equal(uploadStatuses.accountant, 415, "Le comptable doit passer le contrôle d'autorisation puis être bloqué sur le PDF invalide.");
assert.equal(uploadStatuses.reader, 403, "Le lecteur doit être bloqué par les permissions avant le traitement du fichier.");
console.log("PASS: droits de dépôt différenciés (admin/comptable autorisés, lecteur refusé).");

const residue = await request(
  `/rest/v1/accounting_documents?select=id&company_id=eq.${encodeURIComponent(sharedCompanyId)}&id=eq.${documentId}`,
  sessions.admin.token
);
assert.equal(residue.status, 200, "Vérification du nettoyage des métadonnées impossible.");
assert.equal(residue.body.length, 0, "Le test a laissé des métadonnées de document.");
console.log("PASS: aucun document ni métadonnée créé par les tests.");
console.log("AUDIT E2E MULTI-RÔLES TERMINÉ.");
