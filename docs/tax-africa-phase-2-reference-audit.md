# MIZANE — Phase 2 : audit de cohérence des référentiels fiscaux

**Branche :** `feat/tax-reference-audit-phase-2`  
**Base :** phase 1, commit `79906060daf7bc11016cefd4cfadc5fd2254fbab`  
**État :** audit statique initial — aucune validation juridique globale prononcée.

## Objectif

Avant d'élargir les calculateurs, contrôler pour chaque juridiction les taux, seuils, assiettes, minimums, exonérations, retenues, dates d'effet, sources primaires et avertissements. Une règle ne peut être activée que si sa base légale et sa période d'application sont identifiées. Les éléments incomplets restent signalés et ne sont pas présentés comme certifiés.

## Constats initiaux vérifiés dans la branche de phase 1

### A1 — Périmètre documentaire incomplet

Le corps de la PR 190 annonce 17 juridictions (les 15 pays de la CEDEAO, plus la Mauritanie et le Tchad), tandis que l'introduction de `docs/tax-africa-phase-1-west-africa.md` annonce 16 juridictions et omet le Tchad dans son énumération. Le profil `TD` existe pourtant dans `js/tax-core.js` et les tests le couvrent.

**Action :** harmoniser le périmètre, la liste des pays et la désignation géographique. Vérifier séparément le statut institutionnel actuel des pays avant d'utiliser l'expression « 15 pays de la CEDEAO » comme statut présent.

### A2 — Documentation devenue contradictoire après les derniers ajouts

La documentation indique encore que le Cap-Vert doit développer l'IRPS, que la Guinée-Bissau ne dispose pas de certains calculateurs et que la Sierra Leone ne possède pas de PAYE complet. Des sections postérieures du même fichier décrivent pourtant les calculateurs correspondants comme ajoutés.

**Action :** réécrire l'état de réalisation comme une matrice unique et datée, distinguer les modules effectivement raccordés des modules partiels, et retirer les paragraphes historiques qui contredisent l'état final.

### A3 — Barème gambien décrit avec deux références temporelles

Une section documente le PAYE gambien à partir d'un guide GRA de 2018, tandis que la dernière section indique un rapprochement avec le tableau GRA 2025. Les deux indications ne sont pas hiérarchisées et la documentation doit préciser la période d'effet du barème réellement utilisé dans le calculateur.

**Action :** comparer le calculateur et les tranches avec la publication GRA 2025, documenter la date d'effet et conserver l'avertissement si l'autorité n'a pas publié de confirmation 2026.

### A4 — Incohérence du vocabulaire de validation de phase

La documentation affirme à un endroit que la phase 1 n'est pas complète, alors que la PR décrit un lot technique consolidé et testé. La phase logicielle et la certification juridique ne sont pas la même chose.

**Action :** distinguer explicitement :
- couverture logicielle implémentée et tests techniques réussis ;
- référentiels encore en revue juridique ;
- pays ou modules non couverts ;
- interdiction d'utiliser un profil partiel comme certification déclarative.

### A6 — IRPC du Cap-Vert : mise à jour légale 2026 manquante

Le calculateur de phase 1 utilisait 21 % en comptabilité organisée, en s'appuyant sur la Lei n.º 35/X/2023, alors que la page d'information DNRE affichait 25 %. L'audit a identifié une disposition postérieure et supérieure dans la hiérarchie des sources : la Lei n.º 69/X/2025, article 29, modifie l'article 84 du CIRPC et fixe le taux général à 20 %, avec entrée en vigueur le 1er janvier 2026. La page DNRE affichant 25 % n'a donc pas été actualisée sur ce point.

**Correction dans cette PR :** le calculateur et le formulaire appliquent 20 % au régime de comptabilité organisée à partir de 2026, avec référence à la loi 69/X/2025. Le régime simplifié reste à 4 %, sous réserve de l'éligibilité et des conditions applicables. Le test vérifie le taux de 20 %, le montant calculé et la référence légale 2026.

### A5 — Types de règles et modules à aligner

Dans `js/tax-core.js`, les profils peuvent exposer le module `PAYROLL`, mais `validateTaxRule()` n'accepte actuellement que `VAT`, `GST`, `IS`, `IR`, `WITHHOLDING` et `OTHER` comme types de règle. Il faut déterminer si `PAYROLL` doit être un type fiscal de règle dans le moteur générique ou rester un module de calcul distinct avant de modifier le validateur.

**Action :** vérifier les usages, tests et schémas avant tout changement de contrat.

## Ordre de contrôle de la phase 2

1. Corriger les incohérences internes du périmètre et de la documentation.
2. Établir pour chaque juridiction une fiche de contrôle : autorité, texte primaire, article, taux, seuil, assiette, date d'effet, exceptions, convention, niveau de confiance et module concerné.
3. Comparer chaque règle activée du code avec le texte primaire applicable en 2026 ; vérifier aussi les règles à effet futur en 2027.
4. Contrôler les calculateurs et les formulaires : valeurs limites, périodes, arrondis, unités, devises, catégories, exclusions et messages d'avertissement.
5. Ajouter des tests de non-régression sur les cas confirmés par les textes.
6. Garder les règles non vérifiées en revue ou en recherche ; ne pas leur attribuer de statut officiel.
7. Publier un rapport par juridiction et une synthèse des blocages avant de déclarer l'audit terminé.

## Contraintes de livraison

- Cette branche part du commit de phase 1 ; la PR 190 reste distincte et en brouillon.
- Aucune fusion vers `main`.
- Aucune migration Supabase.
- Aucun déploiement en production.
- Aucun taux, seuil ou échéance incertain ne doit être activé ou présenté comme officiel.
