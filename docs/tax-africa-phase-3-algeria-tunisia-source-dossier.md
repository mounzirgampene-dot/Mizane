# MIZANE — Dossier documentaire officiel : Algérie et Tunisie (fiscalité 2026)

**Date de collecte :** 8 décembre 2026  
**Phase :** 3 — Afrique du Nord  
**Statut :** inventaire primaire et plan de lecture ; aucun taux/calculateur n'est certifié par ce dossier.

## 1. Algérie — corpus fiscal 2026 disponible

La Direction Générale des Impôts algérienne publie une page dédiée aux codes fiscaux 2026, mise à jour le 7 mai 2026. La page répertorie explicitement les versions françaises des textes suivants, déposées le 27 avril 2026 :

1. Code des impôts directs et taxes assimilées (CIDTA) 2026.
2. Code des taxes sur le chiffre d'affaires (CTCA) 2026.
3. Code des procédures fiscales 2026.
4. Code des impôts indirects 2026.
5. Code de l'enregistrement 2026.
6. Code du timbre 2026.

**Source institutionnelle :** https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/codes-fiscaux-fr

La DGI publie également la page de la loi de finances 2026 et un communiqué général de ses dispositions fiscales :

- Loi de finances 2026, publication au Journal officiel n° 88 : https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/publication-de-la-loi-de-finances-2026
- Communiqué général des dispositions fiscales de la LF 2026 : https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/communique-general-des-dispositions-fiscales-de-la-loi-de-finances-2026
- Portail des codes fiscaux : https://www.mfdgi.gov.dz/fr/legislation-fiscale/codes-fiscaux

### Plan d'extraction Algérie

| Domaine MIZANE | Texte de départ | Extraction requise avant implémentation |
|---|---|---|
| TVA | CTCA 2026 + LF 2026 | Champ, fait générateur, assiette, taux et catégories, exonérations, déduction, prorata, territorialité, périodicité et échéances |
| IBS | CIDTA 2026 + LF 2026 | Régimes, taux par activité, bénéfice imposable, déficits, acomptes, minimum, retenues et déclarations |
| IRG | CIDTA 2026 + LF 2026 | Barème salarial, revenus professionnels, abattements, charges de famille, retenues et régimes particuliers |
| Retenues | CIDTA + procédures fiscales | Catégorie du bénéficiaire, nature de revenu, assiette, taux, date de paiement, obligations du payeur et justificatifs |
| Procédures | Code des procédures fiscales 2026 | Délais, paiement, contrôle, pénalités, contentieux et obligations documentaires |
| Timbre/enregistrement | Codes dédiés 2026 | Ne pas assimiler ces droits à la TVA ; prévoir un module distinct si inclus dans le périmètre produit |

**Décision Algérie :** les sources primaires de base 2026 sont désormais identifiées sur le site de la DGI. Il faut télécharger et lire les PDF, relever les articles exacts et rapprocher chaque disposition de la LF 2026 avant toute modification de `tax-core.js`. La seule présence de codes téléchargeables ne suffit pas à valider un taux ni une échéance.

## 2. Tunisie — corpus réglementaire et loi de finances 2026

Le Ministère des Finances tunisien identifie sur sa page réglementaire les codes structurants :

1. Code de la TVA et droit de consommation : loi n° 88-61 du 2 juin 1988 et loi n° 88-62 du 2 juin 1988.
2. Code de l'IRPP et de l'IS : loi n° 89-114 du 30 décembre 1989.
3. Code des droits d'enregistrement et de timbre : loi n° 93-53 du 17 mai 1993.
4. Code de la fiscalité locale : loi n° 97-11 du 3 février 1997.
5. Code des droits et procédures fiscaux : loi n° 2000-82 du 9 août 2000.
6. Textes non incorporés aux codes fiscaux et conventions de non-double imposition.

**Source institutionnelle :** https://www.finances.gov.tn/fr/cadre-reglementaire-6

Le Ministère met à disposition la loi de finances 2026 sous forme de document officiel. Le PDF consulté correspond à la loi n° 17 de 2025, datée du 12 décembre 2025, relative à la loi de finances 2026, publiée au Journal officiel de la République tunisienne n° 148 du 12 décembre 2025.

- Fiche officielle : https://www.finances.gov.tn/fr/document/loi-des-finances-pour-lannee-2026-ar
- PDF officiel : https://www.finances.gov.tn/sites/default/files/2026-01/115725.pdf
- Page institutionnelle de présentation fiscale : https://www.finances.gov.tn/fr/fiscalite-service

### Point d'attention : loi de finances 2026

Le texte de 2026 contient des dispositions fiscales spécifiques, notamment des mesures liées à la TVA, aux contributions sectorielles et à des mécanismes de financement social. Chaque article doit être analysé séparément, avec son code de rattachement, sa date d'entrée en vigueur, les contribuables concernés et les éventuelles mesures transitoires.

Exemple de disposition repérée dans le PDF officiel : l'article 20 prévoit notamment une contribution de 4 % sur les bénéfices servant d'assiette à l'impôt sur les sociétés pour certaines catégories d'établissements (banques, institutions financières, assurances/réassurances, opérateurs de réseaux de télécommunications et concessionnaires automobiles), avec un minimum indiqué de 10 000 dinars, à compter du 1er janvier 2026. Cette mesure ne doit pas être généralisée à toutes les entreprises : son champ est expressément sectoriel et sa mise en œuvre doit être vérifiée dans l'ensemble du texte et des dispositions de recouvrement.

### Plan d'extraction Tunisie

| Domaine MIZANE | Texte de départ | Extraction requise avant implémentation |
|---|---|---|
| TVA | Code TVA + LF 2026 + textes non codifiés | Taux et opérations, territorialité, fait générateur, déduction, régimes, suspension et échéances |
| IS | Code IRPP/IS + LF 2026 | Taux par catégorie, contribution sectorielle, minimum, réintégrations, déficits, acomptes et déclaration |
| IRPP | Code IRPP/IS + LF 2026 | Barème en vigueur, catégories, déductions, retenue salariale, régimes forfaitaires et non-résidents |
| Retenues | Code IRPP/IS + procédures + notes communes | Assiettes, catégories, taux, seuils, obligations, attestations et imputations |
| Procédures | Code des droits et procédures fiscaux | Déclarations, paiement, contrôle, délais, pénalités, recours |
| Droits annexes | Enregistrement, timbre, fiscalité locale | Modules distincts de la TVA et de l'IS |

**Décision Tunisie :** les codes structurants et la loi de finances 2026 sont repérés auprès du Ministère des Finances. La page de présentation fiscale contient des informations synthétiques susceptibles de ne pas refléter toutes les modifications récentes ; elle sert à repérer les thèmes, jamais de source finale de paramétrage. La loi de finances 2026 et les textes codifiés consolidés doivent être rapprochés article par article.

## 3. Règles communes de traitement documentaire

Pour chaque disposition retenue dans le moteur MIZANE, créer un enregistrement documentaire contenant au minimum :

- Pays et code d'impôt.
- Texte, numéro, date, article et paragraphe.
- URL officielle et fichier archivé.
- Date de publication et date d'entrée en vigueur.
- Période de validité et texte modificatif éventuel.
- Contribuables concernés, assiette, taux, seuil et arrondi.
- Conditions, exonérations, exceptions et justificatifs.
- Modalité de déclaration, paiement et échéance.
- Tests positifs, négatifs et de frontière.
- Statut de revue juridique et technique.

## 4. Décision de développement

Aucun taux ou échéance nouveau n'est introduit dans les moteurs Algérie ou Tunisie par ce dossier. Le prochain lot de code doit être produit à partir des PDF officiels téléchargés et d'une extraction d'articles documentée. Les profils DZ et TN restent non activés jusqu'à ce que la matrice de couverture et les tests soient complets.

## 5. Sources consultées

- DGI Algérie, publication des codes fiscaux 2026 : https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/codes-fiscaux-fr
- DGI Algérie, loi de finances 2026 : https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/publication-de-la-loi-de-finances-2026
- DGI Algérie, communiqué fiscal LF 2026 : https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/communique-general-des-dispositions-fiscales-de-la-loi-de-finances-2026
- Ministère des Finances tunisien, cadre réglementaire : https://www.finances.gov.tn/fr/cadre-reglementaire-6
- Ministère des Finances tunisien, loi de finances 2026 : https://www.finances.gov.tn/fr/document/loi-des-finances-pour-lannee-2026-ar
- Journal officiel tunisien, loi n° 17 de 2025 (LF 2026), PDF officiel : https://www.finances.gov.tn/sites/default/files/2026-01/115725.pdf


## 6. Extraction ciblée des dispositions 2026 vérifiables

### 6.1 Algérie — IBS, article 150 du CIDTA 2026 (contrôle documentaire encore requis)

La page officielle de la DGI consacrée à l'IBS confirme expressément les taux de l'article 150 du CIDTA et le taux réduit de 10 % applicable aux bénéfices réinvestis sous conditions. Une copie de consultation du CIDTA 2026 permet de rapprocher la numérotation de l'article. La loi de finances 2026 et les régimes particuliers restent à vérifier avant l'activation d'un calculateur. Les taux généraux publiés par la DGI sont :

| Catégorie d'activité | Taux reproduit à l'article 150 |
|---|---:|
| Production de biens | 19 % |
| Bâtiment, travaux publics et hydraulique, activités touristiques et thermales (hors agences de voyages) | 23 % |
| Autres activités | 26 % |

La DGI confirme également le taux réduit de 10 % pour les bénéfices réinvestis dans des équipements de production ou dans une participation d'au moins 90 % au capital d'une autre société, sous condition de conservation des investissements pendant cinq ans. La page DGI constitue une confirmation institutionnelle des taux affichés, mais ne remplace pas le rapprochement complet du CIDTA 2026, de la loi de finances 2026, des conditions d'éligibilité, des activités mixtes et des règles de minimum. **Les taux sont donc documentés, mais aucune règle automatisée n'est activée.**

Contrôles bloquants avant implémentation :
1. Télécharger la version CIDTA 2026 depuis le portail officiel DGI et comparer mot à mot l'article 150 et ses notes de modification.
2. Lire la loi n° 25-17 du 14 décembre 2025 portant loi de finances 2026 dans le Journal officiel n° 88 et relever toute disposition affectant l'IBS.
3. Définir précisément la qualification de chaque activité, les activités mixtes, les établissements stables, les régimes dérogatoires et les éventuelles retenues.
4. Construire les tests de frontière et les tests négatifs avant d'exposer le calculateur.

Sources de travail :
- CIDTA 2026, copie de consultation non substitutive au texte DGI : https://www.a-tla.org/sites/default/files/2026-05/Algeria%20-%20Code%20des%20Imp%C3%B4ts%20Directs%20et%20Taxes%20Assimil%C3%A9es%202026%20C.pdf
- Loi n° 25-17 du 14 décembre 2025, Journal officiel algérien n° 88 : https://www.douane.gov.dz/IMG/pdf/loi_de_finance_2026.pdf
- DGI, page officielle IBS (article 150, taux par activité et réinvestissement) : https://www.mfdgi.gov.dz/fr/professionnels/services-pro/regime-reel/ibs
- Portail officiel DGI pour la confrontation avec le CIDTA publié : https://www.mfdgi.gov.dz/fr/a-propos/actu-fr/codes-fiscaux-fr

### 6.2 Tunisie — contribution sectorielle de l'article 20 de la LF 2026

La loi n° 2025-17 du 12 décembre 2025, publiée au JORT n° 148, introduit à l'article 20 une contribution sectorielle due par les catégories expressément énumérées : banques et établissements financiers, entreprises d'assurance et de réassurance (y compris les formes takaful visées), opérateurs de réseaux de télécommunications et concessionnaires automobiles.

Le texte prévoit :
- une entrée en application à partir du 1er janvier 2026 ;
- une assiette égale aux bénéfices servant de base au calcul de l'impôt sur les sociétés ;
- un taux de 4 % ;
- un minimum de 10 000 TND ;
- un paiement selon les mêmes délais et modalités que l'IS ;
- la non-déductibilité de cette contribution de la base de l'IS.

**Qualification fonctionnelle :** il s'agit d'une contribution additionnelle sectorielle distincte de l'IS, et non d'un taux général d'IS de 4 %. Elle ne doit être proposée que si la catégorie juridique du contribuable et son appartenance au champ de l'article sont confirmées. Le texte français du JORT consulté est une traduction d'information ; le JORT précise que seul le texte arabe fait foi. Une validation finale doit donc confronter le texte arabe officiel et les règles de recouvrement applicables.

Sources :
- JORT n° 148, loi n° 2025-17, article 20 et article 110 : https://jort.tn/view/journal-officiel/fr/2025/148/loi-2025-17/
- PDF publié par le Ministère des Finances tunisien : https://www.finances.gov.tn/sites/default/files/2026-01/115725.pdf
- Fiche officielle du Ministère des Finances : https://www.finances.gov.tn/fr/document/loi-des-finances-pour-lannee-2026-ar

### 6.3 Décision d'implémentation après extraction

| Pays | Disposition repérée | Niveau de preuve actuel | Décision moteur |
|---|---|---|---|
| Algérie | IBS, CIDTA art. 150 : 19 %, 23 %, 26 % selon activité | Copie consolidée de consultation ; confrontation au CIDTA officiel DGI et à la LF 2026 non achevée | Aucun taux activé ; statut recherche/revue |
| Tunisie | Contribution sectorielle LF 2026, art. 20 : 4 %, minimum 10 000 TND | Texte JORT traduit et PDF ministériel repérés ; texte arabe et modalités complètes à confronter | Aucun calculateur activé ; règle à spécifier et tester séparément de l'IS |

Aucune de ces extractions ne modifie le moteur fiscal. La prochaine livraison de code ne pourra commencer qu'après la vérification des textes primaires, la définition des catégories d'assujettis et la rédaction des cas de tests.

## 7. Algérie — premier module TVA limité (2026)

La DGI a actualisé sa fiche officielle TVA le 23 février 2026. Elle confirme le taux normal de 19 %, le taux réduit de 9 % et précise que le taux réduit ne s'applique qu'aux produits, biens, travaux, opérations et services énumérés à l'article 23 du Code des taxes sur le chiffre d'affaires. La DGI distingue également les opérations exonérées des opérations taxables et renvoie aux articles 8 à 13 du CTCA ; la loi de finances 2026, article 92, a élargi le champ des exonérations.

### Périmètre effectivement implémenté

| Élément | Traitement MIZANE | Limite explicite |
|---|---|---|
| TVA au taux normal | 19 %, calcul disponible | Référentiel en revue juridique ; résultat signalé comme tel |
| TVA au taux réduit | 9 %, calcul soumis à confirmation explicite d'éligibilité | L'utilisateur doit confirmer l'appartenance exacte de l'opération à l'article 23 ; aucune qualification automatique par produit/service |
| Exonérations | Non calculées | Articles 8 à 13 et modifications LF 2026 à extraire avant paramétrage |
| Déductions et prorata | Non automatisés | Pièces, affectation, restrictions et plafonds de l'article 29/30 à modéliser séparément |
| Déclaration G50 et échéances | Non automatisées | Le calendrier mensuel et les situations particulières doivent être implémentés dans un lot distinct |
| IBS, IRG, retenues | Désactivés | Les faits fiscaux restent informatifs ; aucune liquidation n'est possible |

Le profil DZ passe de `research_required` à `review_required` pour le seul module `VAT`. Le statut ne signifie pas une certification juridique complète : les résultats portent un avertissement de revue, le taux réduit exige une confirmation explicite, et aucun autre impôt n'est activé. Les règles sont datées du 1er janvier 2026, sous réserve de la validation complète des dispositions transitoires et des textes consolidés.

### Références officielles

- DGI, TVA — fiche actualisée le 23 février 2026 : https://www.mfdgi.gov.dz/fr/professionnels/services-pro/regime-reel/la-taxe-sur-la-valeur-ajoutee
- DGI, version arabe de la fiche TVA : https://www.mfdgi.gov.dz/professionnels-ar/identifier-regime-fiscal-ar/regime-reel-ar/tva-ar
- Loi n° 25-17 du 14 décembre 2025 portant loi de finances 2026, Journal officiel n° 88 : https://www.douane.gov.dz/IMG/pdf/loi_de_finance_2026.pdf

### Tests de garde-fous

Les tests couvrent le calcul standard à 19 %, le refus du taux réduit à 9 % sans confirmation, le calcul à 9 % après confirmation, l'avertissement `reviewRequired`, ainsi que le blocage de l'IBS. Ils vérifient aussi que la Tunisie, la Libye et l'Égypte restent non activées.

**Décision :** ce lot ouvre uniquement un calcul de TVA indicatif en Algérie. Il ne produit pas de déclaration officielle et ne constitue pas une certification de conformité fiscale.