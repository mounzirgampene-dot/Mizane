# Préparation du test 1 000 VU — MIZANE DEV

**Projet ciblé :** `rudsovhdvinvyrwjamfo` (`https://rudsovhdvinvyrwjamfo.supabase.co`)  
**Entreprise de test 1 :** `8867da86-27cc-4160-8b55-949e29418cdc`  
**Entreprise de test 2 :** `29008f8d-059d-46d2-9019-1021ca6e999f`  
**Portée :** lectures comptables uniquement ; aucune écriture métier, aucune migration, aucune opération Production.

## 1. Constat de capacité avant la campagne

Contrôle effectué le 2 décembre 2026 :

- Organisation Supabase : forfait **Free**.
- `max_connections` PostgreSQL : **60**.
- Connexions ouvertes au moment du contrôle : **24**.
- Utilisateurs Auth existants : 3.
- Appartenances multi-entreprises existantes : 3.
- Le précédent essai à 1 000 VU (compte partagé) a échoué avec 8,29 % d'erreurs et des P95/P99 proches de 20 secondes.

Le palier 1 000 VU n'est donc pas une simple extrapolation des résultats 400/500 VU. Le test doit être lancé à faible activité concurrente et surveillé. Ne pas le lancer si le nombre de connexions PostgreSQL est supérieur ou égal à 40/60 au contrôle immédiatement préalable, ou si une autre campagne/maintenance est en cours. Cette limite de 40 est une marge opérationnelle conservatrice, pas une limite Supabase publiée.

Requête de contrôle en lecture seule, à exécuter juste avant le lancement :

```sql
select
  current_setting('max_connections') as max_connections,
  count(*) as current_connections,
  count(*) filter (where state = 'active') as active_connections,
  count(*) filter (where wait_event_type is not null) as waiting_connections
from pg_stat_activity;
```

Aucun upgrade de forfait ni changement de base n'est inclus dans cette préparation.

## 2. Pourquoi un pool multi-utilisateur

Le précédent scénario partageait un seul JWT entre tous les VU. Le nouveau dispositif crée temporairement **50 utilisateurs Auth distincts**, tous avec le rôle lecteur, répartis à parts égales entre les deux entreprises DEV. Il utilise un JWT différent par identité et répartit 1 000 VU sur ces 50 sessions (environ 20 VU par identité).

Ce scénario mesure 1 000 utilisateurs virtuels avec 50 identités réelles distinctes ; il ne prétend pas représenter 1 000 comptes clients distincts. Un test à 1 000 identités nécessiterait un autre pool et une préparation Auth beaucoup plus importante.

Les comptes sont créés avec des adresses `example.invalid` et `email_confirm=true` par l'API Admin : aucun courriel d'invitation ou de confirmation n'est envoyé. Les mots de passe sont aléatoires et ne sont pas écrits dans le dépôt. Le manifeste local ne contient que les identifiants Auth nécessaires au nettoyage. Les JWT sont stockés temporairement dans le workspace éphémère du runner GitHub Actions.

## 3. Précontrôles obligatoires

Avant la charge, le script vérifie pour chaque identité :

1. La connexion Auth fonctionne et fournit un JWT associé à l'utilisateur créé.
2. La lecture de sa propre entreprise retourne HTTP 200 et le rôle `reader`.
3. La lecture de l'autre entreprise retourne HTTP 403.
4. Le pool contient 50 identifiants et 50 adresses distincts, au moins 10 lecteurs par entreprise.
5. Le projet ciblé correspond exactement à MIZANE-DEV.

Si un seul contrôle échoue, k6 ne lance pas la charge. Le workflow supprime les comptes temporaires dans une étape `always()`, y compris si le précontrôle ou le test échoue.

## 4. Déroulement de la campagne

Workflow manuel : `.github/workflows/load-read-accounting-1000-userpool.yml`.

| Phase | VU cible | Durée |
|---|---:|---:|
| Palier 1 | 10 % du maximum | 30 s |
| Palier 2 | 25 % | 45 s |
| Palier 3 | 50 % | 60 s |
| Palier 4 | 75 % | 60 s |
| Palier 5 | 100 % | 60 s |
| Retour à zéro | 0 | 30 s |

Seuils bloquants :

- erreurs HTTP de lecture inférieures à 1 % ;
- P95 inférieur à 2 secondes ;
- P99 inférieur à 5 secondes ;
- taux de contrôles fonctionnels supérieur à 99,9 % ;
- aucune réponse attribuée à la mauvaise entreprise ou au mauvais rôle.

Le scénario est en lecture seule et n'appelle que `read-accounting`. Les seuils P95/P99 et d'erreur déclenchent un arrêt anticipé après leur fenêtre d'évaluation. Les vérifications de rôle et d'entreprise restent obligatoires.

## 5. Provisionnement et secret GitHub requis

Le workflow crée et supprime automatiquement les 50 utilisateurs temporaires. Il nécessite le secret GitHub Actions suivant, qui doit être la clé **service_role / secret Admin du projet DEV**, jamais une clé publique :

- `MIZANE_SUPABASE_SERVICE_ROLE_KEY`

La clé publique est déjà intégrée au workflow et ne permet pas de privilèges administrateur. Le service role n'est utilisé que dans les étapes de provisionnement et de nettoyage, jamais par k6. Il ne doit jamais être affiché, commité ou inclus dans les artefacts.

Le connecteur disponible ne permet pas de créer ou lire les secrets GitHub. Tant que le secret Admin n'est pas configuré dans les paramètres du dépôt, le workflow s'arrête avant de créer le moindre compte ou d'envoyer la moindre requête de charge.

## 6. Nettoyage et reprise

Le workflow supprime les utilisateurs Auth temporaires après le test, quel que soit son résultat. La suppression Auth cascade vers les appartenances d'entreprise et les profils. Le manifeste est conservé si le nettoyage échoue afin de permettre une reprise contrôlée.

Les fichiers `.loadtest/manifest.json` et `.loadtest/users.json` sont créés uniquement sur le runner, avec permissions restrictives. Ils ne sont pas commités ni téléversés comme artefacts.

## 7. Décision de lancement

La préparation technique du scénario est déposée sur DEV. Le lancement à 1 000 VU reste bloqué tant que le secret Admin n'est pas configuré et tant que le contrôle des connexions PostgreSQL n'a pas été refait immédiatement avant la campagne. Ne pas contourner ces contrôles, ne pas lancer depuis le workflow mono-compte historique et ne jamais diriger le test vers Production.
