# MIZANE — Registre de recherche des calendriers fiscaux, phase 1

**Périmètre :** 17 juridictions  
**État :** repérage initial des sources officielles ; aucune échéance nouvelle n'est activée par ce document.  
**Règle :** une page institutionnelle de calendrier, un CGI ou un guide ancien ne suffit pas à publier une échéance 2026 sans vérifier son champ, sa date d'effet, les catégories de contribuables et les éventuelles modifications.

## 1. Sources repérées et niveau de préparation

| Juridiction | Source institutionnelle repérée | État de recherche | Décision |
|---|---|---|---|
| Bénin (BJ) | [CGI 2026 — DGI](https://api.impots.bj/media/6984ebbbb7bc0_B%C3%A9nin-Code%20G%C3%A9n%C3%A9ral%20des%20Imp%C3%B4ts%202026.pdf) | Le CGI 2026 contient des échéances par impôt (notamment déclaration annuelle IS et reversement de certaines retenues). Il faut extraire chaque obligation et distinguer déclaration, paiement et régime. | Source primaire repérée ; extraction article par article requise. |
| Burkina Faso (BF) | Portail DGI / service ESINTAX (adresse du portail fiscal à confirmer) | Aucun calendrier officiel 2026 exploitable n'a été confirmé dans le repérage initial. | research_required. |
| Cap-Vert (CV) | [DNRE — portail institutionnel](https://www.mf.gov.cv/web/dnre) | Calendrier annuel et périodicités par régime à confirmer dans les publications DNRE/Boletim Oficial. | research_required. |
| Côte d’Ivoire (CI) | [Calendrier des obligations fiscales — DGI](https://www.dgi.gouv.ci/assets/documents/CALENDRIER.pdf) ; [BODGI 2026](https://www.dgi.gouv.ci/assets/documents/EBOOK/BODGI_2026/files/basic-html/page144.html) ; [Annexe fiscale 2026](https://www.dgi.gouv.ci/assets/documents/EBOOK/ANNEXE_FISCALE_2026/files/basic-html/page121.html) | Un calendrier DGI existe, mais le PDF général est ancien ; les publications 2026 modifient certaines échéances et doivent être rapprochées obligation par obligation. | Source partielle ; ne pas activer le calendrier historique tel quel. |
| Gambie (GM) | Gambia Revenue Authority (adresse du portail à confirmer) | Calendrier fiscal 2026 détaillé non confirmé ; barèmes et fréquence PAYE/WHT doivent être rapprochés des textes en vigueur. | research_required. |
| Ghana (GH) | [Tax Calendar — GRA](https://gra.gov.gh/online-tools/tax-calendar/) | Calendrier institutionnel dynamique repéré ; il présente des obligations récurrentes (PAYE/WHT, accises, VAT/NHIL) et des dates de fin de mois variables. Il reste à identifier les catégories de redevables et à archiver la version datée. | Source officielle disponible ; extraction datée et qualification requises. |
| Guinée (GN) | [Direction générale des impôts](https://dgi.gov.gn/) | Calendrier 2026 et échéances par catégorie non confirmés dans le repérage initial. | research_required. |
| Guinée-Bissau (GW) | [Ministério das Finanças](https://www.mef.gw/) | Calendrier officiel IVA/Contribuição Industrial et échéances ACI à retrouver dans les textes et publications de la Direcção-Geral das Contribuições e Impostos. | research_required. |
| Liberia (LR) | [Liberia Revenue Authority](https://lra.gov.lr/) | Calendrier GST/PAYE/WHT 2026 non confirmé. La distinction GST/VAT et les échéances propres aux régimes doivent être documentées. | research_required. |
| Mali (ML) | [Direction générale des impôts](https://www.dgi.gouv.ml/) | Calendrier officiel 2026 et obligations par régime à confirmer dans les publications DGI et la LF 2026. | research_required. |
| Mauritanie (MR) | [Calendrier des obligations et paiements — DGI](https://impots.gov.mr/DGI/particuliers/calendrier_obligations_paiement.html) ; [édition professionnelle](https://impots.gov.mr/DGI/professionnels/calendrier_obligations_paiement.html) | Page institutionnelle détaillée repérée, mais son introduction vise les revenus à compter du 1er janvier 2020. Il faut vérifier les modifications des lois de finances postérieures et les règles de report. | Source historique officielle ; revalidation 2026 obligatoire. |
| Niger (NE) | [Direction générale des impôts — portail institutionnel](https://www.impots.ne/) | Le CGI 2025, le nouveau CGI et les textes financiers/rectificatifs 2026 doivent être rapprochés avant d'établir un calendrier. | research_required. |
| Nigeria (NG) | [Nigeria Revenue Service](https://www.nrs.gov.ng/) ; [ancien guide FIRS — Filing Tax Returns](https://old.firs.gov.ng/wp-content/uploads/2020/11/FILING-TAX-RETURNS.pdf) | Des guides FIRS antérieurs indiquent des échéances historiques, mais ils précèdent le Nigeria Tax Act 2025 et la transition institutionnelle. Ils ne peuvent pas servir seuls de calendrier 2026. | Source historique uniquement ; aucune échéance activée. |
| Sénégal (SN) | [Échéances fiscales — DGID](https://www.dgid.sn/) | La DGID publie des échéances annuelles et mensuelles/trimestrielles sur son portail. Il faut archiver la version, vérifier les catégories et rapprocher CGI 2025/LF 2026. | Source officielle disponible ; qualification et versionnement requis. |
| Sierra Leone (SL) | National Revenue Authority (adresse du portail à confirmer) | Calendrier GST/PAYE/WHT 2026 et modifications Finance Act 2026 à vérifier. | research_required. |
| Togo (TG) | [Office Togolais des Recettes](https://www.otr.tg/) | Calendrier 2026 par régime, impôt et centre fiscal non confirmé dans le repérage initial. | research_required. |
| Tchad (TD) | Ministère des Finances et du Budget (URL institutionnelle à confirmer) | Calendrier d'application du CGI 2026/LF 2026, notamment obligations TVA, IS, IRPP et retenues, à extraire des textes et circulaires. | research_required. |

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
