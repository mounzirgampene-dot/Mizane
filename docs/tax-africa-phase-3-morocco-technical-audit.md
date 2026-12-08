# MIZANE — Audit technique prioritaire du profil fiscal marocain 2026

**Date de contrôle :** 8 décembre 2026  
**Branche de travail :** `feat/phase3-north-africa-foundation`  
**Référentiel examiné :** `js/tax-core.js`, `js/tax-compliance-core.js`, `js/tax.js`, `tests/tax.test.js`, `tests/tax-jurisdictions.test.js`  
**Statut :** audit statique initial ; aucune certification juridique complète.

## 1. Résultat exécutif

Le Maroc est le seul profil nord-africain actuellement déclaré `active`. Le moteur possède un noyau TVA et des fonctions spécialisées IS, IR professionnel, IR annuel, retenues et calendrier. Cette présence technique ne suffit toutefois pas à certifier l'ensemble du périmètre fiscal : le profil déclare six modules (`VAT`, `IS`, `IR`, `WITHHOLDING`, `DECLARATIONS`, `RECONCILIATION`), alors que le tableau des règles génériques du profil ne contient que les règles TVA. Les modules spécialisés doivent donc être audités séparément et leur disponibilité réelle doit être distinguée de leur couverture légale complète.

## 2. Constats techniques à traiter

### 2.1 Cohérence entre statut du profil et modules exposés

- `MA.status` vaut `active` et `calculationModules` annonce six modules.
- `MA.rules` contient actuellement cinq règles TVA ; aucune règle générique IS/IR/paie n'est fournie dans cette liste.
- Les calculateurs spécialisés sont importés dans `js/tax.js`, mais l'activation visible d'un module ne doit pas être confondue avec la validation de toutes ses situations fiscales.
- Action : remplacer à terme le statut global unique par une matrice de statut par module (actif, partiel, en revue, désactivé) ou, à défaut, afficher explicitement les limites de chaque module.

### 2.2 IS — conditions de taux et cotisation minimale

La fonction `calculateMoroccoIS` calcule le bénéfice fiscal après réintégrations et déductions, puis applique une catégorie de taux choisie par l'appelant (20 %, 35 % ou 40 %). Elle renvoie des avertissements sur les seuils, l'historique de trois exercices et les catégories financières.

Points de contrôle :
1. Les avertissements relatifs aux seuils et à l'historique ne bloquent pas le calcul. L'interface doit empêcher qu'un taux soit présenté comme confirmé sans qualification documentée.
2. Le taux de cotisation minimale de 0,25 % est imposé par défaut ; le taux de 0,15 % est appliqué à la base réduite après saisie. Il faut contrôler les catégories de produits et les pièces justifiant cette base.
3. Le minimum de 3 000 MAD est appliqué dans la fonction ; vérifier les cas d'exonération, les exercices de démarrage, les exceptions et les modalités de calcul sur les textes applicables.
4. La fonction accepte des crédits et acomptes agrégés ; les périodes, imputations, justificatifs et éventuels plafonds doivent être contrôlés en amont.

### 2.3 IR — distinguer revenu salarial et revenu professionnel

- `calculateMoroccoIR` applique un barème annuel à un revenu net imposable déjà déterminé et une réduction familiale plafonnée.
- `calculateMoroccoIRProfessional` combine l'IR calculé avec une cotisation minimale et autorise les taux de 0,25 %, 0,15 % et 4 % selon la saisie.
- Le code précise que l'assiette doit déjà être déterminée ; il ne constitue donc pas à lui seul un moteur complet de paie ou de détermination du revenu professionnel.
- Action : documenter les régimes, catégories de revenus, déductions, exonérations, plafonds familiaux et justificatifs ; séparer clairement l'IR salarial, l'IR professionnel et les revenus soumis à retenue.

### 2.4 Retenues à la source

Le catalogue comprend notamment les retenues sur prestations versées à certaines personnes morales, non-résidents, dividendes, placements à revenu fixe et rémunérations occasionnelles. Plusieurs règles nécessitent une éligibilité ou une revue conventionnelle.

Points de contrôle :
1. La règle à 5 % dépend de la qualité du payeur et du bénéficiaire ; le contrôle actuel repose sur un booléen `payerEligible`. Il faut tracer les critères ayant permis de confirmer cette éligibilité.
2. La retenue des non-résidents nécessite une revue de convention, de bénéficiaire effectif et de justificatifs ; un taux conventionnel saisi manuellement ne doit jamais être validé sans preuve jointe.
3. Les taux sur dividendes sont versionnés par année ; ajouter des tests de frontière au 31 décembre / 1er janvier.
4. Les retenues personnalisées doivent rester identifiées comme exception documentée et ne pas être assimilées à une règle officielle du catalogue.

### 2.5 Calendrier fiscal et déclarations

La fonction de calendrier doit être rapprochée du calendrier officiel DGI pour chaque régime, période et situation d'entreprise. Les dates ne doivent pas être extrapolées d'un calendrier mensuel standard à tous les contribuables.

Action : couvrir les régimes TVA mensuel, trimestriel et non assujetti ; exercices décalés ; clôtures particulières ; retenues réellement effectuées ; jours fériés et reports officiellement publiés. Les obligations déclaratives et les paiements doivent être distingués.

## 3. Matrice d'acceptation avant certification

| Module | Présence technique | Condition avant statut « validé » |
|---|---|---|
| TVA | Règles génériques 20 %, 10 % et traitements à 0 % qualifiés | Articles d'exonération précis, conditions d'éligibilité, territorialité, prorata/déduction, régimes et cas limites testés |
| IS | Calculateur spécialisé | Matrice exhaustive des taux, seuils, historique, minimum, exonérations, crédits, déficits et acomptes ; preuves et tests |
| IR annuel | Barème spécialisé | Barème officiel complet, catégories de revenus, déductions, réductions, plafonds et cas particuliers |
| IR professionnel | Calculateur spécialisé | Régimes RNR/RNS et catégories professionnelles, cotisation minimale, exonérations et justificatifs |
| Retenues | Catalogue de règles spécialisé | Conditions par payeur/bénéficiaire, fait générateur, assiette, exigibilité, convention, preuve et dates d'effet |
| Calendrier | Générateur spécialisé | Concordance avec calendrier DGI et variantes réelles de régimes/exercices |

## 4. Tests à ajouter ou renforcer

1. Tests de frontière de chaque tranche IR, notamment juste avant, exactement au seuil et juste après.
2. Tests de taux IS aux seuils applicables et sur trois exercices successifs, y compris les exceptions.
3. Tests de cotisation minimale : base nulle, minimum plancher, taux réduit éligible, exonération et première période d'activité.
4. Tests des retenues : chaque règle, date d'effet, absence d'éligibilité, éligibilité confirmée, convention absente et justificatif absent.
5. Tests de non-régression TVA : exonération avec/sans droit à déduction, hors champ, taux réduit conditionnel et incohérence entre code et taux.
6. Tests du calendrier : régimes mensuel/trimestriel, exercices décalés, reports publiés et dates de fin d'année.
7. Tests UI vérifiant qu'un module partiel ou non validé n'est pas présenté comme une liquidation fiscale certifiée.

## 5. Sources primaires à rapprocher

- DGI, Code général des impôts 2026 : https://www.finances.gov.ma/Publication/dgi/2025/CGI-2026-FR.pdf
- Secrétariat général du gouvernement, Bulletin officiel contenant la loi de finances 2026 : https://www.sgg.gov.ma/BO/FR/2873/2025/BO_7465-bis_fr.pdf
- DGI, échéances fiscales : https://www.tax.gov.ma/wps/portal/DGI/Vos-impots-procedures/Vos-echeances-fiscales

La vérification doit être faite article par article et intégrer les dispositions transitoires. Les URL de référence ne remplacent pas l'archivage de la version effectivement consultée, ni l'extraction des articles et dates d'effet.

## 6. Décision de l'audit

Le profil marocain peut rester disponible pour les fonctions déjà testées, mais il ne doit pas être décrit comme une couverture exhaustive de l'ensemble des impôts marocains. La prochaine livraison doit traiter en priorité la granularité des statuts par module, la traçabilité des critères d'éligibilité, puis les tests de seuils et de dates d'effet. Aucun nouveau taux ni aucune nouvelle obligation n'est ajouté par ce document.
