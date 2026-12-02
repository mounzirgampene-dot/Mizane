# Conception — compensation et recalcul chronologique du stock

**État :** conception uniquement, non déployée.  
**Environnement de référence :** MIZANE-DEV.  
**Règle absolue :** conserver la contrepassation exacte existante et son garde-fou ; ne jamais lever le refus des mouvements ultérieurs tant que le recalcul n'est pas complet et testé.

## 1. Pourquoi un flux distinct est nécessaire

La contrepassation actuelle restaure exactement les quantités et valeurs historiques seulement lorsque le document n'a pas été suivi de mouvements sur les mêmes couples article/entrepôt. Ce garde-fou protège le CUMP, les couches FIFO, les allocations, les lots, les numéros de série et les réservations.

Quand des mouvements ultérieurs existent, inverser uniquement les soldes courants serait faux : une réception historique peut avoir alimenté plusieurs sorties, une sortie peut avoir consommé plusieurs couches FIFO, et un transfert peut avoir déplacé des unités entre entrepôts. Le coût de revient des mouvements suivants peut donc changer.

Le futur workflow doit être distinct de `stock_reverse_document`. Il ne doit pas transformer une contrepassation historique en simple ajustement de quantité.

## 2. Périmètre transactionnel à reconstruire

Les objets actuellement présents dans DEV imposent de prendre en compte ensemble :

1. `stock_documents` et `stock_document_lines` : documents sources et liens des lignes.
2. `stock_movements` : journal physique append-only, avec date, quantité et valeur.
3. `stock_balances` : soldes courants par entreprise, article et entrepôt.
4. `stock_valuation_layers` et `stock_valuation_allocations` : couches d'entrée et consommations FIFO/CUMP.
5. `stock_lots` et `stock_serials` : traçabilité des lots et état/dernier mouvement des numéros de série.
6. `stock_reservations` : quantités réservées et liens éventuels avec les factures.
7. `accounting_periods` et les écritures comptables liées : périodes fermées et correction comptable.

Les transferts doivent toujours traiter l'entrepôt source et l'entrepôt destination comme une seule opération.

## 3. Workflow proposé

### Étape A — simulation sans écriture

1. Vérifier l'utilisateur, son appartenance active à l'entreprise et son rôle autorisé.
2. Acquérir le verrou transactionnel de l'entreprise et identifier tous les couples article/entrepôt affectés, y compris les entrepôts reliés par transferts.
3. Charger les mouvements depuis le premier mouvement affecté jusqu'au dernier mouvement concerné, dans un ordre déterministe basé sur la date de mouvement puis l'ordre de création et l'identifiant.
4. Reconstruire l'état d'ouverture avant le premier mouvement affecté.
5. Rejouer en mémoire chaque entrée, sortie, transfert, réservation consommée et mouvement suivi, selon la méthode de valorisation configurée.
6. Produire un aperçu avant/après : quantités, valeurs, couches, allocations FIFO, coût des sorties, lots, séries et écritures comptables impactées.
7. Refuser la simulation si une donnée historique est incomplète, si un stock devient négatif, si une série est incohérente ou si une réservation ne peut plus être honorée.

### Étape B — validation et gel

1. Afficher les différences et exiger un motif obligatoire.
2. Exiger une validation explicite par un administrateur ou un comptable habilité selon les droits finaux définis.
3. Vérifier à nouveau que l'empreinte du jeu de mouvements n'a pas changé depuis la simulation.
4. Bloquer temporairement les écritures concurrentes sur les articles/entrepôts concernés, sans bloquer les autres entreprises.

### Étape C — application atomique

1. Créer un document de compensation/recalcul distinct, idempotent et lié au document d'origine.
2. Ne jamais supprimer ni réécrire les documents et mouvements physiques originaux.
3. Versionner ou reconstruire les données dérivées de valorisation avec un identifiant de génération ; conserver une trace vérifiable de l'ancienne génération.
4. Recalculer toutes les allocations FIFO et les couches résiduelles ; recalculer les valeurs CUMP et les coûts des sorties qui en dépendent.
5. Reconstituer l'état des lots et numéros de série en respectant les transferts et le dernier mouvement de chaque série.
6. Vérifier les réservations actives et refuser toute opération qui les rendrait invalides.
7. Produire des écritures comptables correctives distinctes, équilibrées et rattachées au recalcul ; ne jamais modifier une écriture déjà comptabilisée.
8. Enregistrer l'audit, les empreintes avant/après, l'acteur, le motif et le résultat.

L'application doit être atomique : si un seul contrôle échoue, aucun solde, couche, allocation, série ou document partiel ne doit subsister.

## 4. Périodes comptables clôturées

Si le recalcul affecte une période fermée, le workflow doit s'arrêter avant toute écriture. Il faut une procédure d'autorisation de réouverture, un motif auditable et une politique comptable validée pour les écritures correctives. Il ne faut jamais antidater silencieusement une correction ni modifier une période clôturée.

## 5. Tests bloquants avant activation

1. CUMP : réception historique suivie de plusieurs sorties et d'une nouvelle réception ; comparer les coûts recalculés.
2. FIFO : sorties multi-couches, réception corrigée, couches partiellement consommées et allocations multiples.
3. Transfert : recalcul atomique de deux entrepôts et restauration de l'ordre des mouvements.
4. Lots : sorties partielles, retour, transfert et solde du lot.
5. Séries : émission, transfert, retour, état final et dernier mouvement.
6. Réservations : facture liée, réservation générique, livraison partielle et quantité réservée devenue insuffisante.
7. Périodes : blocage strict sur période fermée et validation de la procédure de réouverture.
8. Concurrence : deux sessions simultanées, même article/entrepôt, et tentative d'écriture pendant le recalcul.
9. Idempotence : répétition avec même `operation_uid` et même empreinte ; refus d'une réutilisation avec payload différent.
10. Échec en milieu de traitement : `ROLLBACK` intégral et absence de résidu.
11. Isolation multi-entreprise : aucune lecture ni écriture possible sur les articles d'une autre entreprise.
12. Rapprochement : quantités, valeurs, couches, allocations, balance et écritures comptables équilibrées avant/après.

Les tests doivent être exécutés avec des données fictives sur DEV, dans des transactions annulées ou une fixture isolée explicitement nettoyée. La concurrence doit utiliser deux sessions SQL indépendantes.

## 6. Critères d'acceptation

Le workflow ne peut être activé que si tous les tests bloquants passent, si les résultats sont reproductibles en CUMP et FIFO, si les mouvements suivis sont cohérents, si l'idempotence est démontrée, si les verrous empêchent les écritures concurrentes et si la balance comptable se rapproche des valeurs de stock.

**Statut actuel :** non implémenté et non activé. Le garde-fou actuel reste la protection correcte. Aucun changement de schéma ou de données n'a été effectué pour cette conception.
