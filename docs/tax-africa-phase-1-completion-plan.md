# MIZANE — Plan unique de clôture de la phase 1 fiscale

**Branche de référence :** `feat/africa-tax-coverage-phase-1`  
**PR :** [#190 — Phase 1, modules fiscaux par pays](https://github.com/mounzirgampene-dot/Mizane/pull/190)  
**État de départ contrôlé :** commit `79906060daf7bc11016cefd4cfadc5fd2254fbab`  
**Périmètre contractuel :** 17 juridictions — les 15 pays de la CEDEAO historiquement couverts par le programme, plus la Mauritanie et le Tchad. La liste et le périmètre sont à maintenir identiques dans le code, les tests, les documents et la PR.

## 1. Décision de pilotage

La phase 1 possède déjà un socle logiciel important et un contrôle CI réussi sur son dernier commit de référence : ESLint, tests fonctionnels, tests de résilience et contrôles d'interface. Cela ne vaut pas certification juridique exhaustive. La clôture doit donc être menée comme un seul programme coordonné, avec des lots de correction parallèles lorsque les dépendances le permettent, mais une validation finale commune.

La phase 2 reste en attente jusqu'à la satisfaction des critères de sortie ci-dessous. La PR 191 demeure distincte et continue de cibler la branche de phase 1 ; aucune fusion de PR, migration Supabase ou publication de production n'est autorisée par ce plan.

## 2. Travail transversal à terminer une seule fois

- [ ] **Périmètre et inventaire :** aligner les 17 juridictions dans la documentation, la matrice de profils, les tests et les notes de PR ; ajouter le Tchad au document de phase 1 qui l'omet actuellement.
- [ ] **Référentiel juridique versionné :** pour chaque règle active, enregistrer le texte primaire, l'article, l'autorité, la date de publication, la date d'effet, la date de fin si connue, la devise, l'assiette, les seuils, les exceptions et la date de dernière vérification.
- [ ] **TVA/GST/IVA :** contrôler taux normal/réduit/zéro, exonérations, territorialité, seuils d'assujettissement, déduction, prorata, remboursements, télécommunications et obligations de facturation. Ne jamais assimiler GST à TVA sans base légale.
- [ ] **Impôt sur les sociétés :** contrôler taux ordinaires et sectoriels, régime réel/simplifié/forfaitaire, minimums, acomptes, crédits, reports déficitaires, exonérations, arrondis et bases spécifiques.
- [ ] **Impôt sur le revenu et paie :** contrôler barèmes et périodicités, abattements, parts et charges de famille, avantages en nature, cotisations déductibles, plafonds, retenues mensuelles, contributions salariales et patronales. Distinguer impôt salarial et cotisations sociales.
- [ ] **Retenues à la source :** classer par nature de paiement, résidence, statut du bénéficiaire, TIN/NIF, seuil, cumul, payeur, convention fiscale et date d'effet. Les retenues ne doivent pas être généralisées à des catégories non prévues.
- [ ] **Calendriers fiscaux :** établir, par pays et par impôt, la périodicité, la date d'exigibilité, les acomptes, la déclaration annuelle, les états annexes, les règles de report des jours non ouvrés et les obligations de paiement. Chaque échéance doit être reliée à un texte officiel.
- [ ] **Lien comptable :** produire une ventilation calculée et explicable (base, taux, montant, compte suggéré, période, source), sans comptabilisation définitive automatique ni validation implicite d'une déclaration.
- [ ] **Historique et transparence :** conserver les règles antérieures, afficher la version et la période appliquées, rendre visibles les statuts `active`, `review_required` et `research_required`, et bloquer les règles non confirmées.
- [ ] **Tests de conformité :** cas normaux, limites exactes, juste avant/après seuil, dates d'effet, dates expirées, arrondis, exonérations, conventions, TIN/NIF, cumul mensuel, résultats négatifs, erreurs d'entrée et régression d'interface.
- [ ] **Documentation finale :** matrice des modules réellement disponibles, limites connues, sources primaires, taux et périodes validés, fonctions non couvertes et date de contrôle.

## 3. Dossier par juridiction

Les points ci-dessous constituent le reliquat connu d'après la documentation et les profils actuels. Ils doivent être vérifiés dans les textes officiels consolidés applicables à l'exercice 2026 ; cette liste n'autorise pas à activer un taux non confirmé.

### 3.1 Bénin (BJ)
- [ ] Rapprocher le CGI 2025 de la loi de finances 2026 et isoler les mesures effectivement entrées en vigueur.
- [ ] Compléter les cas particuliers de l'ITS, les réductions personnelles/familiales et les contributions ou obligations employeur non couvertes.
- [ ] Vérifier l'AIB par nature de paiement, seuils, dispenses, acomptes et obligations déclaratives.
- [ ] Consolider le calendrier TVA, IS, ITS et retenues.

### 3.2 Burkina Faso (BF)
- [ ] Extraire et tester les dispositions pertinentes du CGI et de la loi de finances 2026.
- [ ] Vérifier IUTS, réductions familiales, cotisations sociales et contributions employeur.
- [ ] Compléter minimums IS, régimes sectoriels, TVA et retenues selon les catégories légales.
- [ ] Consolider les échéances et les obligations annexes.

### 3.3 Cap-Vert (CV)
- [ ] Résoudre par source primaire la divergence du taux IRPC général (21 %/25 %) ; ne pas choisir un taux par déduction.
- [ ] Qualifier le régime REMPE et son taux de 4 %, ses plafonds, exclusions et conditions.
- [ ] Compléter les règles IVA : droit à déduction, prorata, exonérations, exportations et obligations.
- [ ] Vérifier les calculs IRPS/PAYE, seuils, minimum d'existence et retenues DPR A–E.
- [ ] Compléter le calendrier et les obligations déclaratives.

### 3.4 Côte d'Ivoire (CI)
- [ ] Rapprocher le CGI et l'annexe fiscale 2026, en distinguant les dates d'effet des dispositions.
- [ ] Vérifier les taux TVA, catégories à taux réduit, exonérations et retenues.
- [ ] Contrôler ITS, abattements, contributions salariales et patronales.
- [ ] Compléter acomptes, minimums, retenues et calendrier fiscal.

### 3.5 Gambie (GM)
- [ ] Confirmer le barème PAYE 2025/2026 et toute modification postérieure au guide GRA utilisé.
- [ ] Vérifier seuils, fréquence de retenue et réconciliation entre barème annuel, mensuel et bimensuel.
- [ ] Confirmer le PIT individuel et le minimum fondé sur le chiffre d'affaires, y compris seuils et comptes audités.
- [ ] Vérifier toutes les catégories WHT, seuils, exonérations et échéances dans les textes en vigueur.

### 3.6 Ghana (GH)
- [ ] Achever la revue de la réforme TVA 2026 : VAT, NHIL, GETFund, assiette commune, non-cascade, déductibilité et conditions de crédit.
- [ ] Contrôler le barème PAYE modifié, notamment la date d'effet du 1er septembre 2026, les reliefs et avantages en nature.
- [ ] Distinguer impôt sur le revenu, SSNIT et autres contributions patronales/salariales.
- [ ] Vérifier CIT, retenues, exemptions et calendrier selon les textes 2026.

### 3.7 Guinée (GN)
- [ ] Rapprocher le CGI L/2021/032/AN de la loi de finances 2026 et des textes modificatifs.
- [ ] Finaliser l'activation juridique du module TVA, les règles de facturation et les opérations à taux zéro/exonérées.
- [ ] Valider ITS, assiette nette, cotisations déductibles et obligations employeur.
- [ ] Vérifier IS, retenues, seuils et calendrier déclaratif.

### 3.8 Guinée-Bissau (GW)
- [ ] Consolider les annexes IVA, catégories à taux réduit, exonérations, déduction et obligations déclaratives.
- [ ] Vérifier Contribuição Industrial, paiement spécial par compte, seuils/planchers/plafonds et régimes.
- [ ] Valider Imposto Profissional salarié et indépendant, abattements et périodicité.
- [ ] Compléter ACI/WHT par opération, bénéficiaire et seuil.
- [ ] Établir le calendrier fiscal national.

### 3.9 Liberia (LR)
- [ ] Résoudre l'articulation GST actuelle et toute transition annoncée vers VAT ; vérifier spécifiquement les télécommunications.
- [ ] Rapprocher les règles GST, CIT sectoriel, minimum brut et PIT des amendements 2025/2026.
- [ ] Confirmer exonération des avantages en nature, seuils et barèmes PIT.
- [ ] Compléter les WHT, seuils, paiements et déclarations selon les textes amendés.
- [ ] Documenter clairement que GST n'est pas un mécanisme TVA avec déduction présumée.

### 3.10 Mali (ML)
- [ ] Consolider les dispositions du CGI et du LPF après la compilation 2018, y compris la loi de finances 2026.
- [ ] Finaliser la séparation régime réel / régime synthétique et l'éligibilité au régime synthétique.
- [ ] Vérifier le minimum de perception, l'assiette légale et les arrondis.
- [ ] Vérifier ITS, réductions familiales, retenues sur services, non-résidents et loyers, conventions fiscales et délais de reversement.
- [ ] Compléter le calendrier fiscal. Les correctifs récents sur minimum et retenue locative restent à soumettre à la CI finale.

### 3.11 Mauritanie (MR)
- [ ] Rapprocher le CGI et les lois de finances 2020–2026 ; confirmer la TVA et ses mesures sectorielles.
- [ ] Vérifier IS et IBAPP : éligibilité au réel/forfaitaire, seuils, minimums et secteurs.
- [ ] Contrôler ITS, valorisation des avantages en nature, cotisations déductibles et périodicité.
- [ ] Compléter les retenues des articles 133/134, autres catégories, seuils et conventions.
- [ ] Compléter calendrier et obligations déclaratives.

### 3.12 Niger (NE)
- [ ] Rapprocher le CGI 2025 du nouveau CGI, de la loi de finances 2026 et de sa rectification/ordonnances 2026.
- [ ] Revalider TVA, IS, minimum forfaitaire, taux sectoriels, assiettes et retenues non-résidents.
- [ ] Identifier les modules IR/paie manquants et les contributions associées.
- [ ] Compléter les retenues par catégorie, exonérations, conventions et échéances.
- [ ] Aucun paramètre 2026 ne doit être promu sur la seule base d'une compilation antérieure.

### 3.13 Nigeria (NG)
- [ ] Vérifier l'application complète du Nigeria Tax Act 2025 et des textes d'administration à compter du 1er janvier 2026.
- [ ] Contrôler VAT, CIT, PIT, development levy, déductions, seuils et statut petite société.
- [ ] Vérifier les textes réglementaires/gazettés WHT 2027, notamment les deux exemptions petites sociétés, le cumul mensuel et les taux ciblés.
- [ ] Compléter les autres catégories WHT uniquement lorsque leurs conditions et preuves juridiques sont disponibles.
- [ ] Compléter calendrier, déclarations, paiements et conventions.

### 3.14 Sénégal (SN)
- [ ] Rapprocher CGI 2025 et mesures de loi de finances 2026.
- [ ] Vérifier IS, minimum forfaitaire, acomptes, TVA, IR et régimes spéciaux.
- [ ] Compléter paie, retenues salariales, cotisations et contributions employeur.
- [ ] Contrôler WHT par nature, seuils, dispenses et conventions.
- [ ] Compléter calendrier déclaratif et obligations annexes.

### 3.15 Sierra Leone (SL)
- [ ] Extraire l'intégralité de la Finance Act 2026 et confirmer GST, CIT et minimum alternate tax.
- [ ] Finaliser PAYE/PIT, seuils, déductions, NASSIT, revenus exclus et périodicité.
- [ ] Compléter WHT : catégories, taux, seuils, bénéficiaires, résidence et conventions ; le barème actuel est partiel.
- [ ] Vérifier obligations GST, crédits, exonérations et facturation.
- [ ] Compléter le calendrier fiscal.

### 3.16 Togo (TG)
- [ ] Rapprocher CGI 2025, cahier fiscal et loi de finances 2026.
- [ ] Vérifier TVA, IS, minimums, IRPP, déductions et régimes particuliers.
- [ ] Compléter paie, contributions sociales et retenues non encore modélisées.
- [ ] Compléter WHT par nature de revenu et calendrier déclaratif.

### 3.17 Tchad (TD)
- [ ] Ajouter le Tchad au périmètre documentaire et à la matrice phase 1, actuellement omis malgré son inclusion dans la PR et le code.
- [ ] Vérifier le CGI 2026 et la loi de finances 2026 : TVA légale et centimes additionnels, IS général/sectoriel, IRPP et retenues.
- [ ] Contrôler le calcul du taux facturé (principal et centimes additionnels) et les taux réduits/conditions d'éligibilité.
- [ ] Compléter minimums fiscaux, retenues, paie/cotisations et calendrier.
- [ ] Vérifier que les taux et les bases utilisés par les calculateurs sont strictement ceux des textes primaires, sans confusion entre taux légal et taux total facturé.

## 4. Ordre d'exécution accéléré

1. **Inventaire et cohérence du périmètre :** aligner 17 pays, profils, modules, sources et tests.
2. **Revue juridique groupée :** examiner les textes 2026 et les sujets transversaux par famille d'impôt, puis consigner les conclusions pays par pays.
3. **Corrections moteur/UI :** traiter ensemble les anomalies de règles, de période, d'assiette, d'arrondi et de formulaire ; garder les pays en revue bloqués lorsque les textes ne permettent pas une conclusion.
4. **Calendriers et passerelle comptable :** construire une structure commune et n'activer que les échéances/règles sourcées.
5. **Tests intégrés :** lancer les tests pays, limites, sécurité, interface, non-régression, lint et résilience sur le même commit.
6. **Revue finale :** vérifier la documentation, les PR, les statuts pays, les résultats CI et les limites restantes.

## 5. Critères impératifs de clôture

La phase 1 ne sera considérée terminée que lorsque :

- [ ] les 17 juridictions sont inventoriées sans divergence entre documentation, profils et tests ;
- [ ] chaque règle active dispose d'une source primaire, d'un article et d'une période d'effet ;
- [ ] les modules annoncés correspondent exactement aux fonctions réellement opérationnelles ;
- [ ] chaque module manquant est soit implémenté et testé, soit explicitement désactivé avec une justification juridique et fonctionnelle ;
- [ ] les minima, seuils, exemptions, arrondis, conventions et échéances sont testés ;
- [ ] le calendrier national est complet pour chaque impôt effectivement pris en charge ;
- [ ] les résultats fiscaux peuvent être rapprochés des écritures sans validation automatique ;
- [ ] lint, tests complets, tests d'interface, sécurité et résilience passent sur le même SHA ;
- [ ] le rapport final sépare les règles validées, les règles conditionnelles et les sujets encore non couverts ;
- [ ] la PR 190 est prête à revue ; la fusion et la production restent des décisions séparées.

**Règle qualité :** une règle juridiquement incertaine ne doit jamais être activée pour accélérer la clôture. Elle reste en revue, avec avertissement et test de blocage. La vitesse vient de la mutualisation de l'audit et des corrections, non de la réduction du niveau de preuve.


## 6. Résultats de l'audit technique consolidé

Voir le rapport détaillé : [Audit technique des 17 juridictions](tax-africa-phase-1-technical-audit.md). Le repérage des sources de calendriers est suivi séparément dans [le registre des sources de calendriers fiscaux](tax-africa-phase-1-calendar-source-register.md) ; il ne vaut pas activation d'échéances.

Constats confirmés et travaux réalisés :
- Les 17 juridictions disposent de calculateurs spécialisés IS/CIT et retenues, mais les sous-modules IR/paie restent inégaux ; le Niger ne dispose pas encore de calculateur IR/paie raccordé.
- Les règles IS restent volontairement hors du moteur générique de lignes fiscales ; les calculateurs pays sont spécialisés et testés séparément.
- Le moteur `buildInternationalTaxCalendar()` est créé et raccordé au registre déclaratif. Le Ghana, le Burkina Faso, la Gambie, le Liberia, le Nigeria, le Sénégal et le Tchad disposent désormais de calendriers partiels en `review_required`, chacun limité aux obligations sourcées ; les dix autres juridictions restent `research_required`, sans échéance inventée.
- Le registre déclaratif et le coffre documentaire sont accessibles pour les juridictions internationales ; les déclarations manuelles sont isolées par code pays.
- Le rapprochement comptable et fiscal est accessible pour les 17 juridictions, avec des plans de comptes mémorisés séparément par pays et sans génération automatique d'écritures.
- Le défaut du formulaire PAYE gambien est corrigé et protégé par un test de régression.
- Les tests lint, fonctionnels, interface et résilience ont réussi sur le commit `6faca0980086e0be0d87c9a977bb7d90aa92dc26` ; le job de déploiement est resté ignoré.

Les critères juridiques de clôture restent ouverts : les 16 calendriers non paramétrés, le calculateur IR/paie du Niger, les jours fériés et reports, ainsi que les réserves légales par pays doivent être résolus avant de déclarer les 17 juridictions prêtes à l'usage déclaratif.


## 7. État consolidé au 8 décembre 2026

### 7.1 Fusions et intégrations
- PR #190 — socle logiciel Afrique de l'Ouest : fusionnée dans `main`.
- PR #191 — audit documentaire des référentiels de phase 1 : fusionnée dans `feat/africa-tax-coverage-phase-1`, branche d'intégration ; elle n'est pas intégrée à `main`.
- PR #192 — cadrage et garde-fous Afrique centrale : fusionnée dans la branche d'intégration fiscale.
- PR #195 — calculateur IS Congo 2026 spécialisé : fusionnée dans `main`, avec statut de profil `review_required` et seul module IS activé.
- PR #196, #197 et #198 : fusionnées dans la branche d'intégration fiscale ; elles apportent l'audit documentaire, les tests de garde-fous et les faits fiscaux documentés du Congo.
- PR #200 — TVA Gabon 3 % pour le fer à béton fabriqué au Gabon : fusionnée dans `main`, règle conditionnelle avec date d'effet au 17 juillet 2026.
- PR #199 — synchronisation de `main` vers la branche d'intégration fiscale : reste ouverte en brouillon, non fusionnable à cause de la divergence d'historique et des conflits à résoudre.

### 7.2 Ce qui est livré en phase 1
Le socle logiciel de la phase 1 est présent dans `main` après la fusion de PR #190. Les profils et calculateurs des 17 juridictions sont documentés, mais la couverture fonctionnelle et juridique demeure inégale. La présence d'un module dans l'application ne constitue pas une certification déclarative.

### 7.3 Bloquants de clôture encore ouverts
1. **Calendriers fiscaux :** sept juridictions disposent d'échéances partielles (`GH`, `BF`, `GM`, `LR`, `NG`, `SN`, `TD`), toutes en `review_required`. Les dix autres restent `research_required` ; aucun calendrier complet des obligations prises en charge n'est encore démontré.
2. **Niger — IR/paie :** aucun calculateur ITS/paie n'est activé. Le CGI 2025, la LF 2026 et l'ordonnance rectificative n°2026-45 doivent être rapprochés article par article, avec les textes CNSS/ANPE applicables.
3. **Réserves juridiques pays par pays :** les taux, assiettes, minimums, exonérations, retenues et dates d'effet doivent être revus à partir des textes 2026 applicables.
4. **Tests intégrés :** la validation finale doit porter sur un même SHA et inclure lint, tests fonctionnels, interface, résilience et contrôles de sécurité.
5. **Branche d'intégration :** résoudre la divergence de PR #199 sans force-push ni réécriture de l'historique, puis intégrer les évolutions validées de `main` dans la branche d'intégration ou créer une branche propre à partir de `main`.

### 7.4 Décision de pilotage
La phase 1 n'est **pas clôturée**. La PR #190 est fusionnée, mais les critères juridiques et opérationnels de sortie restent ouverts. La phase 2 Afrique centrale peut avancer en parallèle sur les modules déjà sourcés, notamment l'IS Congo et les taux TVA Gabon, sans déclarer les sept juridictions complètes. Aucun déploiement de production ni migration Supabase n'est inclus dans ces fusions.


## 8. Extension des calendriers — 8 décembre 2026

Le moteur international est passé de la version `2026.12.1` à `2026.12.2`. En plus du Ghana, six juridictions disposent maintenant d'échéances partielles générées en statut `review_required` : Burkina Faso (CIT annuel, IRF), Gambie (CIT/PIT annuel, PAYE, VAT, FBT, WHT et déclaration trimestrielle), Liberia (CIT/PIT annuel, retenues, GST et accises), Nigeria (TVA et reversement WHT au 21 du mois suivant), Sénégal (TVA, retenues et échéances IS/IR) et Tchad (acomptes IS du 15 mai, 15 août et 15 novembre pour clôture au 31 décembre).

Ces dates sont issues des sources institutionnelles et textes primaires identifiés dans le registre de calendriers. Elles restent des échéances de préparation : les jours fériés, reports, catégories de contribuables, éventuels délais distincts de paiement et modifications légales doivent encore être validés avant tout dépôt. Le Liberia conserve une réserve particulière, car la page LRA consultée est ancienne.

**État actualisé au 8 décembre 2026 :** 7 juridictions sur 17 ont un calendrier partiel ; 10 restent sans échéance automatique. La phase 1 demeure non clôturée tant que les calendriers des impôts pris en charge, le calculateur IR/paie du Niger et les validations juridiques/techniques ne sont pas achevés.
