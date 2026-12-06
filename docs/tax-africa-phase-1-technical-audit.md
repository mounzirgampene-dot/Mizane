# MIZANE — Audit technique des modules fiscaux de la phase 1

**Branche :** `feat/africa-tax-coverage-phase-1`  
**Périmètre :** 17 juridictions contractuelles  
**Nature :** inventaire technique du code et de l'interface ; ce document ne constitue pas une certification juridique.

## 1. Résultat de l'inventaire

Les 17 juridictions disposent d'un profil dans `js/tax-core.js`, de règles indirectes déclarées et d'au moins un calculateur spécialisé d'impôt sur les bénéfices ou de retenue. La couverture n'est toutefois pas homogène : les modules annoncés dans `calculationModules` ne signifient pas que chaque sous-régime, échéance ou obligation est entièrement calculé.

Le moteur générique `tax-core.js` expose notamment la résolution et le calcul des lignes fiscales et le rapport TVA. Les calculateurs IS/IR/paie/retenues de plusieurs pays sont des fonctions spécialisées dans `regional-african-tax-calculators.js` et `african-tax-calculators.js`. Les règles IS ne sont volontairement pas activées dans le moteur générique de lignes ; les tests le vérifient.

## 2. Matrice des calculateurs effectivement raccordés à l'interface

| Juridiction | Statut profil | IS/CIT | IR / paie | Retenues | TVA / GST |
|---|---|---|---|---|---|
| Bénin (BJ) | active | IS régional | ITS / paie régional | AIB | règles TVA + rapport générique |
| Burkina Faso (BF) | active | IS régional | IUTS / paie régional | retenues régionales | règles TVA + rapport générique |
| Cap-Vert (CV) | review_required | IRPC | IRPS + PAYE catégorie A | DPR | IVA spécialisé + règles TVA |
| Côte d'Ivoire (CI) | active | IS | ITS | catégories ivoiriennes | règles TVA + rapport générique |
| Gambie (GM) | review_required | CIT | PIT + PAYE | WHT | règles TVA + rapport générique |
| Ghana (GH) | active | CIT | PAYE | WHT | règles TVA + rapport générique |
| Guinée (GN) | review_required | IS | ITS / paie | WHT | règles TVA + rapport générique |
| Guinée-Bissau (GW) | review_required | Contribuição Industrial | Imposto Profissional | ACI | règles IVA + rapport générique |
| Liberia (LR) | review_required | CIT | PIT | WHT | GST spécialisé ; télécommunications exclues en attente de clarification |
| Mali (ML) | review_required | IS régime réel | ITS | retenues partielles | règles TVA + rapport générique |
| Mauritanie (MR) | review_required | IS + IBAPP | ITS | retenues partielles | règles TVA + rapport générique |
| Niger (NE) | review_required | IS | aucun calculateur IR/paie raccordé | retenue non-résident | règles TVA + rapport générique |
| Nigeria (NG) | review_required | CIT | PIT | WHT | règles TVA + rapport générique |
| Sénégal (SN) | active | IS | IR | WHT | règles TVA + rapport générique |
| Sierra Leone (SL) | review_required | CIT | PAYE | WHT partiel | règles GST/TVA + rapport générique |
| Togo (TG) | review_required | IS | IRPP | WHT | règles TVA + rapport générique |
| Tchad (TD) | active | IS | IRPP | WHT | règles TVA + rapport générique |

**Précision :** « règles TVA + rapport générique » signifie que les règles du profil alimentent le moteur/rapport commun ; cela ne signifie pas que les crédits, prorata, remboursements, facturation électronique et toutes les exonérations du pays sont couverts.

## 3. Écarts techniques transversaux

### 3.1 Calendriers et déclarations

- Le calendrier fiscal pré-paramétré est actuellement fourni par `buildMoroccoTaxCalendar()` dans `js/tax-compliance-core.js`.
- Les vues de calendrier et de registre des déclarations sont raccordées au parcours Maroc.
- Pour les 17 juridictions de phase 1, l'interface internationale n'expose pas encore de calendrier légal pays par pays ni de registre déclaratif avec échéances pré-validées.
- Les boutons « Déclarations » et « Rapprochement » sont désactivés pour les profils internationaux qui ne déclarent pas ces modules.
- Les dates saisies manuellement ne doivent pas être présentées comme des échéances officielles.

### 3.2 Rapprochement comptable

Le rapprochement fiscal détaillé existe dans le parcours Maroc. Les profils internationaux ont un tableau de bord commun, mais pas encore de ventilation pays/impôt reliée aux comptes comptables et aux périodes légales. Aucun journal fiscal automatique n'est généré, ce qui est cohérent avec la règle de non-comptabilisation implicite.

### 3.3 Couverture légale à distinguer de la présence d'un calculateur

Les calculateurs sont des simulations circonscrites à des champs et catégories précis. Les éléments non modélisés (seuils, exonérations, régimes spéciaux, conventions, contributions sociales, plafonds, acomptes et dates d'effet) doivent rester affichés comme limites et ne pas être déduits par défaut. Les statuts `review_required` et `research_required` doivent rester visibles.

## 4. Défaut d'interface corrigé pendant cet audit

Le formulaire PAYE gambien était rendu une seconde fois avec les mêmes identifiants HTML que le formulaire PIT annuel. Son gestionnaire d'événement traitait en outre le formulaire PAYE comme un PIT, tandis que la branche de calcul PAYE était inatteignable dans une expression conditionnelle.

Correction appliquée :
- formulaire PAYE gambien doté d'identifiants dédiés ;
- gestionnaire d'événement dédié appelant `calculateGambiaPAYE()` ;
- conservation du formulaire PIT annuel distinct ;
- test d'interface ajouté pour empêcher le retour de cette collision.

Le barème PAYE reste signalé comme fondé sur la publication GRA 2025 ; toute modification législative postérieure doit être vérifiée avant une liquidation définitive 2026.

## 5. Tests et contrôles

- `tests/tax-jurisdictions.test.js` importe les tests des calculateurs africains régionaux, des calculateurs spécialisés et étrangers.
- `tests/run.mjs` importe `tax-jurisdictions.test.js` et `tax-interface.test.js`, donc les tests de juridictions et d'interface sont inclus dans la suite principale.
- `tests/tax-interface.test.js` couvre maintenant le formulaire PAYE gambien distinct.
- Le présent audit n'annonce aucun résultat CI postérieur aux commits de correction ; un nouveau run doit être exécuté sur le SHA final consolidé.

## 6. Conditions de clôture encore ouvertes

1. Construire un référentiel d'échéances fiscales par juridiction, avec source primaire, article, période, règle de report, date d'effet et niveau de confiance ; laisser les échéances inconnues non publiées.
2. Développer ou formaliser le registre déclaratif international et les pièces justificatives attendues par obligation.
3. Étendre le rapprochement comptable international aux comptes, périodes, bases, montants, devises et références légales, sans génération automatique d'écritures.
4. Résoudre les réserves juridiques de chaque pays du plan de clôture, notamment les dossiers Cap-Vert, Gambie, Ghana, Guinée-Bissau, Liberia, Mali, Mauritanie, Niger, Nigeria, Sierra Leone et Togo.
5. Compléter les sous-régimes et les tests aux frontières pour les 17 juridictions ; le Niger nécessite en particulier une décision explicite sur l'absence actuelle de calculateur IR/paie.
6. Lancer lint, tests fonctionnels, interface, sécurité et résilience après les corrections, et attacher les résultats au même SHA.

## 7. Garde-fous

Aucune règle incertaine ne doit être activée pour donner artificiellement une couverture complète. Aucun taux ne doit être présenté comme officiel sans source primaire et période d'effet. Aucune migration Supabase, fusion de PR ou publication de production n'est incluse dans cet audit.
