-- Retire de façon idempotente tout ancien job de nettoyage automatique.
do $block$
declare
  v_job_id bigint;
begin
  for v_job_id in
    select jobid from cron.job
    where jobname in ('mizane-cleanup-accounting-document-orphans','mizane-scan-accounting-document-orphans')
  loop
    perform cron.unschedule(v_job_id);
  end loop;
end;
$block$;
