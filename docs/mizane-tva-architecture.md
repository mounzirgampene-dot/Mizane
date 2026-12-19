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

## État d’implémentation du premier lot

- Tableau de bord TVA distinct, avec vues mensuelle, trimestrielle et annuelle, graphiques et ventilation par devise.
- Mode démonstration isolé, sans écriture dans les données réelles.
- Import CSV et XLSX (première feuille) avec prévisualisation, validation du moteur fiscal, regroupement par facture et détection de doublons.\n- Chaque ligne importée conserve un instantané de la règle fiscale : version du moteur, version du référentiel, juridiction, taux, traitement, dates d’effet et fondement juridique.\n- La fiche du référentiel affiche l’autorité fiscale, les règles applicables à la période et les sources juridiques consultables.\n- Un registre consolidé présente, pour toutes les juridictions fiscales intégrées, le nombre de règles TVA, la version et le statut (actif, revue juridique ou bloqué).
- Registre cloud versionné par entreprise dans \`public.company_vat_workspace\` ; lecture autorisée à tout membre actif, écriture réservée aux rôles administrateur et comptable.
- Sauvegarde locale lorsque l’application n’est pas dans un espace professionnel.
- Rapport imprimable / PDF navigateur et export CSV compatible tableur.
- Tests SQL RLS exécutés en DEV ; RLS forcé, accès \`anon\` révoqué, RPC en \`SECURITY INVOKER\`.\n- La table interne de déduplication des alertes financières est également protégée par RLS forcé, sans policy client et sans privilège API.

## Limites et garde-fous

Ce lot n’effectue aucun dépôt, paiement, écriture comptable automatique, changement de taux fiscal ni modification de Production. Les données cloud sont stockées dans un payload JSONB versionné, limité à 10 Mo par entreprise ; la normalisation transactionnelle des lignes, les imports XLSX multi-feuilles et les correspondances avancées, les encaissements détaillés, les retenues, les déclarations et le calendrier fiscal restent dans les lots suivants. Les données locales ne sont pas transférées automatiquement vers le cloud : un mécanisme de transfert explicite sera ajouté pour éviter tout écrasement silencieux.
