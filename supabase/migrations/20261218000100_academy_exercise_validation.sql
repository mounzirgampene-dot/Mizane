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
    references public.academy_lesson_completions(user_id, course_id, lesson_index)
    on delete cascade
);
create index if not exists academy_exercise_user_course_idx
  on private.academy_exercise_completions(user_id, course_id, completed_at desc);
alter table private.academy_exercise_completions enable row level security;
revoke all on private.academy_exercise_completions from public, anon, authenticated;
grant all on private.academy_exercise_completions to service_role;
comment on table private.academy_exercise_completions is
  'Validation serveur des 36 exercices pratiques de l’Académie MIZANE ; seules les empreintes des réponses sont conservées, pas le texte libre.';

-- Le registre historique autorisait au plus 20 questions par attestation ; la nouvelle attestation représente 36 exercices.
alter table private.academy_certificates drop constraint if exists academy_certificates_total_check;
alter table private.academy_certificates
  add constraint academy_certificates_total_check check (total between 1 and 36 and score <= total);

-- Les RPC sont invocables uniquement avec service_role ; elles s'exécutent avec ses privilèges.
grant usage on schema private to service_role;
create or replace function public.academy_mark_lesson_complete(p_user_id uuid,p_course_id text,p_lesson_index smallint)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.academy_lesson_completions(user_id,course_id,lesson_index)
  values(p_user_id,p_course_id,p_lesson_index)
  on conflict(user_id,course_id,lesson_index) do nothing;
end;
$$;

create or replace function public.academy_mark_exercise_complete(
  p_user_id uuid,p_course_id text,p_lesson_index smallint,p_response_sha256 text,p_response_length smallint
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.academy_lesson_completions
    where user_id=p_user_id and course_id=p_course_id and lesson_index=p_lesson_index
  ) then
    raise exception 'lesson_not_completed';
  end if;
  insert into private.academy_exercise_completions(user_id,course_id,lesson_index,response_sha256,response_length)
  values(p_user_id,p_course_id,p_lesson_index,p_response_sha256,p_response_length)
  on conflict(user_id,course_id,lesson_index) do update
    set response_sha256=excluded.response_sha256,
        response_length=excluded.response_length,
        completed_at=now();
end;
$$;

create or replace function public.academy_reset_progress(p_user_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from private.academy_exercise_completions where user_id=p_user_id;
  delete from public.academy_lesson_completions where user_id=p_user_id;
  delete from public.academy_assessment_attempts where user_id=p_user_id;
  update private.academy_certificates set revoked_at=now() where user_id=p_user_id and revoked_at is null;
end;
$$;

create or replace function public.academy_can_issue_final_certificate(p_user_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select not exists (
    select course_id
    from unnest(array['start','company','accounting','commercial','stock','treasury','analytics','management','ai','documents','payroll','financial-intelligence']::text[]) as required(course_id)
    where
      (select count(*) from public.academy_lesson_completions l
       where l.user_id=p_user_id and l.course_id=required.course_id) <> 3
      or
      (select count(*) from private.academy_exercise_completions e
       where e.user_id=p_user_id and e.course_id=required.course_id) <> 3
  );
$$;

create or replace function public.academy_issue_final_certificate(p_user_id uuid,p_code_hash text)
returns table(score smallint,total smallint,issued_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.academy_can_issue_final_certificate(p_user_id) then
    raise exception 'academy_requirements_incomplete';
  end if;
  update private.academy_certificates
    set revoked_at=now()
    where user_id=p_user_id and revoked_at is null;
  return query
    insert into private.academy_certificates as issued_certificate(code_hash,user_id,course_id,score,total)
    values(p_code_hash,p_user_id,'academy-global',36,36)
    returning issued_certificate.score,issued_certificate.total,issued_certificate.issued_at;
end;
$$;

create or replace function public.academy_find_certificate(p_code_hash text)
returns table(course_id text,score smallint,total smallint,issued_at timestamptz,revoked_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.course_id,c.score,c.total,c.issued_at,c.revoked_at
  from private.academy_certificates c
  where c.code_hash=p_code_hash
  limit 1;
$$;

revoke all on function public.academy_mark_lesson_complete(uuid,text,smallint) from public,anon,authenticated;
revoke all on function public.academy_mark_exercise_complete(uuid,text,smallint,text,smallint) from public,anon,authenticated;
revoke all on function public.academy_reset_progress(uuid) from public,anon,authenticated;
revoke all on function public.academy_can_issue_final_certificate(uuid) from public,anon,authenticated;
revoke all on function public.academy_issue_final_certificate(uuid,text) from public,anon,authenticated;
revoke all on function public.academy_find_certificate(text) from public,anon,authenticated;
grant execute on function public.academy_mark_lesson_complete(uuid,text,smallint) to service_role;
grant execute on function public.academy_mark_exercise_complete(uuid,text,smallint,text,smallint) to service_role;
grant execute on function public.academy_reset_progress(uuid) to service_role;
grant execute on function public.academy_can_issue_final_certificate(uuid) to service_role;
grant execute on function public.academy_issue_final_certificate(uuid,text) to service_role;
grant execute on function public.academy_find_certificate(text) to service_role;
