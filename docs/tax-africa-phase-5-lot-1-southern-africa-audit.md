# MIZANE — Phase 5, lot 5.1 : audit juridique initial de l’Afrique australe

**Date de contrôle :** 8 décembre 2026  
**Branche :** `feat/phase5-southern-africa-audit-lot1`  
**Périmètre :** Afrique du Sud (ZA), Angola (AO), Botswana (BW), Eswatini (SZ), Lesotho (LS), Malawi (MW), Mozambique (MZ), Namibie (NA), Zambie (ZM) et Zimbabwe (ZW).

## 1. Conclusion exécutive

Les dix juridictions sont déjà présentes dans le référentiel fiscal et dans le sélecteur de pays. Ce lot ne les présente donc pas comme de nouveaux ajouts : il consolide l'état réel des profils existants, rapproche les publications institutionnelles disponibles et corrige une divergence désormais résolue pour le Botswana.

**Décision de sécurité : aucun nouveau calculateur n'est activé dans ce lot.** Les dix profils restent en `research_required`, avec `calculationModules: []`, `rules: []` et sans taux TVA par défaut dans le sélecteur. Les chiffres ci-dessous sont des faits documentaires ou des pistes de validation ; ils ne constituent pas une certification complète de toutes les obligations fiscales 2026/2027.

## 2. Matrice de contrôle des dix juridictions

| Pays | Devise | TVA/impôt indirect documenté | Statut de la preuve et réserve principale |
|---|---|---|---|
| Afrique du Sud (ZA) | ZAR | TVA 15 % ; IS 27 % | SARS confirme 15 % et le retrait des hausses envisagées ; seuil obligatoire d’immatriculation relevé à 2,3 millions ZAR au 1er avril 2026, seuil volontaire publié à 120 000 ZAR ; taux et régimes particuliers à contrôler séparément. |
| Angola (AO) | AOA | IVA 14 % général ; 7 % régime simplifié/hôtellerie éligible ; 5 % produits listés ; 1 % régime spécial Cabinda | Lei n.º 14/23, article 19, distingue les taux et les catégories. Les conditions, annexes, seuils et règles de retenue restent à consolider ; aucun calcul n’est activé. |
| Botswana (BW) | BWP | VAT 14 % depuis le 1er juillet 2026 | Value Added Tax Act 2026, Act No. 15 of 2026, §7(2), et S.I. No. 95 of 2026. La page TVA BURS qui affiche encore 12 % est obsolète par rapport à la loi nouvelle. |
| Eswatini (SZ) | SZL | VAT 15 % ; seuil obligatoire E900 000 | ERS confirme 15 % et le seuil d’immatriculation E900 000. Le taux CIT de 25 % est confirmé par l’Income Tax (Amendment) Act 2023, §39 et l’avis ERS 2026 ; l’ancienne page à 27,5 % est obsolète. |
| Lesotho (LS) | LSL | VAT 15 % en règle générale ; seuil obligatoire M2 000 000 | Legal Notice No. 69 of 2025 fixe le seuil à M2 000 000 ; le guide RSL VAT 101 de septembre 2026 le confirme. Les anciennes pages RSL à M850 000 sont obsolètes. Les catégories de taux particuliers restent à qualifier. |
| Malawi (MW) | MWK | VAT 17,5 % à compter du 30 décembre 2025 selon l’avis MRA | VAT (Amendment) (No. 2) Act 2025, Act No. 37, modifiant l’article 9 ; l’avis officiel MRA fixe les nouvelles mesures au 30 décembre 2025. Le seuil actuel d’immatriculation doit être confirmé séparément. |
| Mozambique (MZ) | MZN | IVA 16 % général ; 5 % limité aux services privés expressément visés | Lei n.º 22/2022, articles 17 et 17-A, fixe 16 % et limite le taux de 5 % aux services médicaux/enseignement/formation privés et leçons particulières répondant aux conditions. Lei n.º 10/2025 modifie le traitement de l’économie numérique ; réglementation et mise en œuvre à vérifier. |
| Namibie (NA) | NAD | VAT 15 % ; seuil obligatoire N$500 000 et inscription volontaire possible au-delà de N$200 000 | NamRA confirme les seuils et conditions d’inscription volontaire (établissement fixe, comptabilité et déclarations fiables). Le projet de baisse IS à 28 % en 2026/27 n’est pas certifié comme promulgué. |
| Zambie (ZM) | ZMW | VAT 16 % ; seuil obligatoire K800 000/an | ZRA confirme 16 % et publie dans son VAT Guide 2025 un seuil obligatoire de K800 000 et un seuil volontaire de K400 000 sous conditions ; les montants restent documentaires, faute de confirmation d’un texte 2026 plus récent. |
| Zimbabwe (ZW) | ZWG | VAT 15,5 % depuis le 1er janvier 2026 ; seuil obligatoire US$25 000 ou ZiG équivalent/12 mois | ZIMRA publie le seuil de US$25 000 ou équivalent ZiG sur 12 mois ; les catégories de déclaration restent distinctes du seuil d’immatriculation et le time-of-supply doit être respecté. |

## 3. Résolution juridique majeure — Botswana

Les anciennes fiches MIZANE opposaient le taux de 14 % mentionné dans les documents budgétaires à une page BURS encore affichée à 12 %. Cette divergence est désormais résolue au niveau du taux standard : le texte primaire, le **Value Added Tax Act, 2026 (Act No. 15 of 2026), section 7(2)**, fixe 0 % pour les fournitures zéro-taux et 14 % pour les autres fournitures taxables, importations taxables et fournitures soumises à autoliquidation. Le commencement order **S.I. No. 95 of 2026** fait entrer la loi en vigueur le 1er juillet 2026.

La fiche technique `BW` a été corrigée pour citer le texte et son instrument d'entrée en vigueur. La publication BURS à 12 % est conservée comme trace de la divergence documentaire, mais qualifiée d'ancienne et non alignée. Le profil demeure `research_required` : le taux normal ne suffit pas à valider les listes de taux zéro, exonérations, seuils, règles de facturation et dispositions transitoires. Le seuil obligatoire de P1 000 000 est confirmé par le Schedule 5 ; P500 000 s'applique séparément aux services à distance et à l'inscription volontaire. Ces seuils sont documentés mais restent non paramétrés comme contrôles automatiques.

## 4. Vérifications par juridiction et sources institutionnelles

### 4.1 Afrique du Sud

SARS indique un taux TVA normal de 15 %. L'article 9 de la Rates and Monetary Amounts and Amendment of Revenue Laws Act 21 of 2018 a fixé ce taux à compter du 1er avril 2018 ; l'article 13 de la Rates and Monetary Amounts and Amendment of Revenue Laws Act 3 of 2026 empêche l'entrée en vigueur de l'augmentation annoncée et est réputé applicable au 1er mai 2025. Le seuil d'immatriculation obligatoire est passé à 2,3 millions ZAR à compter du 1er avril 2026 ; le seuil volontaire publié est de 120 000 ZAR, sous conditions. MIZANE active désormais uniquement le calcul du taux standard de 15 %, à titre pilote et avec avertissement de revue juridique. Les fournitures à taux zéro, exonérations, importations, autoliquidations, déductions d'impôt en amont et règles de fait générateur restent exclues du calcul automatique. Aucun calcul IS ou PAYE n'est activé.

Sources :
- SARS — Value-Added Tax : https://www.sars.gov.za/types-of-tax/value-added-tax/
- Government Gazette — Act 21 of 2018, section 9, VAT 15 % from 1 April 2018 : https://www.sars.gov.za/wp-content/uploads/Legal/AmendActs/LAPD-LPrim-AA-2018-01-Rates-and-Monetary-Amounts-and-Amendment-of-Revenue-Laws-Act-21-of-2018-GG-42171.pdf
- Government Gazette — Act 3 of 2026, section 13, withdrawal of announced VAT increase : https://www.sars.gov.za/wp-content/uploads/Legal/AmendActs/Legal-LPrim-AA-2026-01-Rates-and-Monetary-Amounts-and-Amendment-of-Revenue-Laws-Act-3-of-2026-GG-54446-1-April-2026.pdf
- SARS — VAT registration threshold, updated 16 April 2026: https://www.sars.gov.za/faq/what-is-the-new-threshold-for-vat-registration/
- SARS — Other Taxes, taux TVA et seuils publiés en 2026 : https://www.sars.gov.za/tax-rates/other-taxes/
- SARS — Budget Tax Guide 2026 : https://www.sars.gov.za/wp-content/uploads/Docs/Budget/Budget2026/Budget-tax-guide-2026-web-version.pdf

### 4.2 Angola

Le Portal do Contribuinte, administré par le ministère des Finances/AGT, confirme le taux IVA général de 14 %. L'article 19 de la Lei n.º 14/23 du 28 décembre 2023 distingue aussi le régime simplifié à 7 %, les services d'hôtellerie et de restauration éligibles à 7 %, les biens alimentaires et intrants agricoles expressément listés à 5 %, et le régime spécial de Cabinda à 1 % avec exceptions. Le taux de 2 % encore affiché par le portail fiscal historique pour certaines opérations de Cabinda ne doit donc pas être généralisé : les catégories et dates doivent être rapprochées de la loi 14/23 et des mesures OGE 2026. Aucun calculateur n'est activé.

Sources :
- Portal do Contribuinte — Imposto sobre o Valor Acrescentado : https://portaldocontribuinte.minfin.gov.ao/impostos-e-taxas/imposto-sobre-valor-acrescentado
- Lei n.º 14/23, Código do IVA, artigo 19.º : https://lex.ao/docs/assembleia-nacional/2023/lei-n-o-14-23-de-28-de-dezembro/
- AGT — Circular n.º 01 GACV/GJ/AGT/2026 : https://www.ucm.minfin.gov.ao/cs/groups/public/documents/document/aw41/mzux/~edisp/minfin5351435.pdf
- Administração Geral Tributária : https://agt.minfin.gov.ao/

### 4.3 Botswana

Sources primaires :
- Botswana e-Laws — Value Added Tax Act, 2026, §7(2) et Schedule 5 : https://elaws.gov.bw/principal-legislation/value-added-tax/
- BURS — VAT (ancienne page sectorielle à ne pas utiliser seule pour le taux postérieur au 1er juillet 2026) : https://www.burs.org.bw/index.php/tax/value-added-tax
- BURS — Tax Rates : https://www.burs.org.bw/index.php/my-services/tax-rates

### 4.4 Eswatini

ERS confirme le taux TVA de 15 % et le taux zéro pour les exportations directes éligibles. Le seuil obligatoire d'immatriculation est de E900 000 de chiffre d'affaires taxable annuel, avec possibilité d'inscription volontaire sous conditions. Le taux CIT général de 25 % est établi par l'Income Tax (Amendment) Act, 2023 (Act No. 20 of 2023), §39, et confirmé par l'avis ERS pour les déclarations 2026 ; la page de taux à 27,5 % est une publication ancienne. Aucun calculateur CIT, présomptif ou TVA n'est activé.

Sources :
- ERS — VAT : https://www.ers.org.sz/VAT/Eswatini
- ERS — Registration, seuil VAT E900 000 : https://www.ers.org.sz/Registration
- ERS — Income Tax (Amendment) Act, 2023, Act No. 20 of 2023 : https://www.ers.org.sz/documents/IncomeTaxAmendmentAct2023.pdf
- ERS — Notice for Filing Income Tax Returns 2026 : https://ers.org.sz/whatsnew-file/1791462650754-1784270658474_Notice_for_Filing_Income_tax_Returns_Public_Notice_Final_Aligned.pdf
- ERS — Rates and Thresholds : https://www.ers.org.sz/IncomeTax/RatesandThres
- ERS — Tax Legislations : https://www.ers.org.sz/LegalandPolicy/TaxLegislation
- ERS — Notice for Filing Income Tax Returns 2026 : https://ers.org.sz/whatsnew-file/1791462650754-1784270658474_Notice_for_Filing_Income_tax_Returns_Public_Notice_Final_Aligned.pdf

### 4.5 Lesotho

RSL publie les taux TVA et les documents relatifs à la structure de l'impôt sur le revenu 2026/27. Le Legal Notice No. 69 of 2025, publié au Journal officiel le 25 avril 2025, fixe le seuil d'immatriculation à M2 000 000 ; le guide officiel VAT 101 de septembre 2026 confirme ce montant et précise que seules les fournitures taxables sont prises en compte. Les pages RSL encore affichées à M850 000 ne sont pas alignées avec le texte et le guide les plus récents. Les taux réduits ou particuliers doivent rester attachés à leurs catégories exactes ; aucune règle de calcul n'est activée.

Sources :
- Revenue Services Lesotho — Tax Rates : https://www.rsl.org.ls/tax-rates
- RSL — Value Added Tax : https://www.rsl.org.ls/index.php/value-added-tax-vat
- RSL — Income Tax Structure 2026/2027 : https://www.rsl.org.ls/sites/default/files/2026-04/Income%20Tax%20structure%202026%20-%202027.pdf
- RSL — Corporate Income Tax Guide : https://www.rsl.org.ls/sites/default/files/2024-07/Corporate%20Income%20Tax%20Guide.pdf

### 4.6 Malawi

La modification de l'article 9 du VAT Act remplace 16,5 par 17,5 dans la loi. La loi modificative porte le numéro 37 de 2025 et a été publiée le 30 décembre 2025. L'avis officiel MRA relatif aux nouvelles mesures du budget révisé fixe leur prise d'effet au 30 décembre 2025 et confirme l'augmentation de TVA à 17,5 %. Les barèmes CIT, PAYE et Minimum Alternative Tax demeurent des faits documentaires séparés ; le seuil d'immatriculation TVA de 10 millions MWK dans la version historique de l'article 11 et les montants de 25 millions cités dans une stratégie fiscale antérieure sont contradictoires : aucun seuil n'est retenu sans ordre ministériel ou avis MRA actuel. Aucun calcul de paie ou d'impôt sur le bénéfice n'est activé.

Sources :
- Malawi — VAT (Amendment) (No. 2) Act, 2025, Act No. 37 : https://www.mra.mw/admin/storage/download_files/1767960417_Value%20Adde%20Tax%20%28Amendment%29%20%28NO.%202%29%20ACT.pdf
- MRA — Public Notice, New Tax Measures effective 30 December 2025 : https://www.mra.mw/admin/storage/download_files/1767182853_NEW%20TAX%20MEASURES.pdf
- Parliament of Malawi — VAT Amendment (No. 2) Act 2025, Act No. 37 : https://elibrary.rat.gov.mw/items/8f8e90c1-9ce8-4d21-ae77-04eea5b28643/full
- Parliament of Malawi — legislative library : https://elibrary.rat.gov.mw/

### 4.7 Mozambique

La Lei n.º 22/2022 publiée au Boletim da República du 28 décembre 2022 fixe le taux général de 16 % à l'article 17 et ajoute à l'article 17-A un taux de 5 % strictement limité aux services médicaux et sanitaires des établissements privés, à l'enseignement et à la formation professionnelle des établissements privés reconnus et aux leçons particulières définies par la loi. Les exonérations et le taux zéro restent distincts. Le rapport officiel BdPESOE 2025 indique que la Lei n.º 10/2025 du 29 décembre 2025 modifie le CIVA pour inclure notamment les plateformes de réservation touristique en ligne et les opérations de vente en ligne ; la réglementation complémentaire annoncée dans un délai de 180 jours doit être vérifiée. Aucun calculateur n'est activé.

Sources :
- Autoridade Tributária — legislação fiscal : https://www.at.gov.mz/legislacao/aduaneira
- Boletim da República — Lei n.º 22/2022, articles 17 and 17-A : https://www.mef.gov.mz/index.php/publicacoes/legislacao-dngrh/1824-alteracao-civa-2023/file
- MEF — BdPESOE 2025, Lei n.º 10/2025 and digital economy VAT changes : https://www.mef.gov.mz/index.php/publicacoes/politicas/bdpesoe/bdpesoe-2025/2484-bdpesoe-anual-2025-final/file
- Autoridade Tributária — portail : https://www.at.gov.mz/
- SADC Investment Portal — Mozambique : https://invest.sadc.int/how-invest/mozambique
- PwC — Mozambique tax summaries : https://taxsummaries.pwc.com/mozambique

### 4.8 Namibie

NamRA confirme une TVA standard de 15 %, une immatriculation obligatoire lorsque les fournitures taxables dépassent ou devraient dépasser N$500 000 sur 12 mois, et une inscription volontaire possible au-delà de N$200 000 sous réserve d'un établissement fixe, d'une comptabilité régulière et de déclarations fiables. La réduction IS à 28 % pour 2026/27 avait été annoncée dans le budget, mais sa promulgation et sa date d'effet ne sont pas établies par les pièces consultées ; le taux documentaire non-minier demeure donc 30 %.

Sources :
- NamRA — ITAS Taxes : https://itas.namra.org.na/taxes
- NamRA — VAT brochure, threshold N$500 000 / voluntary N$200 000 : https://itas.namra.org.na/assets/documents/other-forms/Value_Added_Tax_Brochure.pdf
- NamRA — General Tax Information : https://www.namra.org.na/documents/cms/uploaded/information-brochure--general-tax-information--66d64f0d7f.pdf
- Namibia — Value-Added Tax Act 10 of 2000 : https://namiblii.org/en/akn/na/act/2000/10/eng%402024-10-01
- Namibia — Budget Statement 2025/26 : https://d4f7y6nbupj5z.cloudfront.net/wp-content/uploads/2025/03/Republic-of-Namibia-2025-26-Budget-Statement_250327_145903.pdf

### 4.9 Zambie

La ZRA publie une TVA standard de 16 %, en distinguant les fournitures zéro-taux des fournitures exonérées. Son VAT Guide d'août 2025 fixe le seuil d'immatriculation obligatoire à K800 000 de fournitures taxables par année comptable et permet une demande volontaire au-delà de K400 000 sous conditions. Aucun changement législatif 2026 ultérieur du seuil n'a été confirmé dans les sources consultées ; le seuil reste donc documentaire. Le Turnover Tax et PAYE ont des assiettes et règles autonomes, qui ne sont pas à incorporer dans le calcul TVA.

Sources :
- ZRA — Tax Information : https://www.zra.org.zm/tax-information/
- ZRA — VAT Guide, August 2025, registration thresholds : https://www.zra.org.zm/wp-content/uploads/2025/08/VAT-GUIDE.pdf
- ZRA — 2024 Practice Note : https://www.zra.org.zm/download/2024-practice-note/?refresh=678e8673a8d3d1737393779&wpdmdl=8823
- National Assembly of Zambia — Income Tax Act : https://www.parliament.gov.zm/sites/default/files/documents/acts/Income%20Tax%20Act.pdf

### 4.10 Zimbabwe

ZIMRA confirme le passage de 15 % à 15,5 % au 1er janvier 2026. Son avis public n° 07 de 2026 détaille le traitement des déclarations de catégorie A couvrant décembre 2025 et janvier 2026, et rappelle que les règles de time-of-supply peuvent faire coexister les deux taux dans une période de déclaration. Le seuil obligatoire d'immatriculation est publié à US$25 000 ou équivalent ZiG de fournitures taxables sur 12 mois ; les seuils de catégories déclaratives ne doivent pas être confondus avec ce seuil d'immatriculation. Le moteur ne doit donc pas déduire le taux uniquement du mois de dépôt.

Sources :
- ZIMRA — VAT Registration, threshold US$25 000 / ZiG equivalent : https://www.zimra.co.zw/domestic-taxes/vat/vat-registration
- ZIMRA — New Trader FAQ : https://www.zimra.co.zw/frequently-asked-questions/1934-as-a-new-trader-what-are-my-obligations-to-zimra
- ZIMRA — Mechanics of VAT : https://www.zimra.co.zw/domestic-taxes/vat/mechanics-of-vat
- ZIMRA — Public Notice No. 07 of 2026 : https://www.zimra.co.zw/public-notices?download=4441%3Apublic-notice-07-of-2026-change-of-vat-rate-on-submission-of-return-category-a&start=20
- Finance Act (No. 7) of 2025 — référence législative de la modification du taux, section 34.

## 5. Changements techniques de ce lot

1. `js/tax-core.js` : correction du fait TVA Botswana pour citer la loi 2026 et son instrument d'entrée en vigueur ; la page BURS à 12 % est identifiée comme ancienne.
2. `tests/tax-jurisdictions.test.js` : assertions renforcées sur la référence légale Botswana et l'entrée en vigueur.
3. `sw.js` : cache PWA incrémenté de `mizane-v176` à `mizane-v177`.
4. Ajout du présent registre d'audit.
5. Aucun changement de module de calcul, aucune migration Supabase, aucun changement de droits ou de données comptables.

## 6. Travaux restant obligatoires avant le lot 5.2

1. Obtenir et archiver les textes primaires consolidés 2026/27, y compris les annexes TVA et les dispositions transitoires.
2. Résoudre la divergence CIT Eswatini et confirmer les changements budgétaires namibiens par textes promulgués.
3. Vérifier la table des opérations à taux réduit au Mozambique dans les annexes officielles de la loi IVA.
4. Vérifier les listes d'exonération et de taux zéro pour les dix pays, les règles d'importation, l'autoliquidation, les seuils et les règles de territorialité.
5. Pour le Zimbabwe, intégrer la date de fait générateur et la catégorie déclarative avant d'envisager un calcul automatique.
6. Pour l'Angola, séparer explicitement le régime général de Cabinda et les retenues opérées par les entités désignées.
7. Faire passer une revue de régression des devises, sélecteurs et blocages de calcul avant tout module actif.

**Conclusion :** le lot 5.1 améliore la traçabilité des sources et corrige la référence juridique du Botswana. Il ne certifie pas encore l'ensemble des régimes fiscaux des dix pays et n'ouvre aucun calculateur. Le passage au lot 5.2 doit être sélectif, juridiction par juridiction, et fondé sur des textes primaires vérifiés.
