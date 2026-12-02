import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const ai = read("../supabase/functions/company-ai/index.ts");
const members = read("../supabase/functions/manage-company-members/index.ts");
const upload = read("../supabase/functions/upload-accounting-document/index.ts");
const migration = read("../supabase/migrations/20261129160000_validate_accounting_document_storage_object.sql");

assert.match(ai, /consume_company_ai_rate_limit/);
assert.match(ai, /p_per_minute:\s*12/);
assert.match(ai, /p_per_hour:\s*120/);
assert.match(ai, /status:\s*429/);
assert.match(ai, /Retry-After/);
assert.match(ai, /status:\s*503/);

assert.match(members, /consume_mizane_rate_limit/);
assert.match(members, /p_action:\s*"create_invitation"/);
assert.match(members, /status:\s*429/);
assert.match(members, /Retry-After/);
assert.match(members, /status:\s*503/);

assert.match(upload, /admin\.storage\.from\(BUCKET\)\.upload/);
assert.match(upload, /register_accounting_document_upload_verification/);
assert.match(migration, /accounting_document_upload_verifications/);
assert.match(migration, /v\.actor_id = auth\.uid\(\)/);
assert.match(migration, /v\.expires_at > pg_catalog\.clock_timestamp\(\)/);
assert.match(migration, /v_object\.owner_id is distinct from auth\.uid\(\)::text/);
assert.match(migration, /Le fichier doit provenir du processus de dépôt sécurisé/);

console.log("✓ Sécurité MIZANE : quotas IA/invitations et justificatifs déposés par Edge Function.");
