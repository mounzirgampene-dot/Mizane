-- Retire all previously issued per-course credentials. They are no longer valid under the single-final-certificate policy.
update private.academy_certificates
set revoked_at = coalesce(revoked_at, now())
where course_id <> 'academy-global' and revoked_at is null;

alter table private.academy_certificates
  drop constraint if exists academy_certificates_course_id_check;
alter table private.academy_certificates
  add constraint academy_certificates_course_id_check
  check (course_id in ('start','company','accounting','commercial','stock','treasury','analytics','management','ai','documents','payroll','financial-intelligence','academy-global'));

comment on column private.academy_certificates.course_id is
  'academy-global désigne l’attestation unique délivrée après validation des 12 parcours et 36 leçons.';
