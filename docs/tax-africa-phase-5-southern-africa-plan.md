# MIZANE — Phase 5 : Afrique australe

**Date d'ouverture :** 8 décembre 2026. **Objectif :** consolider les juridictions d'Afrique australe et les profils déjà présents, sans assimiler une fiche documentaire à un calculateur certifié.

## 1. Périmètre initial
Afrique du Sud (ZA), Angola (AO), Botswana (BW), Eswatini (SZ), Lesotho (LS), Malawi (MW), Mozambique (MZ), Namibie (NA), Zambie (ZM) et Zimbabwe (ZW). Il s'agit d'un périmètre de travail technique.

## 2. Lots regroupés

**Clôture technique au 8 décembre 2026 :** les lots 5.1, 5.2 et 5.3 sont exécutés et fusionnés. L'audit initial est livré (PR #212) ; les pilotes TVA standard du Botswana (14 % depuis le 1er juillet 2026, PR #213) et de l'Afrique du Sud (15 %, PR #224) sont actifs avec avertissement de revue juridique. Les seuils et faits fiscaux des huit autres juridictions sont documentés sans activation de calculateur : Afrique du Sud (seuils, PR #215), Lesotho et Eswatini (PR #217), Zambie et Zimbabwe (PR #221), Angola, Malawi, Mozambique et Namibie (PR #223). Le workflow GitHub Pages a été fiabilisé en deux jobs séquentiels dans la PR #218. Tous les contrôles de la dernière livraison sont verts et la version principale est publiée. La clôture technique ne constitue pas une certification fiscale exhaustive : les points juridiques non résolus sont consignés dans `docs/tax-africa-phase-5-closeout.md`.
### Lot 5.1 — Audit juridique et harmonisation
1. Inventorier les profils, devises, taux, statuts, règles et sources existants.
2. Vérifier les lois de finances 2026/2027, dates d'effet et amendements promulgués.
3. Résoudre les divergences entre administrations fiscales, textes législatifs et publications professionnelles.
4. Distinguer TVA, GST, sales tax, turnover tax, droits d'accise et prélèvements sectoriels.

### Lot 5.2 — Calculateurs à périmètre sûr
1. Prioriser la TVA standard lorsque le texte primaire, le champ et la date d'effet sont confirmés.
2. Ajouter taux réduits, zéro-taux et exonérations avec confirmation de catégorie.
3. Garder IS, PAYE, retenues, seuils et calendriers séparés jusqu'à validation des formules.

### Lot 5.3 — Tests et publication
1. Tests par pays, type d'impôt, date d'effet et éligibilité.
2. Tests de blocage des juridictions non couvertes et codes inconnus.
3. Tests de non-régression du moteur, des devises et sélecteurs.
4. Lint, tests complets, aperçu Cloudflare, revue du diff et fusion après contrôles verts.

## 3. Priorités initiales
1. Afrique du Sud : cadre VAT et changements fiscaux 2026.
2. Botswana : divergence 12 %/14 % VAT et seuil d'immatriculation — taux standard et seuils 2026 désormais confirmés par la loi ; pilote de calcul TVA standard depuis le 1er juillet 2026.
3. Lesotho et Eswatini : changements de barèmes et divergences de publications.
4. Namibie et Zambie : consolidation des taux, seuils et régimes simplifiés.
5. Angola, Malawi, Mozambique et Zimbabwe : textes 2026, dates d'effet et régimes sectoriels.

## 4. Garanties
- Aucun taux, seuil, barème ou échéance inventé.
- Une source secondaire sert à identifier une question, pas à valider seule une règle.
- Toute règle active conserve sa référence et ses dates de validité.
- Un profil incomplet reste `research_required`.
- Toute formule non couverte échoue explicitement.
- Aucun changement de données ni migration de production par le seul audit fiscal.

## 5. Livrables
Registre des sources primaires, tableau des divergences 2026/2027, profils corrigés, tests de garde-fous, modules limités et dossier de clôture par lot.


## 6. Clôture technique et report des questions ouvertes

La phase 5 est clôturée comme **audit régional et déploiement de deux calculateurs TVA standard limités**, et non comme certification intégrale des dix systèmes fiscaux. Les profils non activés restent bloqués par défaut. Voir le registre de clôture : [tax-africa-phase-5-closeout.md](tax-africa-phase-5-closeout.md).

Livraisons finales :
- PR #212 — audit initial du lot 5.1.
- PR #213 — pilote TVA standard Botswana.
- PR #215 — seuils TVA Afrique du Sud.
- PR #217 — seuils Lesotho/Eswatini et taux CIT Eswatini.
- PR #218 — fiabilisation du déploiement Pages.
- PR #221 — seuils Zambie/Zimbabwe.
- PR #223 — audit Angola/Malawi/Mozambique/Namibie.
- PR #224 — pilote TVA standard Afrique du Sud.

Le lot est clos après lint, tests de résilience, tests fiscaux et déploiement principal réussis. Les questions ouvertes ne sont pas converties en règles par défaut.
