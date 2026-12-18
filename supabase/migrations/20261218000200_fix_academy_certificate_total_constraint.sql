-- Retire l'ancienne contrainte (total <= 20) qui bloquait l'attestation globale sur 36 exercices.
alter table private.academy_certificates
  drop constraint if exists academy_certificates_check;
