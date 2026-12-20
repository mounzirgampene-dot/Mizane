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
- Import CSV et XLSX (première feuille) avec prévisualisation, validation du moteur fiscal, regroupement par facture et détection de doublons.
- Chaque ligne importée conserve un instantané de la règle fiscale : version du moteur, version du référentiel, juridiction, taux, traitement, dates d’effet et fondement juridique.
- La fiche du référentiel affiche l’autorité fiscale, les règles applicables à la période et les sources juridiques consultables.
- Un registre consolidé présente, pour toutes les juridictions fiscales intégrées, le nombre de règles TVA, la version et le statut (actif, revue juridique ou bloqué).
- Registre cloud versionné par entreprise dans `public.company_vat_workspace` ; lecture autorisée à tout membre actif, écriture réservée aux rôles administrateur et comptable.
- Sauvegarde locale lorsque l’application n’est pas dans un espace professionnel.
- Rapport imprimable / PDF navigateur et export CSV compatible tableur.
- Tests SQL RLS exécutés en DEV ; RLS forcé, accès `anon` révoqué, RPC en `SECURITY INVOKER`.
- La table interne de déduplication des alertes financières est également protégée par RLS forcé, sans policy client et sans privilège API.

## Limites et garde-fous

Le module n'effectue aucun dépôt fiscal, paiement bancaire ou écriture comptable automatique, aucun changement de taux fiscal et aucune modification de Production. Les données cloud sont stockées dans un payload JSONB versionné, limité à 10 Mo par entreprise ; les opérations, encaissements partiels, retenues, imports multi-feuilles et rapprochements assistés sont couverts par les lots 2 et 3, tandis que les dossiers de déclaration, échéances sourcées, paiements manuels et archives d'instantanés sont couverts par le lot 4. Les données locales ne sont pas transférées automatiquement vers le cloud : un mécanisme de transfert explicite reste nécessaire pour éviter tout écrasement silencieux.


## Lot 2 — opérations TVA

Le registre opérationnel conserve les opérations TVA autonomes, les encaissements et décaissements partiels, les retenues à la source de TVA et les rapprochements exacts de règlements. Les factures de vente et d'achat intégrées restent maîtresses dans leurs modules d'origine ; leurs paiements ne sont pas dupliqués dans le registre autonome. Les retenues sont saisies à partir des justificatifs : aucun taux n'est présumé ou calculé automatiquement, et elles restent isolées des calculs nets tant que leur traitement légal n'est pas confirmé pour la juridiction. Le rapprochement exige l'égalité exacte de la date, de la devise et du montant et laisse les écarts à une vérification humaine. Les opérations autonomes sont incluses dans le rapport TVA et dans le coffre cloud versionné de l'entreprise.


## Lot 3 — automatisation et rapprochement assisté

L'import CSV/XLSX propose une correspondance automatique des colonnes, modifiable avant validation, avec sélection de chaque feuille du classeur XLSX. Les imports sont contrôlés ligne par ligne par le référentiel fiscal de la juridiction ; les doublons de factures déjà présentes et les lignes strictement identiques au sein d'un même lot sont ignorés avec avertissement. L'historique conserve le fichier, la feuille et la correspondance des colonnes appliquée. L'analyse de relevé bancaire propose des rapprochements uniquement lorsque date, montant et devise correspondent exactement ; les cas ambigus ou les écarts exigent une validation manuelle. Les données intégrées issues des ventes et achats MIZANE restent la source maîtresse et sont dédupliquées avec les imports autonomes. Aucune écriture comptable, déclaration, transmission ou opération bancaire n'est déclenchée automatiquement.


## Lot 4 — déclarations, échéances, paiements et archivage

Le module prépare des dossiers de déclaration à partir du rapport TVA contrôlé. Une déclaration distincte est créée pour chaque devise, avec une copie figée de la période, des totaux, du statut du référentiel et de la version du moteur fiscal. Les juridictions bloquées ne peuvent pas produire de déclaration ; un référentiel en revue ou un rapport comportant des avertissements impose une confirmation explicite lors de la validation humaine.

Le workflow distingue les états brouillon, à vérifier, validée, déposée manuellement, partiellement payée et payée. Seuls les rôles Administrateur et Comptable peuvent valider, enregistrer un dépôt ou saisir un paiement ; le Lecteur reste en consultation. Le dépôt exige une date et une référence d'accusé ou de dépôt saisies par l'utilisateur. Les paiements sont enregistrés manuellement, plafonnés au solde restant et conservés avec leur date, leur devise, leur mode et leur référence. Aucun transfert bancaire n'est initié.

Le calendrier fiscal accepte des échéances documentées par l'utilisateur, avec intitulé, date, période, source officielle ou juridique et URL. Aucune échéance nationale n'est préremplie tant qu'elle n'a pas été vérifiée et rattachée à une source fiable pour le régime concerné. Les dossiers de déclaration peuvent être imprimés ou enregistrés en PDF depuis le navigateur ; leur instantané reste archivé dans le coffre TVA versionné de l'entreprise. Les reçus et pièces externes sont référencés par leur identifiant ou leur référence de dépôt, sans prétendre téléverser automatiquement un fichier binaire dans le coffre JSONB.


## Lot 5 — pilotage, alertes et assistant conversationnel

Le tableau de bord d'intelligence financière calcule les indicateurs mensuels par devise : TVA collectée, TVA déductible, TVA nette et variation par rapport au dernier mois disposant de données. Les montants de devises différentes ne sont jamais additionnés. Une variation absolue de TVA nette d'au moins 30 % ou l'apparition d'un solde après un mois à zéro produit une alerte descriptive, sans qualifier automatiquement l'écart d'erreur.

Le centre d'alertes signale les échéances ouvertes dépassées ou proches (dans les sept jours), ainsi que les déclarations encore en brouillon ou en revue. Les alertes sont des rappels de contrôle ; elles ne constituent pas une interprétation juridique ni une déclaration d'anomalie fiscale.

L'assistant conversationnel répond à partir du registre TVA chargé : TVA collectée, TVA déductible, solde net, comparaisons mensuelles, déclarations et échéances. Dans un espace entreprise disposant d'un fournisseur IA configuré, il utilise le service IA MIZANE avec un contexte limité aux agrégats et statuts TVA ; aucune ligne nominative de facture n'est transmise dans ce contexte. En cas d'indisponibilité ou hors connexion entreprise, un assistant local déterministe prend le relais. Il demande une devise lorsque plusieurs monnaies sont présentes et n'effectue aucune écriture, aucun changement de données ni aucune transmission. Les réponses sont explicatives et doivent être vérifiées avec les pièces et les règles fiscales applicables.
