# Phase 4 — Lot 4.2 : audit Tanzanie et Burundi

**Date de revue :** 8 décembre 2026  
**Branche :** `feat/phase4-tanzania-burundi-audit`  
**Périmètre :** faits fiscaux 2026, seuils et séparation des territoires.  
**Décision :** enrichissement documentaire et tests ; aucun calculateur TVA n'est activé dans ce lot.

## 1. Tanzanie — Mainland et Zanzibar ne doivent pas être fusionnés

### 1.1 Mainland Tanzania

Le VAT Act, Cap. 148, dans sa version consolidée au 1er juillet 2026, fixe le taux standard à **18 %** et le taux zéro aux seules opérations légalement éligibles. Le §5(6) prévoit un taux de **16 %** pour certaines fournitures à des personnes non immatriculées qui paient par banque ou système électronique approuvé ; le dispositif dépend toutefois d'une désignation publique de la Commissioner General. Il ne faut donc pas appliquer 16 % comme taux général.

Le §5(5), modifié par le Finance Act 2026, maintient une TVA de 18 % pour les fournitures à un agent de retenue, avec une retenue de **3 % sur les biens** et **6 % sur les services** ; le solde dû au fournisseur est respectivement de 15 % et 12 %. Ces retenues sont un mécanisme de collecte, pas des taux de TVA réduits. Le §5(7) prévoit une ventilation 3:2 pour les fournitures mixtes.

### 1.2 Zanzibar

La Zanzibar Revenue Authority publie un régime distinct : **15 %** pour les fournitures et importations taxables ordinaires, **18 %** pour les services financiers, assurances, télécommunications et certains services numériques, et **0 %** pour les exportations éligibles. Le seuil d'immatriculation publié est de **100 millions TZS** de chiffre d'affaires taxable ; un seuil particulier est indiqué pour les établissements hôteliers.

Le code ne doit pas choisir automatiquement le régime continental à partir du seul code pays TZ. Une future activation doit d'abord demander la juridiction de l'opération — Mainland ou Zanzibar — puis appliquer les règles territoriales, les règles de transfert de biens et les conditions de preuve correspondantes.

### 1.3 Décision technique

- Conserver TZ en `research_required`.
- Ne pas ajouter de règles exécutables ou de taux par défaut dans le sélecteur.
- Enrichir les faits documentaires Zanzibar et rappeler explicitement la séparation territoriale.
- Garder les retenues de 3 % / 6 % dans une catégorie distincte des taux TVA.
- Bloquer le calcul tant que le choix Mainland/Zanzibar et les conditions de l'article 5 ne sont pas modélisés.

**Sources primaires et institutionnelles :**
1. [Value Added Tax Act, Cap. 148 — version au 1er juillet 2026](https://africanlii.org/fr/akn/tz/act/2014/5/eng%402026-07-01)
2. [Finance Act 2026, Act 2 of 2026](https://africanlii.org/en/akn/tz/act/2026/2/eng%402026-06-30)
3. [Zanzibar Revenue Authority — Value Added Tax](https://www.zanrevenue.org/tax/value-added-tax-vat)

## 2. Burundi — loi budgétaire 2026/2027

Le profil conserve **18 %** comme taux standard de référence, mais reste non calculable tant que les opérations exonérées, zéro-taxées, les règles de déduction et les dispositions de facturation ne sont pas rapprochées de la loi consolidée.

L'article 271 de la loi n°1/10 du 30 juin 2026 portant fixation du Budget général 2026/2027 établit, pour l'exercice budgétaire 2026/2027 :

| Règle | Seuil |
|---|---:|
| Assujettissement d'office si chiffre d'affaires taxable atteint | 25 000 000 BIF |
| Assujettissement sur option | 5 000 000 BIF |
| Assujettissement automatique si achats locaux/importations dépassent | 50 000 000 BIF |
| Assujettissement automatique si stock dépasse | 50 000 000 BIF |

Les investissements et effets personnels sont exclus de la règle d'achats/importations dans les conditions de l'article 271. La facturation de la TVA intervient à partir du premier jour du mois suivant celui au cours duquel le seuil est atteint.

Ces seuils sont intégrés comme faits fiscaux documentaires, non comme logique d'immatriculation automatique : il reste nécessaire de modéliser les exercices, la période de référence, les exclusions, les cas d'option, les catégories de contribuables et les transitions.

**Sources primaires et institutionnelles :**
1. [Loi n°1/10 du 30 juin 2026 — Budget général 2026/2027, art. 271](https://primature.gov.bi/wp-content/uploads/2026/07/budget_burundi_2026_2027.pdf)
2. [OBR — Lois et règlements et mesures 2026/2027](https://www.obr.bi/index.php/lois-et-reglements)
3. [OBR — Informations officielles sur la TVA](https://infocommerce.obr.bi/menu/16)

## 3. Contrôles de qualité

1. TZ demeure sans règle active, sans module fiscal et sans taux par défaut dans le sélecteur.
2. BI demeure sans règle active, sans module fiscal et sans taux par défaut dans le sélecteur.
3. Les seuils burundais sont visibles avec leur référence à l'article 271.
4. Les taux de Zanzibar sont identifiés comme distincts du Mainland et ne sont pas injectés dans le moteur de calcul.
5. Les retenues tanzaniennes de 3 % / 6 % ne sont pas confondues avec des taux TVA.
6. Les tests doivent confirmer le blocage de tout calcul non encore couvert.

## 4. Travaux suivants du lot régional

La suite de la phase 4 doit couvrir, dans un lot documentaire consolidé, Djibouti, l'Éthiopie, l'Érythrée et la Somalie. Pour l'Éthiopie, les règlements 596/2026 et 597/2026 doivent être lus dans leur intégralité avant toute activation. Pour la Somalie, la taxe fédérale sur les ventes doit rester distincte d'une TVA et des régimes régionaux. Aucun taux ne doit être activé sur la seule base d'une synthèse secondaire.
