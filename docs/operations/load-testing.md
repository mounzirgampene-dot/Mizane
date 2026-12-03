# Tests de charge MIZANE

## Objectif

Mesurer le comportement de l'API de lecture comptable lorsque plusieurs utilisateurs consultent simultanément une entreprise. Le scénario est strictement en lecture seule : il appelle uniquement `read-accounting` et ne crée, ne modifie ni ne supprime aucune donnée.

## Pré-requis

Installer k6 : https://grafana.com/docs/k6/latest/set-up/install-k6/

Utiliser exclusivement le projet Supabase DEV et un compte de test ayant un accès actif à une entreprise de test. Ne jamais lancer ce scénario contre la production.

Définir les variables d'environnement dans le terminal sans les enregistrer dans Git :

- `SUPABASE_URL` : URL du projet DEV.
- `SUPABASE_ANON_KEY` : clé publique anon du projet DEV.
- `ACCESS_TOKEN` : JWT temporaire d'un utilisateur de test autorisé.
- `COMPANY_ID` : UUID de l'entreprise de test.
- `MAX_VUS` : nombre maximal d'utilisateurs virtuels (50 par défaut).

## Exécution

PowerShell :

```powershell
$env:SUPABASE_URL = "https://VOTRE-PROJET.supabase.co"
$env:SUPABASE_ANON_KEY = "CLE_ANON_DEV"
$env:ACCESS_TOKEN = "JWT_TEMPORAIRE_DU_COMPTE_TEST"
$env:COMPANY_ID = "UUID_ENTREPRISE_TEST"
$env:MAX_VUS = "50"
k6 run tests/load/read-accounting.k6.js
```

Ne pas communiquer le JWT ni la clé à un tiers et ne pas les placer dans un fichier versionné.

## Seuils de départ

- Taux d'erreur HTTP inférieur à 1 %.
- 95e percentile inférieur à 2 secondes.
- 99e percentile inférieur à 5 secondes.
- Montée progressive jusqu'à 50 utilisateurs virtuels, avec possibilité de modifier `MAX_VUS`.

Ces seuils sont des objectifs initiaux de test, pas une garantie de capacité contractuelle. Augmenter progressivement la charge seulement après examen des métriques Supabase et Cloudflare. Arrêter le test si les erreurs augmentent fortement, si le service devient instable ou si les coûts/quotas approchent leurs limites.

## Ce que ce test ne mesure pas

Ce scénario ne valide pas les écritures concurrentes. Les tests d'écriture doivent utiliser une entreprise jetable et des comptes de test dédiés, avec vérification des soldes, de l'idempotence et de l'isolation entre entreprises. Ne jamais générer des écritures fictives dans une comptabilité réelle.


## Campagne multi-entreprise DEV — 2 décembre 2026

Le scénario dédié `tests/load/read-accounting-multicompany.k6.js` alterne entre deux entreprises DEV avec un seul compte authentifié partagé par tous les VU. Les VU représentent donc des requêtes concurrentes, pas des comptes clients distincts. Le scénario reste strictement en lecture seule.

Exécution séquentielle via GitHub Actions : [campagne progressive](https://github.com/mounzirgampene-dot/Mizane/actions/runs/46866608694).

| Palier | Requêtes | Erreurs HTTP | P95 | P99 | Seuils |
|---:|---:|---:|---:|---:|---|
| 250 VU | 13 326 | 1 | 372 ms | 1,19 s | Réussi |
| 400 VU | 18 961 | 1 | 791 ms | 7,67 s | Échec : P99 supérieur à 5 s |
| 500 VU | 21 678 | 2 | 1,83 s | 3,13 s | Réussi selon les seuils actuels |

Le palier 500 atteint ses seuils P95/P99 et le taux d'échec reste inférieur à 1 %, mais les deux erreurs HTTP et les délais maximaux de 20 secondes doivent être pris en compte. Le palier 400 échoue sur la latence de queue, même si son P95 reste inférieur à 2 secondes. Ces résultats ne justifient donc pas une déclaration de capacité stable à 500 VU, ni une extrapolation vers 1 000 utilisateurs.

Le test à 1 000 VU du 1er décembre a échoué avec 8,29 % d'erreurs et des P95/P99 à 20 secondes. Ne pas augmenter la charge avant répétition du palier 400 VU et analyse de la latence RPC/Edge. Aucun SQL, index ou forfait Supabase ne doit être modifié sans diagnostic démontré et validation des coûts.

### Lecture des métriques personnalisées

- `multi_company_fast_path_count` : nombre de réponses ayant utilisé le chemin sans changement.
- `multi_company_edge_execution_ms` : durée Edge mesurée via l'en-tête upstream disponible.
- `multi_company_server_rpc_ms` : durée RPC remontée par `Server-Timing` lorsqu'elle est présente.

Ces mesures sont des métriques du scénario et ne remplacent pas les métriques historiques détaillées de la base. Comparer les paliers avec le même script, les mêmes deux entreprises, le même compte de test et le même projet DEV.

### Répétition du palier 400 VU — 2 décembre 2026

Le premier passage à 400 VU avait échoué sur le P99 (7,67 s). Une répétition du même palier a ensuite réussi :

- P95 HTTP : **490 ms** ; P99 HTTP : **982 ms**.
- P95 Edge : 191 ms ; P99 Edge : 779 ms.
- P95 RPC : 152 ms ; P99 RPC : 717 ms.
- 1 erreur HTTP sur 20 586 lectures ; seuils P95/P99 atteints.
- Le workflow a terminé avec succès à la tentative 2 : [exécution](https://github.com/mounzirgampene-dot/Mizane/actions/runs/46866608694).

L'écart entre les deux passages à 400 VU révèle une variabilité importante de la latence de queue. Un nouveau passage est lancé pour confirmer que le résultat rapide est reproductible ; ne pas considérer le seul second passage comme une preuve de stabilité.


### Troisième répétition à 400 VU — 2 décembre 2026

La troisième répétition est également passée. Elle confirme que le résultat favorable du second passage n'était pas isolé :

- 20 892 itérations terminées ; 20 895 requêtes HTTP au total.
- P95 HTTP : **358 ms** ; P99 HTTP : **573 ms**.
- P95 Edge : 161 ms ; P99 Edge : 329 ms.
- P95 RPC : 125 ms ; P99 RPC : 300 ms.
- 1 requête HTTP en erreur sur 20 892 lectures (environ 0,005 %).
- Les seuils de 2 s au P95, 5 s au P99 et 1 % d'erreurs sont respectés.
- Tentative 3 du workflow : [campagne progressive](https://github.com/mounzirgampene-dot/Mizane/actions/runs/46866608694).

Les journaux Edge Supabase sur la fenêtre du test ont recensé 20 842 appels HTTP 200 à `read-accounting`, avec P50 213 ms, P95 329 ms, P99 546 ms et maximum 2 148 ms. L'écart avec le P95/P99 k6 est attendu car les métriques ne mesurent pas exactement le même périmètre et la même population. Cette répétition est une preuve supplémentaire de stabilité à 400 VU, mais pas une validation de 400 comptes distincts : le test utilise toujours un seul compte partagé entre les VU.

Le palier 500 VU est en cours de répétition dans la tentative 4 du même workflow. Ne pas figer de conclusion sur 500 VU avant la fin de ce job et l'examen de ses erreurs et percentiles.


### Répétition du palier 500 VU — 2 décembre 2026

La répétition de la tentative 4 s'est terminée avec succès :

- 24 150 itérations et 24 153 requêtes HTTP ; **0 erreur HTTP**.
- P95 HTTP : **710 ms** ; P99 HTTP : **2,52 s** ; maximum 3,42 s.
- P95 Edge : 521 ms ; P99 Edge : 2,29 s.
- P95 RPC : 480 ms ; P99 RPC : 2,23 s.
- Les trois seuils (P95 inférieur à 2 s, P99 inférieur à 5 s, erreurs inférieures à 1 %) sont respectés.
- Journaux Edge Supabase : 23 999 réponses HTTP 200, P50 225 ms, P95 720 ms, P99 2,54 s, maximum 3 411 ms.
- [Campagne progressive — tentative 4](https://github.com/mounzirgampene-dot/Mizane/actions/runs/46866608694).

Le résultat de répétition est nettement meilleur que le premier passage 500 VU (P95 1,83 s, P99 3,13 s et deux erreurs). La campagne confirme désormais les seuils à 400 et 500 VU sur plusieurs répétitions. Elle ne prouve toujours pas la capacité à 500 comptes clients indépendants, car un seul JWT de test est partagé entre les VU. Le palier 1 000 VU reste non validé.


### Corrélation du test 1 000 VU avec les journaux DEV — 2 décembre 2026

Le run GitHub Actions 1 000 VU (démarré à 12:20:20 UTC, terminé à 12:32:54 UTC) a échoué :

- 8 824 itérations ; 8 827 requêtes HTTP.
- 34,48 % d'échecs vus par k6 ; P95 et P99 HTTP à 20 s, au plafond du délai configuré.
- Les logs k6 contiennent des expirations du délai HTTP de 20 s.
- Le run n'a donc pas validé le palier 1 000 VU.

La corrélation Supabase a montré des réponses Edge HTTP 200, sans 5xx sur la fenêtre agrégée consultée, mais avec une forte queue de latence. Les statistiques par tranches de cinq minutes atteignent un P95 Edge de 7,28 s, un P99 de 10,82 s et un maximum proche de 20 s. Le nombre de 77 940 invocations Edge trouvé dans la fenêtre dépasse les 8 827 requêtes k6 ; il inclut potentiellement d'autres appels au même endpoint et ne doit donc pas être attribué intégralement à ce job.

La requête PostgREST qui appelle `read_accounting_snapshot` apparaît 413 162 fois dans `pg_stat_statements`, avec une moyenne cumulée de 1,50 ms et un maximum de 2 639 ms. Ces statistiques sont cumulées et non isolées au run. Aucun événement PostgreSQL ERROR/WARNING/timeout/cancel, aucun timeout PgBouncer et aucune erreur `function_logs` n'ont été relevés dans la fenêtre précise consultée.

**Interprétation provisoire :** les données ne justifient pas de modifier la fonction SQL ni d'ajouter des index sans preuve. La lenteur semble se situer dans l'attente autour du chemin Edge → PostgREST/connexion DB ou dans une saturation transitoire sous concurrence, mais la couche responsable n'est pas encore formellement identifiée. Il faut instrumenter séparément les durées Auth, RPC, Edge et HTTP, puis corréler les identifiants de requête à chaque palier. Ne pas modifier le plan Supabase ou les paramètres du pool avant cette mesure.

Périmètre : DEV uniquement. Les essais utilisent un JWT partagé entre les VU et ne représentent pas des comptes clients indépendants. Aucun changement de schéma, migration ou déploiement n'a été effectué pendant cette investigation.


### Correction du modèle de charge — 2 décembre 2026

L'inspection de `js/app.js` et `js/cloud-sync.js` montre que l'application lance la synchronisation à l'ouverture, au retour au premier plan et après certains événements de modification ; elle ne lance pas une lecture cloud chaque seconde en continu. L'ancien script k6 répétait pourtant la lecture en boucle avec `sleep(1)`. Il simulait donc un trafic artificiellement beaucoup plus élevé que le comportement normal d'un utilisateur actif, ce qui ne permettait pas d'interpréter les paliers comme « 750 ou 1 000 utilisateurs connectés ».

Le scénario a été corrigé pour utiliser `per-vu-iterations` : chaque VU effectue une seule lecture initiale, répartie sur une fenêtre de 60 secondes, puis termine. Les tentatives d'authentification et de préchauffage sont réessayées en cas de timeout, de limitation ou d'erreur serveur transitoire. Ce test mesure désormais une vague d'ouvertures/synchronisations initiales, et non un polling continu.

La corrélation du run du 2 décembre confirme une saturation du chemin PostgREST/RPC sous le modèle précédent : pour `/rest/v1/rpc/read_accounting_snapshot`, le temps upstream P50 atteignait environ 42,9 s au début de la campagne, puis les P95/P99 dépassaient 36/100 s pendant la fin du test, avec des réponses 5xx. En parallèle, la fonction SQL possède déjà l'index `accounting_sync_changes(company_id, change_seq)`, et les deux entreprises de test ont des curseurs non nuls (179 et 232) ; l'hypothèse d'un curseur zéro provoquant systématiquement un snapshot complet n'explique donc pas cet incident. Les tables comptables examinées restent très petites (15 écritures, 103 changements de synchronisation au total pour les deux entreprises). Il n'y a pas de justification mesurée pour ajouter des index ou modifier la fonction SQL.

**Interprétation et garde-fous :** le test corrigé doit être exécuté avant de conclure sur la capacité réelle. Il continue d'utiliser un seul JWT partagé entre les VU et deux entreprises ; il mesure donc une vague de lectures concurrentes, pas encore 1 000 identités clientes distinctes. Aucun changement de schéma, aucune migration, aucun déploiement Edge et aucune modification de Production n'ont été effectués.
