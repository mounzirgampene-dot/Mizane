// MIZANE — Calculateurs fiscaux régionaux, versionnés selon les textes vérifiés.
const round2=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
const validAmount=n=>Number.isFinite(Number(n))&&Number(n)>=0;
const validDate=s=>{const m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return false;const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));return d.getUTCFullYear()===+m[1]&&d.getUTCMonth()===+m[2]-1&&d.getUTCDate()===+m[3];};
const BENIN_WHT=[
 ["BJ_AIB_GOODS_REGISTERED","AIB — achats de biens / travaux, IFU",1,"CGI Bénin 2025, art. 130 et 132-2-a"],
 ["BJ_AIB_SERVICES_REGISTERED","AIB — prestations de services, prestataire IFU",3,"CGI Bénin 2025, art. 130 et 132-2-b"],
 ["BJ_AIB_UNREGISTERED","AIB — achats / prestations à fournisseur non immatriculé IFU",5,"CGI Bénin 2025, art. 130 et 132-2-c"],
 ["BJ_NONFILED","Prélèvement — opérateur non connu du fichier DGI",10,"CGI Bénin 2025, art. 135 à 138"]
];
const NIGER_WHT=[
 ["NE_NONRESIDENT_SERVICES","Prestations de services versées à un non-résident sans installation professionnelle fixe",20,"CGI Niger 2025, art. 47 à 49"]
];
const BURKINA_WHT=[
 ["BF_NONRESIDENT","Prestations de non-résidents sans établissement stable",20,"CGI Burkina Faso, art. 211 à 214"],
 ["BF_NONDETERMINED_MANUAL","Régime non déterminé — prestation manuelle / vacation d’enseignement",2,"CGI Burkina Faso, art. 220 et 221"],
 ["BF_NONDETERMINED_PUBLIC","Régime non déterminé — entité publique/parapublique",5,"CGI Burkina Faso, art. 220 et 221"],
 ["BF_NONDETERMINED_OCCASIONAL","Régime non déterminé — prestation intellectuelle occasionnelle",10,"CGI Burkina Faso, art. 220 et 221"],
 ["BF_NONDETERMINED_COMPANY","Régime non déterminé — personne morale privée",20,"CGI Burkina Faso, art. 220 et 221"]
];
export function getRegionalWithholdingOptions(code){
 const rows=String(code||"").toUpperCase()==="BJ"?BENIN_WHT:String(code||"").toUpperCase()==="BF"?BURKINA_WHT:String(code||"").toUpperCase()==="NE"?NIGER_WHT:[];
 return rows.map(([code,label,rate,legalReference])=>({code,label,rate,legalReference}));
}
export function calculateRegionalIS({countryCode,fiscalProfit,additions=0,deductions=0,turnover=0,sector="standard",industry="general"}={}){
 const code=String(countryCode||"").toUpperCase();
 if(!["BJ","BF","ML","NE","CG"].includes(code)||!Number.isFinite(Number(fiscalProfit))||!validAmount(additions)||!validAmount(deductions)||!validAmount(turnover))return{ok:false,errors:["Données fiscales ou juridiction invalides."]};
 const profit=round2(Number(fiscalProfit)+Number(additions)-Number(deductions)),taxable=Math.max(0,profit);
 if(code==="NE"){
  const category=String(sector||"standard");
  const minimumRates={industrial:0.75,standard:2.5,gross_margin:5,hydrocarbon:15};
  if(!Object.prototype.hasOwnProperty.call(minimumRates,category))return{ok:false,errors:["Catégorie d’activité invalide pour le minimum forfaitaire nigérien."]};
  const minimumBase=Number(turnover);
  if(!validAmount(minimumBase))return{ok:false,errors:["Base du minimum forfaitaire invalide."]};
  const minimum=round2(minimumBase*minimumRates[category]/100),tax=round2(taxable*30/100);
  return{ok:true,countryCode:code,currency:"XOF",rulesVersion:"CGI-Niger-2025 / LF-2026 à confirmer",fiscalProfit:profit,taxableProfit:taxable,rate:30,corporateTax:tax,minimumTax:minimum,minimumRate:minimumRates[category],minimumBase,minimumBaseType:category==="gross_margin"||category==="hydrocarbon"?"marge brute":"chiffre d’affaires HT",amountDue:Math.max(tax,minimum),legalReference:"CGI Niger 2025, art. 27 et 37 ; ordonnance n°2025-44 portant LF 2026 et ordonnance n°2026-45 à contrôler",warnings:["Le taux IS de 30 % est celui de l’article 27 du CGI 2025. Vérifier toute modification issue du nouveau CGI et des textes rectificatifs 2026 avant déclaration.","IMF : 0,75 % pour les entreprises industrielles ; 2,50 % pour les autres activités ; 5 % sur marge brute pour les activités réglementairement désignées ; 15 % de marge brute pour marketeurs et promoteurs indépendants des hydrocarbures.","Les exonérations, activités à marge brute, régimes synthétiques, crédits et conventions ne sont pas déterminés par ce formulaire."],disclaimer:"Simulation de référence fondée sur le CGI 2025 ; elle ne vaut pas liquidation définitive 2026 tant que le rapprochement exhaustif avec les ordonnances 2026 n’est pas achevé."};
 }
 if(code==="BJ"){
  const rate=industry==="industrial"||industry==="education"?25:30;
  const minRate=sector==="real_estate"?10:sector==="building"?3:1;
  const minimum=Math.max(250000,round2(Number(turnover)*minRate/100));
  const tax=round2(taxable*rate/100);
  return{ok:true,countryCode:code,currency:"XOF",rulesVersion:"CGI-BJ-2025",fiscalProfit:profit,taxableProfit:taxable,rate,corporateTax:tax,minimumTax:minimum,minimumRate:minRate,amountDue:Math.max(tax,minimum),legalReference:"CGI Bénin 2025, art. 46 et 47",warnings:["Taux de 25 % réservé aux activités industrielles non extractives et aux établissements privés d’enseignement visés ; 30 % dans les autres cas.","Minimum calculé sur les produits encaissables déclarés ; minimum légal de 250 000 FCFA. Vérifier les exclusions et régimes particuliers."],disclaimer:"Simulation IS indicative ; elle ne détermine pas les produits encaissables ni les exonérations."};
 }
 if(code==="CG"){
  const category=String(sector||"standard");
  const rates={standard:28,microfinance:25,private_education:25,mining:28,real_estate:28,foreign_entity:33};
  if(!Object.prototype.hasOwnProperty.call(rates,category))return{ok:false,errors:["Catégorie IS congolaise invalide ; les contrats pétroliers ne sont pas liquidés par ce formulaire."]};
  const rate=rates[category],taxableBase=Math.floor(taxable/1000)*1000,minimumBase=Number(turnover);
  const corporateTax=round2(taxableBase*rate/100),minimumTax=round2(minimumBase/100);
  return{ok:true,countryCode:code,currency:"XAF",rulesVersion:"CGI Congo tome 1 / LF 2026, art. 86 A et 86 C",fiscalProfit:profit,taxableProfit:taxableBase,taxableBaseRounding:"millier inférieur",rate,corporateTax,minimumTax,minimumRate:1,minimumBase,minimumBaseType:"produits d’exploitation + produits financiers + produits hors activité ordinaire, hors produits soumis à retenue libératoire",amountDue:Math.max(corporateTax,minimumTax),minimumDeclarationDue:"03-15",minimumInstallments:["03-15","06-15","09-15","12-15"],legalReference:"CGI tome 1, art. 86 A (taux IS et arrondi) et art. 86 C (minimum de perception 1 %) ; instruction DGID n°0507/MFBPP/DGID/DRC, pages 69–73",warnings:["La base du minimum doit exclure les produits ayant déjà subi une retenue à la source libératoire ; les produits d’exploitation, financiers et hors activité ordinaire doivent être agrégés conformément à l’article 86 C.","Le minimum est déclaré et liquidé provisoirement au plus tard le 15 mars, puis payé en quatre acomptes au plus tard les 15 mars, 15 juin, 15 septembre et 15 décembre. Les règles de report et jours non ouvrés doivent être contrôlés.","Les taux de 25 % concernent uniquement les sociétés de microfinance et d’enseignement privé visées ; 33 % concerne les personnes morales étrangères visées. Les contrats pétroliers, exonérations, crédits et autres régimes spéciaux ne sont pas liquidés ici.","Le profil Congo reste en revue juridique globale : seul le calcul IS couvert par les articles 86 A et 86 C est activé. TVA, IRPP, ITS et retenues ne sont pas calculés."],disclaimer:"Simulation partielle IS fondée sur le CGI tome 1 et l’instruction officielle d’application de la LF 2026 ; elle ne remplace pas la détermination de la base fiscale ni la validation des régimes et conventions applicables."};
 }
 if(code==="BF"){
  const rate=27.5,tax=round2(taxable*rate/100),minimum=round2(Number(turnover)*.005);
  return{ok:true,countryCode:code,currency:"XOF",rulesVersion:"CGI-BF-2026 / paramètres vérifiés disponibles",fiscalProfit:profit,taxableProfit:taxable,rate,corporateTax:tax,minimumTax:minimum,minimumRate:.5,amountDue:Math.max(tax,minimum),legalReference:"CGI Burkina Faso, art. 87 à 90 ; taux 27,5 % et minimum forfaitaire",warnings:["Minimum forfaitaire calculé à 0,5 % du chiffre d’affaires HT ; vérifier le plancher/plafond et les règles sectorielles applicables dans le CGI 2026 avant déclaration."],disclaimer:"Simulation IS indicative sur bénéfice fiscal déjà déterminé."};
 }
 const taxableBase=Math.floor(taxable/1000)*1000,minimumBase=Math.floor(Number(turnover)/1000)*1000,tax=round2(taxableBase*.30),minimum=round2(minimumBase*.01);
 return{ok:true,countryCode:code,currency:"XOF",rulesVersion:"CGI Mali, art. 85–86 ; Loi de finances 2026 à contrôler pour les mesures nouvelles",fiscalProfit:profit,taxableProfit:taxableBase,taxableBaseRounding:"millier inférieur",rate:30,corporateTax:tax,minimumTax:minimum,minimumRate:1,minimumBase,minimumBaseRounding:"millier inférieur",minimumApplies:true,amountDue:Math.max(tax,minimum),legalReference:"CGI Mali, art. 85 (base arrondie au millier inférieur et taux 30 %) et art. 86 (minimum 1 % des produits d’exploitation et accessoires, arrondis au millier inférieur, dû même en cas de déficit)",warnings:["Le bénéfice imposable et la base du minimum sont arrondis au millier de francs inférieur conformément aux articles 85 et 86. Le minimum de perception de 1 % s’applique au régime du bénéfice réel et reste dû même en cas de déficit ; son assiette correspond aux produits d’exploitation et produits accessoires.","Le calculateur ne détermine pas l’éligibilité au régime synthétique, les exclusions, les exonérations, les crédits ni les particularités sectorielles."],disclaimer:"Simulation indicative pour le régime du bénéfice réel ; vérifier l’éligibilité au régime, l’assiette légale du minimum et les mesures fiscales nouvelles applicables à l’exercice."};
}
export function calculateRegionalWithholding({countryCode,ruleCode,baseAmount,date}={}){
 const code=String(countryCode||"").toUpperCase(),rows=code==="BJ"?BENIN_WHT:code==="BF"?BURKINA_WHT:code==="NE"?NIGER_WHT:[];
 const row=rows.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||!["2025","2026"].includes(String(date).slice(0,4)))return{ok:false,errors:["Catégorie de retenue, base ou date invalide."]};
 const tax=round2(base*row[2]/100);
 return{ok:true,countryCode:code,currency:"XOF",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:tax,netPayment:round2(base-tax),date,legalReference:row[3],warnings:["Retenue applicable uniquement si le statut du payeur, du bénéficiaire, la nature du flux et les conditions du texte correspondent exactement à la catégorie choisie.","Pour le Bénin, la base AIB est hors TVA ; vérifier le mode de calcul et les cas de dispense. Pour le Burkina, vérifier résidence, établissement stable et régime du bénéficiaire."]};
}

const GHANA_PAYE_MONTHLY=[{from:0,to:588,rate:0},{from:588,to:668,rate:5},{from:668,to:768,rate:10},{from:768,to:3668,rate:17.5},{from:3668,to:19668,rate:25},{from:19668,to:50000,rate:30},{from:50000,to:Infinity,rate:35}];
export function calculateGhanaPAYE({monthlyChargeableIncome,date="2026-12-05"}={}){
 const income=Number(monthlyChargeableIncome),year=String(date).slice(0,4);
 if(!validAmount(income)||!validDate(date)||!["2026"].includes(year)||date<"2026-09-01")return{ok:false,errors:["Revenu mensuel imposable ou date invalide ; barème disponible à partir du 1er septembre 2026."]};
 let tax=0;
 for(const band of GHANA_PAYE_MONTHLY){const slice=Math.max(0,Math.min(income,band.to)-band.from);tax+=slice*band.rate/100;}
 tax=round2(tax);
 return{ok:true,countryCode:"GH",currency:"GHS",taxType:"PAYE",date,monthlyChargeableIncome:round2(income),monthlyTax:tax,effectiveRate:income?round2(tax/income*100):0,annualizedTax:round2(tax*12),annualizedIncome:round2(income*12),rulesVersion:"Income Tax (Amendment) Act 2026 (Act 1178)",validFrom:"2026-09-01",legalReference:"Ghana Revenue Authority — Income Tax (Amendment) Act 2026 (Act 1178), barème mensuel applicable au 1er septembre 2026",sourceUrl:"https://gra.gov.gh/news/portfolio/amendments-income-tax-act-2026-act-1178/",warnings:["Base : revenu mensuel imposable après déductions autorisées, et non salaire brut automatiquement.","Ne calcule pas les cotisations SSNIT, contributions employeur, avantages en nature, reliefs personnels, bonus, non-résidents ni régimes particuliers.","Barème PAYE 2026 utilisé uniquement à compter du 1er septembre 2026 ; les mois antérieurs nécessitent l’ancien barème."],disclaimer:"Simulation PAYE sur barème GRA 2026 ; valider l’assiette et les déductions du salarié avant déclaration."};
}


// Calculateurs additionnels — Afrique de l'Ouest, règles explicites et limites affichées.

const NIGERIA_WHT_2026=[
 ["NG_DIVIDEND_INTEREST","Dividendes et intérêts",10],
 ["NG_ROYALTY_CORP","Redevances — société",10],
 ["NG_ROYALTY_INDIV","Redevances — personne physique",5],
 ["NG_RENT","Loyers et locations",10],
 ["NG_PROFESSIONAL_RES","Conseil, technique et services professionnels — résident",5],
 ["NG_PROFESSIONAL_NONRES","Conseil, technique et services professionnels — non-résident",10],
 ["NG_GOODS_RES","Fourniture de biens par un fournisseur résident non-fabricant",2],
 ["NG_OTHER_SERVICES_RES","Autres services — résident",2],
 ["NG_OTHER_SERVICES_NONRES","Autres services — non-résident",5],
 ["NG_ROAD_CONSTRUCTION_RES","Travaux routiers, ponts, bâtiments et centrales — résident",2],
 ["NG_ROAD_CONSTRUCTION_NONRES","Travaux routiers, ponts, bâtiments et centrales — non-résident",5],
 ["NG_OTHER_CONSTRUCTION_RES","Autres travaux de construction — résident",5],
 ["NG_OTHER_CONSTRUCTION_NONRES","Autres travaux de construction — non-résident",10],
 ["NG_BROKERAGE_RES","Courtage — résident",5],
 ["NG_BROKERAGE_NONRES","Courtage — non-résident",10],
 ["NG_DIRECTOR_RES","Honoraires d’administrateur — résident non-société",15],
 ["NG_DIRECTOR_NONRES","Honoraires d’administrateur — non-résident non-société",20],
 ["NG_EMPLOYMENT_COMP","Indemnité de perte d’emploi",10],
 ["NG_ENTERTAINER_NONRES","Artistes et sportifs non-résidents",15],
 ["NG_LOTTERY_RES","Loteries et jeux — résident",5],
 ["NG_LOTTERY_NONRES","Loteries et jeux — non-résident",15],
 ["NG_AIRCRAFT_SHIP_LEASE","Location d’aéronefs et de navires",10]
];
export function getNigeriaWithholdingOptions(date="2026-12-05"){
 return NIGERIA_WHT_2026.map(([code,label,rate])=>({code,label,rate:date>="2027-01-01"&&code==="NG_AIRCRAFT_SHIP_LEASE"?2:rate}));
}
export function calculateNigeriaWithholding({ruleCode,baseAmount,date,monthlySupplierTotal=0,supplierHasTIN=false,payerIsSmallCompany=false,supplierIsSmallCompany=false,nonResidentStartup=false}={}){
 const row=NIGERIA_WHT_2026.find(x=>x[0]===ruleCode),base=Number(baseAmount),monthly=Number(monthlySupplierTotal);
 if(!row||!validAmount(base)||!validAmount(monthly)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Catégorie, base, cumul mensuel ou date invalide."]};
 const is2027=date>="2027-01-01";
 if(is2027&&payerIsSmallCompany&&supplierHasTIN&&!supplierIsSmallCompany&&monthly<base)return{ok:false,errors:["Le cumul mensuel payé à ce fournisseur ne peut pas être inférieur au paiement en cours ; saisir le cumul du mois, facture comprise."]};
 let rate=row[2],exempt=false,reason="";
 if(is2027&&payerIsSmallCompany&&supplierHasTIN&&monthly<=8000000){exempt=true;reason="Exemption applicable à l'entreprise payeuse qualifiée de petite société : cumul mensuel des paiements à ce fournisseur ne dépassant pas ₦8 000 000 et fournisseur disposant d'un TIN valide.";}
 if(is2027&&supplierIsSmallCompany&&supplierHasTIN){exempt=true;reason="Exemption applicable au fournisseur déclaré comme petite société et disposant d'un TIN valide.";}
 if(is2027&&nonResidentStartup&&["NG_PROFESSIONAL_NONRES"].includes(ruleCode)){rate=5;}
 if(is2027&&ruleCode==="NG_AIRCRAFT_SHIP_LEASE")rate=2;
 const tax=exempt?0:round2(base*rate/100);
 return{ok:true,countryCode:"NG",currency:"NGN",taxType:"WITHHOLDING",ruleCode,label:row[1],date,baseAmount:round2(base),rate,taxAmount:tax,netPayment:round2(base-tax),exempt,exemptionReason:reason,supplierMonthlyTotal:round2(monthly),rulesVersion:is2027?"Deduction of Tax at Source (Withholding) Regulations 2026 — effective 2027-01-01; implementation of listed measures only":"Nigeria WHT schedule — 2026 baseline",legalReference:is2027?"Deduction of Tax at Source (Withholding) Regulations 2026, signed 2026-11-30; effective 2027-01-01":"Nigeria WHT schedule published by the tax authority; applicable rules and categories must be reconciled with the Nigeria Tax Act 2025",sourceUrl:"https://www.finance.gov.ng/post?slug=FEDERAL+GOVERNMENT+APPROVES",warnings:["Le calcul 2026 utilise les taux de référence par nature de paiement ; seuils, exemptions, preuve de résidence, TIN, certificat de retenue et conventions fiscales doivent être vérifiés.","À compter du 1er janvier 2027, le seuil mensuel de ₦8 millions concerne l'entreprise payeuse qualifiée de petite société et les paiements à un fournisseur disposant d'un TIN ; une exemption distincte concerne les fournisseurs déclarés comme petites sociétés disposant d'un TIN. Le taux de 2 % vise les locations d'aéronefs/navires, et le taux de 5 % certains services professionnels non-résidents fournis à une startup éligible.","Les autres exemptions des règlements 2026 ne sont pas automatisées faute de qualification transactionnelle complète ; le moteur conserve le taux de base et avertit l’utilisateur."],disclaimer:"Calcul partiel de WHT. Vérifier le texte intégral publié au Journal officiel, le statut du fournisseur, le cumul mensuel, les exemptions et les conventions avant déclaration."};
}

export function calculateLiberiaCIT({fiscalProfit,grossIncome,sector="general"}={}){
 const profit=Number(fiscalProfit),gross=Number(grossIncome),rates={general:25,mining:30,petroleum:30,rice:15};
 if(!validAmount(profit)||!validAmount(gross)||!Object.prototype.hasOwnProperty.call(rates,sector))return{ok:false,errors:["Bénéfice imposable, revenu brut ou secteur invalide."]};
 const rate=rates[sector],profitTax=round2(profit*rate/100),minimumTax=round2(gross*2/100),amountDue=Math.max(profitTax,minimumTax);
 return{ok:true,countryCode:"LR",currency:"LRD",taxType:"CIT",sector,fiscalProfit:round2(profit),grossIncome:round2(gross),rate,corporateTax:profitTax,minimumTax,amountDue,rulesVersion:"Liberia Revenue Authority — What To Pay / FY2025 Tax Expenditure Report, verified 2026",legalReference:"Liberia Revenue Code, §§200 et suivants ; LRA What To Pay ; LRA FY2025 Tax Expenditure Report",sourceUrl:"https://revenue.lra.gov.lr/wp-content/uploads/2026/09/What-To-Pay.pdf",warnings:["Taux de référence : 25 % activité générale, 30 % projets miniers et pétroliers, 15 % production de riz ; impôt minimum de 2 % du revenu brut selon la synthèse fiscale LRA.","Les règles de pertes, amortissements, crédits, régimes de petites entreprises, fiscalité sectorielle détaillée et conventions ne sont pas calculées."],disclaimer:"Simulation CIT simplifiée sur bénéfice fiscal déjà déterminé, comparée au minimum de 2 % du revenu brut."};
}
export function calculateLiberiaPIT({annualCashIncome,nonCashBenefits=0,date="2026-12-05"}={}){
 const cash=Number(annualCashIncome),benefits=Number(nonCashBenefits);
 if(!validAmount(cash)||!validAmount(benefits)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Revenu annuel, avantages en nature ou date invalide."]};
 const exemptBenefits=Math.min(benefits,100000),taxable=round2(cash+benefits-exemptBenefits);
 let annualTax=0;
 if(taxable>70000)annualTax+=Math.min(taxable-70000,130000)*.05;
 if(taxable>200000)annualTax+=6500+Math.min(taxable-200000,600000)*.15;
 if(taxable>800000)annualTax=96500+(taxable-800000)*.25;
 annualTax=round2(annualTax);
 return{ok:true,countryCode:"LR",currency:"LRD",taxType:"PIT",date,annualCashIncome:round2(cash),nonCashBenefits:round2(benefits),exemptBenefits,annualTaxableIncome:taxable,annualTax,monthlyWithholding:round2(annualTax/12),effectiveRate:taxable?round2(annualTax/taxable*100):0,rulesVersion:"LRA Personal Income Tax table — consulted 2026",legalReference:"Liberia Revenue Code, §202-C ; Liberia Revenue Authority — Personal Income Tax table",sourceUrl:"https://www.lra.gov.lr/domestic-tax/tax-education/",warnings:["Le barème annuel est : 0 % jusqu’à L$70 000 ; 5 % sur la tranche suivante jusqu’à L$200 000 ; 15 % jusqu’à L$800 000 ; 25 % au-delà.","LRA : exonération annuelle de L$100 000 sur la valeur agrégée des avantages en nature. Les cotisations et autres déductions personnelles ne sont pas calculées."],disclaimer:"Calcul PIT annuel et retenue mensuelle indicative ; vérifier le texte consolidé et les autres exemptions individuelles."};
}
export function calculateMauritaniaIBAPP({taxableProfit,turnover,regime="normal"}={}){
 const profit=Number(taxableProfit),sales=Number(turnover);
 if(!validAmount(profit)||!validAmount(sales)||!["normal","intermediate","forfait"].includes(regime))return{ok:false,errors:["Bénéfice, chiffre d’affaires ou régime IBAPP invalide."]};
 const profitTax=regime==="forfait"?0:round2(profit*.30),minimumTax=regime==="forfait"?round2(sales*.03):round2(sales*.025),taxDue=regime==="forfait"?minimumTax:Math.max(profitTax,minimumTax);
 return{ok:true,countryCode:"MR",currency:"MRU",taxType:"IBAPP",regime,taxableProfit:round2(profit),turnover:round2(sales),profitTax,minimumTax,taxDue,rate:regime==="forfait"?3:30,minimumRate:regime==="forfait"?3:2.5,rulesVersion:"DGI Mauritanie — régimes d’imposition consultés 2026",legalReference:"CGI Mauritanie, art. 74 et suivants ; DGI — régimes d’imposition",sourceUrl:"https://impots.gov.mr/DGI/professionnels/regimes_imposition.html",warnings:["Régimes réel normal et intermédiaire : 30 % du bénéfice net ou minimum de 2,5 % du chiffre d’affaires, le plus élevé des deux selon la présentation DGI.","Régime forfaitaire : 3 % du chiffre d’affaires.","Les seuils d’éligibilité, minimums de perception, exonérations et règles de transition entre régimes doivent être vérifiés ; ce calculateur ne remplace pas la qualification du régime par la DGI."],disclaimer:"Simulation IBAPP simplifiée fondée sur les taux de synthèse de la DGI ; vérifier l’éligibilité au régime et la LF 2026."};
}

export function calculateMauritaniaWithholding({ruleCode,baseAmount,date}={}){
 const base=Number(baseAmount),rates={MR_NONRESIDENT_SERVICES:15,MR_PUBLIC_TREASURY:3},labels={MR_NONRESIDENT_SERVICES:"Prestations versées à un prestataire non-résident sans établissement en Mauritanie",MR_PUBLIC_TREASURY:"Livraisons de biens et services rendues à l’État — retenue Trésor public"};
 if(!Object.prototype.hasOwnProperty.call(rates,ruleCode)||!validAmount(base)||!validDate(date)||date<"2020-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const rate=rates[ruleCode],tax=round2(base*rate/100);
 return{ok:true,countryCode:"MR",currency:"MRU",taxType:"WITHHOLDING",ruleCode,label:labels[ruleCode],date,baseAmount:round2(base),rate,taxAmount:tax,netPayment:round2(base-tax),rulesVersion:"CGI Mauritanie 2019, art. 133–134 — LF 2026 à rapprocher",legalReference:"CGI Mauritanie, loi n° 2019-018, articles 133 et 134",sourceUrl:"https://impots.gov.mr/DGI/files/Mauritanie-CGI-2020-francais.pdf",warnings:["Article 133 : 15 % sur les sommes dues aux prestataires non-résidents et non établis ; reversement au plus tard le 15 du mois suivant.","Article 134 : 3 % sur les livraisons de biens et services et opérations assimilées rendues à l’État, retenue pour le Trésor public.","Les conventions fiscales, établissements stables, facturation séparée des équipements, crédits d’impôt et éventuelles modifications de la loi de finances 2026 doivent être vérifiés."],disclaimer:"Calcul de retenue limité aux deux cas expressément documentés par les articles 133 et 134."};
}
export function calculateCapeVerdeVAT({taxableAmount,category="standard"}={}){
 const base=Number(taxableAmount),rates={standard:15,export_zero:0};
 if(!validAmount(base)||!Object.prototype.hasOwnProperty.call(rates,category))return{ok:false,errors:["Base taxable ou catégorie IVA invalide."]};
 const rate=rates[category],tax=round2(base*rate/100);
 return{ok:true,countryCode:"CV",currency:"CVE",taxType:"VAT",category,taxableAmount:round2(base),rate,taxAmount:tax,totalAmount:round2(base+tax),rulesVersion:"Código do IVA, Lei n.º 21/VI/2003 — taux normal 15 %, documentation DNRE consultée 2026",legalReference:"Código do IVA, Lei n.º 21/VI/2003 ; DNRE — Direção Geral das Contribuições e Impostos",sourceUrl:"https://www.mf.gov.cv/web/dnre/dire%C3%A7%C3%A3o-geral-das-contribui%C3%A7%C3%B5es-e-impostos",warnings:["Taux standard de 15 % ; le taux zéro est réservé aux exportations et autres opérations expressément qualifiées par le Code.","Ce calculateur estime la taxe sur une opération isolée ; seuil d’assujettissement, exonérations, droit à déduction, prorata, remboursements et régimes REMPE ne sont pas calculés."],disclaimer:"Calcul IVA sur opération taxable ; vérifier l’assujettissement et l’éligibilité au taux zéro."};
}


const MALI_WHT=[
 ["ML_RES_SERVICES_NO_NIF","Prestations de services par un résident sans NIF",15],
 ["ML_NONRES_SERVICES","Prestations de services à un non-résident sans établissement — CGI art. 94–97",15],
 ["ML_NONRES_WORKS_SUPPLIES","Travaux ou fournitures par un non-résident sans établissement — CGI art. 94–97",3],
 ["ML_RENT_BUILDING","Loyer d’immeuble en dur ou semi-dur — LPF art. 423–424",15],
 ["ML_RENT_BANCO","Loyer d’immeuble en banco — LPF art. 423–424",10]
];
export function getMaliWithholdingOptions(){return MALI_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateMaliWithholding({ruleCode,baseAmount,date,monthlyRentAmount=baseAmount,publicEntityPayer=false,voluntaryRentWithholding=false}={}){
 const row=MALI_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount),isRent=ruleCode==="ML_RENT_BUILDING"||ruleCode==="ML_RENT_BANCO",monthlyRent=Number(monthlyRentAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2018-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 if(isRent&&(!validAmount(monthlyRent)||!(monthlyRent>=100000||publicEntityPayer||voluntaryRentWithholding)))return{ok:false,errors:["La retenue locative est obligatoire à partir de 100 000 FCFA de loyer mensuel HT ; en dessous, elle n’est obligatoire que pour les organismes publics ou si le locataire accepte volontairement de la pratiquer."]};
 const tax=round2(base*row[2]/100);
 return{ok:true,countryCode:"ML",currency:"XOF",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:tax,netPayment:round2(base-tax),date,...(isRent?{monthlyRentAmount:round2(monthlyRent),publicEntityPayer:!!publicEntityPayer,voluntaryRentWithholding:!!voluntaryRentWithholding}:{}),rulesVersion:"CGI Mali, art. 94–97 ; LPF art. 423–424 et 440 — CGI DGI consulté, contrôle des textes modificatifs 2026 requis",legalReference:"CGI Mali, articles 94 à 97 ; Livre de procédures fiscales, articles 423, 424 et 440",sourceUrl:"https://www.dgi.gouv.ml/CGI/",warnings:["Prestataires de services résidents sans NIF : retenue de 15 % du montant brut (LPF art. 440). Les prestataires titulaires d’un NIF ne relèvent pas de cette retenue générale.","Prestations de services de non-résidents sans installation : 30 % après abattement forfaitaire de 50 %, soit 15 % du brut ; travaux ou fournitures : 30 % après abattement de 90 %, soit 3 % du brut, sauf convention fiscale (CGI art. 94 à 97).","Loyers : retenue de 15 % sur immeubles en dur ou semi-dur et 10 % sur immeubles en banco. Elle est obligatoire si le loyer mensuel HT atteint 100 000 FCFA ; les organismes publics doivent la pratiquer quel que soit le montant. Un locataire privé peut également l’accepter volontairement (LPF art. 423–424).","Les conventions fiscales, la situation exacte du bénéficiaire et les éventuelles modifications légales de 2026 doivent être vérifiées avant déclaration. Reversement normalement au plus tard le 15 du mois suivant."],disclaimer:"Calculateur partiel de retenues maliennes ; vérifier les conventions fiscales, le statut du payeur et les textes modificatifs applicables à la date du paiement."};
}

const GUINEA_BISSAU_EMPLOYEE_BANDS=[
 {to:41667,rate:1,deduction:0},{to:83333,rate:6,deduction:2083},
 {to:208333,rate:8,deduction:3750},{to:300000,rate:10,deduction:7917},
 {to:400500,rate:12,deduction:13917},{to:750000,rate:18,deduction:27667},
 {to:1100000,rate:20,deduction:55334},{to:1500000,rate:22,deduction:110668},
 {to:Infinity,rate:24,deduction:221336}
];
export function calculateGuineaBissauPIT({monthlyGrossIncome,incomeType="employee"}={}){
 const income=Number(monthlyGrossIncome);
 if(!validAmount(income)||!["employee","self_employed"].includes(incomeType))return{ok:false,errors:["Revenu mensuel ou type de revenu invalide."]};
 let rate=0,deduction=0;
 if(incomeType==="employee"){
  const band=GUINEA_BISSAU_EMPLOYEE_BANDS.find(x=>income<=x.to);
  rate=band.rate;deduction=band.deduction;
 }else{
  const bands=[{to:183333,rate:10,deduction:0},{to:833333,rate:20,deduction:18333},{to:Infinity,rate:25,deduction:60000}];
  const band=bands.find(x=>income<=x.to);rate=band.rate;deduction=band.deduction;
 }
 const monthlyTax=round2(Math.max(0,income*rate/100-deduction));
 return{ok:true,countryCode:"GW",currency:"XOF",taxType:"PIT",incomeType,monthlyGrossIncome:round2(income),rate,deduction,monthlyTax,annualTax:round2(monthlyTax*12),effectiveRate:income?round2(monthlyTax/income*100):0,rulesVersion:"Lei n.º 8/2020, art. 17 — barème modifié du Código do Imposto Profissional",legalReference:"Lei n.º 8/2020, de 30 de setembro, artigo 17º, alterando o artigo 27º do Código do Imposto Profissional",sourceUrl:"https://alfandegas.mef.gw/legislacao/lei-8-2020-orcamento-geral-do-estado/",warnings:["Salariés : barème mensuel de 1 % à 24 % avec parcela a abater selon l’article 17 de la loi 8/2020.","Travailleurs indépendants : barème distinct de 10 %, 20 % et 25 % avec abattements légaux ; les revenus occasionnels des résidents sont traités à 10 %.","Le calcul ne couvre pas les cotisations sociales obligatoires, exonérations particulières, avantages en nature, règles de résidence ni éventuelles modifications ultérieures."],disclaimer:"Simulation mensuelle d’Imposto Profissional ; valider l’assiette et les exonérations avec la DGCI."};
}
export function calculateGuineaBissauCIT({fiscalProfit,turnover,priorYearTurnover=0,priorAdvancePayments=0,exempt=false}={}){
 const profit=Number(fiscalProfit),sales=Number(turnover),prior=Number(priorYearTurnover),paid=Number(priorAdvancePayments);
 if(!Number.isFinite(profit)||![sales,prior,paid].every(validAmount))return{ok:false,errors:["Bénéfice, chiffre d’affaires et acomptes antérieurs doivent être des montants positifs ou nuls."]};
 const rate=25,corporateTax=round2(profit*rate/100),profitability=sales?profit/sales*100:0;
 const specialAdvanceDue=!exempt&&sales>0&&profitability<1.5;
 const rawAdvance=specialAdvanceDue?prior*.01:0;
 const specialAdvance=round2(specialAdvanceDue?Math.max(500000,Math.min(300000000,rawAdvance)):0);
 const advanceBalance=round2(Math.max(0,specialAdvance-paid));
 return{ok:true,countryCode:"GW",currency:"XOF",taxType:"CIT",fiscalProfit:round2(profit),turnover:round2(sales),rate,corporateTax,amountDue:corporateTax,profitability:round2(profitability),specialAdvanceDue,specialAdvance,priorAdvancePayments:round2(paid),advanceBalance,minimumAdvanceFloor:500000,maximumAdvanceCap:300000000,rulesVersion:"Lei n.º 8/2020, arts. 14–15 — CI 25 % et pagamento especial por conta",legalReference:"Lei n.º 8/2020, de 30 de setembro, arts. 14 e 15, alterando arts. 49 e 51-A do Código da Contribuição Industrial",sourceUrl:"https://alfandegas.mef.gw/legislacao/lei-8-2020-orcamento-geral-do-estado/",warnings:["Taux de Contribuição Industrial : 25 % ; dépenses non documentées et factures non normalisées peuvent subir une taxation autonome de 30 %.","Si le résultat déclaré est inférieur à 1,5 % du chiffre d’affaires, un paiement spécial par compte peut être dû : 1 % du chiffre d’affaires de l’exercice précédent, avec minimum 500 000 XOF et maximum 300 000 000 XOF ; les acomptes antérieurs sont imputables.","Le paiement spécial est distinct de l’impôt annuel calculé à 25 % et ne doit pas être additionné sans tenir compte des crédits, paiements et échéances applicables."],disclaimer:"Simulation de la contribution industrielle et du paiement spécial par compte ; exemptions et régimes particuliers non inclus."};
}
const GUINEA_BISSAU_ACI=[
 ["GW_IMPORT_ORGANIZED","Importations pour mise à la consommation — comptabilité organisée",3],
 ["GW_IMPORT_UNORGANIZED","Importations — comptabilité non organisée",7],
 ["GW_EXPORT","Exportations",5],
 ["GW_TREASURY_ORGANIZED","Achats de biens et services par le Trésor public — comptabilité organisée",7],
 ["GW_TREASURY_UNORGANIZED","Achats de biens et services par le Trésor public — comptabilité non organisée",10],
 ["GW_LARGE_TAXPAYER","Achats internes par grands contribuables sur facture normalisée",3]
];
export function getGuineaBissauWithholdingOptions(){return GUINEA_BISSAU_ACI.map(([code,label,rate])=>({code,label,rate}));}
export function calculateGuineaBissauWithholding({ruleCode,baseAmount,date}={}){
 const row=GUINEA_BISSAU_ACI.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2020-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const tax=round2(base*row[2]/100);
 return{ok:true,countryCode:"GW",currency:"XOF",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:tax,netPayment:round2(base-tax),date,rulesVersion:"Lei n.º 8/2020, art. 10 — Antecipação da Contribuição Industrial",legalReference:"Lei n.º 8/2020, de 30 de setembro, artigo 10º, alterando a Lei n.º 6-A/95 (ACI)",sourceUrl:"https://alfandegas.mef.gw/legislacao/lei-8-2020-orcamento-geral-do-estado/",warnings:["L’ACI est une anticipation de la Contribution Industrielle imputable sur l’impôt annuel du fournisseur ; elle n’est pas une retenue libératoire générale.","Les taux dépendent de la nature de l’opération, de la comptabilité du fournisseur, de son statut de grand contribuable et de l’identité du payeur.","Le taux de 3 % sur achats internes par grands contribuables s’applique exclusivement aux opérations des grands contribuables sur factures normalisées ; vérifier les conditions et le reversement au plus tard le 10 du mois suivant."],disclaimer:"Calcul de l’anticipation de la Contribution Industrielle selon les catégories expressément prévues par la loi 8/2020."};
}

export function calculateNigeriaCIT({fiscalProfit,turnover,fixedAssets,professionalServices=false}={}){
 const p=Number(fiscalProfit),t=Number(turnover),a=Number(fixedAssets);
 if(![p,t,a].every(Number.isFinite)||p<0||t<0||a<0)return{ok:false,errors:["Bénéfice fiscal, chiffre d'affaires et immobilisations doivent être des montants positifs ou nuls."]};
 const small=t<=50000000&&a<=250000000&&!professionalServices,rate=small?0:30,tax=round2(p*rate/100);
 return{ok:true,countryCode:"NG",currency:"NGN",taxType:"CIT",fiscalProfit:round2(p),turnover:round2(t),fixedAssets:round2(a),smallCompany:small,rate,corporateTax:tax,amountDue:tax,rulesVersion:"Nigeria Tax Act 2025 — applicable 2026-01-01",legalReference:"Nigeria Tax Act 2025, s.56 et définition de « small company »",sourceUrl:"https://irs.tr.gov.ng/wp-content/uploads/2026/09/Gazette-NIGERIA-TAX-ACT-2025_compressed.pdf",warnings:["Taux de 0 % réservé à une small company : chiffre d'affaires brut annuel ≤ ₦50 000 000, immobilisations totales ≤ ₦250 000 000 et exclusion des prestataires de services professionnels.","Les autres sociétés sont imposées au taux de 30 %. Les règles de taux effectif minimum de 15 % pour les groupes multinationaux et les sociétés à très grand chiffre d'affaires ne sont pas calculées ici.","Le bénéfice fiscal doit déjà intégrer les pertes, amortissements fiscaux, déductions et ajustements admissibles."],disclaimer:"Calculateur CIT simplifié selon le Nigeria Tax Act 2025. Ne couvre pas les activités pétrolières, incitations, crédits ni impôt minimum effectif."};
}
const NIGERIA_PIT=[{from:0,to:800000,rate:0},{from:800000,to:3000000,rate:15},{from:3000000,to:12000000,rate:18},{from:12000000,to:25000000,rate:21},{from:25000000,to:50000000,rate:23},{from:50000000,to:Infinity,rate:25}];
export function calculateNigeriaPIT({annualChargeableIncome,date="2026-12-05"}={}){
 const income=Number(annualChargeableIncome);
 if(!validAmount(income)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Revenu annuel imposable ou date invalide. Le barème est applicable depuis le 1er janvier 2026."]};
 let tax=0;for(const b of NIGERIA_PIT)tax+=Math.max(0,Math.min(income,b.to)-b.from)*b.rate/100;
 tax=round2(tax);
 return{ok:true,countryCode:"NG",currency:"NGN",taxType:"PIT",date,annualChargeableIncome:round2(income),annualTax:tax,effectiveRate:income?round2(tax/income*100):0,rulesVersion:"Nigeria Tax Act 2025 — 2026",legalReference:"Nigeria Tax Act 2025, s.58 et Fourth Schedule",sourceUrl:"https://irs.tr.gov.ng/wp-content/uploads/2026/09/Gazette-NIGERIA-TAX-ACT-2025_compressed.pdf",warnings:["Le revenu saisi doit être le revenu imposable après relief allowance et exemptions accordés selon la section 30 ; ce calculateur ne détermine pas ces déductions.","Les salariés rémunérés au salaire minimum légal sont exclus du barème ordinaire selon la section 58.","Les retenues PAYE, prélèvements d'État, cotisations sociales et règles particulières de résidence ne sont pas calculés."],disclaimer:"Simulation annuelle progressive sur le revenu imposable déjà déterminé."};
}
export function calculateGhanaCIT({fiscalProfit,sector="general"}={}){
 const p=Number(fiscalProfit),rates={general:25,hotel:22,nontraditional_export:8,agriculture_finance:20,leasing_finance:20};
 if(!Number.isFinite(p)||p<0||!Object.prototype.hasOwnProperty.call(rates,sector))return{ok:false,errors:["Bénéfice fiscal ou catégorie d'activité invalide."]};
 const rate=rates[sector],tax=round2(p*rate/100);
 return{ok:true,countryCode:"GH",currency:"GHS",taxType:"CIT",fiscalProfit:round2(p),sector,rate,corporateTax:tax,amountDue:tax,rulesVersion:"Income Tax Act 2015 (Act 896), GRA — consulté 2026",legalReference:"Ghana Revenue Authority — Corporate Income Tax, taux général et taux sectoriels publiés",sourceUrl:"https://gra.gov.gh/domestic-tax/tax-types/corporate-income-tax/",warnings:["Le taux général est de 25 %. Les taux sectoriels ne s'appliquent que si l'activité et les conditions légales de l'entreprise correspondent exactement à la catégorie choisie.","Ne calcule pas les pertes reportables, amortissements fiscaux, crédits, incitations, Growth and Sustainability Levy ni les règles de prix de transfert."],disclaimer:"Simulation CIT simplifiée sur bénéfice imposable déterminé selon l'Income Tax Act."};
}
const GHANA_WHT=[
 ["GH_RES_DIVIDEND","Dividendes — résident",8],["GH_RES_INTEREST","Intérêts — résident, hors exceptions",8],["GH_RES_RENT_RES","Loyer résidentiel — résident",8],["GH_RES_RENT_COMM","Loyer commercial — résident",15],["GH_RES_SERVICE_ENTITY","Prestations de services par une entité, seuil annuel dépassé",7.5],["GH_RES_SERVICE_INDIVIDUAL","Prestations générales par un individu",7.5],["GH_RES_GOODS","Fourniture de biens, seuil annuel dépassé",3],["GH_RES_WORKS","Travaux, seuil annuel dépassé",5],["GH_NONRES_SERVICE","Biens, travaux ou services — non-résident",20],["GH_NONRES_MANAGEMENT","Services de gestion et techniques — non-résident",20],["GH_NONRES_ROYALTY","Redevances, ressources naturelles et loyers — non-résident",15]
];
export function getGhanaWithholdingOptions(){return GHANA_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateGhanaWithholding({ruleCode,baseAmount,date}={}){
 const row=GHANA_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Catégorie de retenue, base ou date invalide."]};
 const amount=round2(base*row[2]/100);
 return{ok:true,countryCode:"GH",currency:"GHS",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"GRA — Domestic Withholding Tax rates, 2026",legalReference:"Ghana Revenue Authority — Withholding Tax, taux domestiques et non-résidents",sourceUrl:"https://gra.gov.gh/portfolio/withholding-tax/",warnings:["Vérifier les seuils annuels de GH¢2 000, le statut de résidence, les exemptions, le bénéficiaire effectif et la convention fiscale applicable.","Le taux conventionnel éventuel, les retenues sur salaires, les secteurs spéciaux et le crédit d'impôt du bénéficiaire ne sont pas calculés."],disclaimer:"Simulation de retenue selon la catégorie déclarée ; qualification juridique obligatoire."};
}
export function calculateGambiaCIT({fiscalProfit,turnover,auditedAccounts=true}={}){
 const p=Number(fiscalProfit),t=Number(turnover);
 if(!validAmount(p)||!validAmount(t))return{ok:false,errors:["Bénéfice net et chiffre d'affaires doivent être positifs ou nuls."]};
 const minRate=auditedAccounts?1:2,profitTax=round2(p*.27),minimum=round2(t*minRate/100),tax=Math.max(profitTax,minimum);
 return{ok:true,countryCode:"GM",currency:"GMD",taxType:"CIT",fiscalProfit:round2(p),turnover:round2(t),rate:27,profitTax,minimumTax:minimum,minimumRate:minRate,amountDue:tax,rulesVersion:"GRA — Domestic Taxes FAQs, consulté 2026",legalReference:"Gambia Revenue Authority — Corporation Tax",sourceUrl:"https://www.gra.gm/domestic-faqs",warnings:["La GRA retient le plus élevé entre 27 % du bénéfice net et 1 % du chiffre d'affaires si les comptes sont audités ou 2 % dans le cas contraire.","Les régimes sectoriels, exonérations, crédits, retenues imputables et règles de groupes ne sont pas intégrés."],disclaimer:"Simulation de l'impôt sur les sociétés selon le taux de référence publié par la GRA."};
}
const GM_WHT=[["GM_RES_CONTRACT","Fournitures, services et contrats — résident",8],["GM_NONRES_CONTRACT","Fournitures, services et contrats — non-résident",10],["GM_PUBLIC_WORKS","Travaux publics contractés avec le gouvernement — résident",5],["GM_AIR_TICKETS","Achat de billets d’avion",1],["GM_COMMERCIAL_RENT","Loyer commercial",15],["GM_RESIDENTIAL_RENT","Loyer résidentiel",8]];
export function getGambiaWithholdingOptions(){return GM_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateGambiaWithholding({ruleCode,baseAmount,date}={}){
 const row=GM_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2025-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const amount=round2(base*row[2]/100);
 return{ok:true,countryCode:"GM",currency:"GMD",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"GRA — taux WHT révisés en 2025",legalReference:"Gambia Revenue Authority — Domestic Taxes FAQs, brochure WHT et mise à jour des taux 2025",sourceUrl:"https://www.gra.gm/download-file/8d0d0925-d217-11ed-9b31-029254d29bb1",warnings:["Les taux de retenue sur contrats ont été réduits en 2025 : 8 % pour les catégories générales résidentes, 10 % pour les non-résidents et 5 % pour les travaux publics contractés avec le gouvernement.","Les loyers et billets d’avion suivent des taux propres ; vérifier les conventions, projets financés par bailleurs et exceptions légales."],disclaimer:"Simulation indicative de retenue contractuelle."};
}
export function calculateMauritaniaCIT({fiscalProfit,turnover,regime="normal"}={}){
 const p=Number(fiscalProfit),t=Number(turnover);
 if(!validAmount(p)||!validAmount(t)||!["normal","intermediate"].includes(regime))return{ok:false,errors:["Bénéfice, chiffre d'affaires ou régime invalide."]};
 const minRate=regime==="normal"?2:2.5,profitTax=round2(p*.25),minimum=round2(t*minRate/100),floor=regime==="normal"?100000:0,tax=Math.max(profitTax,minimum,floor);
 return{ok:true,countryCode:"MR",currency:"MRU",taxType:"IS",fiscalProfit:round2(p),turnover:round2(t),regime,rate:25,profitTax,minimumTax:minimum,minimumFloor:floor,amountDue:tax,rulesVersion:"CGI mauritanien — nouveau régime publié par la DGI",legalReference:"DGI Mauritanie — Régimes d'imposition, articles 7 et suivants et article 48 du CGI",sourceUrl:"https://impots.gov.mr/DGI/professionnels/regimes_imposition.html",warnings:["Régime normal : 25 % du bénéfice net ou 2 % du chiffre d'affaires, le plus élevé, avec minimum de perception de 100 000 MRU.","Régime intermédiaire : 25 % du bénéfice net ou 2,5 % du chiffre d'affaires, le plus élevé. L'éligibilité dépend notamment du chiffre d'affaires (entre 3 et 5 millions MRU).","Le choix du régime doit être déterminé par la situation réelle et les dispositions complètes du CGI ; les régimes sectoriels et crédits ne sont pas inclus."],disclaimer:"Simulation de l'IS sur le régime sélectionné, à valider avec la DGI."};
}

export function calculateGuineaIS({fiscalProfit,sector="general"}={}){
 const p=Number(fiscalProfit),rates={general:25,mining:30,telecom_finance_petroleum:35};
 if(!validAmount(p)||!Object.prototype.hasOwnProperty.call(rates,sector))return{ok:false,errors:["Bénéfice imposable ou secteur invalide."]};
 const rounded=Math.floor(p/1000)*1000,tax=round2(rounded*rates[sector]/100);
 return{ok:true,countryCode:"GN",currency:"GNF",taxType:"IS",fiscalProfit:round2(p),taxableProfit:rounded,rate:rates[sector],corporateTax:tax,amountDue:tax,rulesVersion:"CGI loi L/2021/032/AN — consolidation LF 2026 requise",legalReference:"CGI Guinée, loi L/2021/032/AN du 4 juillet 2021, art. 229",sourceUrl:"https://www.legisguinee.com/textes/loi-2021-032-code-general-impots",warnings:["Taux : 25 % en droit commun ; 30 % pour titulaires de titres miniers ; 35 % pour télécommunications, banques, assurances et importation/stockage/distribution de produits pétroliers.","Les fractions de bénéfice imposable inférieures à 1 000 GNF sont négligées selon l'article 229.","Le CGI 2021 doit être rapproché de la loi de finances 2026 et des textes ultérieurs avant liquidation définitive."],disclaimer:"Simulation IS limitée aux taux de l'article 229 ; IMF, exonérations et autres régimes non inclus."};
}
export function calculateGuineaWithholding({baseAmount,date,category="nonresident_services"}={}){
 const base=Number(baseAmount),rates={nonresident_services:15,capital_income:15};
 if(!validAmount(base)||!validDate(date)||date<"2021-01-01"||!Object.prototype.hasOwnProperty.call(rates,category))return{ok:false,errors:["Base, date ou catégorie invalide."]};
 const amount=round2(base*rates[category]/100);
 return{ok:true,countryCode:"GN",currency:"GNF",taxType:"WITHHOLDING",category,baseAmount:round2(base),rate:rates[category],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"CGI loi L/2021/032/AN — art. 189, 190 et 198",legalReference:category==="nonresident_services"?"CGI Guinée, art. 198 — prestations de services versées à un non-résident":"CGI Guinée, art. 189 et 190 — revenus de capitaux mobiliers",sourceUrl:"https://www.legisguinee.com/textes/loi-2021-032-code-general-impots",warnings:["Prestations non résidentes : uniquement lorsque le débiteur est établi en Guinée, que le bénéficiaire n'y a pas sa résidence fiscale, que le service est imposable en Guinée et qu'il ne s'agit pas d'un service accessoire à une livraison de biens.","Revenus de capitaux : les règles d'exclusion et de retenue libératoire des articles 189 à 193 doivent être respectées.","Le CGI 2021 doit être rapproché de la loi de finances 2026 ; les conventions fiscales peuvent modifier le résultat."],disclaimer:"Calcul de retenue uniquement pour les catégories expressément visées par les articles cités."};
}
export function calculateChadCIT({fiscalProfit,sector="general"}={}){
 const p=Number(fiscalProfit),rates={general:30,industry_energy:25};
 if(!validAmount(p)||!Object.prototype.hasOwnProperty.call(rates,sector))return{ok:false,errors:["Bénéfice imposable ou secteur invalide."]};
 const taxable=Math.floor(p/20000)*20000,tax=round2(taxable*rates[sector]/100);
 return{ok:true,countryCode:"TD",currency:"XAF",taxType:"IS",fiscalProfit:round2(p),taxableProfit:taxable,rate:rates[sector],corporateTax:tax,amountDue:tax,rulesVersion:"CGI Tchad 2026",legalReference:"CGI Tchad 2026, art. 143 et 144",sourceUrl:"https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf",warnings:["Taux de droit commun : 30 %. Taux réduit de 25 % pour les entreprises opérant dans les secteurs industriel et énergétique.","Les fractions de bénéfice imposable inférieures à 20 000 FCFA sont négligées selon l'article 143.","Les régimes dérogatoires pétroliers et miniers, exonérations, minimum fiscal et crédits ne sont pas calculés."],disclaimer:"Simulation IS sur bénéfice fiscal déterminé et secteur déclaré ; vérifier l'éligibilité au taux sectoriel."};
}

export function calculateTogoIS({fiscalProfit,turnover,usedVehicleImport=false,newBusinessExemption=false}={}){
 const p=Number(fiscalProfit),t=Number(turnover);
 if(!validAmount(p)||!validAmount(t))return{ok:false,errors:["Bénéfice fiscal et chiffre d'affaires doivent être positifs ou nuls."]};
 const tax=round2(p*.27),minimumRate=usedVehicleImport?2:1,minimum=newBusinessExemption?0:Math.max(20000,round2(t*minimumRate/100)),amountDue=Math.max(tax,minimum);
 return{ok:true,countryCode:"TG",currency:"XOF",taxType:"IS",fiscalProfit:round2(p),turnover:round2(t),rate:27,corporateTax:tax,minimumTax:minimum,minimumRate:newBusinessExemption?0:minimumRate,amountDue,rulesVersion:"CGI Togo mis à jour 2025 — loi de finances 2026 à rapprocher",legalReference:"CGI Togo, art. 91 et suivants ; art. 120 et 121 ; OTR, CGI/LPF mis à jour 2025",sourceUrl:"https://www.otr.tg/index.php/en/documentation/sur-les-impots/code-general-des-impots/600-code-general-des-impots-livre-des-procedures-fiscales-mis-a-jour-2025/file.html",warnings:["Taux IS de référence : 27 % du bénéfice fiscal.","Minimum forfaitaire : 1 % du chiffre d'affaires HT du dernier exercice clos, porté à 2 % pour l'importation en vue de la revente de véhicules d'occasion ; minimum de 20 000 FCFA au régime réel.","Les entreprises nouvelles peuvent être dispensées du minimum pendant les douze premiers mois sous les conditions de l'article 121.","Les modifications de la loi de finances 2026 et le cahier fiscal 2026 doivent être rapprochés avant toute déclaration."],disclaimer:"Simulation IS limitée au taux et au minimum forfaitaire documentés ; régimes dérogatoires, incitations et crédits exclus."};
}
export function calculateSierraLeoneCIT({fiscalProfit}={}){
 const p=Number(fiscalProfit);
 if(!validAmount(p))return{ok:false,errors:["Bénéfice imposable invalide."]};
 const tax=round2(p*.30);
 return{ok:true,countryCode:"SL",currency:"SLE",taxType:"CIT",fiscalProfit:round2(p),rate:30,corporateTax:tax,amountDue:tax,rulesVersion:"Finance Act 2026 / Income Tax Act 2000 modifié",legalReference:"Finance Act 2026, section 13(a) — modification du taux d'impôt sur les sociétés",sourceUrl:"https://webtestcms.nra.gov.sl/uploads/The_Finance_Act_2026_121df05d9b.pdf",warnings:["Taux de 30 % utilisé pour le bénéfice imposable ordinaire des sociétés résidentes selon la Finance Act 2026.","Minimum alternate tax, incitations, secteur minier, pertes reportables, amortissements et règles applicables aux non-résidents non inclus."],disclaimer:"Simulation CIT simplifiée ; les dispositions sectorielles et le minimum alternatif doivent être vérifiés séparément."};
}
export function calculateCapeVerdeCIT({fiscalProfit,turnover,regime="organized"}={}){
 const p=Number(fiscalProfit),t=Number(turnover);
 if(!validAmount(p)||!validAmount(t)||!["organized","simplified"].includes(regime))return{ok:false,errors:["Bénéfice, chiffre d'affaires ou régime invalide."]};
 const rate=regime==="organized"?20:4,base=regime==="organized"?p:t,tax=round2(base*rate/100);
 return{ok:true,countryCode:"CV",currency:"CVE",taxType:"IRPC",regime,base,rate,corporateTax:tax,amountDue:tax,rulesVersion:"Lei n.º 69/X/2025, art. 29 — effective 2026-01-01",legalReference:"Lei n.º 69/X/2025, art. 29 (modifie l’art. 84 du CIRPC), entrée en vigueur le 1er janvier 2026",sourceUrl:"https://boe.incv.cv/Bulletins/View/89137",warnings:["Comptabilité organisée : taux de 20 % applicable à compter du 1er janvier 2026 selon la Lei n.º 69/X/2025, article 29.","La page d'information DNRE consultée affiche encore 25 % ; cette information administrative non actualisée est contredite par la loi budgétaire 2026 publiée au Boletim Oficial. Le régime simplifié à 4 % reste soumis à la confirmation de l'éligibilité, des seuils et des conditions REMPE."],disclaimer:"Simulation IRPC limitée au taux général 2026 ou au taux de référence du régime simplifié ; elle ne détermine pas l’éligibilité au régime ni les exonérations."};
}


export function calculateCapeVerdePAYE({monthlyGrossIncome,date="2026-12-05"}={}){
 const income=Number(monthlyGrossIncome);
 if(!validAmount(income)||!validDate(date)||date<"2018-01-01")return{ok:false,errors:["Rémunération mensuelle ou date invalide."]};
 let rate=0,deduction=0;
 if(income>150000){rate=25;deduction=16725;}
 else if(income>80000){rate=21;deduction=10725;}
 else if(income>36607){rate=14;deduction=5125;}
 const monthlyTax=income<=36607?0:Math.max(100,round2(income*rate/100-deduction));
 return{ok:true,countryCode:"CV",currency:"CVE",taxType:"PAYROLL",date,monthlyGrossIncome:round2(income),rate,deduction,monthlyTax,annualizedTax:round2(monthlyTax*12),effectiveRate:income?round2(monthlyTax/income*100):0,rulesVersion:"Código do IRPS, art. 71 — fórmula de retenção da categoria A",legalReference:"Código do IRPS, Lei n.º 78/VIII/2014, art. 71 ; DNRE — IRPS",sourceUrl:"https://www.mf.gov.cv/web/dnre/dgci-2",warnings:["La formule de retenue mensuelle pour salariés est : 14 % × Rm − 5 125 CVE jusqu’à 80 000 CVE ; 21 % × Rm − 10 725 CVE jusqu’à 150 000 CVE ; 25 % × Rm − 16 725 CVE au-delà.","La retenue commence à 36 607 CVE par mois ; un minimum de 100 CVE s’applique lorsque la retenue calculée est inférieure à ce montant.","Les primes de vacances, de Noël et de productivité sont soumises à une retenue autonome ; les pensions, résidents non habituels, exonérations et déductions ne sont pas calculés ici."],disclaimer:"Simulation mensuelle de retenue catégorie A pour salarié ; les revenus accessoires et situations personnelles exigent une analyse distincte."};
}
export function calculateCapeVerdeIRPS({annualTaxableIncome,incomeCategory="general"}={}){
 const income=Number(annualTaxableIncome);
 if(!validAmount(income)||!["general","C"].includes(incomeCategory))return{ok:false,errors:["Revenu annuel ou catégorie IRPS invalide."]};
 const existence=220000,base=Math.max(0,income-existence);
 let tax=0;
 if(incomeCategory==="C")tax=round2(base*.20);
 else tax=round2(Math.min(base,960000)*.165+Math.max(0,Math.min(base-960000,840000))*.231+Math.max(0,base-1800000)*.275);
 return{ok:true,countryCode:"CV",currency:"CVE",taxType:"IRPS",incomeCategory,annualTaxableIncome:round2(income),minimumExistence:existence,taxableAfterMinimum:round2(base),annualTax:tax,effectiveRate:income?round2(tax/income*100):0,rulesVersion:"Código do IRPS — arts. 45–46, version consolidée publiée 2026",legalReference:"Código do IRPS, arts. 45 et 46 ; DNRE — IRPS",sourceUrl:"https://www.mf.gov.cv/web/dnre/dgci-2",warnings:["Le calcul applique le minimum d’existence de 220 000 CVE puis le barème général : 16,5 % jusqu’à 960 000 CVE ; 23,1 % jusqu’à 1 800 000 CVE ; 27,5 % au-delà.","Les revenus de catégorie C exclusivement peuvent relever d’un taux libératoire de 20 % ; l’éligibilité et les options d’englobement doivent être confirmées.","Les déductions spécifiques, crédits personnels et familiaux, revenus étrangers, résidents non habituels et règles de cumul ne sont pas calculés."],disclaimer:"Simulation annuelle IRPS simplifiée, distincte des retenues mensuelles de catégorie A."};
}
const CAPE_VERDE_WHT=[
 ["CV_A_NONRESIDENT","A.4 — travailleur non-résident",20],
 ["CV_A_EXEMPT","A.3 — travailleur exonéré",0],
 ["CV_B_INDIV_SIMPLE","B.1 — personne physique sans comptabilité organisée",20],
 ["CV_B_INDIV_ORGANIZED","B.2 — personne physique avec comptabilité organisée",20],
 ["CV_B_TEU","B.3 — contribuable TEU",4],
 ["CV_B_CORPORATE","B.4 — personne collective",0],
 ["CV_B_NONRESIDENT","B.5 — non-résident",20],
 ["CV_C_INDIV_SIMPLE","C.1 — personne physique sans comptabilité organizada",20],
 ["CV_C_INDIV_ORGANIZED","C.2 — personne physique avec comptabilité organizada",20],
 ["CV_C_TEU","C.3 — contribuable TEU",4],
 ["CV_C_CORPORATE","C.4 — personne collective",0],
 ["CV_C_NONRESIDENT","C.5 — non-résident",20],
 ["CV_D_GENERAL","D.1 — catégorie D.1",20],
 ["CV_D_REDUCED","D.2 — catégorie D.2",10],
 ["CV_E_GENERAL","E.1 — catégorie E.1",20],
 ["CV_E_REDUCED","E.2 — catégorie E.2",1],
 ["CV_A_SPECIAL","A.5 — retenue spéciale (taux à justifier)",0],
 ["CV_B_SPECIAL","B.6 — retenue spéciale (taux à justifier)",0],
 ["CV_C_SPECIAL","C.6 — retenue spéciale (taux à justifier)",0],
 ["CV_D_SPECIAL","D.3 — retenue spéciale (taux à justifier)",0],
 ["CV_E_SPECIAL","E.3 — retenue spéciale (taux à justifier)",0]
];
export function getCapeVerdeWithholdingOptions(){return CAPE_VERDE_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateCapeVerdeWithholding({ruleCode,baseAmount,date,specialRate}={}){
 const row=CAPE_VERDE_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount),manual=Number(specialRate);
 if(!row||!validAmount(base)||!validDate(date)||date<"2015-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const isSpecial=["CV_A_SPECIAL","CV_B_SPECIAL","CV_C_SPECIAL","CV_D_SPECIAL","CV_E_SPECIAL"].includes(ruleCode);
 if(isSpecial&&(!Number.isFinite(manual)||manual<0||manual>100))return{ok:false,errors:["Une retenue spéciale doit être comprise entre 0 % et 100 %."]};
 const rate=isSpecial?manual:row[2],tax=round2(base*rate/100);
 return{ok:true,countryCode:"CV",currency:"CVE",taxType:"WITHHOLDING",ruleCode,label:row?.[1]||"Retenção Especial",baseAmount:round2(base),rate,taxAmount:tax,netPayment:round2(base-tax),date,rulesVersion:"DNRE — matriz de categorias DPR consultée 2026",legalReference:"Código do IRPS, arts. 47–51 et 70 ; DNRE — matriz de categorias da DPR",sourceUrl:"https://www.mf.gov.cv/web/dnre/dga-2",warnings:["La matrice DNRE fixe les retenues selon la catégorie et la sous-catégorie : A non-résident 20 % ; B et C 20 %, 4 % pour TEU et 0 % pour personnes collectives ; D 20 % ou 10 % ; E 20 % ou 1 %.","Les retenues spéciales sont prévues entre 0 % et 100 % uniquement lorsqu’un accord spécial ou une disposition légale le justifie ; la valeur saisie doit être documentée.","Les retenues sont déclarées dans la DPR et remises au plus tard le 15 du mois suivant ; l’éligibilité à chaque catégorie doit être vérifiée."],disclaimer:"Calcul de retenue à la source selon la matrice DNRE ; le choix de la catégorie et les retenues spéciales exigent un justificatif."};
}

export function calculateLiberiaGST({taxableAmount,category="goods"}={}){
 const base=Number(taxableAmount),rates={goods:13,services:13,export_goods:0};
 if(!validAmount(base)||!Object.prototype.hasOwnProperty.call(rates,category))return{ok:false,errors:["Base taxable ou catégorie GST invalide."]};
 const rate=rates[category],tax=round2(base*rate/100);
 return{ok:true,countryCode:"LR",currency:"LRD",taxType:"GST",category,taxableAmount:round2(base),rate,taxAmount:tax,totalAmount:round2(base+tax),rulesVersion:"Liberia Tax Amendment Act December 2025, approved March 24 and published April 1 2026",legalReference:"Liberia Tax Amendment Act of December 2025, §1000(b)(3) (goods) et §1021(b)(1) (services)",sourceUrl:"https://revenue.lra.gov.lr/wp-content/uploads/2026/04/LRC-Amendment-December-2025.pdf",warnings:["Goods tax : 13 % sur les fournitures taxables de biens ; exportations de biens : 0 %. Service tax : 13 % sur les services taxables fournis au Liberia par un prestataire enregistré.","Les services de télécommunications sont exclus de ce calculateur en raison de l'écart entre le texte amendé (§1021(b)(2), surtaxe 5 %) et l'avis LRA du 7 avril 2026 qui indique un taux de 15 %.","Le GST libérien ne doit pas être traité comme une TVA déductible en chaîne sans vérifier le droit à crédit et la nature de l'impôt."],disclaimer:"Calcul GST limité aux catégories documentées ; télécommunications, exemptions et mécanismes particuliers non inclus."};
}


const LIBERIA_WHT=[
 ["LR_RENT_RESIDENT","Loyer — bénéficiaire résident",10],
 ["LR_RENT_NONRESIDENT","Loyer — bénéficiaire non-résident",15],
 ["LR_INTEREST_DIVIDEND","Intérêts et dividendes",15],
 ["LR_MANAGEMENT_RESIDENT","Conseil d’administration et frais de gestion — résident",10],
 ["LR_MANAGEMENT_NONRESIDENT","Conseil d’administration et frais de gestion — non-résident",15],
 ["LR_SERVICES","Paiement de services",6],
 ["LR_SERVICE_CONTRACTS","Contrats de services rendus",10],
 ["LR_GAMBLING","Gains de jeux et paris",20],
 ["LR_IRON_ORE","Redevances minières — minerai de fer",4.5],
 ["LR_GOLD","Redevances minières — or",3],
 ["LR_DIAMONDS","Redevances minières — diamants commerciaux",5]
];
export function getLiberiaWithholdingOptions(){return LIBERIA_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateLiberiaWithholding({ruleCode,baseAmount,date}={}){
 const row=LIBERIA_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const amount=round2(base*row[2]/100);
 return{ok:true,countryCode:"LR",currency:"LRD",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"LRA — Domestic Tax Education, barème des retenues consulté le 5 décembre 2026",legalReference:"Liberia Revenue Authority — Domestic Tax Education, Monthly Withholding Taxes et Royalties",sourceUrl:"https://www.lra.gov.lr/domestic-tax/tax-education/",warnings:["Les taux reproduisent le tableau institutionnel LRA : loyers 10 % résident/15 % non-résident ; intérêts et dividendes 15 % ; frais de gestion 10 %/15 % ; services 6 % ; contrats de services 10 % ; jeux 20 % ; redevances minières 4,5 % fer, 3 % or et 5 % diamants.","La LRA indique une échéance de versement au 10 du mois suivant pour les retenues mensuelles ; les redevances minières suivent les dates de l'accord ou contrat applicable.","Le barème en ligne doit être rapproché article par article du Liberia Tax Amendment Act approuvé en 2026 et des conventions fiscales avant utilisation déclarative. La résidence, la qualification du paiement et les exemptions doivent être vérifiées."],disclaimer:"Simulation de retenue sur la base du tableau d'information LRA ; revue juridique requise avant liquidation définitive."};
}



export function calculateSierraLeonePAYE({monthlyGrossIncome,nassitEarnings,otherExemptIncome=0,date="2026-12-05"}={}){
 const gross=Number(monthlyGrossIncome),nassitBase=nassitEarnings===undefined?gross:Number(nassitEarnings),exempt=Number(otherExemptIncome);
 if(!validAmount(gross)||!validAmount(nassitBase)||!validAmount(exempt)||!validDate(date)||date<"2020-01-01")return{ok:false,errors:["Salaire brut, base NASSIT, exonérations ou date invalide."]};
 const employeeNassit=round2(nassitBase*.05),chargeable=Math.max(0,gross-employeeNassit-exempt);
 const bands=[{from:0,to:600,rate:0},{from:600,to:1200,rate:15},{from:1200,to:1800,rate:20},{from:1800,to:2400,rate:25},{from:2400,to:Infinity,rate:30}];
 let tax=0;
 for(const band of bands){const slice=Math.max(0,Math.min(chargeable,band.to)-band.from);tax+=slice*band.rate/100;}
 const monthlyTax=round2(tax);
 return{ok:true,countryCode:"SL",currency:"SLE",taxType:"PAYROLL",date,monthlyGrossIncome:round2(gross),nassitEarnings:round2(nassitBase),employeeNassit,otherExemptIncome:round2(exempt),monthlyChargeableIncome:round2(chargeable),monthlyTax,annualizedTax:round2(monthlyTax*12),effectiveRate:gross?round2(monthlyTax/gross*100):0,rulesVersion:"Income Tax Act 2000, First Schedule Part I as amended by Finance Act 2020; currency redenomination 2024; Finance Act 2026",legalReference:"Finance Act 2020, replacement of Part I of First Schedule; NRA PAYE guidance; Finance Act 2026, redundancy/termination exclusion",sourceUrl:"https://mail.nra.gov.sl/businesses-and-organisations/pay-you-earn-paye",warnings:["Barème mensuel en nouveaux leones : 0 % jusqu’à NLe 600 ; 15 % sur les 600 suivants ; 20 % sur les 600 suivants ; 25 % sur les 600 suivants ; 30 % au-delà de NLe 2 400.","L’impôt est calculé après déduction de la cotisation salariale NASSIT de 5 % sur les rémunérations assujetties. Le taux employeur NASSIT de 10 % n’est pas une retenue sur le salarié.","La Finance Act 2026 exclut les indemnités de licenciement et de fin de service du revenu d’emploi ; saisir le salaire hors ces paiements. Les avantages en nature, allocations exonérées, congés, primes et résidents non-résidents demandent des règles supplémentaires."],disclaimer:"Simulation PAYE mensuelle après NASSIT salarié ; ne couvre pas la valorisation des avantages en nature ni toutes les exonérations de paie."};
}

const SIERRA_LEONE_WHT=[
 ["SL_RES_CONTRACT","Prestations de services à un contractant résident",5],
 ["SL_RES_DIVIDEND","Dividendes versés à un résident",10],
 ["SL_RES_INTEREST","Intérêts versés à un résident",15],
 ["SL_RES_RENT","Loyers versés à un résident — taux 2026",15],
 ["SL_NONRES_CONTRACT","Prestations de services à un contractant non-résident — taux 2026",20],
 ["SL_NONRES_DIVIDEND","Dividendes versés à un non-résident — taux 2026",20],
 ["SL_NONRES_INTEREST","Intérêts versés à un non-résident — taux 2026",20],
 ["SL_NONRES_MANAGEMENT","Honoraires de gestion / professionnels versés à un non-résident — taux 2026",20]
];
export function getSierraLeoneWithholdingOptions(){return SIERRA_LEONE_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateSierraLeoneWithholding({ruleCode,baseAmount,date}={}){
 const row=SIERRA_LEONE_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Catégorie, base ou date invalide ; le barème présenté est celui de la Finance Act 2026."]};
 const amount=round2(base*row[2]/100);
 return{ok:true,countryCode:"SL",currency:"SLE",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"Sierra Leone Finance Act 2026 — entrée en vigueur 2026-01-01",legalReference:"Income Tax Act 2000, sections 117 à 120 et First/Second Schedules, modifiés par Finance Act 2026",sourceUrl:"https://webtestcms.nra.gov.sl/uploads/The_Finance_Act_2026_121df05d9b.pdf",warnings:["La Finance Act 2026 porte à 15 % la retenue sur loyers versés à des résidents et à 20 % certaines retenues sur paiements aux non-résidents (contractants, dividendes, intérêts, honoraires de gestion/professionnels).","Les taux résidents de contrats (5 %), dividendes (10 %) et intérêts (15 %) reprennent le barème NRA publié ; les seuils, exceptions, conventions fiscales et qualification du paiement doivent être contrôlés.","La liste est volontairement limitée aux catégories documentées ; elle ne remplace pas l'ensemble des First et Second Schedules ni le calcul de l'impôt final du bénéficiaire."],disclaimer:"Simulation de retenue à la source limitée aux catégories sélectionnées ; vérifier le texte consolidé, les seuils et les conventions avant déclaration."};
}

export function calculateGambiaPAYE({monthlyGrossIncome,date="2026-12-05"}={}){
 const monthly=Number(monthlyGrossIncome);
 if(!validAmount(monthly)||!validDate(date)||date<"2018-01-01")return{ok:false,errors:["Salaire mensuel ou date invalide."]};
 const annual=round2(monthly*12),bands=[{from:0,to:36000,rate:0},{from:36000,to:46000,rate:5},{from:46000,to:56000,rate:10},{from:56000,to:66000,rate:15},{from:66000,to:76000,rate:20},{from:76000,to:Infinity,rate:25}];
 let annualTax=0;for(const b of bands)annualTax+=Math.max(0,Math.min(annual,b.to)-b.from)*b.rate/100;
 annualTax=round2(annualTax);const monthlyTax=round2(annualTax/12);
 return{ok:true,countryCode:"GM",currency:"GMD",taxType:"PAYROLL",date,monthlyGrossIncome:round2(monthly),annualizedGrossIncome:annual,annualTax,monthlyTax,monthlyWithholding:monthlyTax,effectiveRate:annual?round2(annualTax/annual*100):0,rulesVersion:"GRA Income Tax Table 2025 — barème mensuel et bimensuel officiel",legalReference:"Gambia Revenue Authority — Income Tax Table 2025 ; Employment Income Tax (PAYE) brochure",sourceUrl:"https://www.gra.gm/download-file/2a69ec11-c633-11ef-b086-029254d29bb1",warnings:["Barème publié par la GRA : 0 % jusqu’à 36 000 GMD/an ; 5 % de 36 000 à 46 000 ; 10 % de 46 000 à 56 000 ; 15 % de 56 000 à 66 000 ; 20 % de 66 000 à 76 000 ; 25 % au-delà.","Le tableau officiel GRA 2025 confirme les tranches annuelles et présente les retenues mensuelles et bimensuelles. La FAQ GRA confirme un seuil d’assujettissement de 3 000 GMD par mois. Vérifier toute modification législative postérieure au tableau 2025 avant clôture de l’exercice 2026.","Le guide indique qu'aucune déduction n'est admise pour le calcul présenté. Les avantages en nature, exonérations légales et règles de résidence doivent être vérifiés séparément."],disclaimer:"Simulation PAYE basée sur le tableau officiel GRA 2025 ; vérifier les éventuelles modifications postérieures à ce tableau pour l’exercice 2026."};
}

export function calculateGambiaPIT({annualTaxableIncome,annualTurnover,auditedAccounts=false}={}){
 const income=Number(annualTaxableIncome),turnover=Number(annualTurnover);
 if(!validAmount(income)||!validAmount(turnover))return{ok:false,errors:["Revenu imposable annuel ou chiffre d’affaires invalide."]};
 const bands=[{from:0,to:36000,rate:0},{from:36000,to:46000,rate:5},{from:46000,to:56000,rate:10},{from:56000,to:66000,rate:15},{from:66000,to:76000,rate:20},{from:76000,to:Infinity,rate:25}];
 let scheduleTax=0;for(const b of bands)scheduleTax+=Math.max(0,Math.min(income,b.to)-b.from)*b.rate/100;
 const turnoverRate=turnover>0&&turnover<500000?3:(auditedAccounts?1:2),turnoverTax=round2(turnover*turnoverRate/100),taxDue=round2(Math.max(scheduleTax,turnoverTax));
 return{ok:true,countryCode:"GM",currency:"GMD",taxType:"PIT",annualTaxableIncome:round2(income),annualTurnover:round2(turnover),auditedAccounts,scheduledIncomeTax:round2(scheduleTax),turnoverRate,turnoverTax,taxDue,rulesVersion:"GRA Domestic Taxes FAQs — Personal Income Tax, consultées 2026",legalReference:"Gambia Revenue Authority — Domestic Taxes FAQs, Personal Income Tax ; First Schedule Income Tax Act",sourceUrl:"https://www.gra.gm/domestic-faqs",warnings:["La GRA indique que l’impôt personnel sur les bénéfices d’activité est le plus élevé entre l’impôt selon la première annexe et 1 % du chiffre d’affaires pour comptes audités ou 2 % dans les autres cas.","Si le chiffre d’affaires annuel est inférieur à 500 000 GMD, la GRA indique un impôt de 3 % du chiffre d’affaires.","Les règles de classification, exclusions, pertes, déductions, seuils de déclaration et régimes sectoriels ne sont pas calculés ; le revenu imposable doit être déterminé en amont."],disclaimer:"Calcul simplifié de l’impôt personnel sur activité économique selon le critère du plus élevé prévu par la FAQ GRA."};
}

const GUINEA_PAYROLL_BANDS=[
 {from:0,to:1000000,rate:0},{from:1000000,to:3000000,rate:5},
 {from:3000000,to:5000000,rate:8},{from:5000000,to:10000000,rate:10},
 {from:10000000,to:20000000,rate:15},{from:20000000,to:Infinity,rate:20}
];
export function calculateGuineaPayrollTax({monthlyGrossIncome,mandatorySocialContributions=0,mandatoryPensionContributions=0,date="2026-12-05"}={}){
 const gross=Number(monthlyGrossIncome),social=Number(mandatorySocialContributions),pension=Number(mandatoryPensionContributions);
 if(!validAmount(gross)||!validAmount(social)||!validAmount(pension)||social+pension>gross||!validDate(date)||date<"2021-01-01")return{ok:false,errors:["Rémunération, cotisations obligatoires ou date invalide."]};
 const taxable=round2(gross-social-pension);let tax=0;
 for(const b of GUINEA_PAYROLL_BANDS)tax+=Math.max(0,Math.min(taxable,b.to)-b.from)*b.rate/100;
 tax=round2(tax);
 return{ok:true,countryCode:"GN",currency:"GNF",taxType:"PAYROLL",date,monthlyGrossIncome:round2(gross),mandatorySocialContributions:round2(social),mandatoryPensionContributions:round2(pension),monthlyTaxableIncome:taxable,monthlyTax:tax,netAfterTax:round2(gross-social-pension-tax),effectiveRate:taxable?round2(tax/taxable*100):0,rulesVersion:"CGI loi L/2021/032/AN, art. 57 à 64 — consolidation LF 2026 requise",legalReference:"CGI Guinée, loi L/2021/032/AN du 4 juillet 2021, art. 58, 61 à 64",sourceUrl:"https://www.legisguinee.com/textes/loi-2021-032-code-general-impots",warnings:["Base imposable : rémunération brute imposable diminuée des cotisations sociales obligatoires du salarié et des retenues de retraite obligatoires (art. 58).","Barème mensuel progressif : 0 % jusqu'à 1 000 000 GNF ; 5 % de 1 à 3 millions ; 8 % de 3 à 5 millions ; 10 % de 5 à 10 millions ; 15 % de 10 à 20 millions ; 20 % au-delà (art. 63).","Les cotisations doivent être saisies selon les montants réellement obligatoires ; aucune cotisation sociale n'est calculée par ce module. Le CGI doit être rapproché des dispositions financières 2026."],disclaimer:"Simulation mensuelle ITS fondée sur les articles 57 à 64 du CGI ; les exonérations individuelles et la sécurité sociale ne sont pas liquidées."};
}
export function calculateMauritaniaITS({monthlyGrossCashIncome,benefitsInKind=0,mandatorySocialContributions=0,exemptIncome=0,date="2026-12-05"}={}){
 const cash=Number(monthlyGrossCashIncome),benefits=Number(benefitsInKind),social=Number(mandatorySocialContributions),exempt=Number(exemptIncome);
 if(!validAmount(cash)||!validAmount(benefits)||!validAmount(social)||!validAmount(exempt)||social+exempt>cash+benefits||!validDate(date)||date<"2019-01-01")return{ok:false,errors:["Rémunération, avantages, cotisations, exonérations ou date invalides."]};
 const gross=round2(cash+benefits*.4),taxable=Math.floor(Math.max(0,gross-social-exempt)/10)*10;
 const tax=round2(taxable<=9000?taxable*.15:taxable<=21000?taxable*.25-900:taxable*.40-4050);
 return{ok:true,countryCode:"MR",currency:"MRU",taxType:"PAYROLL",date,monthlyGrossCashIncome:round2(cash),benefitsInKind:round2(benefits),taxableBenefitsInKind:round2(benefits*.4),mandatorySocialContributions:round2(social),exemptIncome:round2(exempt),monthlyTaxableIncome:taxable,monthlyTax:tax,netAfterTax:round2(cash+benefits-social-tax),effectiveRate:taxable?round2(tax/taxable*100):0,rulesVersion:"CGI loi n° 2019-018, art. 109 à 115 — vérification des modifications LF 2026",legalReference:"CGI Mauritanie, loi n° 2019-018 du 29 avril 2019, art. 113 et 114",sourceUrl:"https://www.finances.gov.mr/Recueil_des_textes_relatifs_a_la_mission_du_Ministere/Textes/DIDD/Loi%202019-018%20CGI%20fr.pdf",warnings:["Les avantages en nature sont intégrés à hauteur de 40 % de leur montant total ; les cotisations obligatoires de retraite/sécurité sociale et les revenus exonérés sont déduits (art. 113).","Barème mensuel de l'article 114 : 15 % jusqu'à 9 000 MRU ; 25 % au-delà de 9 000 et jusqu'à 21 000 MRU, avec déduction de 900 MRU ; 40 % au-delà, avec déduction de 4 050 MRU.","La base est arrondie à la dizaine d'ouguiyas inférieure. Les primes, indemnités et gratifications imposables doivent être incluses dans le salaire brut. Les modifications éventuelles de la LF 2026 doivent être contrôlées avant paie."],disclaimer:"Simulation ITS mensuelle selon le CGI 2019, art. 113-114 ; les cotisations et exonérations doivent être justifiées et la LF 2026 contrôlée."};
}

const PAYROLL_SCALES={
 BJ:[{from:0,to:60000,rate:0},{from:60000,to:150000,rate:10},{from:150000,to:250000,rate:15},{from:250000,to:500000,rate:19},{from:500000,to:Infinity,rate:30}],
 BF:[{from:0,to:30000,rate:0},{from:30000,to:50000,rate:12.1},{from:50000,to:80000,rate:13.9},{from:80000,to:120000,rate:15.7},{from:120000,to:170000,rate:18.4},{from:170000,to:250000,rate:21.7},{from:250000,to:Infinity,rate:25}]
};
export function calculateRegionalPayrollTax({countryCode,monthlyTaxableIncome,date="2026-12-05"}={}){
 const code=String(countryCode||"").toUpperCase(),income=Number(monthlyTaxableIncome),bands=PAYROLL_SCALES[code];
 if(!bands||!validAmount(income)||!validDate(date)||date<"2025-01-01")return{ok:false,errors:["Pays, base mensuelle ou date invalide ; barème non disponible pour cette juridiction."]};
 let tax=0;for(const b of bands)tax+=Math.max(0,Math.min(income,b.to)-b.from)*b.rate/100;
 tax=round2(tax);
 return{ok:true,countryCode:code,currency:"XOF",taxType:"PAYROLL",date,monthlyTaxableIncome:round2(income),monthlyTax:tax,effectiveRate:income?round2(tax/income*100):0,annualizedTax:round2(tax*12),rulesVersion:code==="BJ"?"CGI Bénin 2025, art. 125 à 129":"CGI Burkina Faso, art. 105 à 113 — vérification LF 2026",legalReference:code==="BJ"?"CGI Bénin 2025, art. 125 — barème ITS mensuel":"CGI Burkina Faso, art. 112 — barème IUTS mensuel",sourceUrl:code==="BJ"?"https://api.impots.bj/media/677eb4aa60935_B%C3%A9nin-Code%20G%C3%A9n%C3%A9ral%20des%20Imp%C3%B4ts%202025.pdf":"https://dgi.bf/verification/CGI",warnings:[code==="BJ"?"Base mensuelle imposable selon les articles 122 à 124. La redevance ORTB de mars et juin, les avantages particuliers et les régimes spéciaux ne sont pas inclus.":"Barème mensuel IUTS avant réduction pour charges de famille de l'article 113. Les contributions employeur et cotisations sociales ne sont pas incluses.","La base doit être déterminée après les abattements et déductions légales ; ne pas saisir automatiquement le salaire brut."],disclaimer:"Simulation de l'impôt salarial mensuel sur la base imposable saisie ; les réductions personnelles et obligations annexes sont exclues."};
}

const MALI_ITS_BANDS=[{from:0,to:330000,rate:0},{from:330000,to:578400,rate:5},{from:578400,to:1176400,rate:12},{from:1176400,to:1789733,rate:18},{from:1789733,to:2384195,rate:26},{from:2384195,to:3494130,rate:31},{from:3494130,to:Infinity,rate:37}];
export function calculateMaliITS({annualTaxableIncome,married=false,dependentChildren=0,disabledAdultChildren=0}={}){
 const income=Number(annualTaxableIncome),children=Number(dependentChildren),disabled=Number(disabledAdultChildren);
 if(!validAmount(income)||!Number.isInteger(children)||children<0||children>10||!Number.isInteger(disabled)||disabled<0||disabled>10)return{ok:false,errors:["Revenu annuel imposable ou situation familiale invalide."]};
 let gross=0;for(const b of MALI_ITS_BANDS)gross+=Math.max(0,Math.min(income,b.to)-b.from)*b.rate/100;
 const familyReductionRate=Math.min(100,(married?10:0)+children*2.5+disabled*10),afterFamily=round2(gross*(1-familyReductionRate/100)),rateReduction=round2(income*.02),annualTax=Math.max(0,round2(afterFamily-rateReduction)),monthlyTax=round2(annualTax/12);
 return{ok:true,countryCode:"ML",currency:"XOF",taxType:"ITS",annualTaxableIncome:round2(income),grossAnnualTax:round2(gross),familyReductionRate,afterFamilyReduction:afterFamily,twoPointRateRelief:rateReduction,annualTax,monthlyWithholding:monthlyTax,effectiveRate:income?round2(annualTax/income*100):0,rulesVersion:"CGI Mali, art. 9 à 12-B — barème en vigueur publié par la DGI ; revue annuelle nécessaire",legalReference:"CGI Mali, art. 7, 9, 10, 11 et 12-A à 12-B",sourceUrl:"https://www.dgi.gouv.ml/CGI/",warnings:["Le revenu annuel imposable doit être calculé après les déductions de l'article 7, notamment les cotisations retraite dans la limite légale et les remboursements de frais justifiés.","Réduction familiale : 10 % pour conjoint marié sans enfant, 2,5 % par enfant à charge jusqu'au dixième et 10 % pour enfant majeur infirme, selon l'article 11.","L'article 12-A et 12-B prévoit un allègement de deux points du taux réel ; ce calcul applique la réduction au montant annuel après réduction familiale.","Le CGI consulté présente une grille issue de la loi n°2016-10 ; vérifier les éventuelles modifications postérieures avant toute paie."],disclaimer:"Calcul ITS annuel et retenue mensuelle indicative ; le calculateur n'intègre pas les cas particuliers de résidence, exonérations et avantages en nature complexes."};
}

const CHAD_PIT_BANDS=[{from:0,to:800000,rate:0},{from:800000,to:6000000,rate:10.5},{from:6000000,to:7500000,rate:15},{from:7500000,to:9000000,rate:20},{from:9000000,to:12000000,rate:25},{from:12000000,to:Infinity,rate:30}];
export function calculateChadPIT({annualTaxableIncome}={}){
 const income=Number(annualTaxableIncome);
 if(!validAmount(income))return{ok:false,errors:["Revenu annuel net imposable invalide."]};
 let tax=0;for(const b of CHAD_PIT_BANDS)tax+=Math.max(0,Math.min(income,b.to)-b.from)*b.rate/100;
 tax=round2(tax);
 return{ok:true,countryCode:"TD",currency:"XAF",taxType:"IRPP",annualTaxableIncome:round2(income),annualTax:tax,monthlyWithholding:round2(tax/12),effectiveRate:income?round2(tax/income*100):0,rulesVersion:"CGI Tchad 2026, art. 1 et 122",legalReference:"CGI Tchad 2026, art. 1 (barème annuel des revenus du travail) et art. 122 (retenue mensuelle égale au douzième de l’impôt annuel)",sourceUrl:"https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf",warnings:["Le barème s’applique au revenu annuel net imposable des revenus du travail ; la retenue mensuelle indicative correspond au douzième de l’impôt annuel.","Les exonérations, revenus du capital, déductions catégorielles, conventions fiscales et retenues distinctes ne sont pas calculés ici."],disclaimer:"Simulation IRPP annuelle sur le revenu net imposable saisi."};
}
const CHAD_WHT=[["TD_GOV_PROCUREMENT_4","Marchés et bons de commande du Trésor — acompte IRPP",4],["TD_FEES_18","Commissions, courtages et honoraires",18],["TD_RENT_INDIVIDUAL_10","Loyers — débiteur personne physique",10],["TD_RENT_CORPORATE_15","Loyers — débiteur personne morale",15],["TD_EQUIPMENT_RENT_15","Location de matériels — précompte",15],["TD_CAPITAL_INCOME_15","Revenus de capitaux mobiliers visés par l’article 118",15]];
export function getChadWithholdingOptions(){return CHAD_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateChadWithholding({ruleCode,baseAmount,date}={}){
 const row=CHAD_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2026-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const amount=round2(base*row[2]/100);
 return{ok:true,countryCode:"TD",currency:"XAF",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"CGI Tchad 2026 / LF 2026",legalReference:"CGI Tchad 2026, art. 118 à 123",sourceUrl:"https://dgi.td/wp-content/uploads/2026/04/CGI-TCHAD-2026-FINAL.pdf",warnings:["Le taux dépend de la nature exacte du paiement et du statut du débiteur/bénéficiaire ; vérifier les conditions des articles 118 à 123 et les règles de crédit ou d'imputation.","Le précompte de 4 % sur marchés publics est un acompte IRPP et non une retenue libératoire générale."],disclaimer:"Simulation de retenue pour les catégories expressément listées ; vérifier les conditions légales avant paiement."};
}

const TOGO_PIT_BANDS=[{from:0,to:900000,rate:0},{from:900000,to:3000000,rate:3},{from:3000000,to:6000000,rate:10},{from:6000000,to:9000000,rate:15},{from:9000000,to:12000000,rate:20},{from:12000000,to:15000000,rate:25},{from:15000000,to:20000000,rate:30},{from:20000000,to:Infinity,rate:35}];
export function calculateTogoPIT({annualNetEmploymentIncome,dependents=0}={}){
 const income=Number(annualNetEmploymentIncome),count=Number(dependents);
 if(!validAmount(income)||!Number.isInteger(count)||count<0||count>6)return{ok:false,errors:["Revenu annuel net d’emploi ou nombre de personnes à charge invalide (0 à 6)."]};
 const familyDeduction=count*10000*12,taxable=Math.floor(Math.max(0,income-familyDeduction)/1000)*1000;
 let tax=0;for(const b of TOGO_PIT_BANDS)tax+=Math.max(0,Math.min(taxable,b.to)-b.from)*b.rate/100;
 tax=Math.floor(tax/10)*10;
 return{ok:true,countryCode:"TG",currency:"XOF",taxType:"IRPP",annualNetEmploymentIncome:round2(income),dependents:count,familyDeduction,taxableIncome:taxable,annualTax:round2(tax),monthlyWithholding:round2(tax/12),effectiveRate:income?round2(tax/income*100):0,rulesVersion:"CGI Togo 2025, art. 72 à 74 ; LF 2026 à rapprocher",legalReference:"CGI Togo 2025, art. 72 et 73 (10 000 FCFA par mois et personne à charge, plafond 6) ; art. 74 (barème progressif annuel)",sourceUrl:"https://www.otr.tg/index.php/fr/documentation/sur-les-impots/code-general-des-impots/600-code-general-des-impots-livre-des-procedures-fiscales-mis-a-jour-2025/file.html",warnings:["Le revenu saisi doit être le revenu net d’emploi déterminé selon les articles 19 à 28 avant la réduction familiale de l’article 73.","La réduction familiale est de 10 000 FCFA par personne à charge et par mois, dans la limite de six personnes ; l’impôt est annuel et le montant mensuel indiqué correspond à un douzième.","Le barème publié par l’OTR est rattaché à la loi de finances 2023 ; vérifier l’absence de modification par les textes 2024-2026 avant la paie définitive."],disclaimer:"Simulation IRPP sur revenus d’emploi, hors autres catégories de revenus et autres crédits ou régimes particuliers."};
}
const TOGO_WHT=[["TG_DIVIDEND_CORP","Dividendes — bénéficiaire personne morale",13],["TG_DIVIDEND_LISTED_CORP","Dividendes cotés UEMOA — personne morale",7],["TG_DIVIDEND_INDIV","Dividendes — bénéficiaire personne physique",13],["TG_DIVIDEND_LISTED_INDIV","Dividendes cotés UEMOA — personne physique",3],["TG_FIXED_CORP","Revenus fixes / obligations — personne morale",6],["TG_PUBLIC_BOND_5_10","Obligations publiques — durée de 5 à 10 ans",3],["TG_PUBLIC_BOND_10PLUS","Obligations publiques — durée supérieure à 10 ans",0],["TG_FIXED_INDIV","Revenus fixes — personne physique",13]];
export function getTogoWithholdingOptions(){return TOGO_WHT.map(([code,label,rate])=>({code,label,rate}));}
export function calculateTogoWithholding({ruleCode,baseAmount,date}={}){
 const row=TOGO_WHT.find(x=>x[0]===ruleCode),base=Number(baseAmount);
 if(!row||!validAmount(base)||!validDate(date)||date<"2025-01-01")return{ok:false,errors:["Catégorie, base ou date invalide."]};
 const amount=round2(base*row[2]/100);
 return{ok:true,countryCode:"TG",currency:"XOF",taxType:"WITHHOLDING",ruleCode,label:row[1],baseAmount:round2(base),rate:row[2],taxAmount:amount,netPayment:round2(base-amount),date,rulesVersion:"CGI Togo 2025, art. 79 et 80",legalReference:"CGI Togo 2025, art. 79 (revenus de placements variables) et art. 80 (revenus de placements fixes)",sourceUrl:"https://www.otr.tg/index.php/fr/documentation/sur-les-impots/code-general-des-impots/600-code-general-des-impots-livre-des-procedures-fiscales-mis-a-jour-2025/file.html",warnings:["Les taux dépendent du statut du bénéficiaire, de la cotation UEMOA et de la durée des obligations publiques.","Les retenues sur prestations, loyers et paiements à des non-résidents ne sont pas couvertes par ce formulaire."],disclaimer:"Simulation limitée aux revenus de capitaux mobiliers visés aux articles 79 et 80."};
}
