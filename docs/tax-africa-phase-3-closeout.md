# MIZANE — Clôture opérationnelle de la phase 3 : Afrique du Nord

**Date de clôture technique :** 8 décembre 2026  
**Périmètre :** Maroc (MA), Algérie (DZ), Tunisie (TN), Libye (LY), Égypte (EG)  
**Branche de référence :** `main` après fusion des PR 205 et 206, puis du lot de complétion TVA TN/EG.

## 1. Décision de clôture

La phase 3 est clôturée comme **phase de fondation et d'activation limitée**, afin d'ouvrir la phase 4. Cette clôture ne constitue pas une certification juridique intégrale des cinq pays et ne signifie pas que tous les impôts sont calculables. Les modules non couverts restent bloqués et les modules partiels affichent un statut de revue.

## 2. Matrice de couverture

| Pays | État MIZANE | Modules accessibles | Limites |
|---|---|---|---|
| Maroc | `active` — profil historique à auditer | TVA, IS, IR, retenues, calendrier et rapprochement selon les fonctions existantes | Audit de concordance complet profil/moteurs/interface/tests encore requis ; vérifier les seuils, exceptions et dates |
| Algérie | `review_required` | TVA 19 % ; TVA 9 % après confirmation explicite d'éligibilité | IBS, IRG, retenues, exonérations, déductions, prorata et G50 non activés |
| Tunisie | `review_required` | TVA 19 % ; taux 13 % et 7 % uniquement après confirmation explicite d'éligibilité | Pas d'IS/IRPP, de contribution sectorielle, retenues, paie ou calendrier calculables |
| Égypte | `review_required` | TVA 14 % ; 5 % sur équipements éligibles et dispositifs médicaux éligibles à compter du 29 juillet 2026, après confirmation | Pas d'IS, IR, retenues, taxe de tableau, procédures ou déclarations calculables |
| Libye | `research_required` | Aucun calculateur | Maintien du verrou jusqu'à consolidation officielle des lois, amendements et règles indirectes |

## 3. Garde-fous techniques

1. Les profils DZ, TN et EG n'exposent que le module TVA en statut de revue.
2. Les taux réduits nécessitent `eligibilityConfirmed: true` ; aucune qualification automatique de biens, services ou secteurs n'est effectuée.
3. Les résultats des modules en revue portent `reviewRequired: true`.
4. Les règles sont datées ; le taux égyptien de 5 % sur les dispositifs médicaux n'est disponible qu'à partir du 29 juillet 2026.
5. Les profils de Libye restent sans règles exécutables ni modules activés.
6. Aucun dépôt, télépaiement, déclaration fiscale officielle ou échange avec une administration n'est réalisé.

## 4. Sources de référence

- Algérie : DGI, TVA — https://www.mfdgi.gov.dz/fr/professionnels/services-pro/regime-reel/la-taxe-sur-la-valeur-ajoutee ; DGI, IBS — https://www.mfdgi.gov.dz/fr/professionnels/services-pro/regime-reel/ibs ; loi de finances 2026, loi n° 25-17.
- Tunisie : Ministère des Finances, aperçu général — https://www.finances.gov.tn/fr/apercu-general-sur-la-fiscalite ; JORT, loi n° 2025-17 du 12 décembre 2025 — https://jort.tn/view/journal-officiel/fr/2025/148/loi-2025-17/ ; application de la LF 2026 à compter du 1er janvier 2026, sous les exceptions de l'article 110.
- Égypte : Ministère des Finances, loi n° 149/2026 modifiant la loi TVA n° 67/2016 — https://mof.gov.eg/ar/legislation/legislation-33 ; ETA, textes TVA — https://www.eta.gov.eg/ar/content/qwanyn-aldrybt-ly-alqymt-almdaft.
- Libye : portail de la Libyan Tax Authority — https://tax.gov.ly/ ; aucune version consolidée suffisamment vérifiée pour activer un calculateur.

Les sources secondaires et synthèses de cabinets servent à détecter les évolutions et à orienter les contrôles ; elles ne remplacent pas le texte publié au journal officiel ni les instructions de l'administration.

## 5. Travaux restant ouverts après clôture

1. Maroc : audit exhaustif des calculateurs IS/IR/retentions, calendrier et correspondance de l'interface avec les règles exécutables.
2. Algérie : consolidation du CTCA 2026, des exonérations, déductions, prorata, calendrier G50 et modules IBS/IRG.
3. Tunisie : registre article par article des taux TVA 13/7, calcul IS/IRPP, contribution sectorielle de l'article 20, retenues et calendrier.
4. Égypte : consolidation de toutes les lois 148 à 155/2026 et des règlements d'application avant IS/IR, retenues et déclarations.
5. Libye : textes consolidés et amendements de la loi 7/2010, taxe du Jihad, fiscalité indirecte et procédures déclaratives.

**Critère de sortie :** les cinq juridictions sont présentes et leur niveau d'activation est explicite ; aucun profil non validé ne peut produire un calcul non averti. Les travaux juridiques détaillés continuent en lots dédiés sans bloquer le lancement de la phase 4.
