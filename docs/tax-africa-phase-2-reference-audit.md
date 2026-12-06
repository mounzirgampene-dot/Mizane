# MIZANE — Phase 2 : audit de cohérence des référentiels fiscaux

**Branche :** `feat/tax-reference-audit-phase-2`  
**Base :** phase 1, commit `5772aa358eb75733a2113cc2ff468b3038eca712`  
**État :** audit statique initial — aucune validation juridique globale prononcée.

## Objectif

Avant d'élargir les calculateurs, contrôler pour chaque juridiction les taux, seuils, assiettes, minimums, exonérations, retenues, dates d'effet, sources primaires et avertissements. Une règle ne peut être activée que si sa base légale et sa période d'application sont identifiées. Les éléments incomplets restent signalés et ne sont pas présentés comme certifiés.

## Constats initiaux vérifiés dans la branche de phase 1

### A1 — Périmètre documentaire incomplet

Le corps de la PR 190 annonce 17 juridictions (les 15 pays de la CEDEAO, plus la Mauritanie et le Tchad), tandis que l'introduction de `docs/tax-africa-phase-1-west-africa.md` annonce 16 juridictions et omet le Tchad dans son énumération. Le profil `TD` existe pourtant dans `js/tax-core.js` et les tests le couvrent.

**État : corrigé dans cette PR.** L'introduction de la documentation énumère maintenant les 17 juridictions, dont le Tchad, et utilise la désignation « Afrique de l'Ouest et du Sahel » sans présenter les 15 pays historiques comme membres actuels de la CEDEAO.

### A2 — Documentation devenue contradictoire après les derniers ajouts

La documentation indique encore que le Cap-Vert doit développer l'IRPS, que la Guinée-Bissau ne dispose pas de certains calculateurs et que la Sierra Leone ne possède pas de PAYE complet. Des sections postérieures du même fichier décrivent pourtant les calculateurs correspondants comme ajoutés.

**État : partiellement corrigé dans cette PR.** Les paragraphes de réalisation qui contredisaient les modules Cap-Vert, Guinée-Bissau et Sierra Leone ont été remplacés par un état actualisé ; la matrice pays/modules doit encore être contrôlée ligne par ligne.

### A3 — Barème gambien décrit avec deux références temporelles

Une section documente le PAYE gambien à partir d'un guide GRA de 2018, tandis que la dernière section indique un rapprochement avec le tableau GRA 2025. Les deux indications ne sont pas hiérarchisées et la documentation doit préciser la période d'effet du barème réellement utilisé dans le calculateur.

**État : corrigé au niveau documentaire.** La référence au guide 2018 a été remplacée par la publication GRA 2025 ; la confirmation de changements postérieurs reste une vérification juridique à mener.

### A4 — Incohérence du vocabulaire de validation de phase

La documentation affirme à un endroit que la phase 1 n'est pas complète, alors que la PR décrit un lot technique consolidé et testé. La phase logicielle et la certification juridique ne sont pas la même chose.

**État : corrigé dans cette PR.** La documentation distingue maintenant la livraison logicielle et la certification juridique. Les critères de certification restent à vérifier juridiction par juridiction.

**Critères documentés :**
- couverture logicielle implémentée et tests techniques réussis ;
- référentiels encore en revue juridique ;
- pays ou modules non couverts ;
- interdiction d'utiliser un profil partiel comme certification déclarative.

### A5 — Types de règles et modules : séparation PAYROLL confirmée

Les profils exposent `PAYROLL` dans les informations fiscales et les modules de paie, mais les objets `rules` du moteur générique n'utilisent pas ce type. La paie est calculée par des fonctions et barèmes dédiés ; `validateTaxRule()` valide uniquement les règles de TVA/GST, IS, IR, retenues et autres taxes génériques. Il ne faut donc pas ajouter `PAYROLL` à cette liste sans refonte du contrat de données.

**État : décision confirmée, aucun changement du validateur nécessaire.** Les tests vérifient que les profils n'injectent pas de règle PAYROLL dans le moteur générique et que le validateur refuse ce type lorsqu'il est utilisé comme règle fiscale générique.

### A6 — IRPC du Cap-Vert : mise à jour légale 2026

Le calculateur de phase 1 utilisait 21 % en comptabilité organisée, en s'appuyant sur la Lei n.º 35/X/2023, alors que la page d'information DNRE affichait 25 %. L'audit a identifié une disposition postérieure : la Lei n.º 69/X/2025, article 29, modifie l'article 84 du CIRPC et fixe le taux général à 20 %, avec entrée en vigueur le 1er janvier 2026. La page DNRE affichant 25 % n'a donc pas été actualisée sur ce point.

**Correction dans cette PR :** le calculateur, le profil fiscal et le formulaire appliquent 20 % au régime de comptabilité organisée à partir de 2026, avec référence à la loi 69/X/2025. Le régime simplifié reste à 4 %, sous réserve de l'éligibilité et des conditions applicables. Les tests vérifient le taux, le montant, le profil et la référence légale 2026.

### A7 — Exécution automatisée des tests fiscaux

La suite npm test importe les tests de juridictions et d'interface via tests/run.mjs. Le workflow .github/workflows/tax-phase-2-tests.yml a exécuté npm run lint et npm test avec succès sur le commit f0d545c8046a3cbf607d29013e9ceab132d289a4 de la branche de phase 2 (run GitHub Actions n°46, 5 décembre 2026). Les étapes d'installation, de lint et de tests fonctionnels sont toutes terminées avec succès ; le journal confirme notamment les suites fiscales Mali, Ghana, Nigeria, Cap-Vert, Guinée-Bissau, Liberia, Sierra Leone, Mauritanie et Gambie ainsi que les tests de sécurité et de régression UI. Un run antérieur avait échoué sur une assertion obsolète du test Ghana qui attendait l'absence de NHIL ; cette assertion a été remplacée par des vérifications explicites des valeurs NHIL et GETFund à 2,5 %, puis le run n°46 a réussi. Le workflow accepte également un lancement manuel (workflow_dispatch).

### A8 — Ghana : prélèvements NHIL et GETFund absents du moteur générique

Le profil Ghana décrivait la TVA à 15 % et signalait que le NHIL (2,5 %) et le GETFund (2,5 %) étaient calculés séparément sur la même base, mais le moteur générique n'exposait qu'une règle VAT à 15 %. Cette représentation pouvait sous-estimer le montant total dû lors d'une simulation de la fiscalité indirecte.

La GRA confirme que le VAT de 15 %, le NHIL de 2,5 % et le GETFund de 2,5 % sont calculés sur la même valeur taxable. Les deux prélèvements sont recouplés à la TVA pour la déduction de la taxe en amont selon les conditions de l'Act 1151 ; ils ne sont pas calculés l'un sur l'autre. Le total nominal de ces trois composantes est donc 20 % de la base taxable.

**Correction dans cette PR :** le profil Ghana expose désormais les deux prélèvements en tant que règles distinctes de type `OTHER`, à 2,5 % chacune, à compter du 1er janvier 2026. Les tests contrôlent leur date d'effet, leur assiette commune et le total de 20 % sur une base de 100 GHS. Les calculs de récupération de TVA en amont, les exonérations et les cas particuliers restent hors du périmètre de cette simulation.

### A9 — Nigeria : confusion entre les deux exemptions WHT applicables aux petites sociétés en 2027

L'implémentation initiale utilisait un seul indicateur `supplierIsSmallCompany` pour appliquer le seuil mensuel de ₦8 millions. Or l'annonce officielle du ministère des Finances du 30 novembre 2026 distingue deux situations : premièrement, une petite société qui effectue le paiement n'est pas tenue de retenir sur les paiements à un fournisseur disposant d'un TIN valide lorsque le cumul mensuel auprès de ce fournisseur ne dépasse pas ₦8 millions ; deuxièmement, les paiements à un fournisseur lui-même déclaré comme petite société et disposant d'un TIN sont également exemptés. Ces règles ont effet au 1er janvier 2027.

**Correction dans cette PR :** le calculateur distingue désormais `payerIsSmallCompany` et `supplierIsSmallCompany`. Le formulaire expose deux cases distinctes, et les tests couvrent séparément le seuil de l'entreprise payeuse, le dépassement du seuil, l'exemption du fournisseur petite société et le cumul mensuel incohérent. Les autres exemptions annoncées par le ministère ne sont pas activées automatiquement sans qualification transactionnelle complète ni texte réglementaire publié et vérifié.

### A10 — Mali : minimum fiscal et seuil de retenue locative insuffisamment appliqués

Le rapprochement du calculateur avec le CGI publié par la DGI du Mali révèle deux écarts de calcul. Premièrement, l’article 86 prévoit que l’impôt du régime réel ne peut être inférieur à 1 % des produits d’exploitation et produits accessoires, et précise que ce minimum reste dû même en cas de déficit ; le calculateur ne déclenchait auparavant le minimum que lorsque le résultat était nul ou négatif. Les articles 85 et 86 imposent également l’arrondissement au millier de francs inférieur de la base imposable et de la base du minimum. Deuxièmement, les articles 423–424 du Livre de procédures fiscales subordonnent la retenue locative obligatoire à un loyer mensuel hors taxes d’au moins 100 000 FCFA, sauf pour les services, établissements et organismes publics ainsi que les collectivités locales, qui doivent retenir quel que soit le montant ; un locataire privé peut aussi accepter volontairement la retenue.

**Correction dans cette PR :** le calculateur du régime réel applique désormais le minimum de 1 % même en présence d’un bénéfice, arrondit les deux bases au millier inférieur et expose les bases utilisées. Le formulaire de retenue malienne demande le loyer mensuel et distingue payeur public et acceptation volontaire ; le moteur refuse la retenue locative lorsque les conditions légales ne sont pas réunies. Des tests couvrent le minimum sur bénéfice faible, les arrondis, le seuil locatif, l’exception des organismes publics et l’option volontaire.

**Références primaires consultées :** CGI publié par la DGI, articles 10–12-B (barème ITS et réductions familiales), 85–86 (taux IS/IBIC et minimum), 94–98 (retenues des non-résidents), 229 (TVA 18 % et taux réduit 5 %), ainsi que LPF, articles 423–424 et 440. Loi n°2025-056 du 18 décembre 2025 portant loi de finances 2026, Journal officiel n°33 du 16 décembre 2025. Les sources consultées ne suffisent pas à certifier l’ensemble des mesures fiscales 2026 ni à fermer l’audit des conventions, exonérations, régimes et éventuels textes rectificatifs ; le profil reste donc `review_required`.

**Limite fonctionnelle restante :** le formulaire générique IS ne qualifie pas encore l’éligibilité au régime synthétique malien (seuil annuel de chiffre d’affaires inférieur à 50 millions FCFA, avec exclusions prévues par le CGI). Le calculateur IS actuel doit être utilisé uniquement après confirmation de l’éligibilité au régime réel ; le taux synthétique de 3 % ne doit pas être assimilé au taux IS de 30 %.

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
