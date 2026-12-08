# MIZANE — Phase 5, lot 5.2 : pilote TVA standard du Botswana

**Date :** 8 décembre 2026  
**Branche :** `feat/phase5-lot2-botswana-vat-standard`  
**Périmètre :** Botswana (BW) uniquement.

## 1. Fondement juridique

Le Botswana e-Laws publie le Value Added Tax Act, 2026 (Act No. 15 of 2026). Son article 7(2)(a) fixe à 0 % les fournitures définies comme zéro-taux ; l'article 7(2)(b) fixe à 14 % les autres fournitures taxables, les importations taxables et les fournitures soumises à autoliquidation. La loi est entrée en vigueur le 1er juillet 2026, sous réserve des exceptions de commencement précisées dans S.I. No. 95 of 2026.

Le présent pilote automatise uniquement le taux standard de 14 % sur les fournitures ordinaires qui relèvent effectivement du taux normal. Il ne prétend pas déterminer la qualification fiscale d'une opération.

Source primaire : https://elaws.gov.bw/principal-legislation/value-added-tax/

## 2. Périmètre activé

- Pays : Botswana (BWP).
- Module : TVA uniquement.
- Code de règle : `BW_VAT_STANDARD`.
- Taux : 14 %.
- Début de validité : 1er juillet 2026.
- Statut du profil : `review_required`.
- Le résultat conserve un avertissement de revue juridique ; il ne constitue pas une certification de déclaration.

## 3. Exclusions explicites

Aucune règle automatique n'est créée pour :
1. Les fournitures zéro-taux : elles nécessitent une qualification et des justificatifs conformes à l'article 8 et au Schedule 1.
2. Les fournitures exonérées : elles sont distinctes du zéro-taux, selon l'article 9 et le Schedule 2.
3. Les importations exonérées et leurs conditions : section 10 et Schedule 3.
4. Les opérations soumises à autoliquidation : la règle standard ne doit pas être confondue avec le mécanisme de reverse charge.
5. Les règles transitoires, dates de fait générateur, régimes sectoriels et exceptions de commencement.
6. L'IS, les retenues, PAYE, les droits d'accise et les seuils d'immatriculation.

Les seuils d'immatriculation de l'annexe 5 sont documentés séparément dans le profil, mais ne déclenchent pas de contrôle automatique.

## 4. Contrôles techniques ajoutés

1. Le profil Botswana passe de `research_required` à `review_required` et expose uniquement `calculationModules: ["VAT"]`.
2. Le moteur active `BW_VAT_STANDARD` à partir du 1er juillet 2026, jamais avant cette date.
3. Le sélecteur pays expose uniquement le taux standard 14 %.
4. Les tests vérifient le calcul de 14 % après la date d'effet, le rejet avant la date d'effet et le blocage d'un code zéro-taux non configuré.
5. Les neuf autres pays de la phase 5 restent en `research_required`, sans règle active et sans calculateur.
6. Le cache PWA est incrémenté de `mizane-v177` à `mizane-v178`.

## 5. Critère de clôture du pilote

Le pilote est considéré techniquement valide lorsque lint, tests fonctionnels, tests de résilience et déploiement de prévisualisation sont verts. Il reste soumis à une revue humaine des catégories de fournitures et des obligations déclaratives avant utilisation dans une déclaration fiscale réelle.
