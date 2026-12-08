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
- Ministère des Finances, loi n°42-2025 du 31 décembre 2025 portant loi de finances 2026, texte intégral officiel : https://www.finances.gouv.cg/sites/default/files/documents/LOI%20DE%20FINANCES_2026.pdf
- DGID, instruction officielle n°0507/MFBPP/DGID/DRC d’application des dispositions IS/IRPP de la LF 2026 : https://www.finances.gouv.cg/sites/default/files/documents/Instruction%20d%27application%20de%20la%20Loi%20de%20finances%202026.pdf
- Le texte officiel permet désormais d'établir des constats précis, sans encore justifier l'activation d'un calculateur complet :
  - TVA : 18 % sur la base HT, plus des centimes additionnels égaux à 5 % du montant de TVA, soit un taux facturé de 18,9 % pour le régime réel (instructions de facturation, p. 217).
  - IS : taux général 28 % ; taux particuliers 25 % (microfinance et enseignement privé en société), 28 % (mines/carrières et exploitation immobilière), 33 % (personnes morales étrangères visées aux articles 126 ter et suivants), selon l’instruction officielle DGID n°0507/MFBPP/DGID/DRC, pages 69–70.
  - Minimum de perception IS : 1 % des produits d'exploitation, financiers et hors activité ordinaire, hors produits déjà soumis à retenue libératoire ; déclaration au plus tard le 15 mars et quatre acomptes annuels, CGI art. 86 C.
  - Retenue IS sur prestations de services et redevances versées à des non-résidents : 20 %, sous réserve des conventions fiscales, CGI art. 86 D.
  - IR sur revenus fonciers : 9 % sur loyers et 10 % sur plus-values ; retenue par certains locataires, CGI art. 113 et 113 A.
- La loi 2026 contient aussi des modifications de TVA, notamment des annexes de produits exonérés et à taux réduit (annexes 3 et 5), ainsi que des régimes spéciaux et des centimes additionnels. Leur liste et leur articulation doivent être entièrement extraites avant d'activer la TVA.
- Décision sur cette branche d’intégration : conserver `research_required` et aucun module calculable tant que les annexes TVA, les règles de déduction, les assiettes et les dates d’effet n’ont pas été transposées et testées. La branche `main` contient désormais, via PR #195, un calculateur IS spécialisé en `review_required`, avec IS seul activé ; la synchronisation de cette évolution dans la branche d’intégration reste à résoudre. Les faits ci-dessus ne certifient pas la couverture fiscale globale.
### 2.5 République centrafricaine — CF
- Ministère des Finances et du Budget, page officielle des lois de finances : https://www.finances.gouv.cf/finances/les-lois-de-finances-ldf
- La loi des finances 2026 est publiée dans le portail officiel depuis le 29 décembre 2025 (fichier annoncé à 130,85 Mo). Le document est bien référencé, mais son extraction et son contrôle article par article n'ont pas encore abouti dans cette revue.
- Le CGI RCA 2017 mis à jour en 2023 reste une source de contexte, non suffisante pour certifier les taux et obligations 2026.
- La DGID est l'autorité compétente pour la liquidation et le recouvrement selon les dispositions du CGI et du Livre des procédures fiscales.
- Décision : conserver `research_required`, sans taux ni calculateur actif, jusqu'à obtention d'une version exploitable du CGI consolidé et de la LF 2026, puis comparaison article par article.
### 2.6 Guinée équatoriale — GQ
- Ministère des Finances, Ley Tributaria n°1/2024 : https://mhdm.gob.gq/es/docs/leyes/ley-tributaria-de-ge-2024
- Présidence du Gouvernement, Ley n°9/2025 du 9 décembre portant budgets généraux de l'État pour l'exercice 2026 (LPGE 2026) : https://minhacienda-gob.com/wp-content/uploads/2026/01/Libro_LPGE-2026.pdf
- La LPGE 2026, titre II, chapitre I, prévoit une exonération ou une réduction de l'IVA à l'importation pour une liste limitative de produits de première nécessité : par exemple 0 % pour poisson, riz, farines, levure, aliments pour animaux et sardines en conserve ; 5 % pour d'autres produits énumérés. Cette mesure porte sur les importations visées et ne doit pas être étendue automatiquement aux ventes intérieures (LPGE 2026, tableau des produits essentiels).
- L'article 14 de la LPGE 2026 actualise le Patente Tributario Único annuel du régime spécial des activités mineures, en renvoyant à l'article 94 de la Ley Tributaria n°1/2024 et à l'Ordre n°1/2025.
- Les taux généraux de l'IVA et de l'impôt sur les sociétés doivent rester rattachés à la loi tributaria, tandis que les exonérations d'importation et la patente sont des règles budgétaires ciblées.
- Décision : TVA générale seule activée actuellement ; les règles d'importation 0 % / 5 % et la patente annuelle doivent être ajoutées comme régimes spécifiques après extraction complète des catégories, codes tarifaires, dates d'application et justificatifs.
### 2.7 République démocratique du Congo — CD
- Ministère du Budget, loi de finances n°25/060 du 29 décembre 2025 pour l'exercice 2026, volume 1 recettes : https://www.budget.gouv.cd/wp-content/uploads/budget2026/lf_2026_recettes.pdf
- Ministère du Budget, loi de finances rectificative n°26/032 du 7 août 2026 : https://budget.gouv.cd/budget-2026/
- DGI, taux normal TVA de 16 % : https://dgi.gouv.cd/teledeclaration/
- DGI, groupes de taxation et prise en charge opérationnelle (document du 19 mai 2026) : https://dgi.gouv.cd/wp-content/uploads/2026/05/Doc-19-mai-26.pdf
- La documentation DGI du 19 mai 2026 décrit les groupes d'e-facturation : exonéré/hors champ, taxable 16 %, taxable 5 %, 1 %, et régimes dérogatoires. La loi rectificative n°26/032 du 7 août 2026 doit être rapprochée de cette nomenclature avant toute transmission e-DEF.
- Le profil moteur contient les règles conditionnelles 16 %, 5 %, 1 %, 8 % et 0 %. Le taux de 8 % ne doit jamais être choisi sur la seule base d'un taux informatif : la position tarifaire et la catégorie exacte prévue par l'article 13 de la LFR 2026 doivent être confirmées et le groupe de facturation DGI correspondant identifié.
- IS/IBP et IRPP restent informatifs, sans calculateur actif ; le moteur doit également distinguer les règles générales, régimes sectoriels et obligations de facture normalisée.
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


## 6. Audit approfondi — décisions de modélisation

### 6.1 Gabon : taux TVA 3 % strictement ciblé
La loi n°002/2026 du 17 juillet 2026 modifie l'article 221 du CGI. Le taux réduit de 3 % est réservé au fer à béton fabriqué au Gabon. La règle moteur `GA_VAT_3_IRON` est donc conditionnelle, à effet du 17 juillet 2026, et ne s'applique ni au fer importé ni à un autre produit. Le test de frontière vérifie le rejet au 16 juillet et l'acceptation à partir du 17 juillet lorsque l'éligibilité est confirmée.

### 6.2 Congo : le texte 2026 est exploitable, mais les annexes TVA restent bloquantes
La loi n°42-2025 du 31 décembre 2025 donne les constats suivants :
- TVA : 18 % sur la base HT, plus 5 % du montant de TVA au titre des centimes additionnels ; taux facturé observé de 18,9 % pour le régime réel.
- IS : 28 % au taux général ; 25 %, 30 % et 35 % pour les catégories particulières prévues à l'article 86 A.
- Minimum de perception IS : 1 % de la base de produits définie à l'article 86 C.
- Retenue IS sur prestations et redevances versées à des non-résidents : 20 %, sous réserve des conventions, article 86 D.
- IR revenus fonciers : 9 % sur les loyers et 10 % sur les plus-values, articles 113 et 113 A.
- Les annexes 3 et 5 listent respectivement des biens exonérés et des biens à taux réduit ; elles doivent être intégralement transcrites avant toute activation du module TVA.
Le profil Congo reste `research_required` tant que les annexes, les seuils d'assujettissement, les règles de déduction et les périodes d'effet n'ont pas été testés.

### 6.3 RDC : distinguer règle légale et nomenclature opérationnelle e-DEF
La loi de finances rectificative n°26/032 du 7 août 2026 et les publications de la DGI doivent être lues ensemble. Le moteur ne doit jamais inférer une catégorie e-DEF à partir du seul taux. Les taux conditionnels restent soumis à la confirmation de l'éligibilité, à la position tarifaire et au groupe opérationnel reconnu par la DGI.

### 6.4 Guinée équatoriale : mesures importation 2026 non généralisables
La LPGE 2026 est la Ley n°9/2025 du 9 décembre 2025. Ses mesures d'IVA à 0 % ou 5 % visent des produits importés limitativement énumérés. Elles ne créent pas un taux général applicable aux ventes intérieures. L'article 14 actualise séparément le Patente Tributario Único du régime spécial des activités mineures.

### 6.5 Centrafrique : disponibilité de la loi 2026 confirmée, extraction à faire
Le portail officiel du Ministère des Finances référence la Loi des finances 2026 publiée le 29 décembre 2025. Le document volumineux doit être extrait et contrôlé ; le profil reste désactivé en attendant le CGI consolidé et les mesures fiscales de la loi.

## 7. Tests et statut
Le test central couvre les taux standards déjà actifs, les taux réduits conditionnels et le nouveau taux gabonais de 3 % avec sa date d'effet. La suite générale doit être exécutée sur le commit de cette branche avant fusion. Aucune certification juridique complète n'est attribuée à un pays sur la base de ce seul audit.
