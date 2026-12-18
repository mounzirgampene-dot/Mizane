-- Personalise Academy certificates while keeping legacy records readable.
alter table private.academy_certificates
  add column if not exists learner_name text,
  add column if not exists organization text,
  add column if not exists learner_title text,
  add column if not exists country text;

alter table private.academy_certificates
  add constraint academy_certificates_learner_name_check
  check (learner_name is null or char_length(btrim(learner_name)) between 2 and 120) not valid;
alter table private.academy_certificates
  add constraint academy_certificates_organization_check
  check (organization is null or char_length(organization) <= 160) not valid;
alter table private.academy_certificates
  add constraint academy_certificates_learner_title_check
  check (learner_title is null or char_length(learner_title) <= 120) not valid;
alter table private.academy_certificates
  add constraint academy_certificates_country_check
  check (country is null or char_length(country) <= 80) not valid;

drop function if exists public.academy_issue_final_certificate(uuid,text);
create function public.academy_issue_final_certificate(
  p_user_id uuid,
  p_code_hash text,
  p_learner_name text,
  p_organization text default null,
  p_learner_title text default null,
  p_country text default null
)
returns table(score smallint,total smallint,issued_at timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.academy_can_issue_final_certificate(p_user_id) then
    raise exception 'academy_requirements_incomplete';
  end if;
  if p_learner_name is null or char_length(btrim(p_learner_name)) not between 2 and 120 then
    raise exception 'academy_learner_name_required';
  end if;
  update private.academy_certificates
    set revoked_at=now()
    where user_id=p_user_id and revoked_at is null;
  return query
    insert into private.academy_certificates as issued_certificate(
      code_hash,user_id,course_id,score,total,learner_name,organization,learner_title,country
    )
    values(
      p_code_hash,p_user_id,'academy-global',36,36,btrim(p_learner_name),
      nullif(btrim(p_organization),''),nullif(btrim(p_learner_title),''),nullif(btrim(p_country),'')
    )
    returning issued_certificate.score,issued_certificate.total,issued_certificate.issued_at;
end;
$$;
revoke all on function public.academy_issue_final_certificate(uuid,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.academy_issue_final_certificate(uuid,text,text,text,text,text) to service_role;

drop function if exists public.academy_find_certificate(text);
create function public.academy_find_certificate(p_code_hash text)
returns table(
  course_id text,score smallint,total smallint,issued_at timestamptz,revoked_at timestamptz,
  learner_name text,organization text,learner_title text,country text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.course_id,c.score,c.total,c.issued_at,c.revoked_at,
         c.learner_name,c.organization,c.learner_title,c.country
  from private.academy_certificates c
  where c.code_hash=p_code_hash
  limit 1;
$$;
revoke all on function public.academy_find_certificate(text) from public,anon,authenticated;
grant execute on function public.academy_find_certificate(text) to service_role;
