# MIZANE — Phase 2 Afrique centrale : audit de couverture et sources

**Date de revue :** 8 décembre 2026  
**Branche :** `feat/africa-central-tax-phase-2`  
**Objet :** consolider les preuves documentaires, l'état des calculateurs et les limites d'activation des sept juridictions.

> Ce document est un inventaire technique et documentaire. La présence d'un taux dans une fiche informative ne constitue pas une certification juridique. Seuls les modules présents dans `calculationModules` sont proposés au moteur de calcul. Les règles à éligibilité conditionnelle exigent une confirmation explicite.

## 1. Matrice de couverture actuelle

| Code | Juridiction | Modules réellement activés | État de couverture | Source primaire / institutionnelle |
|---|---|---|---|---|
| CM | Cameroun | TVA | Partiel ; IS et IR affichés à titre informatif, sans calculateur | CGI DGI 2026 ; arrêté MINFI n°000001 du 5 janvier 2026 sur les retenues |
| GA | Gabon | TVA | Partiel ; taux normal 18 %, taux réduits conditionnels 10 %, 5 %, 3 % et 0 % ; IS informatif | Journal officiel, LF 2026 et LFR n°002/2026 du 17 juillet 2026 |
| TD | Tchad | TVA, IS, IR, retenues | Profil réutilisé de phase 1 ; contrôler les changements LF 2026 et conserver une seule implémentation | CGI DGI Tchad 2026 ; loi de finances 2026 |
| CG | République du Congo | IS spécialisé (profil en revue) | Taux IS 28 %, taux particuliers 25 % et 33 %, minimum de perception 1 % documentés par l’instruction DGID 2026 ; autres impôts non activés | Loi n°42-2025 du 31 décembre 2025 ; instruction DGID n°0507/MFBPP/DGID/DRC |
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
- L'article 221 nouveau fixe les taux de TVA à 18 %, 10 %, 5 %, 3 % et 0 %. Le taux de 3 % vise exclusivement le fer à béton fabriqué au Gabon.
- MIZANE ajoute `GA_VAT_3_IRON`, soumis à confirmation d'éligibilité et applicable à compter du 17 juillet 2026. Le fer à béton importé ou toute autre catégorie ne peut pas utiliser cette règle.
- Les modules IS, IR/paie, retenues et minimums restent non activés ; les faits informatifs ne valent pas calculateur.

### 2.3 Tchad — TD
- DGI Tchad, Code général des impôts, édition officielle 2026 intégrant la loi de finances 2026 : https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf
- Loi n°008/AN/SENAT/2025 portant loi de finances pour 2026 : https://ecofinances.gouv.td/wp-content/uploads/2026/06/Loi-n008-AN-SENAT-2025-Portant-loi-de-Finances-2026-LF-2026.pdf
- Le profil existant contient déjà TVA, IS, IR et retenues. Ne pas créer un second profil TD. Les barèmes et retenues doivent être rapprochés de l'édition officielle 2026, article par article, avant certification.

### 2.4 République du Congo — CG
- Ministère des Finances, annonce officielle de la campagne de vulgarisation de la loi n°42-2025 du 31 décembre 2025 portant loi de finances 2026 : https://finances.gouv.cg/fr/articles/lancement-de-la-campagne-de-vulgarisation-des-nouvelles-dispositions-fiscales-de-la-loi-de
- Portail documentaire : https://www.finances.gouv.cg/fr/documentation
- La loi n°42-2025 du 31 décembre 2025 et l’instruction officielle DGID n°0507/MFBPP/DGID/DRC relative à l’IS et l’IRPP permettent de vérifier les articles 86 A à 86 D du CGI tome 1. Le taux général IS est de 28 % ; les taux particuliers documentés sont de 25 % pour les sociétés de microfinance et d’enseignement privé organisées en société, 28 % pour les mines/carrières et l’exploitation immobilière, et 33 % pour les personnes morales étrangères visées. L’article 86 C institue un minimum de perception de 1 % sur les produits d’exploitation, financiers et hors activité ordinaire, hors produits soumis à retenue libératoire, avec déclaration provisoire au 15 mars et acomptes au 15 mars, 15 juin, 15 septembre et 15 décembre. Le profil passe en `review_required` avec un calculateur IS spécialisé ; la couverture globale demeure partielle et la TVA, l’IRPP, l’ITS et les retenues restent désactivés. Source officielle : https://finances.gouv.cg/sites/default/files/documents/Instruction%20d%27application%20de%20la%20Loi%20de%20finances%202026.pdf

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
7. la présence de la source officielle CGI 2026 pour le Tchad ;
8. le profil Congo en revue juridique avec IS spécialisé, taux différenciés, minimum de perception et échéances légales, sans activer les autres impôts.

## 4. Travaux groupés restant nécessaires avant clôture

- Extraire les articles exacts des CGI 2026 pour CM, GA, TD, GQ et CD et les comparer aux règles moteur.
- Obtenir et contrôler la version consolidée 2026 pour CG et CF.
- Ajouter les calculateurs IS, IR/paie, retenues et minimums uniquement après validation des assiettes, barèmes, exceptions et périodes d'effet.
- Contrôler les dates de déclaration et de paiement dans les textes et calendriers officiels.
- Exécuter lint et la suite de tests complète sur le même commit.
- Publier un aperçu de test correspondant exactement au commit validé.

## 5. Décision de qualité

La couverture logicielle de la phase 2 est en cours et non achevée. Le profil CF demeure désactivé ; le Congo dispose uniquement d’un module IS partiel en revue juridique. Les profils partiels ne doivent pas être présentés comme une solution fiscale complète. Aucun pays ne reçoit le statut « juridiquement certifié » sur la seule base de ce document.
