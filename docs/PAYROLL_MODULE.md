# MIZANE — Module Paie multinational

## Périmètre livré

Le module couvre le référentiel des salariés, les éléments récurrents de rémunération, les absences avec retenue explicitement saisie, la préparation mensuelle, les états de paie exportables en CSV, la validation, le suivi du paiement, les bulletins imprimables et la préparation d'une écriture comptable équilibrée.

Le référentiel pays provient de `js/countries.js`. Chaque profil national est initialisé en `research_required` : l'existence d'un pays dans le sélecteur MIZANE ne prouve pas la disponibilité d'un barème social ou fiscal fiable.

## Garde-fous juridiques

- Aucun taux d'impôt sur les salaires, plafond, seuil, cotisation, exonération ou formule de prorata n'est inventé.
- Les montants de retenues et de charges sont des éléments explicitement saisis par un utilisateur habilité.
- Les absences n'entraînent pas de déduction automatique calculée à partir d'un calendrier national ; le montant de retenue est indiqué et validé manuellement.
- La périodicité prise en charge par ce premier lot est mensuelle ; les paies horaires/journalières restent bloquées pour éviter tout calcul sans relevé d'heures ou de jours.
- Un état CSV générique est exportable pour le rapprochement et la préparation des déclarations ; il ne constitue pas une déclaration officielle propre à une administration.
- Les règles nationales ne peuvent être considérées comme validées en interne que si un statut, une date d'effet et une référence de source sont documentés.
- Les bulletins affichent un avertissement tant que les règles nationales applicables ne sont pas vérifiées.
- Une paie doit être validée avant d'être marquée payée ou comptabilisée.

## Architecture et sécurité

Les données d'une société SaaS sont conservées dans `public.company_payroll_data`, une ligne par entreprise, avec version optimiste et fonction RPC transactionnelle. RLS et la fonction `has_company_role` réservent la lecture et l'écriture aux membres actifs ayant le rôle `admin` ou `accountant`. Le rôle lecteur n'a aucun accès au module ni à ses données.

En mode local sans espace SaaS actif, le module utilise une clé de stockage distincte. Les données de paie ne sont pas mélangées au magasin comptable partagé.

## Comptabilisation

Le plan de comptes n'est jamais supposé. L'entreprise configure explicitement les comptes de charges de personnel, charges patronales et dettes. Le moteur construit une écriture équilibrée, puis le moteur comptable existant effectue la validation finale. Une paie déjà associée à une écriture ne peut pas être comptabilisée une seconde fois.

## État juridique initial

Tous les pays présents dans le référentiel MIZANE sont disponibles comme profils de paie, mais leurs règles nationales restent `research_required` jusqu'à la constitution d'un dossier juridique propre au pays et à la période. L'activation des barèmes nationaux est un chantier de vérification distinct et ne doit pas être confondue avec la disponibilité fonctionnelle du module.

## Migration

La migration `20261208210000_company_payroll_data.sql` est fournie dans le dépôt. Elle n'est pas appliquée à DEV ni à Production par ce chantier. Son application exige un contrôle préalable de l'environnement cible et une validation séparée.
