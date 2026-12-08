# MIZANE — Phase 2 Afrique centrale : audit de couverture et sources

**Date de revue :** 8 décembre 2026  
**Branche :** `feat/africa-central-tax-phase-2`  
**Objet :** consolider les preuves documentaires, l'état des calculateurs et les limites d'activation des sept juridictions.

> Ce document est un inventaire technique et documentaire. La présence d'un taux dans une fiche informative ne constitue pas une certification juridique. Seuls les modules présents dans `calculationModules` sont proposés au moteur de calcul. Les règles à éligibilité conditionnelle exigent une confirmation explicite.

## 1. Matrice de couverture actuelle

| Code | Juridiction | Modules réellement activés | État de couverture | Source primaire / institutionnelle |
|---|---|---|---|---|
| CM | Cameroun | TVA | Partiel ; IS et IR affichés à titre informatif, sans calculateur | CGI DGI 2026 ; arrêté MINFI n°000001 du 5 janvier 2026 sur les retenues |
| GA | Gabon | TVA | Partiel ; IS informatif, minimums et autres modules non calculés | Journal officiel, loi de finances 2026 ; DGI Gabon |
| TD | Tchad | TVA, IS, IR, retenues | Profil réutilisé de phase 1 ; contrôler les changements LF 2026 et conserver une seule implémentation | CGI DGI Tchad 2026 ; loi de finances 2026 |
| CG | République du Congo | Aucun | Recherche requise ; aucune règle ni calculateur activé | Ministère des Finances ; loi n°42-2025 du 31 décembre 2025 portant LF 2026 |
| CF | République centrafricaine | Aucun | Recherche requise ; code consolidé 2026 non obtenu dans une source primaire téléchargeable vérifiable | Ministère des Finances ; portail documentaire DGID |
| GQ | Guinée équatoriale | TVA | Partiel ; IS et minimum fiscal informatifs, sans calculateur | Ley Tributaria n°1/2024 ; LPGE 2026 ; publications gouvernementales |
| CD | République démocratique du Congo | TVA | Partiel ; taux réduits conditionnels ; IS et IRPP informatifs, sans calculateur | DGI RDC ; loi de finances rectificative 2026 |

## 2. Sources officielles et constats vérifiables

### 2.1 Cameroun — CM
- DGI, Code général des impôts mis à jour au 1er janvier 2026 : https://www.impots.cm/index.php/fr/publication/code-general-des-impots-mis-jour-au-1er-janvier-2026
- DGI, documents et textes officiels : https://www.impots.cm/fr/documents/
- Arrêté MINFI n°000001/MINFI/DGI du 5 janvier 2026 relatif aux sociétés et organismes chargés d'opérer certaines retenues : https://www.impots.cm/sites/default/files/documents/arr%C3%AAt%C3%A9%20RTS%202026%20VF.pdf
- Le moteur expose actuellement le seul module TVA. Les faits IS visibles dans la fiche ne doivent pas être interprétés comme un calculateur IS disponible.

### 2.2 Gabon — GA
- Journal officiel, loi n°041/2025 du 30 décembre 2025 portant loi de finances 2026 : https://journal-officiel.ga/22265-041-2025-/
- Journal officiel, loi n°002/2026 du 17 juillet 2026 portant loi de finances rectificative 2026 : https://journal-officiel.ga/22595-002-2026/
- La loi rectificative modifie l'article 221 du CGI : taux normal 18 %, taux réduits de 10 %, 5 % et 3 %, et taux zéro pour les opérations énumérées.
- Le taux de 3 % concerne expressément le fer à béton fabriqué au Gabon. Il est ajouté au moteur comme règle conditionnelle à compter du 17 juillet 2026 ; l'éligibilité doit être confirmée. Le taux n'est pas applicable au fer à béton importé.
- La loi rectificative précise également les conditions de déduction, notamment le délai de régularisation des déductions antérieures omises et les exigences de facturation électronique normalisée.
- Le moteur continue d'exposer uniquement le module TVA. Les modules IS, IR/paie, retenues et minimums restent informatifs ou non activés jusqu'à extraction et test des articles consolidés.

### 2.3 Tchad — TD
- DGI Tchad, Code général des impôts, édition officielle 2026 intégrant la loi de finances 2026 : https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf
- Loi n°008/AN/SENAT/2025 portant loi de finances pour 2026 : https://ecofinances.gouv.td/wp-content/uploads/2026/06/Loi-n008-AN-SENAT-2025-Portant-loi-de-Finances-2026-LF-2026.pdf
- Le profil existant contient déjà TVA, IS, IR et retenues. Ne pas créer un second profil TD. Les barèmes et retenues doivent être rapprochés de l'édition officielle 2026, article par article, avant certification.

### 2.4 République du Congo — CG
- Ministère des Finances, annonce officielle de la campagne de vulgarisation de la loi n°42-2025 du 31 décembre 2025 portant loi de finances 2026 : https://finances.gouv.cg/fr/articles/lancement-de-la-campagne-de-vulgarisation-des-nouvelles-dispositions-fiscales-de-la-loi-de
- Portail documentaire : https://www.finances.gouv.cg/fr/documentation
- Les textes officiels confirment l'existence de nouvelles dispositions fiscales 2026, mais la consolidation article par article du CGI n'est pas encore intégrée. Le profil reste `research_required`, sans taux ni calculateur activé.

### 2.5 République centrafricaine — CF
- Ministère des Finances, portail documentaire : https://finances.gouv.cf/documentations
- Le code consolidé repéré dans les ressources institutionnelles est une édition mise à jour en 2023 : https://www.finances.gouv.cf/sites/default/files/2023-05/CGI%20RCA%202017%20mise%20%C3%A0%20jour%202023.pdf
- Le portail documentaire présente une édition 2026, mais le fichier n'a pas pu être obtenu et contrôlé dans cette revue. Aucun taux 2026 n'est donc activé. Le profil reste `research_required`.

### 2.6 Guinée équatoriale — GQ
- Ministère des Finances, loi fiscale 2024 : https://mhdm.gob.gq/es/docs/leyes/ley-tributaria-de-ge-2024
- Gouvernement, présentation officielle de la nouvelle loi générale tributaria : https://www.guineaecuatorialpress.com/index.php/noticias/presentacion_oficial_de_la_nueva_ley_general_tributaria_de_guinea_ecuatorial
- Ministère des Finances, loi de budget 2026 : https://minhacienda-gob.com/wp-content/uploads/2026/01/Libro_LPGE-2026.pdf
- Le profil expose uniquement la TVA. Les faits IS et minimum fiscal restent informatifs. Les dispositions budgétaires 2026 visant des produits importés ne doivent pas être étendues aux ventes intérieures.

### 2.7 République démocratique du Congo — CD
- DGI, présentation de la TVA et taux normal : https://dgi.gouv.cd/teledeclaration/
- DGI, communiqué FACNO-TVA 2026 : https://dgi.gouv.cd/wp-content/uploads/2026/02/FACNO-TVA.pdf
- Ministère du Budget, budget 2026 et loi de finances rectificative : https://budget.gouv.cd/budget-2026/
- L'interface DGI confirme le taux normal de 16 %. Les taux réduits de 1 %, 5 % et 8 % dépendent de catégories et positions tarifaires précises. Leur éligibilité doit être prouvée avant calcul et avant toute transmission e-DEF.
- IS/IBP et IRPP restent informatifs dans le profil actuel, sans calculateur activé.

## 3. Contrôles logiciels ajoutés

La suite `tests/central-africa-tax-coverage.test.js` vérifie désormais :
1. la présence des sept pays dans le sélecteur et la devise attendue ;
2. la correspondance entre les modules annoncés et les modules réellement exposés ;
3. le blocage des modules IS, IR et retenues non activés pour CM, GA, GQ et CD ;
4. le blocage intégral des profils CG et CF ;
5. le calcul de fumée des taux TVA standard déjà présents dans le moteur ;
6. le refus des taux réduits lorsque l'éligibilité n'est pas confirmée ;
7. la présence de la source officielle CGI 2026 pour le Tchad.

## 4. Travaux groupés restant nécessaires avant clôture

- Extraire les articles exacts des CGI 2026 pour CM, GA, TD, GQ et CD et les comparer aux règles moteur.
- Obtenir et contrôler la version consolidée 2026 pour CG et CF.
- Ajouter les calculateurs IS, IR/paie, retenues et minimums uniquement après validation des assiettes, barèmes, exceptions et périodes d'effet.
- Contrôler les dates de déclaration et de paiement dans les textes et calendriers officiels.
- Exécuter lint et la suite de tests complète sur le même commit.
- Publier un aperçu de test correspondant exactement au commit validé.

## 5. Décision de qualité

La couverture logicielle de la phase 2 est en cours et non achevée. Les profils CG et CF demeurent désactivés. Les profils partiels ne doivent pas être présentés comme une solution fiscale complète. Aucun pays ne reçoit le statut « juridiquement certifié » sur la seule base de ce document.
