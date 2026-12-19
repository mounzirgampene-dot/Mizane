import { strict as assert } from "node:assert";
import { buildVatIntelligence, answerVatQuestion } from "../js/vat-intelligence-core.js";

const series = { ok:true, year:2026, months:[
  {month:"2026-01",byCurrency:{MAD:{outputVat:100,deductibleInputVat:20,netVatPayable:80},EUR:{outputVat:30,deductibleInputVat:10,netVatPayable:20}}},
  {month:"2026-02",byCurrency:{MAD:{outputVat:200,deductibleInputVat:40,netVatPayable:160},EUR:{outputVat:25,deductibleInputVat:5,netVatPayable:20}}},
  {month:"2026-03",byCurrency:{MAD:{outputVat:180,deductibleInputVat:30,netVatPayable:150},EUR:{outputVat:20,deductibleInputVat:5,netVatPayable:15}}},
]};
const declarations=[{id:"d1",countryName:"Maroc",startDate:"2026-02-01",endDate:"2026-02-28",currency:"MAD",status:"draft"}];
const deadlines=[
 {id:"late",title:"Déclaration janvier",dueDate:"2026-03-01",status:"open",sourceLabel:"DGI"},
 {id:"soon",title:"Paiement TVA",dueDate:"2026-03-25",status:"open",sourceLabel:"DGI"},
 {id:"done",title:"Ancienne échéance",dueDate:"2026-03-01",status:"completed",sourceLabel:"DGI"},
];
const intelligence=buildVatIntelligence({series,declarations,deadlines,today:"2026-03-20",changeThreshold:30});
assert.equal(intelligence.ok,true);
assert.deepEqual(intelligence.currencies,["EUR","MAD"]);
assert.equal(intelligence.metrics.MAD.latest.netVatPayable,150);
assert.equal(intelligence.metrics.MAD.previous.month,"2026-02");
assert.equal(intelligence.metrics.MAD.changePercent,-6.25);
assert.ok(intelligence.alerts.some(x=>x.code==="deadline_overdue"));
assert.ok(intelligence.alerts.some(x=>x.code==="deadline_soon"));
assert.ok(intelligence.alerts.some(x=>x.code==="declaration_pending"));
assert.equal(intelligence.alerts.some(x=>x.deadlineId==="done"),false);
assert.match(answerVatQuestion("Quelle est la TVA collectée en MAD ?",intelligence,{declarations,deadlines}),/180 MAD/);
assert.match(answerVatQuestion("Quelle est la TVA déductible en MAD ?",intelligence),/30 MAD/);
assert.match(answerVatQuestion("Quel est le solde net en MAD ?",intelligence),/150 MAD/);
assert.match(answerVatQuestion("Donne l'évolution en MAD",intelligence),/2026-02/);
assert.match(answerVatQuestion("Quelles sont les alertes ?",intelligence,{declarations,deadlines}),/Échéance dépassée/);
assert.match(answerVatQuestion("Quelles déclarations ?",intelligence,{declarations}),/Maroc/);
assert.match(answerVatQuestion("Quelles échéances ?",intelligence,{deadlines}),/Déclaration janvier/);
assert.match(answerVatQuestion("Quel est le solde ?",intelligence),/Précisez le code devise/);
assert.equal(buildVatIntelligence({series:{ok:false}}).ok,false);
console.log("MIZANE TVA — intelligence financière, alertes et assistant conversationnel : OK");
