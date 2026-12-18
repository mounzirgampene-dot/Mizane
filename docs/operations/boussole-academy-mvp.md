# Académie MIZANE — état fonctionnel et contenu pédagogique

**Mise à jour : 12 décembre 2026**  
**Implémentation :** Académie locale embarquée, hors connexion, progression locale cloisonnée.  
**Langues de contenu :** français, arabe et anglais. L'arabe utilise une présentation RTL.  
**Référence détaillée :** [Curriculum Académie MIZANE — version 2](academy-curriculum-v2.md).

## 1. Périmètre actuellement intégré

L'Académie propose **12 parcours, 36 leçons et 24 questions d'évaluation**, avec correction et explication pour chaque réponse. Chaque leçon combine le contenu de base et un approfondissement trilingue structuré autour d'une application ou d'un cas pratique. Les développements sont embarqués et accessibles hors connexion.

Les douze parcours sont :

1. Initiation à MIZANE.
2. Configuration de l'entreprise.
3. Comptabilité générale.
4. Gestion commerciale.
5. Gestion des stocks.
6. Trésorerie et rapprochements.
7. Comptabilité analytique.
8. Pilotage financier.
9. IA et usage responsable.
10. Documents et justificatifs.
11. Gestion de la paie.
12. Intelligence financière MIZANE.

Chaque parcours contient trois leçons et deux questions. La réussite du parcours exige la consultation complète des trois leçons et au moins 70 % de bonnes réponses à l'évaluation. Les explications de correction sont affichées après la tentative.

## 2. Langues et fonctionnement

- Français et arabe : titres, descriptions, leçons et évaluations.
- Anglais : titres, descriptions, leçons, questions, choix et explications.
- Interface arabe en RTL ; français et anglais en LTR.
- Recherche dans les titres, descriptions, leçons et évaluations, avec normalisation linguistique Boussole.
- Contenus intégrés au code de l'application et précachés par le service worker.\n- Approfondissements de 36 leçons en français, arabe et anglais, avec applications et contrôles pratiques.
- Consultation des contenus sans connexion et sans fournisseur d'IA.

Les contenus français/arabe sont la source de référence éditoriale actuelle ; la version anglaise doit rester sémantiquement équivalente et être mise à jour dans le même lot.

## 3. Progression et confidentialité

La progression est stockée localement dans le navigateur. La clé de stockage est distincte selon l'utilisateur actif et l'entreprise active ; un espace local est utilisé lorsque ces identifiants ne sont pas disponibles.

La progression locale n'est pas encore synchronisée entre appareils. Elle ne doit pas être décrite comme une progression cloud. La réinitialisation est explicite et limitée à l'espace local concerné.

Les contenus pédagogiques sont génériques. Les exercices ne lisent ni ne modifient les écritures, les pièces, les salariés, les paies ou les autres données métier. Les rôles pédagogiques ne confèrent aucun droit métier.

## 4. Contenu des nouveaux parcours

### 4.1 Gestion de la paie

Le parcours couvre les dossiers salariés, les éléments de rémunération, la préparation d'une période, les éléments variables, les absences et congés, les contrôles, la validation, les bulletins, le suivi des paiements, les exports et le lien comptable.

**Réserve de conformité :** les profils juridiques nationaux marqués « recherche requise » ne sont pas des barèmes certifiés. L'Académie interdit de présenter des taux ou règles sociales non vérifiés comme des obligations applicables. Toute règle doit être vérifiée à partir d'une source officielle à jour et validée par une personne compétente.

### 4.2 Intelligence financière MIZANE

Le parcours couvre la lecture des analyses automatiques, les produits, charges, résultats, marges, mouvements de trésorerie, comparaisons de périodes, rentabilité par activité/projet, alertes, projections et assistant conversationnel.

**Réserve d'interprétation :** un mouvement cumulé sur une période n'est pas un solde à une date. Les devises ne doivent pas être agrégées sans conversion documentée. Les projections sont indicatives et les alertes sont des signaux à examiner, non des décisions automatiques.

L'assistant aide à comprendre et à questionner les données disponibles ; il ne remplace pas la vérification des pièces, le jugement professionnel ou les autorisations de l'utilisateur. Il ne doit pas créer ni modifier les opérations comptables ou de paie.

## 5. Méthode pédagogique commune

Chaque parcours suit une progression en trois leçons :

1. Comprendre le domaine, son vocabulaire et son périmètre.
2. Exécuter une démarche de travail et appliquer les contrôles nécessaires.
3. Interpréter le résultat, repérer les limites et adopter une conduite sûre.

Les leçons comprennent maintenant un contenu de base et un approfondissement comprenant une démarche d'application, un exemple ou cas pratique et des contrôles adaptés au sujet. Les exemples utilisent des données fictives. Les prochaines révisions devront encore développer des objectifs mesurables, prérequis explicites, synthèses, exercices notés et études de cas plus longues.

## 6. Limites fonctionnelles actuelles

La version actuelle n'implémente pas encore dans l'Académie :

- la synchronisation cloud de la progression et la résolution de conflits multi-appareils ;
- les cohortes, classes, formateurs et tableaux de supervision collective ;
- les attestations internes et leur mécanisme de preuve ;
- les exercices interactifs exécutés dans un bac à sable métier isolé ;
- les médias pédagogiques enrichis gérés par un éditeur dédié ;
- un assistant pédagogique IA distinct du module d'intelligence financière.

Ces éléments restent des évolutions séparées. Ils ne doivent pas être présentés comme disponibles.

## 7. Contrôles automatisés

Le test `tests/boussole-academy.test.js` vérifie notamment :

- le nombre et l'unicité des douze identifiants de parcours ;
- la présence de trois leçons et deux questions par parcours ;
- les contenus français et arabes ;\n- la présence des 36 approfondissements dans les trois langues et leur longueur minimale ;
- les réponses attendues et leurs explications ;
- la recherche de thèmes français, arabes et anglais ;
- la normalisation de la progression ;
- le cloisonnement local par utilisateur et entreprise ;
- la règle de validation du parcours.

Toute évolution du curriculum doit actualiser les tests et les trois langues dans le même changement.
