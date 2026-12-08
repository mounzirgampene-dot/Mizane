# MIZANE — Phase 5 : clôture Afrique australe

**Date de clôture technique :** 8 décembre 2026  
**Périmètre :** Afrique du Sud, Angola, Botswana, Eswatini, Lesotho, Malawi, Mozambique, Namibie, Zambie et Zimbabwe.  
**État :** <badge>clôture technique validée</badge>

## 1. Décision de clôture

La phase 5 est clôturée après audit des dix profils, consolidation des références légales disponibles, ajout de tests de garde-fous et publication de deux pilotes TVA standard à périmètre limité.

Cette clôture ne signifie pas que les dix régimes fiscaux sont intégralement certifiés. Seuls les deux pays marqués `review_required` disposent d'un calculateur TVA standard actif. Les huit autres profils demeurent `research_required`, sans règles ni modules de calcul actifs. Les taux, seuils et barèmes présentés dans leurs fiches restent des informations documentaires.

## 2. État final des dix juridictions

| Pays | État du profil | Couverture active | Principaux éléments documentés |
|---|---|---|---|
| Afrique du Sud (ZA) | `review_required` | TVA standard 15 % uniquement | Seuil obligatoire 2 300 000 ZAR ; volontaire 120 000 ZAR sous conditions ; taux standard confirmé par SARS et la législation 2018/2026. |
| Angola (AO) | `research_required` | Aucune | IVA 14 % général ; taux spéciaux 7 %, 5 % et régime Cabinda à 1 % selon les catégories légales. |
| Botswana (BW) | `review_required` | TVA standard 14 % depuis le 1er juillet 2026 | Seuil obligatoire P1 000 000 ; inscription volontaire et services à distance à P500 000 selon Schedule 5. |
| Eswatini (SZ) | `research_required` | Aucune | TVA 15 % ; seuil obligatoire E900 000 ; impôt sur les sociétés général 25 % confirmé par la loi de 2023. |
| Lesotho (LS) | `research_required` | Aucune | TVA 15 % en règle générale ; seuil obligatoire M2 000 000 fixé par Legal Notice No. 69 of 2025. |
| Malawi (MW) | `research_required` | Aucune | TVA 17,5 % à compter du 30 décembre 2025 selon l'avis MRA et Act No. 37 of 2025. |
| Mozambique (MZ) | `research_required` | Aucune | IVA 16 % général ; 5 % limité aux services privés définis à l'article 17-A ; Lei n.º 10/2025 relative à l'économie numérique à mettre en œuvre. |
| Namibie (NA) | `research_required` | Aucune | TVA 15 % ; seuil obligatoire N$500 000 ; inscription volontaire possible au-delà de N$200 000 sous conditions. |
| Zambie (ZM) | `research_required` | Aucune | TVA 16 % ; seuil obligatoire K800 000 et seuil de demande volontaire K400 000 selon le VAT Guide ZRA d'août 2025. |
| Zimbabwe (ZW) | `research_required` | Aucune | TVA 15,5 % depuis le 1er janvier 2026 ; seuil obligatoire US$25 000 ou équivalent ZiG sur 12 mois. |

## 3. Pilotes de calcul actifs

### 3.1 Afrique du Sud

La règle `ZA_VAT_STANDARD` applique 15 % à compter du 1er avril 2018. Elle est rattachée à la section 7(1) du Value-Added Tax Act 89 of 1991, telle que modifiée par la section 9 de l'Act 21 of 2018. La section 13 de l'Act 3 of 2026 confirme que l'augmentation annoncée ne prend pas effet. Le profil reste `review_required` : les résultats affichent un avertissement de revue juridique.

Le calcul ne couvre pas les opérations zéro-taux, exonérées, les importations, l'autoliquidation, les déductions de taxe en amont, les règles particulières de valeur ou de fait générateur, ni les régimes sectoriels.

### 3.2 Botswana

La règle standard de 14 % s'applique à compter du 1er juillet 2026 selon le Value Added Tax Act 2026 (Act No. 15 of 2026), section 7(2), et le commencement order S.I. No. 95 of 2026. Le profil reste `review_required` en raison de la publication BURS encore affichée à 12 % et des exclusions non modélisées.

Le calcul ne couvre pas les fournitures zéro-taux, exonérées, les importations spéciales, l'autoliquidation, les services à distance ni les régimes particuliers.

## 4. Questions juridiques reportées — aucune activation automatique

1. **Angola :** délimiter les conditions exactes des taux 7 %, 5 % et 1 % de Cabinda, résoudre les anciennes publications à 2 % et vérifier les mesures OGE 2026, retenues et territorialité.
2. **Malawi :** résoudre les divergences documentaires sur le seuil d'immatriculation TVA, notamment les montants de 10 millions et 25 millions MWK, au moyen d'un texte réglementaire actuel ou d'un avis MRA explicite.
3. **Mozambique :** obtenir le texte intégral de la Lei n.º 10/2025 et confirmer l'adoption et le contenu de sa réglementation d'application ; vérifier également le seuil de régime normal avec une source légale primaire.
4. **Namibie :** confirmer par texte promulgué la baisse de l'impôt sur les sociétés annoncée à 28 % pour 2026/27 avant de modifier le taux documentaire de 30 %.
5. **Lesotho :** conserver le seuil de M2 000 000 du Legal Notice No. 69 of 2025 et du guide VAT 101 de septembre 2026 ; ne pas réutiliser les anciennes pages RSL affichant M850 000.
6. **Eswatini :** le taux CIT de 25 % est confirmé par l'Income Tax (Amendment) Act 2023 et l'avis ERS 2026 ; l'ancienne page ERS à 27,5 % doit être actualisée par l'administration.
7. **Zambie :** revalider le seuil K800 000/K400 000 du VAT Guide 2025 à la lumière de toute loi de finances 2026 ultérieure.
8. **Zimbabwe :** avant un calcul, intégrer les règles de time-of-supply, les catégories de déclaration et les régimes de transition autour du taux de 15,5 %.
9. **Afrique du Sud :** étendre le pilote uniquement après validation des règles de fait générateur, des déductions d'input tax, des opérations zéro-taux/exonérées et des règles d'importation.
10. **Botswana :** vérifier l'actualisation des pages BURS et compléter les règles d'éligibilité avant d'élargir le calculateur.

## 5. Livraisons fusionnées

| PR | Livraison |
|---|---|
| [#212](https://github.com/mounzirgampene-dot/Mizane/pull/212) | Audit initial du lot 5.1 |
| [#213](https://github.com/mounzirgampene-dot/Mizane/pull/213) | Pilote TVA standard Botswana |
| [#215](https://github.com/mounzirgampene-dot/Mizane/pull/215) | Seuils TVA Afrique du Sud |
| [#217](https://github.com/mounzirgampene-dot/Mizane/pull/217) | Seuils Lesotho/Eswatini et taux CIT Eswatini |
| [#218](https://github.com/mounzirgampene-dot/Mizane/pull/218) | Fiabilisation du déploiement GitHub Pages |
| [#221](https://github.com/mounzirgampene-dot/Mizane/pull/221) | Seuils Zambie/Zimbabwe |
| [#223](https://github.com/mounzirgampene-dot/Mizane/pull/223) | Audit Angola/Malawi/Mozambique/Namibie |
| [#224](https://github.com/mounzirgampene-dot/Mizane/pull/224) | Pilote TVA standard Afrique du Sud |

## 6. Validation et publication

- Lint et tests de résilience de la PR #224 : succès.
- Tests fiscaux sur la branche principale après fusion : succès.
- Construction et déploiement GitHub Pages après fusion : succès.
- Commit principal de clôture : `c5634519c912e8ec47d8dc75af36f2e953fad6f4`.
- Aucun changement de données comptables ni migration Supabase dans cette phase.

Aperçu du pilote Afrique du Sud : https://cf5426be.mizane-test-preview.pages.dev  
Production : https://mizane.ma/  
Dépôt : https://github.com/mounzirgampene-dot/Mizane

## 7. Conclusion

L'Afrique australe est désormais représentée dans le référentiel MIZANE avec des faits fiscaux sourcés, des dates d'effet explicites et des garde-fous testés. Deux calculateurs TVA standard limités sont disponibles ; les autres profils restent bloqués jusqu'à obtention de textes et de règles suffisamment complets. Cette séparation entre documentation et calcul exécutable est maintenue comme exigence de sécurité fiscale.
