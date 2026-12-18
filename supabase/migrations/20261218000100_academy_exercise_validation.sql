create table if not exists private.academy_exercise_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null check (course_id in ('start','company','accounting','commercial','stock','treasury','analytics','management','ai','documents','payroll','financial-intelligence')),
  lesson_index smallint not null check (lesson_index between 0 and 2),
  response_sha256 text not null check (response_sha256 ~ '^[0-9a-f]{64}$'),
  response_length smallint not null check (response_length between 20 and 5000),
  completed_at timestamptz not null default now(),
  primary key (user_id, course_id, lesson_index),
  constraint academy_exercise_requires_lesson
    foreign key (user_id, course_id, lesson_index)
    references private.academy_lesson_completions(user_id, course_id, lesson_index)
    on delete cascade
);
create index if not exists academy_exercise_user_course_idx
  on private.academy_exercise_completions(user_id, course_id, completed_at desc);
alter table private.academy_exercise_completions enable row level security;
revoke all on private.academy_exercise_completions from public, anon, authenticated;
grant all on private.academy_exercise_completions to service_role;
comment on table private.academy_exercise_completions is
  'Validation serveur des 36 exercices pratiques de l’Académie MIZANE ; seules les empreintes des réponses sont conservées, pas le texte libre.';
