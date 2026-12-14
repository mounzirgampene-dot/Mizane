create table if not exists private.academy_lesson_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null check (course_id in ('start','company','accounting','commercial','stock','treasury','analytics','management','ai','documents','payroll','financial-intelligence')),
  lesson_index smallint not null check (lesson_index between 0 and 2),
  completed_at timestamptz not null default now(),
  primary key (user_id, course_id, lesson_index)
);
create table if not exists private.academy_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null check (course_id in ('start','company','accounting','commercial','stock','treasury','analytics','management','ai','documents','payroll','financial-intelligence')),
  status text not null default 'started' check (status in ('started','submitted')),
  score smallint,
  total smallint not null default 3 check (total = 3),
  passed boolean,
  missed_indexes smallint[] not null default '{}',
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  check ((status = 'started' and score is null and passed is null and submitted_at is null)
      or (status = 'submitted' and score between 0 and 3 and passed is not null and submitted_at is not null))
);
create index if not exists academy_assessment_user_course_idx
  on private.academy_assessment_attempts(user_id, course_id, started_at desc);
alter table private.academy_lesson_completions enable row level security;
alter table private.academy_assessment_attempts enable row level security;
revoke all on private.academy_lesson_completions, private.academy_assessment_attempts from public, anon, authenticated;
grant all on private.academy_lesson_completions, private.academy_assessment_attempts to service_role;
comment on table private.academy_lesson_completions is 'Progression pédagogique vérifiée côté serveur pour les attestations MIZANE.';
comment on table private.academy_assessment_attempts is 'Tentatives d’évaluation corrigées côté serveur ; aucune note reçue du navigateur.';
