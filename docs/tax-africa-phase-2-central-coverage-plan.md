# MIZANE — Phase 2 : couverture fiscale de l'Afrique centrale

**Branche de travail :** `feat/africa-central-tax-phase-2`  
**Branche de base :** `feat/tax-reference-audit-phase-2`  
**Base technique :** audit phase 1 et ses correctifs, sans fusion dans `main`.  
**Statut :** cadrage initial créé ; aucun pays déclaré juridiquement certifié.

## 1. Périmètre géographique

La phase 2 couvre les sept juridictions suivantes, conformément à la feuille de route MIZANE :

| Code | Juridiction | Traitement dans cette phase |
|---|---|---|
| CM | Cameroun | Audit du profil existant et extension des modules |
| GA | Gabon | Audit du profil existant et extension des modules |
| TD | Tchad | Réutilisation et audit du profil déjà présent en phase 1 ; pas de duplication |
| CG | République du Congo | Profil IS spécialisé ajouté sur base des articles 86 A et 86 C ; autres impôts encore en recherche |
| CF | République centrafricaine | Recherche juridique et construction contrôlée du profil |
| GQ | Guinée équatoriale | Audit du profil existant et extension des modules |
| CD | République démocratique du Congo | Audit du profil existant et extension des modules |

Le Tchad figure dans le périmètre contractuel de la phase 1 (Afrique de l'Ouest et du Sahel) et dans la carte géographique de la phase 2. Il reste donc compté dans les deux périmètres de travail, mais son code pays, ses règles et ses calculateurs doivent être partagés par une seule implémentation versionnée. Toute évolution du Tchad doit être répercutée dans les tests et la documentation de phase 1.

## 2. État initial observé dans le dépôt

L'inventaire ci-dessous décrit les profils présents dans la branche de base ; il ne constitue pas une validation des règles fiscales.

| Code | Statut du profil au départ | Modules exposés au départ | Décision initiale |
|---|---|---|---|
| CM | active | TVA | Vérifier les sources 2026, puis concevoir IS, IR/paie et retenues |
| GA | active | TVA | Vérifier TVA et sources IS ; concevoir les modules manquants |
| TD | active | TVA, IS, IR, retenues | Réutiliser ; audit juridique et fonctionnel ciblé |
| CG | research_required | aucun | Ne rien activer avant extraction des textes primaires |
| CF | research_required | aucun | Ne rien activer avant extraction des textes primaires |
| GQ | active | TVA | Vérifier les textes et concevoir IS, IR/paie et retenues |
| CD | active | TVA | Vérifier la LF/LFR 2026, les groupes de TVA et concevoir les modules manquants |

Les profils `active` peuvent contenir des limites importantes. Le statut actif ne signifie pas que tous les impôts, régimes, échéances ou catégories de contribuables sont pris en charge. Les pays `research_required` restent non calculables dans les modules non validés.

## 3. Lots de travail

### Lot 2.1 — Inventaire et architecture commune
- [ ] Confirmer l'existence et la cohérence des sept profils dans `js/tax-core.js`.
- [ ] Comparer les profils, les calculateurs raccordés à l'interface, les sources et les tests.
- [ ] Réutiliser les fonctions communes déjà disponibles ; éviter toute duplication du moteur fiscal.
- [ ] Définir une matrice de couverture par pays et par impôt : TVA/IVA, IS/CIT/IBP, IRPP/PIT, paie et cotisations, retenues, minimums, déclarations et calendrier.
- [ ] Garder le Tchad comme une seule implémentation partagée entre les périmètres documentaires des phases 1 et 2.

### Lot 2.2 — Référentiels juridiques
Pour chaque pays, établir une fiche vérifiable avec :
- texte primaire et autorité émettrice ;
- article précis, publication et date d'effet ;
- exercice fiscal et période de validité ;
- assiette, taux, seuils, minimums, plafonds et arrondis ;
- régimes et catégories de contribuables concernés ;
- exonérations, exceptions et conventions ;
- règles de déclaration, paiement, report et jours non ouvrés ;
- date de consultation, URL archivée et statut de validation.

Priorité documentaire : lois de finances et codes fiscaux consolidés en vigueur pour 2026, textes réglementaires et circulaires officielles qui précisent leur application, puis portails des administrations fiscales. Les articles de presse, cabinets et bases secondaires ne peuvent servir qu'à repérer une question ; ils ne suffisent pas à activer une règle.

### Lot 2.3 — Calculateurs et interface
- [ ] TVA/IVA : taux, base, territorialité, exonérations, taux zéro, déduction, prorata et facturation.
- [ ] IS/CIT/IBP : taux ordinaires et sectoriels, minimums, acomptes, déficits et régimes.
- [ ] IRPP/PIT et paie : barèmes, périodicité, abattements, avantages en nature, charges de famille et cotisations.
- [ ] Retenues : nature du paiement, résidence, bénéficiaire, seuils, TIN/NIF, cumul et conventions.
- [ ] Déclarations et justificatifs : obligations, pièces et statuts par juridiction.
- [ ] Calendriers : échéances uniquement lorsqu'elles sont appuyées par une source primaire et une règle de report vérifiée.
- [ ] Afficher les limites et statuts de revue ; bloquer les calculs déclaratifs non confirmés.

### Lot 2.4 — Tests et sécurité
- [ ] Tests de calcul par pays et par impôt.
- [ ] Tests de frontière avant, au niveau et après chaque seuil.
- [ ] Tests des dates d'effet et d'expiration, exercices décalés et arrondis.
- [ ] Tests des régimes, exonérations, retenues, conventions et données manquantes.
- [ ] Tests d'interface, non-régression, lint et résilience.
- [ ] Vérifier qu'un profil incomplet ne permet pas de produire une valeur présentée comme définitive.
- [ ] Vérifier l'isolation par entreprise et juridiction des déclarations et justificatifs.

## 4. Garde-fous de livraison

1. Aucun taux, seuil, minimum ou délai ne sera inventé ou extrapolé d'un pays voisin.
2. Une règle sans article primaire et date d'effet reste en `review_required` ou `research_required`.
3. Un taux affiché dans une fiche informative ne devient pas automatiquement une règle de calcul.
4. Les taxes additionnelles doivent être distinguées du taux principal et de la base de calcul.
5. Aucune déclaration, transmission ou paiement ne sera exécuté automatiquement.
6. Aucun changement Supabase, aucune fusion dans `main` et aucun déploiement de production ne font partie de cette phase de développement.
7. Chaque lot livré doit avoir des tests sur le même commit et un aperçu de test vérifiable.

## 5. Dépendance avec la clôture de la phase 1

La PR #190 reste ouverte et en brouillon. Les critères de clôture de la phase 1 restent ceux de `docs/tax-africa-phase-1-completion-plan.md`, notamment les calendriers de 16 juridictions, les réserves juridiques pays par pays et le calculateur IR/paie du Niger.

La PR #191 est un audit complémentaire des référentiels de phase 1 ; son intitulé historique « Phase 2 » ne désigne pas la phase géographique Afrique centrale. Cette nouvelle branche géographique est distincte et ne clôt ni ne fusionne les PR #190 et #191.

La phase 2 peut avancer en parallèle sur une branche isolée, mais sa livraison finale devra être testée sur une base intégrée et ne pourra pas être déclarée prête à la production tant que les dépendances de la phase 1 ne sont pas résolues.

## 6. Critères de sortie de la phase 2

- [ ] Les sept juridictions sont inventoriées de manière cohérente dans les profils, modules, tests et documents.
- [ ] Chaque règle active est liée à une source primaire, un article et une période d'effet.
- [ ] Les calculateurs annoncés sont effectivement raccordés à l'interface et testés.
- [ ] Les modules non couverts sont désactivés ou explicitement signalés.
- [ ] Les calendriers n'affichent que des échéances prouvées.
- [ ] Les limites juridiques et fonctionnelles sont visibles pour l'utilisateur.
- [ ] Lint, tests fonctionnels, tests d'interface, sécurité et résilience passent sur le même SHA.
- [ ] Le rapport final distingue couverture logicielle, validation juridique et aptitude à l'usage déclaratif.

**Règle de qualité :** la vitesse provient de l'audit mutualisé, des tests communs et de la réutilisation des composants, jamais de l'activation de règles insuffisamment documentées.

## Mise à jour du contrôle d'intégration

Les assertions de présence dans le sélecteur utilisent les libellés officiels exacts du référentiel `js/countries.js` (notamment Congo, République Centrafricaine, Guinée Équatoriale et Rép. Dém. du Congo). Le test dédié est inclus dans `tests/run.mjs` et doit être exécuté avec `npm test` avant fusion.
