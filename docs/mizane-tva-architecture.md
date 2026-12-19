# MIZANE TVA — architecture et périmètre de réalisation

## Décisions fonctionnelles validées

1. **Double mode** : le module lit les données des ventes et achats MIZANE et accepte également des imports autonomes.
2. **Déclaration contrôlée** : calcul et préparation automatiques, puis validation humaine obligatoire. Aucun dépôt ni paiement n'est déclenché automatiquement.
3. **Couverture** : toutes les juridictions présentes dans le référentiel MIZANE sont prises en compte, sans activer les calculs d'un pays dont le référentiel est bloqué ou incomplet.

## Architecture fonctionnelle

- Tableau de bord : période mensuelle, trimestrielle et annuelle, TVA collectée, TVA déductible, solde net, crédit, retenues, déclarations et échéances.
- Opérations : ventes, avoirs, achats, importations, encaissements et paiements partiels, avec dates et devises conservées.
- Retenues : registre distinct des retenues de TVA et des retenues d'autres impôts ; elles ne sont jamais soustraites automatiquement de la TVA nette.
- Déclarations : brouillon, contrôle, validation, export et suivi du dépôt manuel.
- Import : modèle Excel/CSV, prévisualisation, correspondance des colonnes, validation des taux et détection de doublons.
- Documents : rattachement au coffre fiscal privé existant.
- Audit : auteur, horodatage, version du référentiel et historique des changements.

## Principes fiscaux non négociables

- Chaque calcul utilise la règle applicable à la date de l'opération.
- Les montants sont toujours agrégés par devise ; aucune conversion implicite n'est faite.
- Une ligne à 0 % doit être qualifiée : exonération avec droit à déduction, exonération sans droit à déduction, taux zéro ou hors champ selon le droit local.
- Un taux réduit conditionnel requiert une confirmation d'éligibilité.
- Une TVA d'achat n'est déductible que si le droit à déduction est explicitement qualifié et justifié.
- Les retenues à la source restent distinctes de la TVA collectée/déductible.
- Les juridictions en revue juridique peuvent produire des résultats assortis d'avertissements ; les juridictions en recherche requise restent bloquées.
- Les déclarations validées ne sont pas écrasées : toute correction passe par une version ou un ajustement traçable.

## Lots de réalisation

1. Fondations et moteur : modèle de données, règles versionnées, import normalisé et contrôle de cohérence.
2. Opérations : TVA collectée/déductible, encaissements, paiements partiels, retenues et liens comptables.
3. Imports et rapprochements : Excel/CSV, assistant de correspondance, détection des doublons et écarts.
4. Déclarations et documents : périodicités, calendrier, brouillons, validation, exports PDF/Excel et archivage.
5. Pilotage : tableau de bord, comparatifs, alertes et assistant conversationnel.

## État initial constaté

MIZANE dispose déjà de `js/tax-core.js`, d'un moteur fiscal international versionné, de `buildVatReport`, d'un coffre documentaire fiscal cloud et de modules de facturation/achats. Le présent lot ajoute une couche de normalisation des imports et d'agrégation mensuelle sans remplacer ces composants existants.

La présence d'un pays dans le sélecteur général de MIZANE ne signifie pas que son calcul TVA est validé. L'activation suit strictement le statut et les règles de `js/tax-core.js`.

## Périmètre de ce premier lot

Ce lot n'effectue aucun dépôt, paiement, écriture comptable, changement de taux fiscal ni modification de Production. La persistance cloud des registres TVA, les rôles fins et les migrations dédiées seront introduits après validation du modèle et des contrôles de sécurité.
