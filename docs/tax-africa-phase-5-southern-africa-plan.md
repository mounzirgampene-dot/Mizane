# MIZANE — Phase 5 : Afrique australe

**Date d'ouverture :** 8 décembre 2026. **Objectif :** consolider les juridictions d'Afrique australe et les profils déjà présents, sans assimiler une fiche documentaire à un calculateur certifié.

## 1. Périmètre initial
Afrique du Sud (ZA), Angola (AO), Botswana (BW), Eswatini (SZ), Lesotho (LS), Malawi (MW), Mozambique (MZ), Namibie (NA), Zambie (ZM) et Zimbabwe (ZW). Il s'agit d'un périmètre de travail technique.

## 2. Lots regroupés

**Avancement au 8 décembre 2026 :** lot 5.1 terminé et fusionné (PR #212). Le premier pilote du lot 5.2 — TVA standard Botswana à 14 % depuis le 1er juillet 2026 — est fusionné (PR #213), avec tests complets et aperçu Cloudflare réussis. Le déploiement a révélé une course entre la finalisation de l'artefact et sa recherche immédiate dans le même job. Le workflow est restructuré en deux jobs séquentiels (build/téléversement puis déploiement), conserve `actions: read` et sérialise les publications sans annuler le déploiement en cours. Les seuils TVA et données connexes ont aussi été consolidés pour l'Afrique du Sud (PR #215), le Lesotho et l'Eswatini (PR #217). Le présent lot documente les seuils Zambie et Zimbabwe sans activer de calculateur. Les autres juridictions restent en recherche documentaire.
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
