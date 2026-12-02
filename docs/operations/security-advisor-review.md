# Revue des alertes Supabase DEV — 2 décembre 2026

**Projet :** MIZANE-DEV (`rudsovhdvinvyrwjamfo`)  
**Portée :** lecture seule ; aucune modification du schéma, des rôles, des politiques, de l'authentification ou du forfait.

## 1. Résumé des advisors

| Catégorie | Résultat | Décision |
|---|---|---|
| Sécurité — RLS sans politique | 14 alertes | Examiner selon le schéma et les privilèges effectifs ; ne pas ajouter des politiques génériques |
| Sécurité — fonctions SECURITY DEFINER | 4 alertes | Les quatre fonctions vérifiées ont un `search_path` vide et des contrôles d'identité/autorisation dans leur corps |
| Sécurité — protection contre les mots de passe compromis | Désactivée | Blocage de forfait déjà rencontré sur le plan Free ; aucun upgrade ni changement payant |
| Performance — clés étrangères sans index couvrant | 2 alertes | À examiner séparément ; aucun index ajouté sans mesure et migration contrôlée |
| Performance — index inutilisés | 54 alertes | Ne pas supprimer : une absence d'utilisation observée ne prouve pas l'inutilité fonctionnelle |
| Santé du projet | Aucune alerte | Aucun problème remonté par l'advisor de santé |

## 2. Tables RLS sans politique

L'advisor remonte 14 tables : neuf dans le schéma `private` et cinq dans `public`. Le contrôle a été étendu aux quatorze : aucune ne possède de privilège de table `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES` ou `TRIGGER` pour `anon` ou `authenticated`, et aucune ne possède de politique RLS. Les cinq tables publiques (`accounting_sync_operations`, `boussole_editor_audit`, `boussole_editor_roles`, `company_billing`, `company_billing_sync_operations`) ne sont donc pas accessibles à ces rôles par l'API Data dans l'état observé. Il ne faut pas créer de politiques pour faire disparaître l'alerte sans besoin fonctionnel.

Les tables internes du schéma `private` doivent rester hors de l'API publique et ne doivent pas recevoir de privilèges navigateur simplement pour satisfaire l'advisor.

## 3. Fonctions SECURITY DEFINER

Les quatre fonctions signalées ont été inspectées dans `pg_proc` :

1. `public.create_accounting_alert` : exige `auth.uid()` et un membre actif avec rôle comptable pour l'entreprise ciblée.
2. `public.create_company` : exige un utilisateur authentifié, valide les paramètres et applique une limite de création par utilisateur.
3. `public.manage_accounting_period` : exige une identité authentifiée, vérifie l'appartenance active et contrôle le rôle selon l'action de clôture/réouverture.
4. `public.review_accounting_notification` : exige un utilisateur authentifié et le rôle administrateur actif de l'entreprise de la notification.

Pour les quatre fonctions, `search_path` est vide et l'ACL observée n'accorde pas `EXECUTE` à `PUBLIC` ou à `anon`; l'exécution est accordée à `authenticated` et `service_role` (ainsi qu'au propriétaire). Ces RPC sont donc des points d'entrée intentionnels mais privilégiés : conserver les contrôles internes, les tests de rôles et les tests d'isolation multi-entreprise. Ne pas révoquer globalement `authenticated` sans examiner les appels applicatifs.

## 4. Protection des mots de passe compromis

L'advisor confirme que la protection HaveIBeenPwned est désactivée. La tentative d'activation dans le Dashboard a précédemment renvoyé que cette fonctionnalité nécessite un forfait Pro ou supérieur. Aucun changement de forfait n'est autorisé dans ce lot. La mesure reste une amélioration souhaitable, bloquée par le niveau de service actuel.

## 5. Performance et index

Deux clés étrangères sont signalées sans index couvrant :

- `private.accounting_company_storage_reservations.company_id`
- `public.accounting_document_cleanup_candidates.action_by`

Les 54 index déclarés inutilisés ne doivent pas être supprimés sur la seule base de cet indicateur. Les statistiques peuvent être récentes, peu sollicitées ou affectées par les faibles volumes DEV. Toute correction doit être justifiée par les requêtes et les plans d'exécution, puis testée sur DEV.

## 6. Conclusion opérationnelle

Aucune vulnérabilité exploitable n'a été démontrée par ces alertes ciblées. Les contrôles effectués confirment l'absence de privilèges API sur les cinq tables publiques examinées et des contrôles d'autorisation dans les quatre fonctions privilégiées. Les points restants sont la protection des mots de passe compromise (limitation de forfait), la revue des deux index de clés étrangères et la validation continue des fonctions RPC.

**Aucune migration, aucun changement de sécurité, aucune dépense et aucune opération Production n'ont été effectués.**
