# MIZANE — Phase 4, lot 1 : audit et première activation TVA

**Date :** 8 décembre 2026  
**Branche :** `feat/phase4-east-africa-audit`  
**Périmètre de ce lot :** Kenya (KE), Rwanda (RW), Ouganda (UG), avec contrôle de veille pour la Tanzanie, le Burundi, Djibouti, l'Éthiopie, l'Érythrée et la Somalie.

## 1. Décision technique

Le premier lot active uniquement les règles TVA de base pour le Kenya, le Rwanda et l'Ouganda, en statut `review_required`. Les taux réduits, zéro-taux ou catégories spéciales exigent une confirmation explicite d'éligibilité. Les règles n'effectuent aucune classification automatique des produits, prestations ou clients.

Les autres juridictions demeurent verrouillées jusqu'à la consolidation des textes applicables.

## 2. Kenya (KE)

La version consolidée du Value Added Tax Act, Cap. 476, consultée au 1er juillet 2026, confirme :
- 16 % comme taux général, article 5(2)(b) ;
- 8 % pour les carburants expressément énumérés à l'article 5(2A), notamment essence premium, kérosène d'éclairage et gasoil automobile ;
- 0 % pour les seules fournitures de la Second Schedule, selon l'article 7.

Les règles MIZANE sont datées du 1er janvier 2026 pour le taux standard et le zéro-taux, et du 14 avril 2026 pour la règle carburants 8 %, rattachée à Legal Notice 69 of 2026. La règle 8 % et le zéro-taux exigent une confirmation d'éligibilité. Le taux standard ne couvre pas automatiquement les fournitures exonérées. Les taux d'accise, la retenue TVA, les remboursements, les obligations iTax et les échéances ne sont pas inclus.

**Sources :**
- Kenya Law — Value Added Tax Act, Cap. 476, version au 1er juillet 2026 : https://kenyalaw.org/akn/ke/act/2013/35/eng@2026-07-01
- KRA — Value Added Tax : https://www.kra.go.ke/individual/filing-paying/types-of-taxes/value-added-tax

**Point de vigilance :** la page d'information KRA encore indexée décrit surtout les taux 16 % et 0 % et rappelle l'abrogation historique du taux 8 % en 2023. Le texte consolidé de 2026 et l'article 5(2A) prévalent pour les carburants nouvellement énumérés. La liste légale doit être vérifiée à chaque mise à jour.

## 3. Rwanda (RW)

La RRA confirme :
- 18 % pour les fournitures taxables ordinaires ;
- 0 % pour les opérations spécifiquement zéro-taux ;
- une distinction juridique entre zéro-taux et exonération.

MIZANE expose uniquement le taux standard et une règle générique zéro-taux soumise à confirmation. Aucun taux préférentiel IS, régime d'investissement, seuil d'enregistrement ou calendrier déclaratif n'est automatisé.

**Sources :**
- RRA — VAT brochure 2025 : https://www.rra.gov.rw/fileadmin/user_upload/VAT__EN_2025.pdf
- RRA — Tax Handbook 2025, section VAT : https://www.rra.gov.rw/fileadmin/Folder_for_2025/RRA_Tax_Handbook_2025_Final.pdf
- Law No. 049/2023 on VAT et loi modificative de mai 2025 publiées par la RRA.

## 4. Ouganda (UG)

La URA confirme 18 % pour les fournitures standard-rated. Le VAT (Amendment) Act No. 14 of 2026, publié au Gazette Supplement du 5 juin 2026 et entré en vigueur le 1er juillet 2026 :
- relève le seuil d'immatriculation de 150 à 300 millions UGX ;
- modifie le traitement de la retenue TVA pour certains paiements accompagnés d'une facture électronique ;
- modifie des annexes d'exonérations et de fournitures zéro-taux.

MIZANE n'automatise pas ces seuils, retenues ni listes. Il expose uniquement 18 % et une règle générique zéro-taux soumise à confirmation.

**Sources :**
- URA — VAT : https://ura.go.ug/en/value-added-tax-vat/
- Uganda Gazette, VAT (Amendment) Act No. 14 of 2026 : https://ulii.org/sw/akn/ug/act/2026/14/eng@2026-06-05

## 5. Juridictions conservées en verrou

| Pays | Code | Motif |
|---|---|---|
| Tanzanie continentale / Zanzibar | TZ | Régimes distincts ; 16 % conditionnel soumis à désignation de la Commissioner General ; obligations de Zanzibar séparées |
| Burundi | BI | Loi budgétaire 2026/2027 modifie déductions, remboursements et obligations ; matrice complète non rapprochée |
| Djibouti | DJ | Divergence entre 7 % historique et 10 % rapporté ; texte modificatif consolidé à authentifier |
| Éthiopie | ET | Réglementation TVA n° 596/2026 du 3 décembre 2026 et réglementation n° 597/2026 sur l'impôt sur le revenu publiées récemment ; analyse des modifications et de leur effet requise avant activation |
| Érythrée | ER | Textes consolidés et taux 2026 non accessibles dans les sources vérifiées |
| Somalie | SO | Régime fédéral de Sales Tax distinct d'une TVA ; taux et compétences régionales doivent être modélisés séparément |

### Éthiopie — veille législative immédiate

Le ministère éthiopien de la Justice a publié la réglementation 596/2026 modifiant la réglementation TVA fédérale 570/2025, ainsi que la réglementation 597/2026 modifiant la réglementation de l'impôt sur le revenu. La modification TVA introduit notamment des règles sur les paiements en espèces au-delà de la limite autorisée, la déduction de taxe en amont, des biens exonérés et la numérotation des articles. Les profils ET restent donc bloqués jusqu'à l'analyse de ces textes.

Sources :
- Ministry of Justice — Regulation 596/2026 : https://justice.gov.et/en/law/596-2026-council-of-ministers-regulation-to-amend-the-federal-value-added-tax-regulation/
- Ministry of Justice — ressources fiscales : https://justice.gov.et/en/sector/finance-tax/

## 6. Tests ajoutés

1. Calcul standard 16 % Kenya, 18 % Rwanda et 18 % Ouganda.
2. Refus des règles zéro-taux sans confirmation ; calcul après confirmation.
3. Kenya : refus du taux carburant 8 % sans confirmation, calcul après confirmation et contrôle de date d'effet.
4. Conservation du drapeau `reviewRequired` pour chaque calcul.
5. Absence de règles exécutables pour la Tanzanie dans ce lot.
6. Profils documentaires des autres juridictions conservés sans activation.

## 7. Hors périmètre

Pas de calculateurs IS/IR, PAYE, retenues, accises, déclarations, paiements, EFRIS/iTax, remboursements, seuils ou calendriers dans ce lot. Aucune déclaration officielle n'est produite.

**Conclusion :** trois premiers profils de l'Est africain disposent d'une TVA de base limitée et avertie ; six juridictions restent bloquées ou en veille, avec une priorité documentaire sur les réformes récentes de 2026.
