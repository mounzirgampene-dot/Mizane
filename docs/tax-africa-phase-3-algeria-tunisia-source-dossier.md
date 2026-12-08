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
