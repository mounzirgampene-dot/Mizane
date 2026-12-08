# MIZANE — Registre de recherche des calendriers fiscaux, phase 1

**Périmètre :** 17 juridictions  
**État :** repérage initial des sources officielles ; aucune échéance nouvelle n'est activée par ce document.  
**Règle :** une page institutionnelle de calendrier, un CGI ou un guide ancien ne suffit pas à publier une échéance 2026 sans vérifier son champ, sa date d'effet, les catégories de contribuables et les éventuelles modifications.

## 1. Sources repérées et niveau de préparation

| Juridiction | Source institutionnelle repérée | État de recherche | Décision |
|---|---|---|---|
| Bénin (BJ) | [CGI 2026 — DGI](https://api.impots.bj/media/6984ebbbb7bc0_B%C3%A9nin-Code%20G%C3%A9n%C3%A9ral%20des%20Imp%C3%B4ts%202026.pdf) | Le CGI 2026 contient des échéances par impôt (notamment déclaration annuelle IS et reversement de certaines retenues). Il faut extraire chaque obligation et distinguer déclaration, paiement et régime. | Source primaire repérée ; extraction article par article requise. |
| Burkina Faso (BF) | [CGI 2026 — DGI](https://dgi.bf/verification/CGI) | Déclaration annuelle du résultat au 30 avril (art. 95, sociétés clôturant au 31 décembre) ; IRF et retenues locatives au 10 du mois suivant (art. 127 et 215–219). | Calendrier partiel ajouté en `review_required` ; vérifier les régimes, montants trimestriels faibles et jours non ouvrés. |
| Cap-Vert (CV) | [DNRE — portail institutionnel](https://www.mf.gov.cv/web/dnre) | Calendrier annuel et périodicités par régime à confirmer dans les publications DNRE/Boletim Oficial. | research_required. |
| Côte d’Ivoire (CI) | [Calendrier des obligations fiscales — DGI](https://www.dgi.gouv.ci/assets/documents/CALENDRIER.pdf) ; [BODGI 2026](https://www.dgi.gouv.ci/assets/documents/EBOOK/BODGI_2026/files/basic-html/page144.html) ; [Annexe fiscale 2026](https://www.dgi.gouv.ci/assets/documents/EBOOK/ANNEXE_FISCALE_2026/files/basic-html/page121.html) | Un calendrier DGI existe, mais le PDF général est ancien ; les publications 2026 modifient certaines échéances et doivent être rapprochées obligation par obligation. | Source partielle ; ne pas activer le calendrier historique tel quel. |
| Gambie (GM) | [GRA — Domestic Taxes Department](https://www.gra.gm/dtd) ; [FAQ Domestic Taxes](https://www.gra.gm/domestic-faqs) | CIT/PIT annuels au 31 mars ; PAYE, VAT, FBT et WHT mensuels 15 jours après fin de mois ; déclaration trimestrielle 15 jours après fin de trimestre. | Calendrier partiel ajouté en `review_required` ; les échéances de paiement distinctes, jours non ouvrés et règles fiscales sous-jacentes restent à contrôler. |
| Ghana (GH) | [Tax Calendar — GRA](https://gra.gov.gh/online-tools/tax-calendar/) ; [PAYE — GRA](https://gra.gov.gh/domestic-tax/tax-types/paye/) ; [VAT — GRA](https://gra.gov.gh/domestic-tax/tax-types/vat-withholding/) ; [CIT — GRA](https://gra.gov.gh/domestic-tax/tax-types/corporate-income-tax/) ; [Income Tax FAQ — GRA](https://gra.gov.gh/income-tax-faq/) | Les pages officielles précisent PAYE/WHT au 15 du mois suivant, VAT/NHIL/GETFund au dernier jour ouvrable du mois suivant, acomptes CIT au dernier jour de chaque trimestre et déclaration annuelle dans les quatre mois après la fin de la période de base. Le moteur MIZANE les propose en brouillon ; jours fériés et reports exceptionnels restent à contrôler. | Source officielle intégrée en couverture partielle ; échéances `review_required`. |
| Guinée (GN) | [Direction générale des impôts](https://dgi.gov.gn/) | Calendrier 2026 et échéances par catégorie non confirmés dans le repérage initial. | research_required. |
| Guinée-Bissau (GW) | [Ministério das Finanças](https://www.mef.gw/) | Calendrier officiel IVA/Contribuição Industrial et échéances ACI à retrouver dans les textes et publications de la Direcção-Geral das Contribuições e Impostos. | research_required. |
| Liberia (LR) | [LRA — Tax Education](https://www.lra.gov.lr/domestic-tax/tax-education/) ; [Business Tax Kinds](https://revenue.lra.gov.lr/domestic-tax-profile/businesstaxkinds/) | Retenues salaires et catégories listées au 10 du mois suivant ; GST et accises au 21e jour après fin de mois ; CIT/PIT annuels au 31 mars. | Calendrier partiel ajouté en `review_required` ; les pages institutionnelles sont anciennes et doivent être rapprochées des textes et avis 2026. GST reste distinct de VAT. |
| Mali (ML) | [Direction générale des impôts](https://www.dgi.gouv.ml/) | Calendrier officiel 2026 et obligations par régime à confirmer dans les publications DGI et la LF 2026. | research_required. |
| Mauritanie (MR) | [Calendrier des obligations et paiements — DGI](https://impots.gov.mr/DGI/particuliers/calendrier_obligations_paiement.html) ; [édition professionnelle](https://impots.gov.mr/DGI/professionnels/calendrier_obligations_paiement.html) | Page institutionnelle détaillée repérée, mais son introduction vise les revenus à compter du 1er janvier 2020. Il faut vérifier les modifications des lois de finances postérieures et les règles de report. | Source historique officielle ; revalidation 2026 obligatoire. |
| Niger (NE) | [CGI 2025 — DGI](https://www.impots.gouv.ne/media/telech/LIVRE%201%20ET%202%20ENTIER%20CGI%202025.pdf) ; [Loi de finances 2026 — DGI](https://www.dgi.gouv.ne/index.php/component/phocadownload/category/165-loi-de-finances-2026) ; [Ordonnance 2026-45 — première rectification](https://www.dgi.gouv.ne/index.php/archives-textes-portant-organisation/file/1351-ordonnance-n-2026-45-premiere-rectification-de-la-loi-de-finances-2026) ; [CNSS — taux et assiette](https://cnss.ne/missions-valeurs/) | Le CGI 2025 documente l'ITS aux art. 50–66 et la retenue mensuelle par l'employeur à l'art. 1055 ; l'art. 60 fixe notamment les déductions de pension et frais professionnels, l'art. 61 l'arrondi au millier inférieur, l'art. 64 les charges de famille et l'art. 66 le barème mensuel. La LF 2026 (Ordonnance 2025-44) et sa rectification 2026-45 doivent être lues dans leur version intégrale consolidée : le détail des changements de base et d'abattements familiaux n'est pas encore vérifié sur le texte primaire exploitable. La CNSS publie un taux global de 21,65 % et un plafond annuel de 6 000 000 FCFA, à revalider avec les textes d'application 2026. | research_required ; aucun calculateur ITS/paie ni échéance n'est activé avant validation complète du CGI 2026 et de la rectification. |
| Nigeria (NG) | [Nigeria Tax Administration Act 2025, art. 21 et 107](https://www.nrs.gov.ng/uploads/NIGERIA_TAX_ADMINISTRATION_ACT_2025_8c945071a7.pdf) | Déclaration TVA au 21 du mois suivant (art. 21) ; reversement des retenues au 21 du mois suivant (art. 107). L'exemption des petites entreprises en TVA est expressément prévue à l'art. 21(4)–(9). | Calendrier partiel ajouté en `review_required` ; la portée de l'exemption small business et les exceptions doivent être contrôlées avant validation. |
| Sénégal (SN) | [DGID — Échéances fiscales](https://www.dgid.sn/) | TVA, VRS/BRS et retenues loyers au 15 du mois ; premier acompte IS/IR au 15 février ; déclaration de résultat et deuxième acompte au 30 avril ; solde au 15 juin. | Calendrier partiel ajouté en `review_required` ; archiver la version officielle et contrôler les catégories, périodes et règles de report. |
| Sierra Leone (SL) | National Revenue Authority (adresse du portail à confirmer) | Calendrier GST/PAYE/WHT 2026 et modifications Finance Act 2026 à vérifier. | research_required. |
| Togo (TG) | [Office Togolais des Recettes](https://www.otr.tg/) | Calendrier 2026 par régime, impôt et centre fiscal non confirmé dans le repérage initial. | research_required. |
| Tchad (TD) | [DGI — CGI 2026](https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf) | Pour les entreprises clôturant au 31 décembre, acomptes IS repérés aux 15 mai, 15 août et 15 novembre (art. 843 dans l'extrait indexé). | Acomptes IS ajoutés en `review_required` ; extraction complète du chapitre, assiette, fréquence et reports encore requis. |

## 2. Décisions de modélisation

Chaque échéance intégrée devra enregistrer au minimum :

- juridiction, code d'impôt et catégorie de contribuable ;
- périodicité et période concernée ;
- distinction entre date limite de déclaration et date limite de paiement ;
- date fixe ou règle de calcul (jour du mois, fin de mois, trimestre, exercice) ;
- règle de report lorsque l'échéance tombe un jour non ouvré ;
- texte primaire, article, autorité, URL, date de publication et date d'effet ;
- date de dernière vérification et statut `active`, `review_required` ou `research_required`.

Les échéances dépendant du chiffre d'affaires, du régime, du centre fiscal, du type d'activité, de la taille de l'entreprise ou du mode de déclaration ne doivent pas être réduites à une date unique.

## 3. Échéances qui ne doivent pas être activées à ce stade

1. Les dates issues d'anciens calendriers ivoiriens sans rapprochement avec les textes 2026.
2. Les échéances mauritaniennes affichées dans une page de référence historique sans revue des lois de finances postérieures à 2020.
3. Les dates nigérianes issues des anciens guides FIRS, tant que leur compatibilité avec le Nigeria Tax Act 2025 et les textes d'administration 2026 n'est pas établie.
4. Toute échéance non sourcée ou qui ne précise pas la catégorie de contribuable et l'obligation concernée.

## 4. Prochaine étape

Transformer les sources officielles confirmées en fiches d'obligations atomiques, les vérifier pays par pays, puis les intégrer dans un registre de calendrier commun. Jusqu'à cette validation, l'interface internationale doit afficher clairement « calendrier officiel non paramétré / en revue » plutôt que fabriquer des échéances.


## 5. Intégration effective dans le moteur MIZANE

Le moteur `buildInternationalTaxCalendar()` est désormais relié au registre déclaratif international. Au 8 décembre 2026, sept profils disposent d'échéances dynamiques partielles : GH, BF, GM, LR, NG, SN et TD. Toutes sont générées en `review_required`. Les sources, périodes, champs et limites figurent dans le registre ci-dessus et dans le code.

Les dix autres juridictions restent explicitement `research_required` : BJ, CV, CI, GN, GW, ML, MR, NE, SL et TG. Aucun jour de dépôt ou de paiement n'est extrapolé depuis un pays voisin, un calendrier secondaire ou une année antérieure. Le Liberia conserve une réserve particulière : la page LRA utilisée est ancienne et exige une confirmation 2026. Le registre manuel des déclarations reste accessible pour enregistrer les échéances confirmées par l'entreprise.

Sources GRA utilisées pour l'intégration :
- PAYE : https://gra.gov.gh/domestic-tax/tax-types/paye/
- VAT : https://gra.gov.gh/domestic-tax/tax-types/vat-withholding/
- CIT : https://gra.gov.gh/domestic-tax/tax-types/corporate-income-tax/
- Déclaration annuelle : https://gra.gov.gh/income-tax-faq/
- Calendrier mensuel : https://gra.gov.gh/online-tools/tax-calendar/


### Dossier Niger — preuve primaire disponible, calculateur toujours bloqué

Le CGI officiel 2025 (DGI) donne le cadre ITS : rémunérations imposables aux articles 50–55, déductions de pension plafonnées à 6 % et frais professionnels de 13 % à l'article 60, arrondi mensuel au millier inférieur à l'article 61, charges de famille aux articles 64–65, barème progressif mensuel à l'article 66, retenue mensuelle par l'employeur à l'article 1055. La Loi de finances 2026 est publiée sur le portail DGI sous l'Ordonnance n°2025-44 ; la première rectification est publiée sous l'Ordonnance n°2026-45 du 14 septembre 2026. Les documents officiels sont repérés, mais leur texte intégral consolidé n'a pas encore été vérifié dans un format exploitable pour confirmer les nouvelles règles d'assiette et les abattements familiaux. La CNSS publie une assiette plafonnée à 6 000 000 FCFA par an et un taux global de 21,65 % (8,40 % prestations familiales, 1,75 % accidents du travail, 11,50 % pensions réparties entre 6,25 % employeur et 5,25 % salarié) ; la période de validité et les mesures complémentaires 2026 restent à contrôler.

**Décision produit :** ne pas raccorder un calculateur ITS/paie nigérien ni publier une échéance tant que le CGI 2026 consolidé, l'Ordonnance 2026-45 et les textes CNSS/ANPE applicables n'ont pas été rapprochés article par article. Les sources secondaires ne remplacent pas cette vérification.


## 6. Revue documentaire complémentaire — 6 décembre 2026

Cette revue améliore le repérage des sources et la qualification des échéances. Elle ne vaut pas activation automatique dans le moteur : les dates ci-dessous doivent encore être rapprochées des articles applicables, des catégories de contribuables, des dates d'effet et des règles de report.

| Juridiction | Constat issu des sources institutionnelles | Décision de conformité |
|---|---|---|
| Burkina Faso | Le CGI 2026 publié par la DGI prévoit notamment des déclarations annuelles de résultat au 30 avril pour certaines sociétés et des obligations mensuelles de déclaration/paiement au 10 pour certaines retenues (notamment art. 127). Les obligations varient selon la taxe et le régime. | Source primaire 2026 confirmée. Extraire chaque obligation avec son article et ses conditions ; ne pas créer une date mensuelle universelle. |
| Gambie | La page officielle GRA « Domestic Taxes Department » indique le 31 mars pour les déclarations annuelles CIT/PIT et 15 jours après la fin du mois pour PAYE, VAT, FBT et WHT. La FAQ officielle confirme ces délais. | Source institutionnelle actuelle repérée. Vérifier les textes sous-jacents, les échéances de paiement distinctes du dépôt et les éventuels avis 2026 avant activation. |
| Liberia | La page officielle LRA « Tax Education » indique le 10 du mois suivant pour les retenues salariales et plusieurs WHT, et le 21 pour GST. La page « Important Dates » distingue également des échéances mensuelles, mais son rendu ne permet pas de rattacher sans ambiguïté chaque date à chaque obligation. | Ne pas uniformiser. Construire une matrice par taxe à partir du Revenue Code et des avis LRA en vigueur ; conserver un point de contrôle documentaire sur les pages qui se recoupent imparfaitement. |
| Mali | Le portail DGI affiche un rappel général invitant les contribuables à effectuer leurs déclarations mensuelles avant le 15. La page de procédure ITS indique aussi un reversement au plus tard le 15 du mois suivant. | Indice institutionnel utile, mais préciser les impôts, régimes et dates de paiement distinctes à partir du CGI et de la loi de finances 2026. |
| Mauritanie | Le calendrier officiel détaillé annonce expressément qu'il vise les revenus perçus à compter du 1er janvier 2020. Il donne notamment le 15 du mois suivant pour ITS, TVA et plusieurs retenues, et le 31 mars N+1 pour certaines déclarations annuelles. | Source officielle mais historique. Aucune échéance ne doit être promue en active 2026 avant rapprochement avec les lois de finances et textes modificatifs postérieurs à 2020. |
| Sénégal | Le portail DGID affiche un calendrier annuel (notamment 15 février, 30 avril et 15 juin pour certaines obligations IS/IR) et des obligations mensuelles au 15, notamment TVA et retenues. Le portail publie par ailleurs des actualités datées de 2026. | Source institutionnelle actuelle repérée. Archiver une version datée et relier chaque échéance à la catégorie, au type de taxe et à l'article du CGI/LF 2026 avant activation. |
| Tchad | Le CGI 2026 officiel fixe, pour les entreprises clôturant au 31 décembre, les acomptes d'IS aux 15 mai, 15 août et 15 novembre ; pour les clôtures en cours d'année, les échéances sont calculées par rapport au mois de clôture (art. 843 dans l'extrait indexé). | Source primaire 2026 repérée. Extraire le chapitre complet et vérifier les dispositions de paiement, les acomptes déjà versés et les règles de report avant codage. |
| Côte d’Ivoire | Le calendrier DGI disponible dans les résultats de recherche est un document ancien (publication indexée depuis environ dix ans), alors que le portail DGI met à disposition le CGI, la doctrine et l'annexe fiscale 2026. | Le calendrier historique ne doit pas être utilisé comme calendrier 2026. Reconstituer les échéances à partir du CGI 2026, de l'annexe fiscale et des avis/circulaires de l'année. |
| Guinée | La bibliothèque documentaire DGI référence un « Précis fiscal 2026 » daté du 24 avril 2026. | Télécharger et contrôler le document primaire, puis vérifier les échéances par impôt et contribuable. Aucun calendrier automatique n'est activé à ce stade. |

### Sources institutionnelles consultées

- Burkina Faso — DGI, CGI 2026 et lois de finances : https://dgi.bf/lois/ ; CGI : https://dgi.bf/verification/CGI
- Gambie — GRA, Domestic Taxes Department : https://www.gra.gm/dtd ; FAQ : https://www.gra.gm/domestic-faqs
- Liberia — LRA, Tax Education : https://www.lra.gov.lr/domestic-tax/tax-education/ ; Important Dates : https://revenue.lra.gov.lr/important-dates/
- Mali — DGI : https://www.dgi.gouv.ml/ ; déclarations et paiement : https://www.dgi.gouv.ml/faire-une-declaration-et-payer-ses-impots/
- Mauritanie — DGI, calendrier des obligations : https://impots.gov.mr/DGI/particuliers/calendrier_obligations_paiement.html
- Sénégal — DGID : https://www.dgid.sn/
- Tchad — DGI, CGI 2026 : https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf
- Côte d’Ivoire — DGI : https://www.dgi.gouv.ci/ ; calendrier historique : https://www.dgi.gouv.ci/assets/documents/formulaire_unique/Calendrier_des_obligations_fiscales_FUDP.pdf
- Guinée — DGI, bibliothèque documentaire : https://dgi.gov.gn/document-library/

**Règle maintenue :** une page de calendrier, même officielle, ne suffit pas si elle ne précise pas l'année d'effet, la catégorie de contribuable et la différence entre dépôt et paiement. Les dates restent « research_required » tant que la preuve juridique correspondante n'est pas archivée.


## 7. Revue documentaire complémentaire — seconde tranche — 6 décembre 2026

| Juridiction | Constat issu des sources institutionnelles ou du texte primaire | Décision de conformité |
|---|---|---|
| Bénin | Le CGI 2026 officiel est disponible. L'article 594 traite de l'exigibilité des impositions après notification du titre de perception ; des fiches institutionnelles citent, pour des retenues spécifiques, le 10 du mois suivant (par exemple AIB et retenues sur certaines prestations). Ces délais ne sont pas interchangeables et l'article 594 ne constitue pas une date générale de dépôt déclaratif. | Source primaire 2026 confirmée. Extraire les articles de déclaration et paiement impôt par impôt ; ne pas transformer la règle de recouvrement de l'article 594 en échéance mensuelle universelle. |
| Cap-Vert | Le portail officiel DNRE expose les formulaires IVA, IRPS/IRPC et DPR, ainsi que les ressources REMPE. Les pages repérées ne donnent pas, dans les résultats consultés, un calendrier annuel 2026 complet et vérifiable. | Sources institutionnelles de formulaires confirmées, mais calendrier non établi. Rechercher les articles et portarias de délais avant toute activation. |
| Guinée-Bissau | La Loi n° 4/2022 institue le Code IVA ; le Despacho MF n° 130/GMF/2024 fixe l'application nationale au 1er janvier 2025. Le Code prévoit le dépôt de déclarations périodiques (art. 31), mais les échéances détaillées et la fréquence applicable à chaque catégorie doivent être extraites du texte complet et des instructions DGCI. | Source primaire et date d'application confirmées. Ne pas activer de date de déclaration avant extraction complète de l'article 31 et des règles particulières. |
| Nigeria | Le Nigeria Tax Administration Act 2025, art. 21, prévoit une déclaration TVA au plus tard le 21 du mois suivant ; les petites entreprises sont dispensées sous les conditions légales, avec possibilité d'option écrite. Le portail NRS référence les nouvelles lois fiscales 2025 et un calendrier fiscal. | Source primaire 2025 confirmée pour la TVA à compter de son entrée en vigueur. Implémenter seulement après validation de la date d'entrée en vigueur, du champ « small business » et des règles transitoires ; vérifier séparément les autres obligations. |
| Niger | Le CGI 2025, la loi de finances 2026 et l'Ordonnance n° 2026-45 sont repérés sur les portails officiels, mais la version consolidée complète permettant de contrôler les changements 2026 n'est pas encore disponible dans un format exploitable dans cette revue. | Maintenir research_required. Aucun calculateur ITS/paie ni calendrier automatisé tant que la consolidation légale et les textes CNSS/ANPE ne sont pas rapprochés. |
| Sierra Leone | Le portail NRA est la source institutionnelle de référence, mais aucun calendrier fiscal 2026 suffisamment détaillé et rattaché aux dispositions du Finance Act 2026 n'a été confirmé dans cette recherche. | Maintenir research_required. Ne pas reprendre des échéances historiques sans vérifier le Finance Act 2026, les règlements et les avis NRA. |
| Togo | Le CGI et les documents OTR accessibles donnent des repères historiques (notamment déclaration TVA au 15 du mois suivant dans des documents anciens), tandis que les circulaires repérées datent principalement de 2019 à 2023. Ces éléments ne certifient pas les délais applicables en 2026. | Maintenir research_required pour le calendrier 2026. Extraire le CGI mis à jour, le cahier fiscal 2026 et la loi de finances 2026, puis vérifier les délais par régime. |

### Sources complémentaires consultées

- Bénin — CGI 2026 : https://api.impots.bj/media/6984ebbbb7bc0_B%C3%A9nin-Code%20G%C3%A9n%C3%A9ral%20des%20Imp%C3%B4ts%202026.pdf
- Cap-Vert — DNRE, formulaires et ressources : https://www.mf.gov.cv/web/dnre/dgci-2 ; https://www.mf.gov.cv/web/dnre/dire%C3%A7%C3%A3o-geral-das-contribui%C3%A7%C3%B5es-e-impostos
- Guinée-Bissau — Code IVA et législation : https://alfandegas.mef.gw/legislacao/ ; mise en application TVA, Despacho 130/24 : https://alfandegas.mef.gw/d/
- Nigeria — Nigeria Tax Administration Act 2025 : https://www.nrs.gov.ng/uploads/NIGERIA_TAX_ADMINISTRATION_ACT_2025_8c945071a7.pdf ; portail NRS : https://www.nrs.gov.ng/page/nrs-act
- Niger — DGI, CGI et loi de finances 2026 : https://www.dgi.gov.ne/index.php/component/phocadownload/category/165-loi-de-finances-2026
- Sierra Leone — National Revenue Authority : https://nra.gov.sl/tax-laws
- Togo — OTR, CGI et documentation : https://www.otr.tg/index.php/fr/documentation/sur-les-impots/code-general-des-impots.html ; circulaires : https://www.otr.tg/index.php/fr/documentation/sur-les-impots/circulaires/circulaires-externes-1.html

**Conclusion de la seconde tranche :** le Nigeria et la Guinée-Bissau disposent désormais d'une base légale plus précisément identifiée pour poursuivre l'extraction des obligations ; le Bénin dispose du CGI 2026. Le Cap-Vert, le Niger, la Sierra Leone et le Togo restent bloqués pour l'activation automatique des calendriers tant que les échéances applicables en 2026 ne sont pas établies article par article.


## 8. Calendriers partiels intégrés dans le moteur — 8 décembre 2026

La version `2026.12.2` de `buildInternationalTaxCalendar()` ajoute des obligations documentées pour six juridictions en plus du Ghana :

| Juridiction | Obligations créées | Règle principale | Statut |
|---|---|---|---|
| Burkina Faso | CIT annuel, IRF mensuel | 30 avril ; 10 du mois suivant | `review_required` |
| Gambie | CIT/PIT annuel, PAYE, VAT, FBT, WHT, déclaration trimestrielle | 31 mars ; 15 jours après fin de mois/trimestre | `review_required` |
| Liberia | CIT/PIT annuel, retenues mensuelles, GST, accises | 31 mars ; 10 ou 21 du mois suivant selon taxe | `review_required` |
| Nigeria | TVA mensuelle, reversement WHT | 21 du mois suivant, avec exemption small business TVA à qualifier | `review_required` |
| Sénégal | TVA, VRS/BRS, retenues loyers, acomptes et solde IS/IR | 15 février, 30 avril, 15 juin et 15 du mois selon obligation | `review_required` |
| Tchad | Acomptes IS (clôture au 31 décembre) | 15 mai, 15 août, 15 novembre | `review_required` |

Toutes les dates sont présentées comme échéances de préparation en revue, non comme dates validées pour le dépôt automatique. Les jours fériés, reports, paiements distincts du dépôt, catégories de contribuables et modifications légales 2026 restent à vérifier. Pour le Liberia, la page LRA de référence est ancienne ; elle ne doit pas être promue sans confirmation par texte ou avis actuel.

Les dix juridictions suivantes restent sans échéance automatique : Bénin, Cap-Vert, Côte d'Ivoire, Guinée, Guinée-Bissau, Mali, Mauritanie, Niger, Sierra Leone et Togo. L'absence de calendrier pré-paramétré ne signifie pas absence d'obligation.
