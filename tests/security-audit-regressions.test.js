import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const ai = read("../supabase/functions/company-ai/index.ts");
const members = read("../supabase/functions/manage-company-members/index.ts");
const upload = read("../supabase/functions/upload-accounting-document/index.ts");
const migration = read("../supabase/migrations/20261202170000_restore_verified_accounting_document_uploads.sql");

assert.match(ai, /rpc\("consume_company_ai_rate_limit"/);
assert.match(ai, /status:429[\s\S]*Retry-After/);
assert.match(members, /rpc\("consume_mizane_rate_limit"/);
assert.match(members, /p_action:\s*"create_invitation"/);
assert.match(members, /retry_after_seconds/);
assert.match(upload, /admin\.storage\.from\(BUCKET\)\.upload/);
assert.match(upload, /register_accounting_document_upload_verification/);
assert.match(migration, /delete from private\.accounting_document_upload_verifications/);
assert.match(migration, /v\.actor_id = auth\.uid\(\)/);
assert.match(migration, /v\.expires_at > pg_catalog\.clock_timestamp\(\)/);
assert.match(migration, /v_object\.owner_id is distinct from auth\.uid\(\)::text/);

console.log("✓ Audit sécurité : limitation serveur IA/invitations et preuve de dépôt Storage vérifiées.");
