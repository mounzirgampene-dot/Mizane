// MIZANE TVA — tableau de bord de pilotage et import CSV contrôlé.
import { store, $app, esc, toast } from "./state.js";
import { loadVatWorkspace, saveVatWorkspace, createVatWorkspace } from "./vat-cloud.js";
import { formatMoney } from "./countries.js";
import { TAX_ENGINE_VERSION, getTaxCountryProfile, getActiveTaxRules, listTaxCountryProfiles } from "./tax-core.js";
import { buildVatWorkspaceReport, buildVatMonthlySeries, importVatRows, suggestVatColumnMapping, applyVatColumnMapping, suggestVatSettlementMatches } from "./vat-workspace-core.js";
import { printHTML } from "./print.js";
import { parseVatFile } from "./vat-file-import.js";
import { createVatOperation, normalizeVatOperations, recordVatSettlement, recordVatWithholding, reconcileVatSettlement, summarizeVatOperations } from "./vat-operations-core.js";
import { buildVatDeclarationDrafts, validateVatDeclaration, markVatDeclarationFiled, recordVatDeclarationPayment, createVatDeadline, completeVatDeadline } from "./vat-declarations-core.js";
import { buildVatIntelligence, answerVatQuestion } from "./vat-intelligence-core.js";
import { chatWithContext } from "./ai.js";
let vatAssistantHistory = [];

const currentMonth = () => new Date().toISOString().slice(0, 7);
let demoMode = false;
const workspace = () => {
  store.settings.vatWorkspace ||= createVatWorkspace(countryCode());
  const value = store.settings.vatWorkspace;
  value.importedDocuments ||= [];
  value.importHistory ||= [];
  value.declarations ||= [];
  value.withholdings ||= [];
  value.payments ||= [];
  value.deadlines ||= [];
  Object.assign(value, normalizeVatOperations(value));
  return value;
};
async function ensureVatWorkspace() {
  // Revalider session et appartenance à chaque ouverture/rendu du module.
  const loaded = await loadVatWorkspace(countryCode());
  store.settings.vatWorkspace = loaded.state;
  return loaded;
}
const countryCode = () => String(store.settings.taxCountry || "MA").toUpperCase();
const money = (value, currency) => {
  try { return formatMoney(Number(value || 0), currency || "MAD", "fr"); }
  catch { return Number(value || 0).toLocaleString("fr-FR") + " " + String(currency || ""); }
};
const monthRange = month => {
  const match = String(month || "").match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]), index = Number(match[2]);
  if (index < 1 || index > 12) return null;
  return { start: year + "-" + match[2] + "-01", end: year + "-" + match[2] + "-" + String(new Date(Date.UTC(year, index, 0)).getUTCDate()).padStart(2, "0") };
};
function periodRange(month, period) {
  const base = monthRange(month);
  if (!base) return null;
  if (period === "year") return { start: month.slice(0, 4) + "-01-01", end: month.slice(0, 4) + "-12-31" };
  if (period === "quarter") {
    const [year, index] = month.split("-").map(Number);
    const firstMonth = Math.floor((index - 1) / 3) * 3 + 1;
    const start = year + "-" + String(firstMonth).padStart(2, "0") + "-01";
    const last = firstMonth + 2;
    const end = year + "-" + String(last).padStart(2, "0") + "-" + String(new Date(Date.UTC(year, last, 0)).getUTCDate()).padStart(2, "0");
    return { start, end };
  }
  return base;
}
function documents() {
  if (demoMode) {
    const month = currentMonth();
    const date = month + "-12";
    const profile = getTaxCountryProfile(countryCode());
    const rules = getActiveTaxRules(countryCode(), "VAT", date).filter(rule => rule.treatment === "taxable" && Number(rule.rate) > 0);
    const normal = [...rules].sort((a, b) => Number(b.rate) - Number(a.rate))[0];
    const reduced = [...rules].filter(rule => normal && Number(rule.rate) < Number(normal.rate)).sort((a, b) => Number(b.rate) - Number(a.rate))[0] || normal;
    if (!normal) return { sales: [], purchases: [], imported: [] };
    return {
      sales: [
        { id: "demo-sale-1", type: "invoice", status: "validated", number: "FAC-DEMO-001", date, currency: profile.currency, lines: [{ amount: 25000, taxRate: normal.rate, taxCode: normal.code }] },
        { id: "demo-sale-2", type: "invoice", status: "validated", number: "FAC-DEMO-002", date, currency: profile.currency, lines: [{ amount: 12000, taxRate: reduced.rate, taxCode: reduced.code }] },
        { id: "demo-sale-3", type: "credit_note", status: "validated", number: "AV-DEMO-001", date, currency: profile.currency, lines: [{ amount: 2000, taxRate: normal.rate, taxCode: normal.code }] },
      ],
      purchases: [
        { id: "demo-purchase-1", type: "invoice", status: "validated", number: "ACH-DEMO-001", date, currency: profile.currency, lines: [{ amount: 10000, taxRate: normal.rate, taxCode: normal.code, taxDeductible: true }] },
        { id: "demo-purchase-2", type: "invoice", status: "validated", number: "ACH-DEMO-002", date, currency: profile.currency, lines: [{ amount: 4500, taxRate: reduced.rate, taxCode: reduced.code, taxDeductible: false }] },
      ],
      imported: [],
    };
  }
  const billing = store.billing || {};
  return {
    sales: Array.isArray(billing.documents) ? billing.documents : [],
    purchases: Array.isArray(billing.purchases?.documents) ? billing.purchases.documents : [],
    imported: [...workspace().importedDocuments, ...workspace().operations],
  };
}
function reportFor(range) {
  const data = documents();
  return buildVatWorkspaceReport({
    countryCode: countryCode(), startDate: range.start, endDate: range.end,
    salesDocuments: data.sales, purchaseDocuments: data.purchases, importedDocuments: data.imported,
  });
}
function kpi(label, value, hint = "") {
  return '<article class="card kpi"><div class="label">' + esc(label) + '</div><div class="value">' + esc(value) + '</div>' + (hint ? '<p class="muted">' + esc(hint) + '</p>' : "") + '</article>';
}
function vatOperationsPanel(readOnly,demo){
 const s=normalizeVatOperations(workspace()),rows=summarizeVatOperations(s),currency=getTaxCountryProfile(countryCode()).currency||"MAD";
 const rules=getActiveTaxRules(countryCode(),"VAT",currentMonth()+"-15").map(x=>'<option value="'+esc(x.code)+'">'+esc(x.code+" · "+x.rate+" %")+'</option>').join("");
 const opts=rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.reference+" · "+x.counterparty+" · "+money(x.remainingAmount,x.currency))+'</option>').join("");
 const docs=rows.map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.reference)+'</td><td>'+esc(x.direction==="sales"?"Vente":"Achat")+'</td><td>'+esc(x.counterparty)+'</td><td>'+money(x.totalAmount,x.currency)+'</td><td>'+money(x.settledAmount,x.currency)+'</td><td>'+money(x.remainingAmount,x.currency)+'</td></tr>').join("");
 const settlements=s.settlements.map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.reference||"—")+'</td><td>'+esc(x.direction==="receipt"?"Encaissement":"Décaissement")+'</td><td>'+money(x.amount,x.currency)+'</td><td>'+esc(x.status==="reconciled"?"Rapproché":"À rapprocher")+'</td></tr>').join("");
 const withholdings=s.vatWithholdings.map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.reference)+'</td><td>'+esc(x.kind==="sales_vat_withheld"?"TVA retenue sur vente":"TVA retenue sur achat")+'</td><td>'+money(x.amount,x.currency)+'</td><td>'+esc(x.certificateReference||"—")+'</td></tr>').join("");
 return '<section class="card"><h2>Registre opérationnel TVA</h2><p class="muted">Les factures intégrées restent gérées dans Ventes et Achats. Ce registre conserve les opérations autonomes et leurs règlements sans dupliquer les paiements des modules commerciaux.</p>'+(readOnly?'<p>Accès en lecture seule.</p>':demo?'<p>Quittez la démonstration pour modifier les données.</p>':
 '<details open><summary>Nouvelle facture autonome</summary><div class="grid cols-2"><label>Sens<select id="vop-dir"><option value="sales">Vente</option><option value="purchases">Achat</option></select></label><label>Date<input id="vop-date" type="date" value="'+currentMonth()+'-01"></label><label>Référence<input id="vop-ref"></label><label>Client / fournisseur<input id="vop-party"></label><label>Devise<input id="vop-cur" maxlength="3" value="'+esc(currency)+'"></label><label>Montant HT<input id="vop-base" type="number" min="0.01" step="0.01"></label><label>Code TVA<select id="vop-tax">'+rules+'</select></label><label>TVA achat déductible ?<select id="vop-ded"><option value="">À confirmer</option><option value="yes">Oui</option><option value="no">Non</option></select></label><label><input id="vop-elig" type="checkbox"> Éligibilité conditionnelle confirmée</label></div><p id="vop-err" class="errors"></p><button id="vop-save">Enregistrer</button></details>'+
 '<details><summary>Encaissement ou règlement partiel</summary><div class="grid cols-2"><label>Facture<select id="vset-op">'+opts+'</select></label><label>Date<input id="vset-date" type="date" value="'+currentMonth()+'-01"></label><label>Montant<input id="vset-amount" type="number" min="0.01" step="0.01"></label><label>Devise<input id="vset-cur" maxlength="3" value="'+esc(currency)+'"></label><label>Mode<select id="vset-method"><option value="bank">Banque</option><option value="cash">Caisse</option><option value="other">Autre</option></select></label><label>Référence<input id="vset-ref"></label></div><p id="vset-err" class="errors"></p><button id="vset-save">Enregistrer le règlement</button></details>'+
 '<details><summary>Retenue à la source de TVA</summary><div class="grid cols-2"><label>Nature<select id="vwh-kind"><option value="sales_vat_withheld">TVA retenue sur vente</option><option value="purchase_vat_withheld">TVA retenue sur achat</option></select></label><label>Date<input id="vwh-date" type="date" value="'+currentMonth()+'-01"></label><label>Référence / certificat<input id="vwh-ref"></label><label>Tiers<input id="vwh-party"></label><label>Base<input id="vwh-base" type="number" min="0.01" step="0.01"></label><label>Montant retenu<input id="vwh-amount" type="number" min="0.01" step="0.01"></label><label>Devise<input id="vwh-cur" maxlength="3" value="'+esc(currency)+'"></label><label>Facture liée<select id="vwh-op"><option value="">Aucune</option>'+opts+'</select></label><label>Justificatif<input id="vwh-cert"></label></div><p class="muted">Aucun taux n’est présumé : la retenue est saisie selon le justificatif applicable.</p><p id="vwh-err" class="errors"></p><button id="vwh-save">Enregistrer la retenue</button></details>'+
 '<details><summary>Rapprochement bancaire</summary><div class="grid cols-2"><label>Règlement<select id="vrec-set">'+s.settlements.filter(x=>x.status!=="reconciled").map(x=>'<option value="'+esc(x.id)+'">'+esc(x.reference||x.id)+'</option>').join("")+'</select></label><label>Date relevé<input id="vrec-date" type="date" value="'+currentMonth()+'-01"></label><label>Montant relevé<input id="vrec-amount" type="number" min="0.01" step="0.01"></label><label>Devise<input id="vrec-cur" maxlength="3" value="'+esc(currency)+'"></label><label>Référence bancaire<input id="vrec-ref"></label></div><p id="vrec-err" class="errors"></p><button id="vrec-save">Vérifier et rapprocher</button></details><details><summary>Analyser un relevé bancaire (CSV / XLSX)</summary><p class="muted">MIZANE recherche uniquement les correspondances exactes sur la date, le montant et la devise. Toute correspondance ambiguë reste à traiter manuellement.</p><input id="vrec-file" type="file" accept=".csv,.xlsx"><div id="vrec-suggestions"></div></details>')+
 '<h3>Factures autonomes</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Référence</th><th>Sens</th><th>Tiers</th><th>TTC</th><th>Réglé</th><th>Solde</th></tr></thead><tbody>'+(docs||'<tr><td colspan="7">Aucune facture.</td></tr>')+'</tbody></table></div><h3>Règlements</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Référence</th><th>Sens</th><th>Montant</th><th>État</th></tr></thead><tbody>'+(settlements||'<tr><td colspan="5">Aucun règlement.</td></tr>')+'</tbody></table></div><h3>Retenues TVA</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Référence</th><th>Nature</th><th>Montant</th><th>Justificatif</th></tr></thead><tbody>'+(withholdings||'<tr><td colspan="5">Aucune retenue.</td></tr>')+'</tbody></table></div></section>';
}
function bindVatOperations(readOnly,demo,context){
 if(readOnly||demo)return;const $=id=>document.getElementById(id);
 const save=async(next,errorId)=>{try{const state={...workspace(),...normalizeVatOperations(next),updatedAt:new Date().toISOString()};await saveVatWorkspace(state,context);store.settings.vatWorkspace=state;await viewVat(readOnly);}catch(e){if($(errorId))$(errorId).textContent=e?.message||"Sauvegarde impossible.";}};
 $("vop-save")?.addEventListener("click",async()=>{const s=normalizeVatOperations(workspace()),r=createVatOperation({direction:$("vop-dir").value,date:$("vop-date").value,reference:$("vop-ref").value,counterparty:$("vop-party").value,currency:$("vop-cur").value,baseAmount:$("vop-base").value,taxCode:$("vop-tax").value,taxDeductible:$("vop-ded").value==="yes"?true:$("vop-ded").value==="no"?false:null,eligibilityConfirmed:$("vop-elig").checked},{countryCode:countryCode()});if(!r.ok){$("vop-err").textContent=r.errors.join(" ");return;}if(s.operations.some(x=>x.reference.toLowerCase()===r.operation.reference.toLowerCase()&&x.direction===r.operation.direction)){$("vop-err").textContent="Référence déjà utilisée.";return;}await save({...s,operations:[...s.operations,r.operation]},"vop-err");});
 $("vset-save")?.addEventListener("click",async()=>{const s=normalizeVatOperations(workspace()),r=recordVatSettlement(s,{operationId:$("vset-op").value,date:$("vset-date").value,amount:$("vset-amount").value,currency:$("vset-cur").value,method:$("vset-method").value,reference:$("vset-ref").value});if(!r.ok){$("vset-err").textContent=r.errors.join(" ");return;}await save(r.state,"vset-err");});
 $("vwh-save")?.addEventListener("click",async()=>{const s=normalizeVatOperations(workspace()),r=recordVatWithholding(s,{kind:$("vwh-kind").value,date:$("vwh-date").value,reference:$("vwh-ref").value,counterparty:$("vwh-party").value,baseAmount:$("vwh-base").value,amount:$("vwh-amount").value,currency:$("vwh-cur").value,operationId:$("vwh-op").value,certificateReference:$("vwh-cert").value});if(!r.ok){$("vwh-err").textContent=r.errors.join(" ");return;}await save(r.state,"vwh-err");});
 $("vrec-save")?.addEventListener("click",async()=>{const s=normalizeVatOperations(workspace()),r=reconcileVatSettlement(s,{settlementId:$("vrec-set").value,statementDate:$("vrec-date").value,statementAmount:$("vrec-amount").value,statementCurrency:$("vrec-cur").value,bankReference:$("vrec-ref").value});if(!r.ok){$("vrec-err").textContent=r.errors.join(" ");return;}await save(r.state,"vrec-err");});
 $("vrec-file")?.addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
   const sheets=await parseVatFile(file,{allSheets:true}),sheet=sheets.find(x=>x.rows?.length);
   if(!sheet)throw new Error("Aucune ligne de relevé trouvée.");
   const headers=Object.keys(sheet.rows[0]),map=suggestVatColumnMapping(headers);
   const mapped=applyVatColumnMapping(sheet.rows,map).map(row=>({date:String(row.date||""),amount:Number(String(row.baseAmount??"").replace(/\\s/g,"").replace(",",".")),currency:String(row.currency||"").toUpperCase(),reference:String(row.reference||"")}));
   const suggestions=suggestVatSettlementMatches(normalizeVatOperations(workspace()).settlements,mapped);
   const target=$("vrec-suggestions");
   target.innerHTML='<p>'+suggestions.length+' correspondance(s) exacte(s) ou ambiguë(s) détectée(s).</p>'+
    (suggestions.length?suggestions.map((item,index)=>'<div class="card"><strong>'+esc(item.reason)+'</strong><p>'+esc(item.bankRow.date)+' · '+money(item.bankRow.amount,item.bankRow.currency)+' · '+esc(item.bankRow.reference||"Sans référence")+'</p>'+
    (item.settlement?'<button type="button" data-vrec-match="'+index+'">Confirmer le rapprochement</button>':'<p class="warn">Correspondance ambiguë : '+(item.candidateIds?.length||0)+' règlements possibles. Sélection manuelle requise.</p>')+'</div>').join(""):'<p class="muted">Aucune correspondance exacte. Les écarts ne sont pas rapprochés automatiquement.</p>');
   target.querySelectorAll("[data-vrec-match]").forEach(button=>button.addEventListener("click",async()=>{
    const item=suggestions[Number(button.dataset.vrecMatch)],state=normalizeVatOperations(workspace());
    const result=reconcileVatSettlement(state,{settlementId:item.settlement.id,statementDate:item.bankRow.date,statementAmount:item.bankRow.amount,statementCurrency:item.bankRow.currency,bankReference:item.bankRow.reference||file.name});
    if(!result.ok){toast(result.errors.join(" "));return;}await save(result.state,"vrec-err");
   }));
  }catch(error){toast(error?.message||"Analyse du relevé impossible.");}
 });
}

function vatIntelligencePanel(intelligence, readOnly, demo) {
  const rows = intelligence.currencies.map(currency => {
    const metric = intelligence.metrics[currency], latest = metric.latest, previous = metric.previous;
    const change = metric.changePercent === null ? "—" : (metric.changePercent > 0 ? "+" : "") + metric.changePercent + " %";
    return '<tr><td><strong>'+esc(currency)+'</strong></td><td>'+money(latest.outputVat,currency)+'</td><td>'+money(latest.deductibleInputVat,currency)+'</td><td>'+money(latest.netVatPayable,currency)+'</td><td>'+esc(previous?.month||"—")+'</td><td>'+esc(change)+'</td></tr>';
  }).join("");
  const alerts = intelligence.alerts.map(item => '<article class="vat-insight-alert '+(item.severity==="warning"?"warning":"info")+'"><strong>'+esc(item.message)+'</strong><p class="muted">'+esc(item.detail)+'</p></article>').join("");
  return '<section class="card vat-intelligence"><div class="row"><div><h2>Intelligence financière TVA</h2><p class="muted">Indicateurs calculés à partir des opérations et périodes enregistrées. Les devises restent séparées.</p></div><span class="tag">'+intelligence.summary.alertCount+' alerte(s)</span></div>'+
    '<div class="grid cols-3">'+kpi("Devises analysées",String(intelligence.summary.currencyCount))+kpi("Alertes à vérifier",String(intelligence.summary.warningCount),"Déclarations et échéances")+kpi("Variations notables",String(intelligence.alerts.filter(x=>x.code==="vat_net_change"||x.code==="vat_new_balance").length),"Écart descriptif ≥ 30 % ou nouveau solde")+'</div>'+
    '<h3>Comparatif par devise</h3><div class="table-wrap"><table><thead><tr><th>Devise</th><th>TVA collectée</th><th>TVA déductible</th><th>TVA nette</th><th>Mois précédent</th><th>Variation nette</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6">Aucune donnée disponible sur cette année.</td></tr>')+'</tbody></table></div>'+
    '<h3>Alertes et points de vigilance</h3>'+(alerts||'<p class="ok-msg">Aucune alerte descriptive détectée.</p>')+
    '<h3>Assistant conversationnel TVA</h3><p class="muted">Interrogez les données de ce registre : montants, évolutions, déclarations et échéances. Les réponses sont fondées sur les informations enregistrées et ne remplacent pas une validation fiscale.</p>'+
    '<div id="vat-assistant-history" class="vat-assistant-history" aria-live="polite">'+vatAssistantHistory.map(item=>'<div class="vat-assistant-message '+(item.role==="user"?"user":"assistant")+'"><strong>'+(item.role==="user"?"Vous":"MIZANE TVA")+'</strong><p>'+esc(item.text).replace(/\n/g,"<br>")+'</p></div>').join("")+'</div>'+
    '<form id="vat-assistant-form" class="vat-assistant-form"><label for="vat-assistant-question">Votre question</label><div class="row"><input id="vat-assistant-question" type="text" maxlength="500" placeholder="Ex. Quelle est la TVA nette en MAD ?" required><button type="submit">Analyser</button></div></form>'+
    '<div class="actions"><button type="button" class="secondary small" data-vat-assistant-prompt="Résume les alertes et points de vigilance">Voir les alertes</button><button type="button" class="secondary small" data-vat-assistant-prompt="Quelles déclarations restent à valider ?">Déclarations à valider</button><button type="button" class="secondary small" data-vat-assistant-prompt="Quelles échéances approchent ?">Échéances à venir</button></div>'+
    (demo?'<p class="muted">Mode démonstration : réponses et données fictives, aucune sauvegarde.</p>':readOnly?'<p class="muted">Mode consultation : l’assistant analyse les données sans les modifier.</p>':'')+
    '</section>';
}
function bindVatIntelligence(intelligence, context) {
  const form=document.getElementById("vat-assistant-form"),input=document.getElementById("vat-assistant-question"),historyBox=document.getElementById("vat-assistant-history");
  const renderHistory=()=>{
    if(historyBox)historyBox.innerHTML=vatAssistantHistory.map(item=>'<div class="vat-assistant-message '+(item.role==="user"?"user":"assistant")+'"><strong>'+(item.role==="user"?"Vous":"MIZANE TVA")+'</strong><p>'+esc(item.text).replace(/\n/g,"<br>")+'</p></div>').join("");
    if(historyBox)historyBox.scrollTop=historyBox.scrollHeight;
  };
  const ask=async question=>{
    const text=String(question||"").trim();if(!text)return;
    const previous=vatAssistantHistory.map(item=>({role:item.role,content:item.text}));
    vatAssistantHistory=[...vatAssistantHistory,{role:"user",text},{role:"assistant",text:"Analyse en cours…"}].slice(-14);
    renderHistory();
    if(input)input.value="";
    const state=workspace();
    const fallback=answerVatQuestion(text,intelligence,{declarations:state.declarations||[],deadlines:state.deadlines||[],periodLabel:state.selectedMonth||""});
    let answer=fallback;
    if(context?.mode==="cloud"){
      const prompt=[
        "Tu es l'assistant conversationnel MIZANE TVA. Réponds en français, avec précision et pédagogie.",
        "Utilise exclusivement les données agrégées ci-dessous et l'historique de conversation. Ne fabrique aucun taux, montant, justificatif, statut, délai ou obligation fiscale.",
        "Ne donne pas de conclusion juridique certaine. Si une question nécessite une règle nationale non fournie, indique qu'il faut consulter le référentiel et la source officielle applicable.",
        "Ne mélange jamais les devises. Si plusieurs devises sont présentes et que la question n'en précise aucune, demande laquelle analyser.",
        "Les variations et alertes sont descriptives et ne prouvent pas une anomalie. Aucun dépôt, paiement, virement ou écriture comptable ne peut être effectué par l'assistant.",
        "Contexte du registre TVA (agrégats et statuts uniquement) :",
        JSON.stringify({countryCode:countryCode(),countryName:getTaxCountryProfile(countryCode()).countryName,year:intelligence.year,currencies:intelligence.currencies,metrics:intelligence.metrics,alerts:intelligence.alerts,declarations:(state.declarations||[]).map(item=>({countryCode:item.countryCode,period:item.startDate+" / "+item.endDate,currency:item.currency,status:item.status,totals:item.totals})),deadlines:(state.deadlines||[]).map(item=>({title:item.title,dueDate:item.dueDate,status:item.status,sourceLabel:item.sourceLabel}))})
      ].join("\n");
      try{answer=await chatWithContext(store,prompt,previous,text);}
      catch(error){answer="Mode local de secours (assistant IA non disponible) : "+fallback+(error?.message?"\n\nConnexion IA : "+error.message:"");}
    }else{
      answer="Mode local : "+fallback+" Pour activer les réponses IA étendues, connectez l'espace entreprise et configurez un fournisseur IA dans les paramètres MIZANE.";
    }
    vatAssistantHistory=vatAssistantHistory.slice(0,-1).concat({role:"assistant",text:String(answer||fallback)}).slice(-12);
    renderHistory();
  };
  form?.addEventListener("submit",event=>{event.preventDefault();ask(input?.value);});
  document.querySelectorAll("[data-vat-assistant-prompt]").forEach(button=>button.addEventListener("click",()=>ask(button.dataset.vatAssistantPrompt)));
}
function declarationStatusLabel(status) {
  return ({ draft: "Brouillon", review_required: "À vérifier", validated: "Validée", filed: "Déposée", partially_paid: "Partiellement payée", paid: "Payée" })[status] || status;
}
function vatDeclarationsPanel(report, range, profile, readOnly, demo) {
  const state = workspace(), declarations = Array.isArray(state.declarations) ? state.declarations : [];
  const deadlines = Array.isArray(state.deadlines) ? state.deadlines : [];
  const statusClass = status => ["paid","filed","validated"].includes(status) ? "tag" : "tag amber";
  const declarationRows = declarations.slice().sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||""))).map(item => {
    const paid = (item.payments||[]).reduce((sum,p)=>sum+Number(p.amount||0),0);
    const due = Math.max(0,Number(item.totals?.netVatPayable||0)-paid);
    const actions = readOnly || demo ? '<p class="muted">Consultation seule.</p>' :
      ((["draft","review_required"].includes(item.status) ? '<label><input type="checkbox" id="vat-decl-ack-'+esc(item.id)+'"> J’ai contrôlé les montants et pris connaissance des avertissements.</label><button type="button" data-vat-decl-validate="'+esc(item.id)+'">Valider la déclaration</button>' : '') +
      (item.status === "validated" ? '<div class="grid cols-2"><label>Date de dépôt manuel<input type="date" id="vat-decl-file-date-'+esc(item.id)+'"></label><label>Référence / accusé de dépôt<input id="vat-decl-file-ref-'+esc(item.id)+'"></label></div><button type="button" data-vat-decl-file="'+esc(item.id)+'">Enregistrer le dépôt manuel</button>' : '') +
      (["validated","filed","partially_paid"].includes(item.status) && due > 0 ? '<div class="grid cols-2"><label>Date du paiement<input type="date" id="vat-decl-pay-date-'+esc(item.id)+'"></label><label>Montant payé<input type="number" min="0.01" step="0.01" id="vat-decl-pay-amount-'+esc(item.id)+'"></label><label>Référence du paiement<input id="vat-decl-pay-ref-'+esc(item.id)+'"></label><label>Mode<select id="vat-decl-pay-method-'+esc(item.id)+'"><option value="bank">Banque</option><option value="cash">Caisse</option><option value="other">Autre</option></select></label></div><button type="button" data-vat-decl-pay="'+esc(item.id)+'">Enregistrer le paiement</button>' : '') +
      '<button type="button" class="secondary" data-vat-decl-print="'+esc(item.id)+'">PDF / imprimer</button>');
    return '<article class="card"><div class="row"><div><strong>'+esc(item.countryName||item.countryCode)+' · '+esc(item.startDate)+' au '+esc(item.endDate)+' · '+esc(item.currency)+'</strong><p class="muted">Référentiel '+esc(item.rulesVersion||"non précisé")+' · Moteur '+esc(item.engineVersion||"")+'</p></div><span class="'+statusClass(item.status)+'">'+esc(declarationStatusLabel(item.status))+'</span></div>'+
      '<div class="grid cols-3">'+kpi("TVA collectée",money(item.totals?.outputVat,item.currency))+kpi("TVA déductible",money(item.totals?.deductibleInputVat,item.currency))+kpi("TVA nette",money(item.totals?.netVatPayable,item.currency))+'</div>'+
      '<p class="muted">Paiements enregistrés : '+money(paid,item.currency)+' · Solde : '+money(due,item.currency)+'</p>'+
      (item.warnings?.length?'<ul class="warn">'+item.warnings.map(w=>'<li>'+esc(w)+'</li>').join("")+'</ul>':'')+
      (item.filingReference?'<p class="muted">Dépôt : '+esc(item.filingReference)+' · '+esc(item.filedAt||"")+'</p>':'')+
      (item.payments?.length?'<ul>'+item.payments.map(p=>'<li>'+esc(p.date)+' · '+money(p.amount,item.currency)+' · '+esc(p.reference)+'</li>').join("")+'</ul>':'')+
      '<div class="actions">'+actions+'</div><p id="vat-decl-error-'+esc(item.id)+'" class="errors"></p></article>';
  }).join("");
  const deadlineRows = deadlines.slice().sort((a,b)=>String(a.dueDate).localeCompare(String(b.dueDate))).map(item =>
    '<tr><td>'+esc(item.dueDate)+'</td><td>'+esc(item.title)+'</td><td>'+esc(item.periodLabel||"—")+'</td><td>'+esc(item.status==="completed"?"Clôturée":"À traiter")+'</td><td><a href="'+esc(item.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(item.sourceLabel)+'</a></td><td>'+(!readOnly&&!demo&&item.status!=="completed"?'<button type="button" class="small" data-vat-deadline-done="'+esc(item.id)+'">Clôturer</button>':'—')+'</td></tr>'
  ).join("");
  const canCreate = !readOnly && !demo && report?.ok && ["active","review_required"].includes(profile.status);
  return '<section class="card"><h2>Déclarations fiscales</h2><p class="muted">Chaque devise produit un dossier distinct. Les montants et le référentiel sont figés dans un instantané archivé ; une correction ultérieure nécessite une nouvelle version, sans écraser l’historique.</p>'+
    (canCreate?'<button id="vat-declaration-create">Préparer la déclaration de cette période</button>':!report?.ok?'<p class="warn">Le rapport de la période doit être exploitable avant de préparer une déclaration.</p>':profile.status==="review_required"?'<p class="warn">Le référentiel est en revue juridique : le brouillon sera soumis à confirmation renforcée.</p>':profile.status!=="active"?'<p class="warn">Référentiel non activé : création bloquée.</p>':'<p class="muted">Accès en lecture seule ou démonstration.</p>')+
    '<p id="vat-declaration-message" class="errors"></p>'+(declarationRows||'<p class="muted">Aucune déclaration archivée pour le moment.</p>')+
    '<h2>Calendrier fiscal et échéances</h2><p class="muted">Aucune date légale n’est supposée par MIZANE. Ajoutez une échéance après vérification de la source officielle applicable à votre pays et à votre régime.</p>'+
    (!readOnly&&!demo?'<details><summary>Ajouter une échéance vérifiée</summary><div class="grid cols-2"><label>Intitulé<input id="vat-deadline-title" placeholder="Ex. Déclaration TVA — période ..."></label><label>Date limite<input id="vat-deadline-date" type="date"></label><label>Période concernée<input id="vat-deadline-period" placeholder="Ex. Janvier 2026"></label><label>Source officielle / juridique<input id="vat-deadline-source" placeholder="Nom de l’autorité ou du texte"></label><label>URL de la source<input id="vat-deadline-url" type="url" placeholder="https://..."></label></div><p id="vat-deadline-error" class="errors"></p><button id="vat-deadline-add">Enregistrer l’échéance</button></details>':'<p class="muted">Accès en lecture seule.</p>')+
    '<div class="table-wrap"><table><thead><tr><th>Date limite</th><th>Obligation</th><th>Période</th><th>État</th><th>Source</th><th>Action</th></tr></thead><tbody>'+(deadlineRows||'<tr><td colspan="6">Aucune échéance enregistrée.</td></tr>')+'</tbody></table></div>'+
    '<p class="muted">Le suivi des paiements est manuel : MIZANE enregistre les références et montants saisis, sans initier de virement ni de prélèvement.</p></section>';
}
function bindVatDeclarations(report, range, profile, context, readOnly, demo) {
  if (readOnly || demo) return;
  const $ = id => document.getElementById(id);
  const role = context?.mode === "cloud" ? context.role : "admin";
  const persist = async (next, errorTarget) => {
    try {
      const state = { ...workspace(), ...next, updatedAt: new Date().toISOString() };
      await saveVatWorkspace(state, context);
      store.settings.vatWorkspace = state;
      await viewVat(readOnly);
    } catch (error) {
      const target = $(errorTarget);
      if (target) target.textContent = error?.message || "Enregistrement impossible.";
      else toast(error?.message || "Enregistrement impossible.");
    }
  };
  $("vat-declaration-create")?.addEventListener("click", async () => {
    const result = buildVatDeclarationDrafts({ report, countryCode: countryCode(), countryName: profile.countryName,
      profileStatus: profile.status, rulesVersion: profile.rulesVersion, engineVersion: "TAX-"+TAX_ENGINE_VERSION,
      startDate: range.start, endDate: range.end, periodicity: workspace().period || "month" });
    const target = $("vat-declaration-message");
    if (!result.ok) { if(target)target.textContent=result.errors.join(" "); return; }
    const existing = workspace().declarations || [];
    const fresh = result.declarations.filter(d => !existing.some(x => x.countryCode===d.countryCode && x.currency===d.currency && x.startDate===d.startDate && x.endDate===d.endDate));
    if (!fresh.length) { if(target)target.textContent="Une déclaration existe déjà pour cette période et cette devise."; return; }
    await persist({ declarations:[...existing,...fresh] }, "vat-declaration-message");
  });
  document.querySelectorAll("[data-vat-decl-validate]").forEach(button => button.addEventListener("click", async () => {
    const current = (workspace().declarations||[]).find(x=>x.id===button.dataset.vatDeclValidate);
    const result = validateVatDeclaration(current,{actorRole:role,actorId:context?.userId||"local",acknowledgeWarnings:$("vat-decl-ack-"+current?.id)?.checked===true});
    if(!result.ok){const target=$("vat-decl-error-"+current?.id);if(target)target.textContent=result.errors.join(" ");return;}
    await persist({declarations:workspace().declarations.map(x=>x.id===current.id?result.declaration:x)},"vat-decl-error-"+current.id);
  }));
  document.querySelectorAll("[data-vat-decl-file]").forEach(button => button.addEventListener("click", async () => {
    const current=(workspace().declarations||[]).find(x=>x.id===button.dataset.vatDeclFile);
    const result=markVatDeclarationFiled(current,{actorRole:role,filingDate:$("vat-decl-file-date-"+current?.id)?.value,filingReference:$("vat-decl-file-ref-"+current?.id)?.value});
    if(!result.ok){const target=$("vat-decl-error-"+current?.id);if(target)target.textContent=result.errors.join(" ");return;}
    await persist({declarations:workspace().declarations.map(x=>x.id===current.id?result.declaration:x)},"vat-decl-error-"+current.id);
  }));
  document.querySelectorAll("[data-vat-decl-pay]").forEach(button => button.addEventListener("click", async () => {
    const current=(workspace().declarations||[]).find(x=>x.id===button.dataset.vatDeclPay);
    const result=recordVatDeclarationPayment(current,{date:$("vat-decl-pay-date-"+current?.id)?.value,amount:$("vat-decl-pay-amount-"+current?.id)?.value,reference:$("vat-decl-pay-ref-"+current?.id)?.value,method:$("vat-decl-pay-method-"+current?.id)?.value});
    if(!result.ok){const target=$("vat-decl-error-"+current?.id);if(target)target.textContent=result.errors.join(" ");return;}
    await persist({declarations:workspace().declarations.map(x=>x.id===current.id?result.declaration:x),payments:[...(workspace().payments||[]),result.payment]},"vat-decl-error-"+current.id);
  }));
  document.querySelectorAll("[data-vat-decl-print]").forEach(button => button.addEventListener("click", () => {
    const item=(workspace().declarations||[]).find(x=>x.id===button.dataset.vatDeclPrint);if(!item)return;
    printHTML("Déclaration MIZANE TVA",'<div class="print-head">'+esc(item.countryName)+' — Déclaration TVA</div><p>Période : '+esc(item.startDate)+' au '+esc(item.endDate)+' · Devise : '+esc(item.currency)+'</p><table><tbody><tr><th>TVA collectée</th><td>'+money(item.totals.outputVat,item.currency)+'</td></tr><tr><th>TVA déductible</th><td>'+money(item.totals.deductibleInputVat,item.currency)+'</td></tr><tr><th>TVA nette</th><td>'+money(item.totals.netVatPayable,item.currency)+'</td></tr></tbody></table><p>État : '+esc(declarationStatusLabel(item.status))+'</p><p>Référentiel : '+esc(item.rulesVersion)+' · Moteur : '+esc(item.engineVersion)+'</p><p>Ce document est un dossier de préparation. Le dépôt doit être effectué manuellement auprès de l’autorité compétente.</p>');
  }));
  $("vat-deadline-add")?.addEventListener("click", async () => {
    const result=createVatDeadline({title:$("vat-deadline-title").value,dueDate:$("vat-deadline-date").value,countryCode:countryCode(),periodLabel:$("vat-deadline-period").value,sourceLabel:$("vat-deadline-source").value,sourceUrl:$("vat-deadline-url").value});
    if(!result.ok){$("vat-deadline-error").textContent=result.errors.join(" ");return;}
    await persist({deadlines:[...(workspace().deadlines||[]),result.deadline]},"vat-deadline-error");
  });
  document.querySelectorAll("[data-vat-deadline-done]").forEach(button=>button.addEventListener("click",async()=>{
    const current=(workspace().deadlines||[]).find(x=>x.id===button.dataset.vatDeadlineDone),result=completeVatDeadline(current,{actorRole:role});
    if(!result.ok){toast(result.errors.join(" "));return;}
    await persist({deadlines:workspace().deadlines.map(x=>x.id===current.id?result.deadline:x)},"vat-deadline-error");
  }));
}
function reportTable(report) {
  if (!report.rows?.length) return '<p class="muted">Aucune opération TVA enregistrée pour cette période.</p>';
  return '<div class="table-wrap"><table><thead><tr><th>Sens</th><th>Traitement</th><th>Taux</th><th>Base HT</th><th>TVA</th><th>TVA déductible</th><th>Devise</th></tr></thead><tbody>' +
    report.rows.map(row => '<tr><td>' + (row.direction === "sales" ? "Collectée" : "Achats") + '</td><td>' + esc(row.label) + '</td><td class="num">' + row.rate + ' %</td><td class="num">' + money(row.baseAmount, row.currency) + '</td><td class="num">' + money(row.taxAmount, row.currency) + '</td><td class="num">' + money(row.deductibleTax, row.currency) + '</td><td>' + esc(row.currency) + '</td></tr>').join("") +
    '</tbody></table></div>';
}
function monthChart(series, currency) {
  const rows = series.months.map(item => ({ month: item.month, value: Number(item.byCurrency?.[currency]?.netVatPayable || 0) }));
  const max = Math.max(1, ...rows.map(item => Math.abs(item.value)));
  return '<div class="vat-month-chart">' + rows.map(item => '<div class="vat-month-row"><span>' + esc(item.month.slice(5)) + '</span><div class="vat-month-track"><div class="vat-month-fill" style="width:' + Math.max(0, Math.min(100, Math.abs(item.value) / max * 100)) + '%"></div></div><strong>' + esc(money(item.value, currency)) + '</strong></div>').join("") + '</div>';
}
function csvTemplate() {
  const rows = [
    ["direction","date","reference","currency","baseAmount","taxRate","taxCode","taxDeductible","eligibilityConfirmed"],
    ["sales","2026-01-15","FAC-001","MAD","1000","20","","",""],
    ["purchases","2026-01-20","ACH-001","MAD","200","20","","true",""],
  ];
  const content = rows.map(row => row.join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "modele-import-mizane-tva.csv"; link.click();
  URL.revokeObjectURL(url);
}
function bindVat(readOnly, report, range, context) {
  document.getElementById("vat-demo-toggle")?.addEventListener("click", () => { demoMode = !demoMode; viewVat(readOnly); });
  document.getElementById("vat-period")?.addEventListener("change", () => viewVat(readOnly));
  document.getElementById("vat-month")?.addEventListener("change", () => viewVat(readOnly));
  document.getElementById("vat-import-template")?.addEventListener("click", csvTemplate);
  document.getElementById("vat-print")?.addEventListener("click", () => {
    const rows = report.rows.map(row => '<tr><td>' + esc(row.direction === "sales" ? "TVA collectée" : "TVA achats") + '</td><td>' + esc(row.label) + '</td><td>' + row.rate + ' %</td><td>' + money(row.baseAmount, row.currency) + '</td><td>' + money(row.taxAmount, row.currency) + '</td><td>' + money(row.deductibleTax, row.currency) + '</td></tr>').join("");
    printHTML("Rapport MIZANE TVA", '<h2>Période ' + esc(range.start) + ' au ' + esc(range.end) + '</h2><table><thead><tr><th>Sens</th><th>Traitement</th><th>Taux</th><th>Base HT</th><th>TVA</th><th>Déductible</th></tr></thead><tbody>' + rows + '</tbody></table><p>Simulation de gestion — vérifier le référentiel et les obligations locales avant déclaration.</p>');
  });
  document.getElementById("vat-export")?.addEventListener("click", () => {
    const lines = [["direction","tax_code","rate","base_amount","tax_amount","deductible_amount","currency"]];
    for (const row of report.rows) lines.push([row.direction,row.taxCode || "",row.rate,row.baseAmount,row.taxAmount,row.deductibleTax,row.currency]);
    const csv = "\uFEFF" + lines.map(row => row.map(value => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = "rapport-tva-" + range.start + "-" + range.end + ".csv"; link.click(); URL.revokeObjectURL(url);
  });
  const input = document.getElementById("vat-import-file");
  input?.addEventListener("change", async () => {
    const file=input.files?.[0];if(!file)return;
    if(!/\\.(csv|xlsx)$/i.test(file.name)){toast("Format non pris en charge. Choisissez un fichier CSV ou XLSX.");input.value="";return;}
    try{
      const sheets=await parseVatFile(file,{allSheets:true});
      const usable=sheets.filter(sheet=>Array.isArray(sheet.rows)&&sheet.rows.length);
      if(!usable.length){toast("Aucune ligne exploitable dans le classeur.");return;}
      window.__mizaneVatImportSheets=usable;window.__mizaneVatImportFileName=file.name;
      const box=document.getElementById("vat-import-preview");if(!box)return;
      let selected=0,mapping=suggestVatColumnMapping(Object.keys(usable[0].rows[0]||{}));
      const fields=[["direction","Sens / type"],["date","Date"],["reference","Référence facture"],["currency","Devise"],["baseAmount","Montant HT"],["taxCode","Code TVA"],["taxRate","Taux TVA"],["taxDeductible","TVA déductible"],["eligibilityConfirmed","Éligibilité confirmée"]];
      const render=()=>{
        const sheet=usable[selected],headers=Object.keys(sheet.rows[0]||{});
        const options='<option value="">— Non associé —</option>'+headers.map(h=>'<option value="'+esc(h)+'">'+esc(h)+'</option>').join("");
        const selects=fields.map(([key,label])=>'<label>'+label+'<select data-vat-map="'+key+'">'+options+'</select></label>').join("");
        box.innerHTML='<h3>Assistant d’importation</h3><p>'+esc(file.name)+' · '+usable.length+' feuille(s) détectée(s). Choisissez une feuille et vérifiez la correspondance des colonnes avant validation.</p>'+
          '<label>Feuille du classeur<select id="vat-import-sheet">'+usable.map((s,i)=>'<option value="'+i+'">'+esc(s.name)+' ('+s.rows.length+' lignes)</option>').join("")+'</select></label>'+
          '<div class="grid cols-2">'+selects+'</div><div id="vat-import-result"></div>';
        box.querySelector("#vat-import-sheet").value=String(selected);
        for(const [key] of fields){const select=box.querySelector('[data-vat-map="'+key+'"]');select.value=mapping[key]||"";select.addEventListener("change",()=>{mapping={...mapping,[key]:select.value};preview();});}
        box.querySelector("#vat-import-sheet").addEventListener("change",event=>{selected=Number(event.target.value);mapping=suggestVatColumnMapping(Object.keys(usable[selected].rows[0]||{}));render();preview();});
        preview();
      };
      const preview=()=>{
        const sheet=usable[selected],mapped=applyVatColumnMapping(sheet.rows,mapping),data=documents();
        const existing=[...data.sales.map(doc=>({...doc,direction:"sales"})),...data.purchases.map(doc=>({...doc,direction:"purchases"})),...data.imported,...workspace().importedDocuments];
        const result=importVatRows(mapped,{countryCode:countryCode(),existingDocuments:existing});
        window.__mizaneVatImportPreview={...result,sheetName:sheet.name,columnMapping:{...mapping}};
        const target=box.querySelector("#vat-import-result");if(!target)return;
        target.innerHTML='<p>'+esc(result.message)+'</p><p>'+result.importedRows+' ligne(s) acceptée(s), '+result.skippedRows+' ignorée(s), '+result.documentCount+' facture(s) regroupée(s).</p>'+
          (result.errors.length?'<ul class="errors">'+result.errors.map(item=>'<li>Ligne '+item.row+' : '+esc(item.messages.join(" "))+'</li>').join("")+'</ul>':"")+
          (result.warnings.length?'<ul class="warn">'+result.warnings.map(item=>'<li>Ligne '+item.row+' : '+esc(item.message)+'</li>').join("")+'</ul>':"")+
          (result.documents.length?'<button id="vat-import-confirm" type="button" '+(result.errors.length?'disabled':'')+'>Enregistrer les lignes valides</button>':"");
        target.querySelector("#vat-import-confirm")?.addEventListener("click",async()=>{
          const current=window.__mizaneVatImportPreview;if(!current?.ok){toast("Corrigez les erreurs avant l'enregistrement.");return;}
          const previous=workspace(),nextState={...previous,importedDocuments:[...previous.importedDocuments,...current.documents],
            importHistory:[...previous.importHistory,{fileName:file.name,sheetName:current.sheetName,columnMapping:current.columnMapping,importedRows:current.importedRows,documentCount:current.documentCount,importedAt:new Date().toISOString()}],updatedAt:new Date().toISOString()};
          try{await saveVatWorkspace(nextState,context);toast(context?.mode==="cloud"?"Import TVA enregistré dans le coffre cloud de l’entreprise.":"Import TVA enregistré sur cet appareil.");await viewVat(readOnly);}
          catch(error){toast(error?.message||"Enregistrement TVA impossible.");}
        });
      };
      render();
    }catch(error){toast(error?.message||"Lecture du fichier impossible.");}
  });
}
export async function viewVat(readOnly = false) {
  const requestedMonth = document.getElementById("vat-month")?.value || workspace().selectedMonth || currentMonth();
  const requestedPeriod = document.getElementById("vat-period")?.value || workspace().period || "month";
  $app.innerHTML = '<section class="card"><p>Chargement du registre TVA sécurisé…</p></section>';
  let loaded;
  try { loaded = await ensureVatWorkspace(); }
  catch (error) {
    $app.innerHTML = '<section class="card"><h2>Accès au registre TVA impossible</h2><p class="error">' + esc(error?.message || "Erreur de chargement.") + '</p><button id="vat-retry" type="button">Réessayer</button></section>';
    document.getElementById("vat-retry")?.addEventListener("click", () => { viewVat(readOnly); });
    return;
  }
  const context = loaded.context;
  readOnly = readOnly || context?.canWrite === false;
  const profile = getTaxCountryProfile(countryCode());
  const month = requestedMonth;
  const period = requestedPeriod;
  const range = periodRange(month, period) || monthRange(currentMonth());
  const applicableRules = (profile.rules || []).filter(rule =>
    rule.taxType === "VAT" && rule.validFrom <= range.end && (!rule.validTo || rule.validTo >= range.start)
  );
  const legalSources = (profile.legalSources || []).slice(0, 5);
  const rulesSummary = applicableRules.length
    ? applicableRules.map(rule => '<tr><td>' + esc(rule.code) + '</td><td>' + esc(String(rule.rate) + ' %') + '</td><td>' + esc(rule.treatment) + '</td><td>' + esc(rule.legalReference || 'Référence à compléter') + '</td></tr>').join("")
    : '<tr><td colspan="4">Aucune règle TVA active sur cette période.</td></tr>';
  const sourcesSummary = legalSources.length
    ? '<ul>' + legalSources.map(source => '<li><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.label) + '</a></li>').join("") + '</ul>'
    : '<p class="muted">Aucune source juridique publiée pour ce pays.</p>';
  const profileStatusLabel = profile.status === "active" ? "Actif" : profile.status === "review_required" ? "Revue juridique requise" : profile.status === "research_required" ? "Calculs bloqués — recherche requise" : "Non configuré";
  const jurisdictionProfiles = listTaxCountryProfiles();
  const activeVatCountries = jurisdictionProfiles.filter(item => item.vatEnabled && item.vatRulesCount > 0 && item.status === "active");
  const reviewVatCountries = jurisdictionProfiles.filter(item => item.vatEnabled && item.vatRulesCount > 0 && item.status === "review_required");
  const blockedVatCountries = jurisdictionProfiles.filter(item => !item.vatEnabled || item.vatRulesCount === 0 || item.status === "research_required");
  const coverageRows = jurisdictionProfiles.map(item => {
    const state = item.status === "active" && item.vatEnabled && item.vatRulesCount > 0 ? "Actif"
      : item.status === "review_required" && item.vatEnabled && item.vatRulesCount > 0 ? "Revue juridique"
      : "Bloqué / non configuré";
    return '<tr><td>' + esc(item.countryName) + ' (' + esc(item.countryCode) + ')</td><td>' + esc(item.currency || "—") + '</td><td>' + esc(item.rulesVersion || "—") + '</td><td>' + esc(String(item.vatRulesCount)) + '</td><td>' + esc(state) + '</td></tr>';
  }).join("");
  const data = documents();
  workspace().selectedMonth = month;
  workspace().period = period;
  const report = reportFor(range);
  const series = buildVatMonthlySeries({
    countryCode: countryCode(), year: Number(month.slice(0, 4)),
    salesDocuments: data.sales, purchaseDocuments: data.purchases, importedDocuments: data.imported,
  });
  const currencies = Object.entries(report.byCurrency || {});
  const totalDocs = report.documentsCount || 0;
  const warnings = (report.warnings || []).slice(0, 6);
  const intelligence = buildVatIntelligence({ series, declarations: workspace().declarations || [], deadlines: workspace().deadlines || [] });
  const totals = currencies.map(([currency, value]) =>
    '<section class="card"><h3>' + esc(currency) + '</h3><div class="grid cols-3">' +
    kpi("TVA collectée", money(value.outputVat, currency)) +
    kpi("TVA déductible", money(value.deductibleInputVat, currency)) +
    kpi(value.netVatPayable >= 0 ? "TVA nette à payer" : "Crédit de TVA", money(Math.abs(value.netVatPayable), currency)) +
    '</div></section>').join("");
  $app.innerHTML = '<h1>MIZANE TVA</h1>' +
    '<section class="card vat-hero"><div><p class="muted">GESTION FISCALE ET PILOTAGE</p><h2>' + esc(profile.countryName) + ' · ' + esc(profile.currency) + '</h2><p>Suivi des opérations, contrôles et préparation de vos déclarations.</p><button id="vat-demo-toggle" type="button" class="secondary">' + (demoMode ? "Quitter la démonstration" : "Voir la démonstration") + '</button></div><div class="vat-period-controls"><label for="vat-period">Périodicité d’analyse</label><select id="vat-period"><option value="month" ' + (period === "month" ? "selected" : "") + '>Mois</option><option value="quarter" ' + (period === "quarter" ? "selected" : "") + '>Trimestre</option><option value="year" ' + (period === "year" ? "selected" : "") + '>Année</option></select><label for="vat-month">Mois de référence</label><input id="vat-month" type="month" value="' + month + '"></div></section>' +
    '<section class="grid cols-3">' +
    kpi("Opérations analysées", String(totalDocs), "Factures et avoirs inclus") +
    kpi("Lignes importées", String(data.imported.reduce((sum, doc) => sum + (doc.lines?.length || 0), 0)), "Imports autonomes") +
    kpi("État du référentiel", profileStatusLabel, profile.rulesVersion || "") +
    '</section>' +
    '<section class="card"><div class="row"><div><h2>Référentiel fiscal du pays</h2><p class="muted">' + esc(profile.authority || "Autorité fiscale non renseignée") + ' · Version ' + esc(profile.rulesVersion || "non définie") + ' · Effet au ' + esc(profile.rulesEffectiveFrom || "non précisé") + '</p></div><span class="tag">' + esc(profileStatusLabel) + '</span></div>' +
    '<p class="muted">Moteur ' + esc("TAX-" + TAX_ENGINE_VERSION) + ' · ' + String(applicableRules.length) + ' règle(s) TVA applicable(s) à la période sélectionnée.</p>' +
    '<div class="table-wrap"><table><thead><tr><th>Code</th><th>Taux</th><th>Traitement</th><th>Fondement juridique</th></tr></thead><tbody>' + rulesSummary + '</tbody></table></div>' +
    '<details><summary>Sources juridiques du référentiel</summary>' + sourcesSummary + '</details>' +
    (profile.status === "review_required" ? '<p class="warn">Référentiel en revue juridique : toute déclaration doit être vérifiée par un professionnel avant validation.</p>' : profile.status !== "active" ? '<p class="warn">Les calculs de ce pays ne sont pas activés tant que son référentiel n’est pas validé.</p>' : '') +
    '</section>' +
    '<section class="card"><h2>Couverture TVA des juridictions MIZANE</h2><div class="grid cols-3">' +
    kpi("Référentiels actifs", String(activeVatCountries.length), "Calculs disponibles") +
    kpi("En revue juridique", String(reviewVatCountries.length), "Validation complémentaire requise") +
    kpi("Bloqués / incomplets", String(blockedVatCountries.length), "Aucun calcul automatique autorisé") +
    '</div><details><summary>Consulter la couverture détaillée (' + String(jurisdictionProfiles.length) + ' juridictions)</summary><div class="table-wrap"><table><thead><tr><th>Pays</th><th>Devise</th><th>Version</th><th>Règles TVA</th><th>État</th></tr></thead><tbody>' + coverageRows + '</tbody></table></div></details><p class="muted">Un pays intégré dans MIZANE n’est pas automatiquement considéré comme fiscalement validé. Les juridictions bloquées restent exclues des calculs.</p></section>' +
    (demoMode ? '<section class="card"><p class="tag amber">Données fictives — démonstration sans enregistrement</p></section>' : "") + (report.ok ? totals : '<section class="card warn">' + esc((report.errors || ["Calcul TVA indisponible."]).join(" ")) + '</section>') +
    (intelligence.ok ? vatIntelligencePanel(intelligence, readOnly, demoMode) : '<section class="card warn">' + esc(intelligence.errors.join(" ")) + '</section>') +
    '<section class="card"><div class="row"><div><h2>Évolution mensuelle</h2><p class="muted">TVA nette calculée, ventilée par devise.</p></div></div>' +
    (series.ok ? currencies.map(([currency]) => '<h3>' + esc(currency) + '</h3>' + monthChart(series, currency)).join("") : '<p class="warn">' + esc((series.errors || []).join(" ")) + '</p>') + '</section>' +
    '<section class="card"><h2>Détail des opérations</h2>' + (report.ok ? reportTable(report) : "") + '<p class="muted">Les opérations à taux non qualifié, les taux conditionnels et les pièces manquantes doivent être revus avant toute déclaration.</p></section>' +
    vatOperationsPanel(readOnly, demoMode) +
    vatDeclarationsPanel(report, range, profile, readOnly, demoMode) +
    '<section class="card"><h2>Importation et archivage</h2><p>Importez les ventes et achats depuis un fichier CSV ou XLSX (première feuille). Les doublons sont ignorés et chaque ligne est contrôlée par le référentiel fiscal du pays.</p>' +
    (readOnly ? '<p class="muted">Accès en lecture seule.</p>' : demoMode ? '<p class="muted">Quittez la démonstration pour importer vos propres données.</p>' : '<div class="actions"><button id="vat-import-template" type="button" class="secondary">Télécharger le modèle CSV</button><label class="vat-file-label" for="vat-import-file">Choisir un fichier CSV / XLSX</label><input id="vat-import-file" type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"><button id="vat-print" type="button" class="secondary">Rapport PDF / impression</button><button id="vat-export" type="button" class="secondary">Exporter Excel-compatible CSV</button></div><div id="vat-import-preview"></div>') +
    '</section>' +
    '<section class="card"><h2>Contrôles et avertissements</h2>' +
    (warnings.length ? '<ul class="warn">' + warnings.map(item => '<li>' + esc(item.message) + '</li>').join("") + '</ul>' : '<p class="ok-msg">Aucune anomalie signalée par le moteur sur cette période.</p>') +
    '<p class="muted">MIZANE prépare les calculs ; la validation de la déclaration reste humaine. Aucun dépôt ni paiement automatique.</p></section>';
  const storageLabel = context?.mode === "cloud" ? "Coffre cloud sécurisé" : "Stockage local de cet appareil";
  const storageVersion = context?.mode === "cloud" ? "Version " + String(context.version || 0) + " · " + String(context.role || "membre") : "Non synchronisé";
  const storageBanner = '<section class="card"><div class="row"><div><strong>' + esc(storageLabel) + '</strong><p class="muted">' + esc(storageVersion) + '</p></div>' + (readOnly ? '<span class="tag">Lecture seule</span>' : '<span class="tag">Modification autorisée</span>') + '</div></section>';
  $app.innerHTML = storageBanner + $app.innerHTML;
  bindVat(readOnly, report, range, context);
  if (intelligence.ok) bindVatIntelligence(intelligence, context);
  bindVatOperations(readOnly, demoMode, context);
  bindVatDeclarations(report, range, profile, context, readOnly, demoMode);
}
