create schema if not exists private;

create table if not exists private.academy_certificates (
  code_hash text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null check (course_id in ('start','company','accounting','commercial','stock','treasury','analytics','management','ai','documents','payroll','financial-intelligence')),
  score smallint not null check (score >= 0),
  total smallint not null check (total between 1 and 20 and score <= total),
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists academy_certificates_user_issued_idx on private.academy_certificates(user_id, issued_at desc);
alter table private.academy_certificates enable row level security;
revoke all on private.academy_certificates from public, anon, authenticated;
grant all on private.academy_certificates to service_role;
comment on table private.academy_certificates is 'Registre privé des attestations de l’Académie MIZANE. Seul le serveur Edge Function peut lire et écrire.';
