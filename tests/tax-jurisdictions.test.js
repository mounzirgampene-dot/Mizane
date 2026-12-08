// The central-Africa coverage suite is imported from tests/run.mjs.
import "./african-tax-calculators.test.js";
import "./regional-african-tax-calculators.test.js";
import "./foreign-tax-calculators.test.js";
import { strict as assert } from "node:assert";
import { getTaxCountryProfile, getActiveTaxRules, calculateTaxLine, buildVatReport, validateTaxRule } from "../js/tax-core.js";
import { getCountry } from "../js/countries.js";
const expected={FR:{currency:"EUR",rates:[20,10,5.5,2.1]},BE:{currency:"EUR",rates:[21,12,6]},SN:{currency:"XOF",rates:[18]},CI:{currency:"XOF",rates:[18,9]},BJ:{currency:"XOF",rates:[18]},BF:{currency:"XOF",rates:[18,10]},ML:{currency:"XOF",rates:[18,5,0]},GH:{currency:"GHS",rates:[15]},NG:{currency:"NGN",rates:[7.5]},TG:{currency:"XOF",rates:[18]},SL:{currency:"SLE",rates:[15]},GM:{currency:"GMD",rates:[15]},CV:{currency:"CVE",rates:[15,0]},GW:{currency:"XOF",rates:[19,10,0]},LR:{currency:"LRD",rates:[]},GN:{currency:"GNF",rates:[18,0]},CM:{currency:"XAF",rates:[19.25,0]},GA:{currency:"XAF",rates:[18,10,5,3,0]},TD:{currency:"XAF",rates:[19.25,9.9,0]},CD:{currency:"CDF",rates:[16,5,1,8,0]},GQ:{currency:"XAF",rates:[15,5,0]},MR:{currency:"MRU",rates:[16,0]},NE:{currency:"XOF",rates:[19]}};
for(const [code,spec] of Object.entries(expected)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.status,["NE","TG","GN","GW","LR","ML","CV","GM","SL","MR","NG"].includes(code)?"review_required":"active",code);
 assert.equal(p.currency,spec.currency,code);
 assert.deepEqual(p.rules.filter(x=>x.taxType==="VAT").map(x=>x.rate),spec.rates,code);
 const expectedModules={FR:["VAT","IS","IR","WITHHOLDING"],BE:["VAT","IS","IR","WITHHOLDING"],SN:["VAT","IS","IR","WITHHOLDING"],CI:["VAT","IS","IR","WITHHOLDING"],BJ:["VAT","IS","IR","WITHHOLDING"],BF:["VAT","IS","IR","WITHHOLDING"],ML:["VAT","IS","IR","WITHHOLDING"],GH:["VAT","IS","IR","WITHHOLDING","OTHER"],NG:["VAT","IS","IR","WITHHOLDING"],TG:["VAT","IS","IR","WITHHOLDING"],SL:["VAT","IS","IR","WITHHOLDING"],GM:["VAT","IS","WITHHOLDING","IR"],CV:["VAT","IS","IR","WITHHOLDING"],GW:["VAT","IS","IR","WITHHOLDING"],LR:["GST","WITHHOLDING","IS","IR"],GN:["VAT","IS","WITHHOLDING","PAYROLL"],CM:["VAT"],GA:["VAT"],TD:["VAT","IS","IR","WITHHOLDING"],CD:["VAT"],GQ:["VAT"],MR:["VAT","IS","IR","PAYROLL","WITHHOLDING"],NE:["VAT","IS","WITHHOLDING"]};
 assert.deepEqual(p.calculationModules,expectedModules[code],code+" : modules réellement exposés par l’interface");
 assert.ok(p.legalSources.length>=2,code+" : sources officielles");
 assert.ok(p.rules.every(x=>x.legalReference&&x.validFrom),code+" : références et dates");
 assert.equal(p.rules.some(x=>x.taxType==="PAYROLL"),false,code+" : la paie reste un module distinct du moteur de règles fiscales");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : règles IS détaillées non activées dans le moteur de lignes");
}

const newEastAfricanProfiles={
 BW:{currency:"BWP",name:"Botswana",vat:"14 % standard selon le Value Added Tax Act, 2026 ; 0 % opérations légalement zéro",is:"22 % sociétés résidentes ; 30 % non-résidentes ; 15 % manufacturing/IFSC sous conditions"},
 MZ:{currency:"MZN",name:"Mozambique",vat:"16 % standard ; 5 % réduit pour secteurs/supplies désignés ; 0 % opérations éligibles",is:"32 % sur le bénéfice imposable des entités résidentes et des établissements stables"},
 MW:{currency:"MWK",name:"Malawi",vat:"17,5 % standard ; 0 % pour opérations éligibles",is:"30 % jusqu'à 5 milliards MWK ; 40 % au-delà"},
 NA:{currency:"NAD",name:"Namibie",vat:"15 % standard ; 0 % pour opérations légalement éligibles",is:"30 % non-mining ; 37,5 % autres mines ; 55 % mines de diamants"},
 ZM:{currency:"ZMW",name:"Zambie",vat:"16 % standard ; 0 % pour opérations éligibles",is:"30 % taux général ; 10 % agriculture pour les activités éligibles"},
 TZ:{currency:"TZS",name:"Tanzanie (continentale)",selectorName:"Tanzanie",vat:"18 % standard ; 0 % exportations ; 16 % conditionnel sous désignation de la Commissioner General",is:"30 % sociétés résidentes et établissements stables ; régimes préférentiels distincts"},
 KE:{currency:"KES",name:"Kenya",vat:"16 % standard ; 8 % carburants énumérés ; 0 % fournitures zéro-taux",is:"30 % sociétés résidentes ; 37,5 % sociétés non-résidentes"},
 RW:{currency:"RWF",name:"Rwanda",vat:"18 % standard ; 0 % pour opérations légalement éligibles",is:"28 %"},
 UG:{currency:"UGX",name:"Uganda",vat:"18 % standard ; 0 % pour fournitures éligibles",is:"30 % du revenu imposable"}
};
for(const [code,spec] of Object.entries(newEastAfricanProfiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,["KE","RW","UG","BW"].includes(code)?"review_required":"research_required",code);
 assert.deepEqual(p.calculationModules,["KE","RW","UG","BW"].includes(code)?["VAT"]:[],code);
 assert.deepEqual(p.rules.map(rule=>rule.rate),code==="KE"?[16,8,0]:code==="RW"||code==="UG"?[18,0]:code==="BW"?[14]:[],code);
 assert.ok(p.legalSources.length>=3,code+" : sources institutionnelles");
 assert.equal(p.taxFacts.find(x=>x.taxType==="VAT").value,spec.vat,code);
 assert.equal(p.taxFacts.find(x=>x.taxType==="IS").value,spec.is,code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-11-25").map(rule=>rule.rate),code==="KE"?[16,8,0]:code==="RW"||code==="UG"?[18,0]:code==="BW"?[14]:[],code+" : règles TVA actives");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : aucune règle IS activée");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,["KE","RW","UG","BW"].includes(code),code+" : calcul TVA limité");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.selectorName||spec.name,code+" : pays disponible dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 assert.deepEqual(selector.vatRates,code==="BW"?[14]:[],code+" : taux du sélecteur limités aux règles disponibles");
}


// Phase 4 — premiers calculateurs TVA limités (Kenya, Rwanda, Ouganda).
for(const [code,rate] of [["KE",16],["RW",18],["UG",18]]){
 const standard=calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:1000,date:"2026-12-08"});
 assert.equal(standard.ok,true,code);assert.equal(standard.taxAmount,rate*10,code);assert.equal(standard.reviewRequired,true,code);
 const zeroBlocked=calculateTaxLine({countryCode:code,taxCode:code+"_VAT_ZERO",baseAmount:1000,date:"2026-12-08"});
 assert.equal(zeroBlocked.ok,false,code+" : zéro-taux exige une confirmation");
 const zeroAllowed=calculateTaxLine({countryCode:code,taxCode:code+"_VAT_ZERO",baseAmount:1000,date:"2026-12-08",eligibilityConfirmed:true});
 assert.equal(zeroAllowed.ok,true,code);assert.equal(zeroAllowed.taxAmount,0,code);assert.equal(zeroAllowed.reviewRequired,true,code);
}
const keFuelBlocked=calculateTaxLine({countryCode:"KE",taxCode:"KE_VAT_PETROLEUM_8",baseAmount:1000,date:"2026-12-08"});
assert.equal(keFuelBlocked.ok,false);
const keFuel=calculateTaxLine({countryCode:"KE",taxCode:"KE_VAT_PETROLEUM_8",baseAmount:1000,date:"2026-12-08",eligibilityConfirmed:true});
assert.equal(keFuel.ok,true);assert.equal(keFuel.taxAmount,80);assert.equal(keFuel.reviewRequired,true);
assert.equal(calculateTaxLine({countryCode:"KE",taxCode:"KE_VAT_PETROLEUM_8",baseAmount:1000,date:"2026-04-13",eligibilityConfirmed:true}).ok,false);
assert.equal(getTaxCountryProfile("TZ").status,"research_required");
assert.deepEqual(getTaxCountryProfile("TZ").calculationModules,[]);
assert.deepEqual(getActiveTaxRules("TZ","VAT","2026-12-08"),[]);
const newSouthernAfricanProfiles={
 ZW:{currency:"ZWG",name:"Zimbabwe",vat:"15,5 % depuis le 1er janvier 2026",is:"25 % ; AIDS Levy additionnelle de 3 % sur l'impôt calculé"},
 LS:{currency:"LSL",name:"Lesotho",vat:"15 % taux général et télécommunications ; 10 % électricité ; 0 % exportations et produits de base",is:"25 % autres sociétés ; 10 % activités manufacturières éligibles et agriculture commerciale"},
 SZ:{currency:"SZL",name:"Eswatini",vat:"15 % ; exportations directes éligibles à 0 %",is:"25 % des bénéfices imposables des sociétés"}
};
for(const [code,spec] of Object.entries(newSouthernAfricanProfiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,"research_required",code);
 assert.deepEqual(p.calculationModules,[],code);
 assert.deepEqual(p.rules,[],code);
 assert.ok(p.legalSources.length>=3,code+" : sources institutionnelles");
 assert.equal(p.taxFacts.find(x=>x.taxType==="VAT").value,spec.vat,code);
 assert.equal(p.taxFacts.find(x=>x.taxType==="IS").value,spec.is,code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-11-25"),[],code+" : aucune règle TVA activée");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : aucune règle IS activée");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,false,code+" : calcul TVA bloqué");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays disponible dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 assert.deepEqual(selector.vatRates,[],code+" : pas de taux par défaut non activés");
}
assert.match(getTaxCountryProfile("ZW").taxFacts.find(x=>x.taxType==="PAYROLL").value,/40 %/);
assert.match(getTaxCountryProfile("LS").taxFacts.find(x=>x.taxType==="PAYROLL").value,/1 020/);
assert.match(getTaxCountryProfile("SZ").taxFacts.find(x=>x.taxType==="IS").detail,/27,5 %.*publication ancienne/);

assert.match(getTaxCountryProfile("UG").taxFacts.find(x=>x.label.includes("seuil d'immatriculation")).value,/300 000 000 UGX/);
assert.match(getTaxCountryProfile("UG").taxFacts.find(x=>x.label.includes("PAYE")).value,/335 000 UGX/);
assert.match(getTaxCountryProfile("RW").taxFacts.find(x=>x.label.includes("seuil d'immatriculation")).value,/20 000 000 RWF/);
assert.match(getTaxCountryProfile("KE").taxFacts.find(x=>x.label.includes("seuil d'immatriculation")).value,/5 000 000 KES/);
assert.match(getTaxCountryProfile("NA").taxFacts.find(x=>x.label.includes("seuil d'immatriculation")).value,/500 000 NAD/);
assert.match(getTaxCountryProfile("BW").taxFacts.find(x=>x.taxType==="VAT").legalReference,/Act No\. 15 of 2026.*§7\(2\)/);
assert.match(getTaxCountryProfile("BW").taxFacts.find(x=>x.taxType==="VAT").detail,/S\.I\. No\. 95 of 2026/);
assert.match(getTaxCountryProfile("BW").taxFacts.find(x=>x.taxType==="VAT").detail,/publication ancienne non alignée/);
assert.match(getTaxCountryProfile("BW").taxFacts.find(x=>x.taxType==="VAT").value,/14 %/);
assert.equal(getTaxCountryProfile("BW").status,"review_required");
assert.deepEqual(getTaxCountryProfile("BW").calculationModules,["VAT"]);
assert.equal(calculateTaxLine({countryCode:"BW",taxCode:"BW_VAT_STANDARD",baseAmount:1000,date:"2026-06-30"}).ok,false);
const bwVat=calculateTaxLine({countryCode:"BW",taxCode:"BW_VAT_STANDARD",baseAmount:1000,date:"2026-07-01"});
assert.equal(bwVat.ok,true);assert.equal(bwVat.rate,14);assert.equal(bwVat.taxAmount,140);assert.equal(bwVat.reviewRequired,true);
assert.equal(calculateTaxLine({countryCode:"BW",taxCode:"BW_VAT_ZERO",baseAmount:1000,date:"2026-07-01"}).ok,false);
assert.deepEqual(getActiveTaxRules("BW","VAT","2026-06-30"),[]);
assert.deepEqual(getActiveTaxRules("BW","VAT","2026-07-01").map(rule=>rule.rate),[14]);
assert.match(getTaxCountryProfile("BW").taxFacts.find(x=>x.label.includes("seuils d'immatriculation")).value,/P1 000 000.*P500 000/);
assert.match(getTaxCountryProfile("BW").taxFacts.find(x=>x.label.includes("seuils d'immatriculation")).legalReference,/Schedule 5, paragraphs 2–4/);
assert.match(getTaxCountryProfile("MZ").taxFacts.find(x=>x.label.includes("seuil du régime normal")).value,/2 500 000 MZN/);
assert.match(getTaxCountryProfile("MW").taxFacts.find(x=>x.taxType==="IS").value,/40 % au-delà/);
assert.match(getTaxCountryProfile("MW").taxFacts.find(x=>x.label.includes("Minimum Alternative Tax")).value,/0,5 %/);

assert.match(getTaxCountryProfile("NA").taxFacts.find(x=>x.taxType==="IS").detail,/28 %/);
assert.match(getTaxCountryProfile("ZM").taxFacts.find(x=>x.label.includes("Turnover Tax")).value,/5 000 000 ZMW/);
assert.match(getTaxCountryProfile("ZM").taxFacts.find(x=>x.taxType==="IR").value,/37 %/);
assert.match(getTaxCountryProfile("TZ").taxFacts.find(x=>x.taxType==="VAT").detail,/Zanzibar/);
assert.match(getTaxCountryProfile("TZ").taxFacts.find(x=>x.label.includes("Withholding VAT")).value,/3 % sur les biens ; 6 % sur les services/);

assert.equal(getActiveTaxRules("CI","VAT","2026-01-16").some(x=>x.rate===9),false);
assert.equal(getActiveTaxRules("CI","VAT","2026-01-17").some(x=>x.rate===9),true);
assert.equal(calculateTaxLine({countryCode:"FR",taxCode:"FR_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).taxAmount,20);
assert.equal(calculateTaxLine({countryCode:"BE",taxCode:"BE_VAT_6",baseAmount:100,date:"2026-11-25",eligibilityConfirmed:true}).taxAmount,6);
assert.equal(calculateTaxLine({countryCode:"CI",taxCode:"CI_VAT_9",baseAmount:100,date:"2026-01-17",eligibilityConfirmed:true}).taxAmount,9);
assert.equal(calculateTaxLine({countryCode:"CI",taxCode:"CI_VAT_9",baseAmount:100,date:"2026-01-16",eligibilityConfirmed:true}).ok,false);
assert.equal(calculateTaxLine({countryCode:"CI",taxCode:"CI_VAT_9",baseAmount:100,date:"2026-01-17"}).ok,false);
const report=buildVatReport({countryCode:"SN",startDate:"2026-01-01",endDate:"2026-12-31",salesDocuments:[{id:1,type:"invoice",status:"issued",date:"2026-03-01",currency:"XOF",lines:[{amount:100000,taxRate:18}]}]});
assert.equal(report.ok,true);
assert.equal(report.byCurrency.XOF.outputVat,18000);
assert.ok(getTaxCountryProfile("CI").taxFacts.length>=2);
assert.equal(getTaxCountryProfile("BJ").status,"active");
assert.equal(getTaxCountryProfile("BF").status,"active");
assert.equal(getTaxCountryProfile("ML").status,"review_required");
assert.equal(getTaxCountryProfile("ML").calculationModules.includes("VAT"),true);
assert.equal(getTaxCountryProfile("ZZ").status,"not_configured");
assert.deepEqual(getActiveTaxRules("GH","OTHER","2025-12-31"),[]);
assert.deepEqual(getActiveTaxRules("GH","OTHER","2026-01-01").map(x=>x.rate),[2.5,2.5]);
const ghVat=calculateTaxLine({countryCode:"GH",taxCode:"GH_VAT_15",baseAmount:100,date:"2026-01-01"});
const ghNhil=calculateTaxLine({countryCode:"GH",taxType:"OTHER",taxCode:"GH_NHIL_2_5",baseAmount:100,date:"2026-01-01"});
const ghGetfund=calculateTaxLine({countryCode:"GH",taxType:"OTHER",taxCode:"GH_GETFUND_2_5",baseAmount:100,date:"2026-01-01"});
assert.equal(ghVat.taxAmount,15);
assert.equal(ghNhil.taxAmount,2.5);
assert.equal(ghGetfund.taxAmount,2.5);
assert.equal(ghVat.totalAmount+ghNhil.taxAmount+ghGetfund.taxAmount,120);
const payrollRuleProbe=validateTaxRule({code:"SN_PAYROLL_PROBE",countryCode:"SN",taxType:"PAYROLL",rate:3,label:"Probe paie",validFrom:"2026-01-01"});
assert.equal(payrollRuleProbe.ok,false);
assert.match(payrollRuleProbe.errors.join(" "),/Type d'impôt invalide/);
for(const code of ["CF"]){const p=getTaxCountryProfile(code);assert.ok(["review_required","research_required"].includes(p.status),code+" : pays non activé sans validation juridique");assert.deepEqual(p.calculationModules,[],code+" : aucun calculateur activé");assert.deepEqual(p.rules,[],code+" : aucune règle exploitable sans consolidation");assert.ok(p.legalSources.length>=2,code+" : références documentaires");}
assert.equal(getTaxCountryProfile("CG").status,"review_required");
assert.deepEqual(getTaxCountryProfile("CG").calculationModules,["IS"]);
assert.equal(getTaxCountryProfile("CG").taxFacts.find(x=>x.taxType==="IS").value,"28 %");
assert.equal(getTaxCountryProfile("NE").taxFacts.find(x=>x.taxType==="VAT").value,"19 %");
assert.equal(getTaxCountryProfile("NE").taxFacts.find(x=>x.taxType==="IS").value,"30 %");
assert.equal(getTaxCountryProfile("NE").status,"review_required");
assert.equal(getTaxCountryProfile("NE").calculationModules.includes("IS"),true);
assert.equal(getTaxCountryProfile("GN").taxFacts.find(x=>x.taxType==="IS").value,"25 % / 30 % / 35 %");
assert.deepEqual(getActiveTaxRules("GN","VAT","2026-12-05").map(x=>x.rate),[18,0]);
assert.deepEqual(getActiveTaxRules("ML","VAT","2026-12-05").map(x=>x.rate),[18,5,0]);
assert.equal(getTaxCountryProfile("GN").taxFacts.find(x=>x.taxType==="VAT").value,"18 %");
assert.equal(getTaxCountryProfile("GN").taxFacts.find(x=>x.label==="Remboursement du crédit de TVA — contrats Finex").legalReference.includes("art. 11"),true);
assert.match(getTaxCountryProfile("GN").taxFacts.find(x=>x.label.includes("Taxe d’apprentissage")).value,/10 000 GNF/);
assert.match(getTaxCountryProfile("GN").taxFacts.find(x=>x.label.includes("Contribution foncière unique")).value,/15 % propriétés louées/);
assert.equal(getActiveTaxRules("GN","VAT","2026-11-25").length,2);
assert.equal(getActiveTaxRules("GN","IS","2026-11-25").length,0);
assert.equal(getActiveTaxRules("GW","VAT","2026-11-25").length,3);
assert.equal(getActiveTaxRules("NE","VAT","2026-11-25").length,1);
assert.equal(calculateTaxLine({countryCode:"GN",taxCode:"GN_VAT_18",baseAmount:100,date:"2026-11-25"}).reviewRequired,true);
assert.equal(calculateTaxLine({countryCode:"GW",taxCode:"GW_VAT_19",baseAmount:100,date:"2026-11-25"}).ok,true);
assert.equal(calculateTaxLine({countryCode:"NE",taxCode:"NE_VAT_19",baseAmount:100,date:"2026-11-25"}).reviewRequired,true);
assert.equal(getTaxCountryProfile("GN").taxFacts.find(x=>x.taxType==="VAT"&&x.value==="0 %").legalReference.includes("art. 373"),true);
assert.equal(getTaxCountryProfile("GW").taxFacts.find(x=>x.taxType==="VAT").value,"19 % normal ; 10 % pour les opérations de l’annexe I ; 0 % exportations");
assert.match(getTaxCountryProfile("GW").taxFacts.find(x=>x.taxType==="VAT").detail,/transmissions de biens et prestations de services/);
assert.equal(getTaxCountryProfile("LR").taxFacts.find(x=>x.taxType==="IS").value,"25 % ; minimum 2 % du revenu brut");
const liberia=getTaxCountryProfile("LR");
assert.equal(liberia.currency,"LRD");
assert.equal(liberia.status,"review_required");
assert.deepEqual(liberia.calculationModules,["GST","WITHHOLDING","IS","IR"]);
assert.match(liberia.taxFacts.find(x=>x.taxType==="WITHHOLDING").value,/6 % à 20 %/);
assert.equal(liberia.rules.length,3);
assert.equal(liberia.taxFacts.find(x=>x.label==="GST — fournitures de biens taxables").value,"13 % ; exportations : 0 %");
assert.equal(liberia.taxFacts.find(x=>x.label==="GST — prestations de services taxables").value,"13 %");
assert.match(liberia.taxFacts.find(x=>x.label.includes("Télécommunications")).value,/5 %/);
assert.match(liberia.taxFacts.find(x=>x.label.includes("Télécommunications")).value,/15 %/);
assert.match(liberia.taxFacts.find(x=>x.label.includes("réforme annoncée")).value,/1er janvier 2027/);
assert.equal(getActiveTaxRules("LR","VAT","2026-11-25").length,0);
assert.equal(getActiveTaxRules("LR","GST","2026-11-25").length,3);
assert.match(getTaxCountryProfile("LR").taxFacts.find(x=>x.taxType==="WITHHOLDING").value,/6 % à 20 %/);
assert.equal(calculateTaxLine({countryCode:"LR",taxType:"GST",taxCode:"LR_GST_GOODS_13",baseAmount:100,date:"2026-11-25"}).taxAmount,13);
assert.equal(getTaxCountryProfile("MR").taxFacts.length,10);
assert.equal(getTaxCountryProfile("CV").taxFacts.find(x=>x.label.includes("IRPC")).value,"20 % depuis le 1er janvier 2026");
assert.match(getTaxCountryProfile("CV").taxFacts.find(x=>x.label.includes("IRPC")).legalReference,/Lei n.º 69\/X\/2025, art. 29/);
assert.equal(getTaxCountryProfile("GM").taxFacts.length,4);
assert.equal(calculateTaxLine({countryCode:"NE",taxCode:"NE_VAT_19",baseAmount:100,date:"2026-01-01"}).reviewRequired,true);
assert.equal(calculateTaxLine({countryCode:"GW",taxCode:"GW_VAT_19",baseAmount:100,date:"2026-01-01"}).reviewRequired,true);
assert.equal(getTaxCountryProfile("GH").taxFacts.find(x=>x.label.includes("NHIL"))?.value,"2,5 % de la base taxable");
assert.equal(getTaxCountryProfile("GH").taxFacts.find(x=>x.label.includes("GETFund"))?.value,"2,5 % de la base taxable");
assert.equal(getTaxCountryProfile("GH").calculationModules.includes("OTHER"),true);
assert.equal(getTaxCountryProfile("NG").taxFacts.find(x=>x.taxType==="IS").value,"0 % petite société éligible ; 30 % autres sociétés");
assert.equal(getTaxCountryProfile("SL").taxFacts.find(x=>x.taxType==="IS").value,"30 %");
assert.equal(calculateTaxLine({countryCode:"NG",taxCode:"NG_VAT_7_5",baseAmount:100,date:"2026-01-01"}).taxAmount,7.5);
assert.equal(calculateTaxLine({countryCode:"GH",taxCode:"GH_VAT_15",baseAmount:100,date:"2026-01-01"}).taxAmount,15);
assert.equal(calculateTaxLine({countryCode:"TG",taxCode:"TG_VAT_18",baseAmount:100,date:"2026-01-01"}).taxAmount,18);
assert.equal(calculateTaxLine({countryCode:"SL",taxCode:"SL_GST_15",baseAmount:100,date:"2026-01-01"}).taxAmount,15);
assert.equal(calculateTaxLine({countryCode:"GM",taxCode:"GM_VAT_15",baseAmount:100,date:"2026-01-01"}).taxAmount,15);
assert.equal(getTaxCountryProfile("CV").calculationModules.includes("VAT"),true);
assert.equal(calculateTaxLine({countryCode:"CM",taxCode:"CM_VAT_STANDARD_INVOICED",baseAmount:1000,date:"2026-01-01"}).taxAmount,192.5);
assert.equal(calculateTaxLine({countryCode:"GA",taxCode:"GA_VAT_18",baseAmount:1000,date:"2026-01-01"}).taxAmount,180);
assert.equal(calculateTaxLine({countryCode:"GA",taxCode:"GA_VAT_5_CEMENT",baseAmount:1000,date:"2026-01-01"}).ok,false);
assert.equal(calculateTaxLine({countryCode:"GA",taxCode:"GA_VAT_5_CEMENT",baseAmount:1000,date:"2026-01-01",eligibilityConfirmed:true}).taxAmount,50);
assert.equal(calculateTaxLine({countryCode:"TD",taxCode:"TD_VAT_STANDARD_INVOICED",baseAmount:1000,date:"2026-01-01"}).taxAmount,192.5);
assert.equal(calculateTaxLine({countryCode:"TD",taxCode:"TD_VAT_REDUCED_INVOICED",baseAmount:1000,date:"2026-01-01"}).ok,false);
assert.equal(calculateTaxLine({countryCode:"TD",taxCode:"TD_VAT_REDUCED_INVOICED",baseAmount:1000,date:"2026-01-01",eligibilityConfirmed:true}).taxAmount,99);
assert.equal(getTaxCountryProfile("CM").calculationModules.includes("IS"),false);
assert.equal(getTaxCountryProfile("GA").calculationModules.includes("IS"),false);
assert.equal(getTaxCountryProfile("TD").calculationModules.includes("IS"),true);
assert.equal(getTaxCountryProfile("CG").status,"review_required");
assert.equal(getTaxCountryProfile("GA").taxFacts.find(x=>x.label.includes("Minimum forfaitaire")).value,"IMF : 1 % du CA fiscal HT ; MP : 1 000 000 FCFA");
assert.equal(calculateTaxLine({countryCode:"CD",taxCode:"CD_VAT_16",baseAmount:1000,date:"2026-01-01"}).taxAmount,160);
assert.equal(calculateTaxLine({countryCode:"CD",taxCode:"CD_VAT_5",baseAmount:1000,date:"2026-01-01"}).ok,false);
assert.equal(calculateTaxLine({countryCode:"CD",taxCode:"CD_VAT_5",baseAmount:1000,date:"2026-01-01",eligibilityConfirmed:true}).taxAmount,50);
assert.equal(calculateTaxLine({countryCode:"CD",taxCode:"CD_VAT_1",baseAmount:1000,date:"2026-01-01",eligibilityConfirmed:true}).taxAmount,10);
assert.equal(calculateTaxLine({countryCode:"CD",taxCode:"CD_VAT_8",baseAmount:1000,date:"2026-08-17"}).ok,false);
assert.equal(calculateTaxLine({countryCode:"CD",taxCode:"CD_VAT_8",baseAmount:1000,date:"2026-08-17",eligibilityConfirmed:true}).taxAmount,80);
assert.equal(calculateTaxLine({countryCode:"GQ",taxCode:"GQ_VAT_15",baseAmount:1000,date:"2025-01-01"}).taxAmount,150);
assert.equal(calculateTaxLine({countryCode:"GQ",taxCode:"GQ_VAT_5",baseAmount:1000,date:"2025-01-01",eligibilityConfirmed:true}).taxAmount,50);
assert.equal(getTaxCountryProfile("CD").calculationModules.includes("IS"),false);
assert.equal(getTaxCountryProfile("GQ").calculationModules.includes("IS"),false);
assert.equal(getTaxCountryProfile("CF").status,"research_required");
assert.equal(calculateTaxLine({countryCode:"MR",taxCode:"MR_VAT_16",baseAmount:1000,date:"2026-01-01"}).taxAmount,160);
assert.equal(calculateTaxLine({countryCode:"MR",taxCode:"MR_VAT_18_TELEPHONY",baseAmount:1000,date:"2026-01-01"}).ok,false);
assert.equal(getTaxCountryProfile("MR").taxFacts.find(x=>x.label.includes("Téléphonie")).value,"16 % depuis la loi de finances 2022");
assert.equal(calculateTaxLine({countryCode:"MR",taxCode:"MR_VAT_0_EXPORT",baseAmount:1000,date:"2026-01-01",eligibilityConfirmed:true}).taxAmount,0);
assert.equal(getTaxCountryProfile("MR").calculationModules.includes("IS"),true);

const lot48Profiles={
 AO:{currency:"AOA",name:"Angola",vat:"14 %",is:"25 %"},
 MG:{currency:"MGA",name:"Madagascar",vat:"20 %",is:"20 %"},
 MU:{currency:"MUR",name:"Maurice",vat:"15 %",is:"15 % en règle générale ; 3 % pour certaines sociétés exportatrices de biens"},
 SC:{currency:"SCR",name:"Seychelles",vat:"15 %",is:"15 % sur les premiers SCR 1 000 000 ; 25 % au-delà"},
 KM:{currency:"KMF",name:"Comores",vat:"Non validé",is:"35 %"}
};
for(const [code,spec] of Object.entries(lot48Profiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,"research_required",code);
 assert.deepEqual(p.calculationModules,["DZ","ZA"].includes(code)?["VAT"]:[],code+" : modules fiscaux activés");
 assert.deepEqual(p.rules.map(rule=>rule.rate),code==="DZ"?[19,9]:code==="ZA"?[15]:[],code+" : règles fiscales activées");
 assert.ok(p.legalSources.length>=3,code+" : références documentaires");
 assert.equal(p.taxFacts.find(x=>x.taxType==="VAT").value,spec.vat,code);
 assert.equal(p.taxFacts.find(x=>x.taxType==="IS").value,spec.is,code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-11-25").map(rule=>rule.rate),code==="DZ"?[19,9]:code==="ZA"?[15]:[],code+" : règles TVA actives");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : aucune règle IS active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,false,code+" : calcul TVA bloqué");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays présent dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 assert.deepEqual(selector.vatRates,[],code+" : aucun taux par défaut non validé");
}
assert.match(getTaxCountryProfile("MG").taxFacts.find(x=>x.taxType==="VAT").detail,/loi de finances rectificative 2026/);
assert.match(getTaxCountryProfile("MU").taxFacts.find(x=>x.taxType==="IS").detail,/Finance Act 2026/);
assert.match(getTaxCountryProfile("SC").taxFacts.find(x=>x.taxType==="VAT").detail,/annexes du VAT Act en 2025/);
assert.match(getTaxCountryProfile("KM").taxFacts.find(x=>x.taxType==="IS").detail,/1,5 % du chiffre d'affaires/);


const lot49Profiles={
 BI:{currency:"BIF",name:"Burundi",taxType:"VAT",value:"18 %"},
 DJ:{currency:"DJF",name:"Djibouti",taxType:"VAT",value:"10 % ; 0 % pour les opérations d’exportation légalement éligibles"},
 ET:{currency:"ETB",name:"Éthiopie",taxType:"VAT",value:"15 %"},
 ER:{currency:"ERN",name:"Érythrée",taxType:"SALES_TAX",value:"Aucun taux 2026 validé dans une source primaire consolidée"},
 SO:{currency:"SOS",name:"Somalie",taxType:"SALES_TAX",value:"5 % pour plusieurs catégories ; taux sectoriels distincts"}
};
for(const [code,spec] of Object.entries(lot49Profiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,"research_required",code);
 assert.deepEqual(p.calculationModules,[],code+" : aucun module fiscal activé");
 assert.deepEqual(p.rules,[],code+" : aucune règle fiscale activée");
 assert.ok(p.legalSources.length>=3,code+" : références documentaires");
 assert.equal(p.taxFacts.find(x=>x.taxType===spec.taxType).value,spec.value,code);
 assert.deepEqual(getActiveTaxRules(code,spec.taxType,"2026-11-25"),[],code+" : aucune règle fiscale active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,["DZ","ZA"].includes(code),code+" : calcul TVA limité");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays présent dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 if(!["DZ","ZA"].includes(code)) assert.deepEqual(selector.vatRates,[],code+" : aucun taux TVA par défaut");
}
assert.match(getTaxCountryProfile("BI").taxFacts.find(x=>x.taxType==="VAT").detail,/facturation, de déduction et de remboursement/);
assert.match(getTaxCountryProfile("DJ").taxFacts.find(x=>x.taxType==="VAT").detail,/CGI officiel 2015.*10 %/);
assert.match(getTaxCountryProfile("ET").taxFacts.find(x=>x.taxType==="VAT").legalReference,/1341\/2024/);
assert.match(getTaxCountryProfile("ER").taxFacts.find(x=>x.taxType==="IS").detail,/Aucun code fiscal consolidé/);
assert.match(getTaxCountryProfile("SO").taxFacts.find(x=>x.taxType==="SALES_TAX").detail,/non d’une TVA générale/);


const lot50Profiles={
 ZA:{currency:"ZAR",name:"Afrique du Sud",facts:["15 % — taux normal","27 % — taux général"]},
 SD:{currency:"SDG",name:"Soudan",facts:["Taux actuel non confirmé — textes officiels divergents dans leur ancienneté","Taux et catégories à consolider"]},
 SS:{currency:"SSP",name:"Soudan du Sud",facts:["Régime et taux 2026 à confirmer","Projet de barème 2026/27 : 0 % à 20 % sur salaires — non activé"]},
 ST:{currency:"STN",name:"São Tomé-et-Príncipe",facts:["15 % taux normal ; 7,5 % taux réduit ; régimes spéciaux","Taux 2026 à confirmer"]},
 DZ:{currency:"DZD",name:"Algérie",facts:["19 % taux normal ; 9 % taux réduit","19 % production ; 23 % BTP/hydraulique/tourisme ; 26 % autres activités"]}
};
for(const [code,spec] of Object.entries(lot50Profiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,["DZ","ZA"].includes(code)?"review_required":"research_required",code);
 assert.deepEqual(p.calculationModules,["DZ","ZA"].includes(code)?["VAT"]:[],code+" : modules fiscaux activés");
 assert.deepEqual(p.rules.map(rule=>rule.rate),code==="DZ"?[19,9]:code==="ZA"?[15]:[],code+" : règles fiscales activées");
 assert.ok(p.legalSources.length>=3,code+" : références documentaires");
 assert.equal(p.taxFacts.find(x=>x.taxType==="VAT").value,spec.facts[0],code);
 assert.equal(p.taxFacts.find(x=>x.taxType==="IS"||x.taxType==="IR").value,spec.facts[1],code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-11-25").map(rule=>rule.rate),code==="DZ"?[19,9]:code==="ZA"?[15]:[],code+" : règles TVA actives");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : aucune règle IS active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,["DZ","ZA"].includes(code),code+" : calcul TVA limité");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays présent dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 if(!["DZ","ZA"].includes(code)) assert.deepEqual(selector.vatRates,[],code+" : aucun taux TVA par défaut");
}
assert.match(getTaxCountryProfile("ZA").taxFacts.find(x=>x.taxType==="IS").detail,/27 %/);
assert.match(getTaxCountryProfile("SD").taxFacts.find(x=>x.taxType==="VAT").detail,/15 %.*17 %/);
assert.match(getTaxCountryProfile("SS").taxFacts.find(x=>x.taxType==="IR").detail,/projet/);
assert.match(getTaxCountryProfile("ST").taxFacts.find(x=>x.taxType==="VAT").detail,/CIVA consolidé/);
assert.match(getTaxCountryProfile("DZ").taxFacts.find(x=>x.taxType==="IS").detail,/10 %/);


const lot51Profiles={
 EG:{currency:"EGP",name:"Égypte",indirect:"14 % taux normal ; 5 % pour certaines machines et certains dispositifs médicaux éligibles",direct:"22,5 % taux général ; régimes particuliers à distinguer"},
 LY:{currency:"LYD",name:"Libye",indirect:"Aucune TVA générale identifiée ; régime indirect à confirmer",direct:"20 % taux général rapporté ; taxe du Jihad de 4 % à distinguer"},
 TN:{currency:"TND",name:"Tunisie",indirect:"19 % taux normal ; 13 % et 7 % taux réduits ; ajustements ciblés en 2026",direct:"20 % taux général ; 10 %, 35 % et 40 % selon secteurs et situations"},
 JO:{currency:"JOD",name:"Jordanie",indirect:"16 % taux général ; taux spéciaux et exonérations par catégorie",direct:"20 % général ; 24 % secteurs désignés ; 35 % banques"},
 SA:{currency:"SAR",name:"Arabie saoudite",indirect:"15 % taux normal ; 0 % pour certaines opérations éligibles",direct:"20 % sur les parts imposables à l'impôt sur le revenu ; Zakat distincte pour les parts concernées"}
};
for(const [code,spec] of Object.entries(lot51Profiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,["EG","TN"].includes(code)?"review_required":"research_required",code);
 assert.deepEqual(p.calculationModules,["EG","TN"].includes(code)?["VAT"]:[],code+" : modules fiscaux activés");
 assert.deepEqual(p.rules.map(rule=>rule.rate),code==="EG"?[14,5,5]:code==="TN"?[19,13,7]:[],code+" : règles fiscales activées");
 assert.ok(p.legalSources.length>=3,code+" : références documentaires");
 assert.equal(p.taxFacts.find(x=>["VAT","SALES_TAX"].includes(x.taxType)).value,spec.indirect,code);
 assert.equal(p.taxFacts.find(x=>["IS","IR"].includes(x.taxType)).value,spec.direct,code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-11-25").map(rule=>rule.rate),code==="EG"?[14,5,5]:code==="TN"?[19,13,7]:[],code+" : règles TVA actives");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : aucune règle IS active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,["EG","TN"].includes(code),code+" : calcul TVA limité");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays présent dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 if(!["EG","TN"].includes(code)) assert.deepEqual(selector.vatRates,[],code+" : aucun taux TVA par défaut");
}
assert.match(getTaxCountryProfile("EG").taxFacts.find(x=>x.taxType==="VAT").legalReference,/149 of 2026/);
assert.match(getTaxCountryProfile("LY").taxFacts.find(x=>x.taxType==="IS").detail,/4 %/);
assert.match(getTaxCountryProfile("TN").taxFacts.find(x=>x.taxType==="IS").detail,/contribution sectorielle distincte de l'IS/);
assert.equal(getTaxCountryProfile("JO").taxFacts.find(x=>x.taxType==="SALES_TAX").taxType,"SALES_TAX");
assert.match(getTaxCountryProfile("SA").taxFacts.find(x=>x.taxType==="IS").detail,/Zakat/);



// Phase 3 — calculateurs TVA limités, avec éligibilité obligatoire pour les taux ciblés.
const tnStandard=calculateTaxLine({countryCode:"TN",taxCode:"TN_VAT_STANDARD",baseAmount:1000,date:"2026-12-08"});
assert.equal(tnStandard.ok,true);assert.equal(tnStandard.taxAmount,190);assert.equal(tnStandard.reviewRequired,true);
for(const [code,rate] of [["TN_VAT_REDUCED_13",13],["TN_VAT_REDUCED_7",7]]){
 const blocked=calculateTaxLine({countryCode:"TN",taxCode:code,baseAmount:1000,date:"2026-12-08"});
 assert.equal(blocked.ok,false,code+" : confirmation d'éligibilité requise");
 const allowed=calculateTaxLine({countryCode:"TN",taxCode:code,baseAmount:1000,date:"2026-12-08",eligibilityConfirmed:true});
 assert.equal(allowed.ok,true);assert.equal(allowed.taxAmount,rate*10);assert.equal(allowed.reviewRequired,true);
}
const egStandard=calculateTaxLine({countryCode:"EG",taxCode:"EG_VAT_STANDARD",baseAmount:1000,date:"2026-12-08"});
assert.equal(egStandard.ok,true);assert.equal(egStandard.taxAmount,140);assert.equal(egStandard.reviewRequired,true);
assert.match(getTaxCountryProfile("TN").rules.find(rule=>rule.code==="TN_VAT_REDUCED_13").legalReference,/art\. 7/);
assert.match(getTaxCountryProfile("TN").rules.find(rule=>rule.code==="TN_VAT_REDUCED_7").legalReference,/tableau B/);
assert.match(getTaxCountryProfile("EG").legalSources.find(source=>source.label.includes("texte intégral PDF")).url,/media\.mof\.gov\.eg/);
for(const code of ["EG_VAT_5_EQUIPMENT","EG_VAT_5_MEDICAL"]){
 const blocked=calculateTaxLine({countryCode:"EG",taxCode:code,baseAmount:1000,date:"2026-12-08"});
 assert.equal(blocked.ok,false,code+" : confirmation d'éligibilité requise");
 const allowed=calculateTaxLine({countryCode:"EG",taxCode:code,baseAmount:1000,date:"2026-12-08",eligibilityConfirmed:true});
 assert.equal(allowed.ok,true);assert.equal(allowed.taxAmount,50);assert.equal(allowed.reviewRequired,true);
}
assert.equal(calculateTaxLine({countryCode:"EG",taxCode:"EG_VAT_5_MEDICAL",baseAmount:1000,date:"2026-07-28",eligibilityConfirmed:true}).ok,false);
assert.equal(calculateTaxLine({countryCode:"EG",taxCode:"EG_VAT_5_MEDICAL",baseAmount:1000,date:"2026-07-29",eligibilityConfirmed:true}).ok,true);
assert.deepEqual(getActiveTaxRules("LY","VAT","2026-12-08"),[]);
assert.deepEqual(getActiveTaxRules("LY","IS","2026-12-08"),[]);
const lot52Profiles={
 AE:{currency:"AED",name:"Émirats arabes unis",indirect:"5 % taux normal ; taux zéro et exonérations selon les opérations",direct:"0 % jusqu'à AED 375 000 ; 9 % au-delà ; régime distinct pour les grandes multinationales"},
 QA:{currency:"QAR",name:"Qatar",indirect:"TVA non appliquée au Qatar à la date de la revue 2026",direct:"10 % sur le revenu imposable concerné ; au moins 35 % pour les opérations pétrolières et gazières ; DMTT 15 % pour les groupes éligibles"},
 KW:{currency:"KWD",name:"Koweït",indirect:"Aucune TVA ni taxe générale sur les ventes mise en œuvre identifiée à la date de la revue 2026",direct:"15 % sur les bénéfices imposables des sociétés étrangères concernées ; DMTT 15 % pour les groupes multinationaux éligibles"},
 BH:{currency:"BHD",name:"Bahreïn",indirect:"10 % taux normal depuis le 1er janvier 2022 ; taux zéro et exonérations selon la loi",direct:"Pas d'impôt général sur les bénéfices ; 46 % hydrocarbures ; DMTT 15 % pour les groupes multinationaux éligibles"},
 OM:{currency:"OMR",name:"Oman",indirect:"5 % taux de base ; 0 % pour certaines fournitures ; exonérations prévues par la loi",direct:"15 % taux général ; 3 % petites entreprises sous conditions ; 55 % pétrole et gaz ; retenue 10 % sur certains paiements"}
};
for(const [code,spec] of Object.entries(lot52Profiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,"research_required",code);
 assert.deepEqual(p.calculationModules,[],code+" : aucun module fiscal activé");
 assert.deepEqual(p.rules,[],code+" : aucune règle fiscale activée");
 assert.ok(p.legalSources.length>=3,code+" : références institutionnelles");
 assert.equal(p.taxFacts.find(x=>["VAT","SALES_TAX"].includes(x.taxType)).value,spec.indirect,code);
 assert.equal(p.taxFacts.find(x=>x.taxType==="IS").value,spec.direct,code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-11-25"),[],code+" : aucune règle TVA active");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-11-25"),[],code+" : aucune règle IS active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-11-25"}).ok,false,code+" : calcul fiscal bloqué");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays disponible dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
 assert.deepEqual(selector.vatRates,[],code+" : aucun taux par défaut non validé");
}
assert.match(getTaxCountryProfile("AE").taxFacts.find(x=>x.taxType==="IS").detail,/AED 375 000/);
assert.match(getTaxCountryProfile("QA").taxFacts.find(x=>x.taxType==="SALES_TAX").detail,/n'a pas appliqué la TVA/);
assert.match(getTaxCountryProfile("KW").taxFacts.find(x=>x.taxType==="IS").detail,/750 millions EUR/);
assert.match(getTaxCountryProfile("BH").taxFacts.find(x=>x.taxType==="IS").detail,/Decree-Law No. 11 of 2024/);
assert.match(getTaxCountryProfile("OM").taxFacts.find(x=>x.taxType==="IS").detail,/55 %/);
const zaProfile=getTaxCountryProfile("ZA");
const zaVatThreshold=zaProfile.taxFacts.find(x=>x.label==="VAT — seuils d'immatriculation");
assert.ok(zaVatThreshold);
assert.match(zaVatThreshold.value,/2 300 000 ZAR.*120 000 ZAR/);
assert.match(zaVatThreshold.detail,/1er avril 2026/);
assert.deepEqual(zaProfile.calculationModules,[]);
assert.deepEqual(zaProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("ZA","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"ZA",taxCode:"ZA_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);
assert.deepEqual(getCountry("ZA").vatRates,[]);


console.log("Lot 23/33/34/35 — juridictions fiscales internationales et Afrique centrale : OK");


const northAfricaProfiles={
 TN:{currency:"TND",name:"Tunisie"},
 LY:{currency:"LYD",name:"Libye"},
 EG:{currency:"EGP",name:"Égypte"}
};
for(const [code,spec] of Object.entries(northAfricaProfiles)){
 const p=getTaxCountryProfile(code);
 assert.equal(p.countryName,spec.name,code);
 assert.equal(p.currency,spec.currency,code);
 assert.equal(p.status,code==="LY"?"research_required":"review_required",code+" : statut de revue");
 assert.deepEqual(p.calculationModules,code==="LY"?[]:["VAT"],code+" : modules limités");
 assert.deepEqual(p.rules.map(rule=>rule.rate),code==="TN"?[19,13,7]:code==="EG"?[14,5,5]:[],code+" : règles documentées");
 assert.ok(p.legalSources.length>=3,code+" : sources de référence");
 assert.ok(p.taxFacts.length>=2,code+" : faits fiscaux informatifs");
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-12-08").map(rule=>rule.rate),code==="TN"?[19,13,7]:code==="EG"?[14,5,5]:[],code+" : règles TVA");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-12-08"),[],code+" : aucune règle IS active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,code!=="LY",code+" : calcul limité ou bloqué");
 const selector=getCountry(code);
 assert.equal(selector.name,spec.name,code+" : pays présent dans le sélecteur");
 assert.equal(selector.currency,spec.currency,code+" : devise du sélecteur");
}
const dzProfile=getTaxCountryProfile("DZ");
assert.equal(dzProfile.status,"review_required");
assert.deepEqual(dzProfile.calculationModules,["VAT"]);
assert.deepEqual(dzProfile.rules.map(rule=>rule.rate),[19,9]);
assert.deepEqual(getActiveTaxRules("DZ","VAT","2026-12-08").map(rule=>rule.rate),[19,9]);
assert.deepEqual(getActiveTaxRules("DZ","IS","2026-12-08"),[]);
const dzStandard=calculateTaxLine({countryCode:"DZ",taxCode:"DZ_VAT_STANDARD",baseAmount:1000,date:"2026-12-08"});
assert.equal(dzStandard.ok,true);
assert.equal(dzStandard.taxAmount,190);
assert.equal(dzStandard.reviewRequired,true);
const dzReducedBlocked=calculateTaxLine({countryCode:"DZ",taxCode:"DZ_VAT_REDUCED_9",baseAmount:1000,date:"2026-12-08"});
assert.equal(dzReducedBlocked.ok,false);
const dzReduced=calculateTaxLine({countryCode:"DZ",taxCode:"DZ_VAT_REDUCED_9",baseAmount:1000,date:"2026-12-08",eligibilityConfirmed:true});
assert.equal(dzReduced.ok,true);
assert.equal(dzReduced.taxAmount,90);
assert.equal(dzReduced.reviewRequired,true);
assert.equal(calculateTaxLine({countryCode:"DZ",taxType:"IS",taxCode:"DZ_IS_STANDARD",baseAmount:1000,date:"2026-12-08"}).ok,false);
const tunisiaContribution=getTaxCountryProfile("TN").taxFacts.find(x=>x.label==="Contribution sectorielle — LF 2026, article 20");
assert.ok(tunisiaContribution);
assert.match(tunisiaContribution.value,/4 %.*10 000 TND/);
assert.match(tunisiaContribution.legalReference,/art\. 20/);


// Phase 4 — lot 4.2 : Tanzanie Mainland/Zanzibar et seuils TVA Burundi 2026/2027.
// Les faits documentaires sont visibles, mais aucun calcul n'est autorisé avant
// la séparation géographique ou la consolidation des catégories légales.
const tzProfile=getTaxCountryProfile("TZ");
assert.equal(tzProfile.status,"research_required");
assert.deepEqual(tzProfile.calculationModules,[]);
assert.deepEqual(tzProfile.rules,[]);
assert.match(tzProfile.taxFacts.find(x=>x.label==="TVA — régime distinct de Zanzibar").value,/15 %.*18 %.*0 %/);
assert.match(tzProfile.taxFacts.find(x=>x.label==="TVA — régime distinct de Zanzibar").detail,/Mainland ou Zanzibar/);
assert.deepEqual(getActiveTaxRules("TZ","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"TZ",taxCode:"TZ_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);
assert.deepEqual(getCountry("TZ").vatRates,[]);

const biProfile=getTaxCountryProfile("BI");
assert.equal(biProfile.status,"research_required");
assert.deepEqual(biProfile.calculationModules,[]);
assert.deepEqual(biProfile.rules,[]);
const biThreshold=biProfile.taxFacts.find(x=>x.label==="Seuils d'assujettissement TVA — exercice 2026/2027");
assert.ok(biThreshold);
assert.match(biThreshold.value,/25 000 000 BIF.*5 000 000 BIF.*50 000 000 BIF/);
assert.match(biThreshold.legalReference,/art\. 271/);
assert.deepEqual(getActiveTaxRules("BI","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"BI",taxCode:"BI_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);
assert.deepEqual(getCountry("BI").vatRates,[]);


// Phase 4 — lot final : Djibouti, Éthiopie, Érythrée et Somalie.
const finalHornProfiles={DJ:{name:"Djibouti",currency:"DJF"},ET:{name:"Éthiopie",currency:"ETB"},ER:{name:"Érythrée",currency:"ERN"},SO:{name:"Somalie",currency:"SOS"}};
for(const [code,spec] of Object.entries(finalHornProfiles)){
 const profile=getTaxCountryProfile(code);
 assert.equal(profile.countryName,spec.name,code+" : nom");
 assert.equal(profile.currency,spec.currency,code+" : devise");
 assert.equal(profile.status,"research_required",code+" : statut prudent");
 assert.deepEqual(profile.calculationModules,[],code+" : aucun module activé");
 assert.deepEqual(profile.rules,[],code+" : aucune règle exécutable");
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-12-08"),[],code+" : aucune règle TVA active");
 assert.deepEqual(getActiveTaxRules(code,"IS","2026-12-08"),[],code+" : aucune règle IS active");
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false,code+" : calcul non couvert bloqué");
 assert.equal(getCountry(code).name,spec.name,code+" : sélecteur");
 assert.equal(getCountry(code).currency,spec.currency,code+" : devise sélecteur");
 assert.deepEqual(getCountry(code).vatRates,[],code+" : pas de taux par défaut");
}
assert.match(getTaxCountryProfile("DJ").taxFacts.find(x=>x.taxType==="VAT").value,/10 %/);
assert.match(getTaxCountryProfile("DJ").taxFacts.find(x=>x.taxType==="VAT").legalReference,/art\. 187/);
assert.match(getTaxCountryProfile("ET").rulesVersion,/596\/2026.*597\/2026/);
assert.equal(getTaxCountryProfile("ER").taxFacts.find(x=>x.taxType==="SALES_TAX").taxType,"SALES_TAX");
assert.match(getTaxCountryProfile("ER").taxFacts.find(x=>x.taxType==="SALES_TAX").legalReference,/64\/1994.*117\/2001/);
assert.equal(getTaxCountryProfile("SO").taxFacts.find(x=>x.taxType==="SALES_TAX").taxType,"SALES_TAX");
assert.match(getTaxCountryProfile("SO").taxFacts.find(x=>x.taxType==="SALES_TAX").detail,/non d’une TVA générale/);


// Phase 5 — lot 5.2 : seuils TVA Lesotho/Eswatini et résolution CIT Eswatini.
const lsProfile=getTaxCountryProfile("LS");
const lsThreshold=lsProfile.taxFacts.find(x=>x.label==="VAT — seuil d'immatriculation obligatoire");
assert.ok(lsThreshold);
assert.match(lsThreshold.value,/M 2 000 000/);
assert.match(lsThreshold.legalReference,/Legal Notice No\. 69 of 2025/);
assert.match(lsThreshold.detail,/M850 000.*pas alignées/);
assert.equal(lsProfile.status,"research_required");
assert.deepEqual(lsProfile.calculationModules,[]);
assert.deepEqual(lsProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("LS","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"LS",taxCode:"LS_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);
assert.deepEqual(getCountry("LS").vatRates,[]);

const szProfile=getTaxCountryProfile("SZ");
const szThreshold=szProfile.taxFacts.find(x=>x.label==="VAT — seuil d'immatriculation");
assert.ok(szThreshold);
assert.match(szThreshold.value,/E 900 000/);
assert.match(szThreshold.legalReference,/ERS — Registration/);
const szCIT=szProfile.taxFacts.find(x=>x.taxType==="IS");
assert.match(szCIT.value,/25 %/);
assert.match(szCIT.legalReference,/Act No\. 20 of 2023.*§39/);
assert.match(szCIT.detail,/27,5 %.*publication ancienne/);
assert.equal(szProfile.status,"research_required");
assert.deepEqual(szProfile.calculationModules,[]);
assert.deepEqual(szProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("SZ","VAT","2026-12-08"),[]);
assert.deepEqual(getActiveTaxRules("SZ","IS","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"SZ",taxCode:"SZ_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);
assert.deepEqual(getCountry("SZ").vatRates,[]);


// Phase 5 — lot 5.2 : seuils TVA Zambie et Zimbabwe.
for (const code of ["ZM","ZW"]) {
 const profile=getTaxCountryProfile(code);
 const threshold=profile.taxFacts.find(x=>x.label.includes("seuil") && x.taxType==="OTHER");
 assert.ok(threshold,code+" : seuil TVA documenté");
 assert.equal(profile.status,"research_required",code);
 assert.deepEqual(profile.calculationModules,[],code);
 assert.deepEqual(profile.rules,[],code);
 assert.deepEqual(getActiveTaxRules(code,"VAT","2026-12-08"),[],code);
 assert.equal(calculateTaxLine({countryCode:code,taxCode:code+"_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false,code+" : calcul non activé");
 assert.deepEqual(getCountry(code).vatRates,[],code+" : aucun taux par défaut");
}
assert.match(getTaxCountryProfile("ZM").taxFacts.find(x=>x.label.includes("seuil")).value,/K 800 000.*K 400 000/);
assert.match(getTaxCountryProfile("ZM").taxFacts.find(x=>x.label.includes("seuil")).legalReference,/VAT Guide.*Part 2\.0/);
assert.match(getTaxCountryProfile("ZW").taxFacts.find(x=>x.label.includes("seuil")).value,/US\$ 25 000.*12 mois/);
assert.match(getTaxCountryProfile("ZW").taxFacts.find(x=>x.label.includes("seuil")).detail,/catégories de déclaration.*distincts/);


// Phase 5 — lot 5.2 : consolidation des taux et références Angola, Malawi, Mozambique, Namibie.
const aoProfile=getTaxCountryProfile("AO");
const aoSpecial=aoProfile.taxFacts.find(x=>x.label==="IVA — taux spéciaux et régime simplifié");
assert.ok(aoSpecial);
assert.match(aoSpecial.value,/7 %.*5 %.*1 %/);
assert.match(aoSpecial.legalReference,/Lei n\.º 14\/23.*artigo 19/);
assert.equal(aoProfile.status,"research_required");
assert.deepEqual(aoProfile.calculationModules,[]);
assert.deepEqual(aoProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("AO","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"AO",taxCode:"AO_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);

const mwProfile=getTaxCountryProfile("MW");
assert.match(mwProfile.taxFacts.find(x=>x.taxType==="VAT").detail,/30 décembre 2025/);
assert.match(mwProfile.taxFacts.find(x=>x.taxType==="VAT").sourceUrl,/1767182853_NEW/);
assert.equal(mwProfile.status,"research_required");
assert.deepEqual(mwProfile.calculationModules,[]);
assert.deepEqual(mwProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("MW","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"MW",taxCode:"MW_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);

const mzProfile=getTaxCountryProfile("MZ");
const mzVat=mzProfile.taxFacts.find(x=>x.taxType==="VAT");
assert.match(mzVat.detail,/article 17-A.*5 % strictement limité/);
assert.match(mzVat.legalReference,/Lei n\.º 22\/2022/);
const mzDigitalFact=mzProfile.taxFacts.find(x=>x.label.includes("économie numérique"));
assert.ok(mzDigitalFact);
assert.match(mzDigitalFact.legalReference,/Lei n\.º 10\/2025/);
assert.equal(mzProfile.status,"research_required");
assert.deepEqual(mzProfile.calculationModules,[]);
assert.deepEqual(mzProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("MZ","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"MZ",taxCode:"MZ_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);

const naProfile=getTaxCountryProfile("NA");
const naVat=naProfile.taxFacts.find(x=>x.taxType==="VAT");
assert.match(naVat.detail,/N\$500 000.*N\$200 000/);
assert.match(naVat.sourceUrl,/itas\.namra\.org\.na/);
assert.equal(naProfile.status,"research_required");
assert.deepEqual(naProfile.calculationModules,[]);
assert.deepEqual(naProfile.rules,[]);
assert.deepEqual(getActiveTaxRules("NA","VAT","2026-12-08"),[]);
assert.equal(calculateTaxLine({countryCode:"NA",taxCode:"NA_VAT_STANDARD",baseAmount:100,date:"2026-12-08"}).ok,false);


// Afrique du Sud — pilote limité au taux standard 15 %, avec avertissement de revue juridique.
const zaStandard=calculateTaxLine({countryCode:"ZA",taxCode:"ZA_VAT_STANDARD",baseAmount:1000,date:"2026-12-08"});
assert.equal(zaStandard.ok,true);
assert.equal(zaStandard.rate,15);
assert.equal(zaStandard.taxAmount,150);
assert.equal(zaStandard.totalAmount,1150);
assert.equal(zaStandard.reviewRequired,true);
assert.deepEqual(getActiveTaxRules("ZA","VAT","2018-03-31"),[]);
assert.deepEqual(getActiveTaxRules("ZA","VAT","2018-04-01").map(x=>x.rate),[15]);
assert.deepEqual(getActiveTaxRules("ZA","VAT","2026-12-08").map(x=>x.rate),[15]);
assert.equal(calculateTaxLine({countryCode:"ZA",taxCode:"ZA_VAT_ZERO",baseAmount:1000,date:"2026-12-08"}).ok,false);
assert.deepEqual(getActiveTaxRules("ZA","IS","2026-12-08"),[]);
