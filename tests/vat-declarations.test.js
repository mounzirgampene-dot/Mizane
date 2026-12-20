import { strict as assert } from "node:assert";
import {
  buildVatDeclarationDrafts, validateVatDeclaration, markVatDeclarationFiled,
  recordVatDeclarationPayment, createVatDeadline, completeVatDeadline,
} from "../js/vat-declarations-core.js";

const report = {
  ok: true,
  warnings: [],
  byCurrency: {
    MAD: { outputVat: 240, deductibleInputVat: 40, netVatPayable: 200, salesBase: 1200, purchaseBase: 200 },
    EUR: { outputVat: 30, deductibleInputVat: 5, netVatPayable: 25, salesBase: 150, purchaseBase: 25 },
  },
};
const built = buildVatDeclarationDrafts({
  report, countryCode: "MA", countryName: "Maroc", profileStatus: "active",
  rulesVersion: "2026.1", engineVersion: "TAX-1.0.0",
  startDate: "2026-01-01", endDate: "2026-01-31", periodicity: "monthly",
});
assert.equal(built.ok, true);
assert.equal(built.declarations.length, 2);
assert.equal(built.declarations.find(x => x.currency === "MAD").totals.netVatPayable, 200);
assert.equal(buildVatDeclarationDrafts({ ...{ report }, countryCode:"XX", profileStatus:"research_required", startDate:"2026-01-01", endDate:"2026-01-31" }).ok, false);
assert.equal(buildVatDeclarationDrafts({ report:{...report,byCurrency:{}},countryCode:"MA",profileStatus:"active",startDate:"2026-01-01",endDate:"2026-01-31" }).ok, false);

const draft = built.declarations.find(x => x.currency === "MAD");
const denied = validateVatDeclaration(draft,{actorRole:"reader"});
assert.equal(denied.ok,false);
const validated = validateVatDeclaration(draft,{actorRole:"accountant",actorId:"user-1"});
assert.equal(validated.ok,true);
assert.equal(validated.declaration.status,"validated");

const filedDenied = markVatDeclarationFiled(draft,{actorRole:"admin",filingDate:"2026-02-20",filingReference:"REC-001"});
assert.equal(filedDenied.ok,false);
const filed = markVatDeclarationFiled(validated.declaration,{actorRole:"admin",filingDate:"2026-02-20",filingReference:"REC-001"});
assert.equal(filed.ok,true);
assert.equal(filed.declaration.status,"filed");

const paid = recordVatDeclarationPayment(filed.declaration,{date:"2026-02-22",amount:75,reference:"BANK-75",method:"bank"});
assert.equal(paid.ok,true);
assert.equal(paid.declaration.status,"partially_paid");
const paidFull = recordVatDeclarationPayment(paid.declaration,{date:"2026-02-25",amount:125,reference:"BANK-125",method:"bank"});
assert.equal(paidFull.ok,true);
assert.equal(paidFull.declaration.status,"paid");
assert.equal(recordVatDeclarationPayment(paidFull.declaration,{date:"2026-02-26",amount:1,reference:"EXCESS"}).ok,false);

const needsReview = buildVatDeclarationDrafts({
  report:{...report,warnings:[{message:"Justificatif à vérifier."}]},countryCode:"MA",countryName:"Maroc",
  profileStatus:"review_required",rulesVersion:"2026.1",engineVersion:"TAX-1",
  startDate:"2026-01-01",endDate:"2026-01-31",
});
assert.equal(needsReview.declarations[0].status,"review_required");
assert.equal(validateVatDeclaration(needsReview.declarations[0],{actorRole:"admin"}).ok,false);
assert.equal(validateVatDeclaration(needsReview.declarations[0],{actorRole:"admin",acknowledgeWarnings:true}).ok,true);

const deadline = createVatDeadline({
  title:"Déclaration TVA janvier",dueDate:"2026-02-28",countryCode:"MA",periodLabel:"Janvier 2026",
  sourceLabel:"Direction générale des impôts — notice",sourceUrl:"https://www.tax.gov.ma/notice",
});
assert.equal(deadline.ok,true);
assert.equal(createVatDeadline({title:"Échéance sans source",dueDate:"2026-02-28",countryCode:"MA"}).ok,false);
assert.equal(completeVatDeadline(deadline.deadline,{actorRole:"reader"}).ok,false);
const completed = completeVatDeadline(deadline.deadline,{actorRole:"accountant"});
assert.equal(completed.ok,true);
assert.equal(completed.deadline.status,"completed");

console.log("MIZANE TVA — déclarations, validation, dépôt manuel, paiements et échéances sourcées : OK");
