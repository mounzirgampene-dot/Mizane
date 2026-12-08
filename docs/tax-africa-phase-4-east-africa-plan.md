# MIZANE — Phase 4 : couverture fiscale de l'Afrique de l'Est et de la Corne de l'Afrique

**Date de lancement :** 8 décembre 2026  
**Branche de travail prévue :** `feat/phase4-east-africa`  
**Branche de base :** `main`

## 1. Périmètre géographique

La phase 4 consolide les pays d'Afrique de l'Est et de la Corne, sans répliquer automatiquement les régimes d'un pays à l'autre.

| Pays | Code | Devise | Situation initiale |
|---|---|---|---|
| Kenya | KE | KES | Profil documentaire ; modules verrouillés |
| Rwanda | RW | RWF | Profil documentaire ; modules verrouillés |
| Ouganda | UG | UGX | Profil documentaire ; modules verrouillés |
| Tanzanie | TZ | TZS | Profil documentaire ; modules verrouillés |
| Burundi | BI | BIF | Profil documentaire ; modules verrouillés |
| Djibouti | DJ | DJF | Profil documentaire ; modules verrouillés |
| Éthiopie | ET | ETB | Profil documentaire ; modules verrouillés |
| Érythrée | ER | ERN | Profil documentaire ; modules verrouillés |
| Somalie | SO | SOS | Profil documentaire ; modules verrouillés |

Les Seychelles, Maurice, Comores et autres juridictions de l'océan Indien feront l'objet d'une extension géographique distincte si les sources et la capacité de validation le justifient.

## 2. État documentaire de départ

Le dépôt contient déjà des dossiers de recherche et certains faits fiscaux pour le Kenya, le Rwanda, l'Ouganda, la Tanzanie, le Burundi, Djibouti, l'Éthiopie, l'Érythrée et la Somalie. Les taux présents dans ces documents ne doivent pas être considérés comme des règles exécutables.

Un profil reste en `research_required` tant que la source primaire, les dates d'effet, les seuils, les catégories, les exceptions et les obligations déclaratives ne sont pas rapprochés. Un statut `review_required` peut être utilisé pour un module limité lorsque les tests et les références primaires sont documentés, mais ne signifie pas une certification générale du pays.

## 3. Lots fusionnés pour accélérer

### Lot 4.1 — Audit des profils existants
- Comparer `tax-core.js`, `countries.js`, calculateurs régionaux, interface fiscale et tests.
- Repérer les modules activés sans fondement primaire ou les profils documentaires exposés à tort comme actifs.
- Vérifier les codes devise, les types d'impôts et la cohérence des sélecteurs.

### Lot 4.2 — Sources et changements 2026
- Kenya : VAT Act, Income Tax Act, Finance Act 2026, KRA notices et calendrier.
- Rwanda : VAT Law et Income Tax Law amendées, RRA notices et régimes d'investissement.
- Ouganda : VAT Amendment Act 2026, Income Tax Amendment Act 2026, seuils et PAYE depuis le 1er juillet 2026.
- Tanzanie : VAT Act, Income Tax Act, Finance Act 2026, TRA notices et retenues.
- Burundi : CGI, lois de finances et publications OBR.
- Djibouti : Code général des impôts, lois de finances et DGI.
- Éthiopie : Income Tax Proclamation, VAT Proclamation, amendements et calendrier.
- Érythrée : textes fiscaux accessibles, taux et obligations ; verrou si sources insuffisantes.
- Somalie : textes fédéraux et administrations régionales ; distinguer explicitement les compétences et systèmes fiscaux.

### Lot 4.3 — Modules calculables
Développer d'abord les modules TVA dont les taux, exonérations, seuils et obligations sont documentés. Développer ensuite IS/IR, paie, retenues et calendriers pays par pays. Les taux réduits, exonérations et régimes sectoriels nécessitent une confirmation de catégorie explicite.

### Lot 4.4 — Qualité et publication
- Tests unitaires et frontières par pays, date et type d'impôt.
- Tests de refus des régimes non couverts et de conservation de `reviewRequired`.
- Tests de non-régression du moteur fiscal et du sélecteur pays.
- Lint, tests complets, revue des différences et aperçu de test.
- Fusion groupée seulement si tous les contrôles obligatoires sont verts.

## 4. Règles d'exécution

1. Fusionner les travaux compatibles dans un seul lot de code et un dossier de sources consolidé.
2. Ne jamais inventer un taux, un seuil, une date ou une échéance.
3. Ne pas déclarer un pays certifié parce que son profil existe.
4. Maintenir les profils incomplets sans règles exécutables.
5. Ne pas contourner CI, ne pas neutraliser les tests et ne pas déployer de règles non vérifiées.
6. Ne pas effectuer de migration Supabase ou de modification de données de production dans cette phase fiscale.

## 5. Première livraison attendue

La première livraison de phase 4 doit réunir :
- un audit comparatif des neuf profils ;
- un registre des textes primaires et changements 2026 ;
- une correction des incohérences manifestes de devise, statut et type d'impôt ;
- un premier module TVA uniquement pour les juridictions où les textes et catégories sont suffisamment établis ;
- les tests de blocage pour tous les modules non activés.

**Objectif :** obtenir une couverture régionale homogène, versionnée et testée, tout en gardant la possibilité de faire progresser séparément les pays dont les sources officielles sont plus difficiles à consolider.


## 6. État d'avancement après le lot 4.1 (8 décembre 2026)

Le lot 4.1 est fusionné dans la branche principale par la PR n° 208. Il active une couverture TVA limitée pour :

- Kenya : 16 % standard, 8 % sur les seuls carburants légalement énumérés, et zéro-taux sous confirmation.
- Rwanda : 18 % standard et zéro-taux sous confirmation.
- Ouganda : 18 % standard et zéro-taux sous confirmation.

Les trois profils sont en `review_required` et les calculs portent un avertissement. Les profils Tanzanie, Burundi, Djibouti, Éthiopie, Érythrée et Somalie restent bloqués. La veille éthiopienne intègre les règlements 596/2026 et 597/2026 publiés en décembre 2026.

Les tests complets de la PR 208 ont réussi. Le premier déploiement de la fusion sur GitHub Pages a rencontré un conflit de métadonnées d'artefacts lors de la tentative de reprise ; les règles ne doivent être considérées comme publiées qu'après succès d'un nouveau déploiement principal.

**Lot suivant :** audit consolidé Tanzanie continentale/Zanzibar et Burundi 2026/2027, sans activation automatique tant que les textes et les catégories ne sont pas rapprochés.


## 7. Lot 4.2 — Tanzanie et Burundi (8 décembre 2026)

Le lot 4.2 enrichit les faits documentaires de la Tanzanie et du Burundi, sans ouvrir de calculateur :

- Tanzanie : séparation explicite Mainland/Zanzibar ; faits ZRA de 15 %, 18 % pour catégories particulières, 0 % exportations et seuil publié de 100 millions TZS ; rappel que le 16 % continental dépend d'une désignation officielle et que les retenues 3 %/6 % ne sont pas des taux réduits.
- Burundi : ajout des seuils de l'article 271 de la loi budgétaire 2026/2027 : 25 millions BIF pour l'assujettissement d'office, 5 millions BIF sur option, et 50 millions BIF pour achats/importations ou stock dans les conditions légales.
- Tests : les deux profils restent `research_required`, sans règles actives, sans module de calcul et sans taux par défaut.
- Dossier détaillé : `docs/tax-africa-phase-4-tanzania-burundi-audit.md`.


## 8. Clôture de phase 4 et ouverture de phase 5 (8 décembre 2026)

Le lot final documente Djibouti, l'Éthiopie, l'Érythrée et la Somalie. La phase 4 est clôturée comme couverture documentaire et TVA limitée, non comme certification complète : seuls Kenya, Rwanda et Ouganda disposent des modules TVA limités déjà validés ; Tanzanie, Burundi, Djibouti, Éthiopie, Érythrée et Somalie restent sans règles exécutables.

- Djibouti : CGI officiel 2015, art. 187, modifié par la LF 2015, art. 26 : taux normal 10 %.
- Éthiopie : règlements 596/2026 et 597/2026 ajoutés au registre.
- Érythrée : Sales and Excise Tax Proclamations 64/1994 et 117/2001 ; aucun taux 2026 certifié.
- Somalie : Sales Tax fédérale distincte d'une TVA générale ; Income Tax Law 37/2025 et Regulations 2025 référencées.

Dossier de clôture : `docs/tax-africa-phase-4-final-horn-africa-audit.md`. Plan phase 5 : `docs/tax-africa-phase-5-southern-africa-plan.md`.
