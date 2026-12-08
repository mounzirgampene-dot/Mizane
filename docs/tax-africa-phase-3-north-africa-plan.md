# MIZANE — Phase 3 : couverture fiscale de l’Afrique du Nord

**Branche de travail :** `feat/phase3-north-africa-foundation`  
**Branche de base :** `main`  
**Périmètre :** Maroc (MA), Algérie (DZ), Tunisie (TN), Libye (LY) et Égypte (EG).  
**Statut :** cadrage et inventaire initial ; aucune nouvelle juridiction n’est déclarée juridiquement certifiée.

## 1. Objectif

Étendre MIZANE à l’Afrique du Nord sans recopier mécaniquement les règles d’un pays à l’autre. Chaque impôt, taux, seuil, calendrier, régime et exception doit être rattaché à une source primaire officielle, à un article précis et à une date d’effet.

## 2. Stratégie par juridiction

| Code | Pays | Travail prioritaire | Garde-fou initial |
|---|---|---|---|
| MA | Maroc | Audit du profil déjà présent : TVA, IS, IR, retenues, échéances et cohérence entre moteur et interface | Conserver les règles existantes sous tests ; corriger uniquement avec texte officiel et date d’effet vérifiés |
| DZ | Algérie | Inventaire du code des impôts directs et taxes assimilées, code des taxes sur le chiffre d’affaires, lois de finances et calendrier DGI | Aucun taux ni calculateur activé avant constitution du registre juridique |
| TN | Tunisie | Inventaire du code IRPP/IS, code TVA, lois de finances et échéances de la DGI | Séparer les régimes, catégories et retenues ; aucune extrapolation |
| LY | Libye | Identifier les textes fiscaux consolidés et les autorités compétentes, leurs publications et leur applicabilité | Maintenir le profil bloqué si les textes primaires ne sont pas accessibles et vérifiables |
| EG | Égypte | Inventaire des lois TVA, impôt sur le revenu, procédures fiscales, retenues et publications ETA | Versionner par date d’effet ; distinguer les règles générales des régimes spéciaux |

## 3. Livrables groupés

### Lot 3.1 — Audit technique du Maroc
- [ ] Comparer le profil MA, les règles de `tax-core.js`, les calculateurs spécialisés, les écrans fiscaux et les tests.
- [ ] Identifier les doublons, références imprécises, dates d’effet manquantes et règles informatives exposées comme calculables.
- [ ] Vérifier les seuils, minimums, retenues, acomptes, arrondis et échéances 2026.
- [ ] Produire une matrice de couverture TVA, IS, IR, paie, retenues, déclarations et rapprochement.

### Lot 3.2 — Registre des sources primaires
Pour chaque pays, consigner :
1. Autorité émettrice et URL officielle.
2. Titre, numéro, date de publication et article.
3. Date d’entrée en vigueur et période de validité.
4. Assiette, taux, seuils, plafonds, minimums et règles d’arrondi.
5. Régimes, exonérations, catégories et exceptions.
6. Obligations déclaratives, paiement, report et jours non ouvrés.
7. Date de consultation, preuve archivée et statut de revue.

Sources prioritaires : journaux officiels, codes fiscaux consolidés, lois de finances, administrations fiscales et textes réglementaires officiels. Les sources secondaires servent uniquement à repérer les sujets à vérifier.

### Lot 3.3 — Calculateurs et interface
- [ ] N’activer un calculateur que lorsque sa règle primaire et sa date d’effet sont documentées.
- [ ] Séparer les calculs indicatifs des liquidations vérifiées.
- [ ] Afficher la juridiction, la période, la version de règle, la référence légale et les limites.
- [ ] Refuser les données incomplètes ou les catégories non couvertes.
- [ ] Ne pas générer automatiquement de déclaration, dépôt ou paiement.

### Lot 3.4 — Tests
- [ ] Tests unitaires par impôt et juridiction.
- [ ] Tests de frontière pour seuils et tranches.
- [ ] Tests de dates d’effet, d’expiration et d’exercices décalés.
- [ ] Tests des arrondis, minimums, retenues, exonérations et conventions.
- [ ] Tests de blocage des profils non documentés.
- [ ] Tests d’interface, lint, non-régression et résilience.

## 4. Critères de validation

Une juridiction ne peut passer au statut `active` pour un module que si :
- la source primaire est consultable et archivée ;
- l’article et la date d’effet sont établis ;
- les cas ordinaires et les exceptions couvertes sont décrits ;
- les tests de calcul et de frontière passent ;
- les limites de couverture sont visibles dans l’interface.

Le statut global d’un pays ne doit jamais masquer la couverture partielle d’un impôt. Les modules non validés restent désactivés ou en revue.

## 5. Ordre d’exécution

1. Audit Maroc et correction des écarts vérifiables.
2. Recherche primaire Algérie et Tunisie.
3. Recherche primaire Égypte.
4. Évaluation de l’accessibilité juridique et réglementaire pour la Libye.
5. Développement groupé des modules dont les sources sont complètes.
6. Tests complets, revue juridique et aperçu de test.
7. Fusion uniquement après succès des contrôles requis.

## 6. Hors périmètre de cette fondation

Aucune migration Supabase, modification des données de production, déclaration fiscale réelle, transmission administrative ou paiement n’est autorisé par ce lot de cadrage.

## 7. Registre initial des sources identifiées (consultation du 8 décembre 2026)

Les liens ci-dessous constituent un point de départ documentaire. Leur présence ne signifie pas que toutes les dispositions sont consolidées, ni qu'un calculateur est validé.

| Pays | Source primaire ou institutionnelle identifiée | État et suites |
|---|---|---|
| Maroc | Ministère de l’Économie et des Finances / DGI — [Code général des impôts, édition 2026](https://www.finances.gov.ma/Publication/dgi/2025/CGI-2026-FR.pdf) | Source officielle centrale disponible. Lire les articles et leurs notes de modification, rapprocher avec la loi de finances 2026 et vérifier les textes arabes authentiques lorsque nécessaire. |
| Algérie | Direction Générale des Impôts — [IRG, traitements et salaires](https://mfdgi.gov.dz/fr/particuliers/irg-traitements-et-salaires) ; [TVA](https://www.mfdgi.gov.dz/fr/professionnels/services-pro/regime-reel/la-taxe-sur-la-valeur-ajoutee) | Pages institutionnelles utiles pour cadrer le prélèvement salarial et la TVA. Retrouver le CIDTA et les lois de finances officielles consolidés avant tout moteur. |
| Tunisie | Ministère des Finances — [Fiscalité : services et régimes](https://www.finances.gov.tn/fr/fiscalite-service) ; [cadre réglementaire](https://www.finances.gov.tn/fr/cadre-reglementaire-6) | Pages officielles identifiant les codes IRPP/IS, TVA, droits et procédures. Les taux affichés doivent être recoupés avec les lois de finances et le JORT applicables à la période. |
| Libye | Ministère des Finances — [Législation](https://www.mof.gov.ly/legislation/) ; Banque centrale de Libye — [Loi n° 7 de 2010 sur l’impôt sur le revenu](https://cbl.gov.ly/law/القانون-7-لسنة-2010،-بشأن-ضرائب-الدخل/) | Textes accessibles, mais la loi n° 7/2010 a fait l’objet de modifications, dont une modification de 2025. Reconstituer la version consolidée et les règlements exécutifs avant tout calculateur. |
| Égypte | Egyptian Tax Authority — [Income Tax Laws](https://www.eta.gov.eg/en/content/income-tax-laws) | La page officielle répertorie la loi n° 91/2005. Compléter avec les textes officiels TVA, procédures fiscales, amendements et décisions d’application. |

### Références documentaires complémentaires à ne pas traiter comme textes officiels consolidés
- Algérie : le CIDTA 2026 circule également dans des dépôts professionnels ; la copie doit être confrontée à la version publiée par la DGI et au Journal officiel avant intégration.
- Libye : les bases juridiques peuvent aider à identifier les amendements et relations entre textes, mais elles ne remplacent pas le Journal officiel et les publications de l’administration compétente.
- Égypte : les résumés internationaux sont des outils de repérage seulement ; seuls les textes et publications ETA/gouvernementaux peuvent fonder les règles de calcul.

### Décision d’activation à ce stade
Aucun taux, seuil, échéance ou calculateur nord-africain n’est ajouté au moteur par ce registre. Le Maroc passe en audit de concordance ; Algérie, Tunisie et Égypte passent en collecte structurée des textes ; la Libye reste en revue de consolidation des amendements.
