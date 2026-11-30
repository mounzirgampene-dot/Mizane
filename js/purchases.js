// MIZANE — Module Achats : fournisseurs, commandes, factures et réceptions partielles.
// Les données métier suivent la synchronisation cloud de la facturation ; les entrées physiques
// passent exclusivement par le moteur de stock serveur et ses identifiants idempotents.
import { store, $app, saveNow, esc, toast } from "./state.js";
import { hasActiveStockCompany, readCloudStock, postCloudStockDocument } from "./cloud-sync.js";
import { planSupplierInvoiceReceiptAllocation } from "./purchase-receipts.js";
import { buildSupplierInvoiceControlReport } from "./purchase-controls.js";
import { findDuplicateSupplierInvoice, validateSupplierInvoiceMetadata } from "./purchase-validation.js";
import { buildSupplierInvoiceJournalEntry, postSupplierInvoiceJournalEntry, buildSupplierPaymentJournalEntry, postSupplierPaymentJournalEntry } from "./purchase-accounting.js";
import { buildSupplierCreditNoteJournalEntry, postSupplierCreditNoteJournalEntry, planSupplierMultiInvoiceReconciliation, postSupplierMultiInvoicePaymentJournalEntry } from "./purchase-credit-notes.js";
import { supplierInvoiceTaxBreakdown } from "./purchase-tax.js";
import { suggestSupplierInvoiceAccounts } from "./purchase-account-mapping.js";
import { allAccounts } from "./plans.js";
import { addSupplierPaymentTerms, buildSupplierPayablesSchedule, supplierCashOutflowForecast } from "./supplier-payables.js";
import { prepareStockReplenishmentDraftLines } from "./stock-replenishment.js";
import { addDeliveryDays, buildPurchaseDeliveryDashboard, summarizePurchaseOrder } from "./purchase-delivery-tracking.js";

const today = () => new Date().toISOString().slice(0, 10);
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const round = value => Math.round((num(value) + Number.EPSILON) * 10000) / 10000;
const uuid = () => {
  if (!globalThis.crypto?.randomUUID) throw new Error("Ce navigateur ne permet pas de sécuriser l'identifiant de l'opération.");
  return globalThis.crypto.randomUUID();
};
const money = value => num(value).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let stockState = null;
let renderToken = 0;
const activeReceiptOperations = new Set();

function data() {
  if (!store.billing || typeof store.billing !== "object") store.billing = { documents: [], settings: {} };
  if (!store.billing.purchases || typeof store.billing.purchases !== "object") {
    store.billing.purchases = { suppliers: [], documents: [], nextId: 1, nextSupplierId: 1, nextOrderNumber: 1, nextInvoiceNumber: 1 };
  }
  const p = store.billing.purchases;
  p.suppliers ||= [];
  p.documents ||= [];
  p.nextId = Math.max(1, Number(p.nextId) || 1);
  p.nextSupplierId = Math.max(1, Number(p.nextSupplierId) || 1);
  p.nextOrderNumber = Math.max(1, Number(p.nextOrderNumber) || 1);
  p.nextInvoiceNumber = Math.max(1, Number(p.nextInvoiceNumber) || 1);
  p.nextPaymentId = Math.max(1, Number(p.nextPaymentId) || 1);
  for (const invoice of p.documents.filter(item => item.type === "invoice")) { invoice.payments ||= []; for (const payment of invoice.payments) p.nextPaymentId = Math.max(p.nextPaymentId, num(payment.id) + 1); }
  return p;
}
function persist(message) {
  saveNow();
  window.dispatchEvent(new Event("mizane:billing-changed"));
  if (message) toast(message);
}
function modal(html) {
  const dialog = document.getElementById("modal");
  const box = document.getElementById("modal-content");
  box.innerHTML = html;
  box.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => dialog.close()));
  dialog.showModal();
  return { dialog, box };
}
function supplierName(id) {
  return data().suppliers.find(item => String(item.id) === String(id))?.name || "Fournisseur inconnu";
}
function supplierInvoicePayable(invoice) { const tax=supplierInvoiceTaxBreakdown(invoice); return tax.ok ? tax.payable : round(num(invoice?.total)); }
function supplierInvoicePaid(invoice) { return round((invoice?.payments||[]).reduce((sum,payment)=>sum+num(payment.amount),0)); }
function supplierInvoiceBalance(invoice) { const credited=round((invoice?.creditNotes||[]).reduce((sum,note)=>sum+num(note.payableAmount??note.total),0)); return Math.max(0,round(supplierInvoicePayable(invoice)-supplierInvoicePaid(invoice)-credited)); }
function openSupplierMultiInvoiceReconciliation() {
  const p=data();
  const invoices=p.documents.filter(invoice=>invoice.type==="invoice"&&invoice.status==="validated"&&invoice.accountingPostedAt&&supplierInvoiceBalance(invoice)>0.001);
  if(invoices.length<2) return toast("Il faut au moins deux factures fournisseurs validées avec un solde dû.");
  const {box}=modal(`<h2>Règlement groupé de factures fournisseurs</h2>
    <p class="muted">Cette opération comptabilise un seul décaissement bancaire ou de caisse, puis l'affecte aux factures sélectionnées. Les écarts de change sont comptabilisés séparément.</p>
    <div class="grid cols-2">
      <div><label>Date du paiement</label><input id="psmr-date" type="date" value="${today()}"></div>
      <div><label>Référence bancaire / caisse</label><input id="psmr-reference" maxlength="120" required></div>
      <div><label>Montant total payé</label><input id="psmr-amount" type="number" min="0.01" step="0.01"></div>
      <div><label>Tolérance d'ajustement</label><input id="psmr-tolerance" type="number" min="0" step="0.01" value="0"><small class="muted">Si elle est utilisée, l'écart est appliqué à la dernière facture sélectionnée pour équilibrer exactement le règlement.</small></div>
      <div><label>Mode de paiement</label><select id="psmr-method"><option value="bank">Banque / virement</option><option value="cash">Caisse / espèces</option></select></div>
      <div><label>Taux de conversion du paiement</label><input id="psmr-rate" type="number" min="0.000001" step="0.000001" value="1"></div>
      <div><label>Compte bancaire / caisse</label><select id="psmr-treasury">${accountOptions("asset","","treasury")}</select></div>
      <div><label>Perte de change</label><select id="psmr-fx-loss">${accountOptions("expense")}</select></div>
      <div><label>Gain de change</label><select id="psmr-fx-gain">${accountOptions("income")}</select></div>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Choisir</th><th>Facture</th><th>Fournisseur</th><th>Devise</th><th>Solde dû</th><th>Affectation</th></tr></thead><tbody>${invoices.map(invoice=>`<tr data-reconcile-invoice="${invoice.id}"><td><input type="checkbox" class="psmr-check"></td><td>${esc(invoice.number)}</td><td>${esc(supplierName(invoice.supplierId))}</td><td>${esc(invoice.currency||"MAD")}</td><td>${money(supplierInvoiceBalance(invoice))}</td><td><input class="psmr-allocation" type="number" min="0" max="${supplierInvoiceBalance(invoice)}" step="0.01" value="0" disabled></td></tr>`).join("")}</tbody></table></div>
    <div id="psmr-error" class="errors"></div><div class="actions"><button id="psmr-save">Comptabiliser le règlement groupé</button><button class="secondary" data-close>Annuler</button></div>`);
  box.querySelectorAll("[data-reconcile-invoice]").forEach(row=>row.querySelector(".psmr-check").addEventListener("change",event=>{
    const input=row.querySelector(".psmr-allocation");
    input.disabled=!event.target.checked;
    if(event.target.checked&&num(input.value)<=0) input.value=String(Math.min(supplierInvoiceBalance(invoices.find(item=>String(item.id)===row.dataset.reconcileInvoice)),num(box.querySelector("#psmr-amount").value)));
  }));
  box.querySelector("#psmr-amount").addEventListener("input",()=>{
    const selected=[...box.querySelectorAll("[data-reconcile-invoice]")].filter(row=>row.querySelector(".psmr-check").checked);
    if(selected.length===1&&num(selected[0].querySelector(".psmr-allocation").value)<=0) selected[0].querySelector(".psmr-allocation").value=box.querySelector("#psmr-amount").value;
  });
  box.querySelector("#psmr-save").addEventListener("click",()=>{
    const error=box.querySelector("#psmr-error");
    const reference=box.querySelector("#psmr-reference").value.trim();
    if(!reference){error.textContent="La référence du paiement est obligatoire.";return;}
    p.reconciliations ||= [];
    if(p.reconciliations.some(item=>String(item.reference||"").toLowerCase()===reference.toLowerCase())){error.textContent="Cette référence de paiement est déjà rapprochée.";return;}
    const allocations=[...box.querySelectorAll("[data-reconcile-invoice]")].filter(row=>row.querySelector(".psmr-check").checked).map(row=>({invoiceId:String(row.dataset.reconcileInvoice),amount:num(row.querySelector(".psmr-allocation").value)}));
    const first=allocations.length?invoices.find(item=>String(item.id)===String(allocations[0].invoiceId)):null;
    const payment={date:box.querySelector("#psmr-date").value,reference,amount:num(box.querySelector("#psmr-amount").value),currency:first?.currency||"MAD",method:box.querySelector("#psmr-method").value,exchangeRate:num(box.querySelector("#psmr-rate").value)};
    const tolerance=num(box.querySelector("#psmr-tolerance").value);
    const plan=planSupplierMultiInvoiceReconciliation(invoices,allocations,payment,{tolerance});
    if(!plan.ok){error.textContent=plan.errors.join(" ");return;}
    // A tolerance may absorb only a small rounding difference. Adjust the final allocation explicitly before posting.
    const normalized=allocations.map(item=>({...item}));
    if(Math.abs(plan.difference)>0.001){
      const last=normalized[normalized.length-1];
      const invoice=invoices.find(item=>String(item.id)===String(last.invoiceId));
      const adjusted=round(last.amount+plan.difference);
      if(!(adjusted>0)||adjusted>supplierInvoiceBalance(invoice)+0.001){error.textContent="La tolérance ne peut pas être absorbée par la dernière facture sélectionnée. Corrigez les affectations.";return;}
      last.amount=adjusted;
    }
    const groupId=uuid();
    const mapping={treasury:box.querySelector("#psmr-treasury").value,fxLoss:box.querySelector("#psmr-fx-loss").value,fxGain:box.querySelector("#psmr-fx-gain").value};
    const posted=postSupplierMultiInvoicePaymentJournalEntry(store,invoices,normalized,payment,mapping);
    if(!posted.ok){error.textContent=(posted.errors||["Comptabilisation du règlement refusée."]).join(" ");return;}
    const entry=(store.entries||[]).find(item=>item.reference==="REGLEMENT GROUPE FOURNISSEUR "+reference);
    for(const allocation of posted.allocations){
      const invoice=invoices.find(item=>String(item.id)===String(allocation.invoiceId));
      invoice.payments ||= [];
      invoice.payments.push({id:p.nextPaymentId++,groupId,date:payment.date,amount:allocation.amount,method:payment.method,exchangeRate:payment.exchangeRate,treasury:mapping.treasury,fxLoss:mapping.fxLoss,fxGain:mapping.fxGain,reference,status:"posted",entryId:entry?.id||null,createdAt:new Date().toISOString()});
    }
    p.reconciliations.push({id:groupId,...plan,total:posted.summary.total,difference:0,allocations:posted.allocations,date:payment.date,reference,amount:payment.amount,currency:payment.currency,method:payment.method,exchangeRate:payment.exchangeRate,status:"posted",entryId:entry?.id||null,createdAt:new Date().toISOString()});
    persist("Règlement groupé comptabilisé et affecté aux factures.");
    box.closest("dialog").close();
    renderList();
  });
}
function openSupplierCreditNote(invoice) {
  const breakdown=supplierInvoiceTaxBreakdown(invoice);
  const detailed=Array.isArray(invoice.lines)&&invoice.lines.length>0&&breakdown.ok;
  const rows=detailed?breakdown.lines.map((line,index)=>{
    const kind=line.lineType==="service"?"Service":line.lineType==="fixed_asset"?"Immobilisation":"Marchandise";
    const item=product(line.productId);
    const label=line.description||item?.name||"Article";
    return `<tr><td>${index+1}</td><td>${kind} — ${esc(label)}</td><td>${money(line.amount)}</td><td>${line.taxRate}%</td><td><input class="pscn-line-amount" data-line-index="${index}" type="number" min="0" max="${line.amount}" step="0.01" value="0"></td></tr>`;
  }).join(""):"";
  const {box}=modal(`<h2>Avoir fournisseur — ${esc(invoice.number)}</h2>
    <p>Fournisseur : ${esc(supplierName(invoice.supplierId))} · Solde dû : <strong>${money(supplierInvoiceBalance(invoice))} ${esc(invoice.currency||"")}</strong></p>
    <div class="grid cols-2"><div><label>Date de l'avoir</label><input id="pscn-date" type="date" value="${today()}"></div><div><label>Référence de l'avoir</label><input id="pscn-number" maxlength="80" required></div></div>
    ${detailed?'<h3>Lignes à corriger</h3><div class="table-wrap"><table><thead><tr><th>N°</th><th>Nature / désignation</th><th>HT d’origine</th><th>TVA</th><th>HT à créditer</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="muted">Saisissez le montant HT à créditer pour chaque ligne. La TVA reprend automatiquement le taux de la ligne source.</p>':'<label>Montant HT de l’avoir</label><input id="pscn-total" type="number" min="0.01" step="0.01" required>'}
    <label>Motif</label><textarea id="pscn-reason" maxlength="500"></textarea>
    <div id="pscn-error" class="errors"></div><div class="actions"><button id="pscn-save">Comptabiliser l'avoir</button><button class="secondary" data-close>Annuler</button></div>`);
  box.querySelector("#pscn-save").addEventListener("click",()=>{
    const p=data(), number=box.querySelector("#pscn-number").value.trim();
    const allocations=detailed?[...box.querySelectorAll(".pscn-line-amount")].map(input=>({lineIndex:Number(input.dataset.lineIndex),amount:num(input.value)})).filter(item=>item.amount>0):null;
    const total=detailed?round(allocations.reduce((sum,item)=>sum+item.amount,0)):num(box.querySelector("#pscn-total").value);
    if(!number||!(total>0)){box.querySelector("#pscn-error").textContent="La référence et un montant HT positif sont obligatoires.";return;}
    invoice.creditNotes||=[];
    if(invoice.creditNotes.some(item=>String(item.number).toLowerCase()===number.toLowerCase())){box.querySelector("#pscn-error").textContent="Cette référence d'avoir existe déjà sur la facture.";return;}
    const creditNote={id:p.nextCreditNoteId||1,number,date:box.querySelector("#pscn-date").value,total,reason:box.querySelector("#pscn-reason").value.trim(),createdAt:new Date().toISOString(),...(detailed?{lines:allocations}:{})};
    const mode=stockState?.settings?.accountingMode||"perpetual";
    const proposal=buildSupplierCreditNoteJournalEntry(store,invoice,creditNote,mode);
    if(!proposal.ok){box.querySelector("#pscn-error").textContent=proposal.errors.join(" ");return;}
    const posted=postSupplierCreditNoteJournalEntry(store,invoice,creditNote,mode);
    if(!posted.ok){box.querySelector("#pscn-error").textContent=(posted.errors||["Comptabilisation refusée."]).join(" ");return;}
    creditNote.payableAmount=proposal.summary.payableAmount;creditNote.status="posted";
    invoice.creditNotes.push(creditNote);p.nextCreditNoteId=creditNote.id+1;
    persist("Avoir fournisseur comptabilisé.");box.closest("dialog").close();renderList();
  });
}
function openSupplierPayment(invoice) {
  const balance=supplierInvoiceBalance(invoice); if(balance<=0.001)return toast('Cette facture fournisseur est déjà intégralement réglée.');
  const defaultRate=Number(invoice.accounting?.exchangeRate)||1;
  const {box}=modal(`<h2>Règlement fournisseur — ${esc(invoice.number)}</h2><p>Reste dû : <strong>${money(balance)} ${esc(invoice.currency||'')}</strong></p><div class="grid cols-2"><div><label>Date</label><input id="psp-date" type="date" value="${today()}"></div><div><label>Montant</label><input id="psp-amount" type="number" min="0.01" max="${balance}" step="0.01" value="${balance}"></div><div><label>Mode</label><select id="psp-method"><option value="bank">Banque / virement</option><option value="cash">Caisse / espèces</option></select></div><div><label>Taux de conversion</label><input id="psp-rate" type="number" min="0.000001" step="0.000001" value="${defaultRate}"></div><div><label>Compte de trésorerie</label><select id="psp-treasury">${accountOptions('asset', '', 'treasury')}</select></div><div><label>Perte de change</label><select id="psp-fx-loss">${accountOptions('expense')}</select></div><div><label>Gain de change</label><select id="psp-fx-gain">${accountOptions('income')}</select></div></div><p class="muted">La dette est soldée au taux comptable de la facture ; l’écart de change est comptabilisé séparément.</p><div id="psp-error" class="errors"></div><div class="actions"><button id="psp-submit">Comptabiliser</button><button class="secondary" data-close>Annuler</button></div>`);
  box.querySelector('#psp-submit').addEventListener('click',()=>{
    const p=data(), payment={id:p.nextPaymentId,date:box.querySelector('#psp-date').value,amount:num(box.querySelector('#psp-amount').value),method:box.querySelector('#psp-method').value,exchangeRate:num(box.querySelector('#psp-rate').value),treasury:box.querySelector('#psp-treasury').value,fxLoss:box.querySelector('#psp-fx-loss').value,fxGain:box.querySelector('#psp-fx-gain').value,createdAt:new Date().toISOString()};
    const reference='REGLEMENT FOURNISSEUR '+String(invoice.number||invoice.id)+' #'+String(payment.id), existing=(store.entries||[]).find(entry=>entry.reference===reference);
    if(existing){
      const expectedDebt=round(num(payment.amount)*num(invoice.accounting?.exchangeRate));
      const expectedCash=round(num(payment.amount)*num(payment.exchangeRate));
      const lines=existing.lines||[];
      const debtLine=lines.find(line=>String(line.account)===String(invoice.accounting?.accounts?.supplier)&&round(line.debit)===expectedDebt);
      const cashLine=lines.find(line=>String(line.account)===String(payment.treasury)&&round(line.credit)===expectedCash);
      if(existing.date!==payment.date || existing.journal!==(payment.method==="cash"?"CAI":"BAN") || !debtLine || !cashLine){
        box.querySelector("#psp-error").textContent="Une écriture porte déjà cette référence, mais ses montants ou ses comptes diffèrent. Aucune réconciliation automatique n'a été effectuée.";
        return;
      }
      invoice.payments||=[];invoice.payments.push({...payment,status:"posted",entryId:existing.id});p.nextPaymentId++;persist("Règlement déjà comptabilisé : historique réconcilié après vérification des montants.");box.closest("dialog").close();renderList();return;
    }
    const proposal=buildSupplierPaymentJournalEntry(store,invoice,payment,payment);if(!proposal.ok){box.querySelector('#psp-error').textContent=proposal.errors.join(' ');return;}
    const posted=postSupplierPaymentJournalEntry(store,invoice,payment,payment);if(!posted.ok){box.querySelector('#psp-error').textContent=(posted.errors||['Règlement refusé.']).join(' ');return;}
    payment.status='posted';payment.entryId=(store.entries||[]).find(entry=>entry.reference===reference)?.id||null;invoice.payments||=[];invoice.payments.push(payment);p.nextPaymentId++;persist('Règlement fournisseur comptabilisé.');box.closest('dialog').close();renderList();
  });
}
function product(id) {
  return (stockState?.products || []).find(item => String(item.id) === String(id));
}
function warehouse(id) {
  return (stockState?.warehouses || []).find(item => String(item.id) === String(id));
}
function purchaseLineKey(line) {
  return String(line.productId) + "::" + String(line.warehouseId);
}
function orderLinesFor(order, line) {
  return (order?.lines || []).filter(item => purchaseLineKey(item) === purchaseLineKey(line));
}
function validateInvoiceAgainstOrder(order, invoice, { requireReceived = false } = {}) {
  const report = buildSupplierInvoiceControlReport({
    documents: data().documents,
    invoice: {
      ...invoice,
      type: invoice.type || "invoice",
      orderId: invoice.orderId || order?.id,
      total: invoice.total ?? totals(invoice.lines || []),
    },
    order,
    requireReceived,
  });
  return report.errors[0]?.message || "";
}
function unitOptions(item, selected = "") {
  const base = item.base_unit || "unité";
  const conversions = (stockState?.unit_conversions || []).filter(row => row.product_id === item.id);
  const options = [{ unit: base, factor: 1 }, ...conversions.map(row => ({ unit: row.unit_code, factor: Number(row.factor_to_base) }))];
  return options.map(row => `<option value="${esc(row.unit)}" data-factor="${row.factor}" ${row.unit === selected ? "selected" : ""}>${esc(row.unit)}</option>`).join("");
}
function lineRow(index, source = {}) {
  const products = (stockState?.products || []).filter(item => item.active !== false && item.product_type !== "service");
  const warehouses = (stockState?.warehouses || []).filter(item => item.active !== false);
  const chosen = products.find(item => String(item.id) === String(source.productId)) || products[0];
  const units = chosen ? unitOptions(chosen, source.unit || chosen.base_unit) : "";
  return `<tr data-purchase-line="${index}">
    <td><select class="pa-product">${products.map(item => `<option value="${esc(item.id)}" ${chosen?.id === item.id ? "selected" : ""}>${esc(item.sku)} — ${esc(item.name)}</option>`).join("")}</select></td>
    <td><select class="pa-warehouse">${warehouses.map(item => `<option value="${esc(item.id)}" ${String(source.warehouseId || warehouses[0]?.id) === String(item.id) ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></td>
    <td><select class="pa-unit">${units}</select></td>
    <td><input class="pa-quantity" type="number" min="0.0001" step="0.0001" value="${source.quantity ?? 1}"></td>
    <td><input class="pa-cost" type="number" min="0" step="0.0001" value="${source.unitCost ?? 0}"></td>
    <td><input class="pa-tax" type="number" min="0" max="100" step="0.01" value="${source.taxRate ?? ""}" placeholder="Défaut"></td>
    <td><input class="pa-trace" maxlength="500" value="${esc(source.trace || "")}" placeholder="Lot ou séries"></td>
    <td><button type="button" class="secondary pa-remove" aria-label="Supprimer la ligne">×</button></td>
  </tr>`;
}
function extraLineRow(index, source = {}) {
  return '<tr data-extra-line="' + index + '"><td><select class="pa-extra-type"><option value="service" ' + (source.lineType !== "fixed_asset" ? "selected" : "") + '>Service / prestation</option><option value="fixed_asset" ' + (source.lineType === "fixed_asset" ? "selected" : "") + '>Immobilisation</option></select></td>' +
    '<td><input class="pa-extra-description" maxlength="240" value="' + esc(source.description || "") + '" placeholder="Désignation de la prestation ou du bien"></td>' +
    '<td><input class="pa-extra-quantity" type="number" min="0.0001" step="0.0001" value="' + (source.quantity ?? 1) + '"></td>' +
    '<td><input class="pa-extra-cost" type="number" min="0.01" step="0.01" value="' + (source.unitCost ?? 0) + '"></td>' +
    '<td><input class="pa-tax" type="number" min="0" max="100" step="0.01" value="' + (source.taxRate ?? "") + '" placeholder="Défaut"></td>' +
    '<td><button type="button" class="secondary pa-extra-remove" aria-label="Supprimer la ligne">×</button></td></tr>';
}
function refreshLineUnits(row, unit = "") {
  const item = product(row.querySelector(".pa-product").value);
  row.querySelector(".pa-unit").innerHTML = item ? unitOptions(item, unit || item.base_unit) : "";
}
function readLines(box) {
  const goods = [...box.querySelectorAll("[data-purchase-line]")].map(row => {
    const item = product(row.querySelector(".pa-product").value), unit = row.querySelector(".pa-unit").value;
    const factor = Number(row.querySelector(".pa-unit").selectedOptions[0]?.dataset.factor || 1);
    const quantity = num(row.querySelector(".pa-quantity").value), unitCost = num(row.querySelector(".pa-cost").value), taxValue = row.querySelector(".pa-tax").value.trim();
    return { lineType:"goods", productId:item?.id, warehouseId:row.querySelector(".pa-warehouse").value, unit, factor, quantity, unitCost, taxRate:taxValue===""?null:num(taxValue), trace:row.querySelector(".pa-trace")?.value.trim() || "", baseQuantity:round(quantity*factor), baseUnitCost:factor>0?round(unitCost/factor):0 };
  });
  const extras = [...box.querySelectorAll("[data-extra-line]")].filter(row => row.querySelector(".pa-extra-description").value.trim() || num(row.querySelector(".pa-extra-cost").value)>0 || num(row.querySelector(".pa-extra-quantity").value)!==1).map(row => {
    const taxValue=row.querySelector(".pa-tax").value.trim();
    return { lineType:row.querySelector(".pa-extra-type").value, description:row.querySelector(".pa-extra-description").value.trim(), quantity:num(row.querySelector(".pa-extra-quantity").value), unitCost:num(row.querySelector(".pa-extra-cost").value), taxRate:taxValue===""?null:num(taxValue), factor:1, baseQuantity:num(row.querySelector(".pa-extra-quantity").value), baseUnitCost:num(row.querySelector(".pa-extra-cost").value) };
  });
  return goods.concat(extras);
}
function accountOptions(type, selected = "", purpose = "") {
  const accounts = [...allAccounts(store.settings.plan), ...(store.__accountCache ? Object.entries(store.__accountCache).map(([code, account]) => ({ code, ...account })) : []), ...(store.settings.customAccounts || [])];
  const validPurpose = account => {
    const code = String(account.code || ""), label = String(account.label || "").toLocaleLowerCase();
    if (purpose === "supplier") return code.startsWith("4") && /fournisseur/.test(label);
    if (purpose === "stock") return code.startsWith("3") && /(stock|marchandise|matière|approvisionnement|produit)/.test(label);
    if (purpose === "purchases") return code.startsWith("6") && /(achat|charge)/.test(label);
    if (purpose === "inputVat") return /(tva.*(récupérable|déductible|acquisition|achats)|taxe.*récupérable|impôt.*récupérable)/.test(label);
    if (purpose === "services") return code.startsWith("6") && /(service|honoraire|charge|prestation)/.test(label);
    if (purpose === "fixedAssets") return code.startsWith("2") && /(immobil|matériel|terrain|construction|équipement)/.test(label);
    if (purpose === "treasury") return code.startsWith("5") && /(banque|caisse|trésorerie)/.test(label);
    return true;
  };
  const unique = [...new Map(accounts.filter(account => account.type === type && validPurpose(account)).map(account => [String(account.code), account])).values()];
  return '<option value="">— Choisir un compte —</option>' + unique.map(account => '<option value="' + esc(account.code) + '" ' + (String(account.code) === String(selected) ? "selected" : "") + '>' + esc(account.code) + " — " + esc(account.label) + '</option>').join("");
}
function validateLines(lines) {
  if (!lines.length) return "Ajoutez au moins une ligne d'achat.";
  if (lines.some(line => (line.taxRate !== null && (!Number.isFinite(line.taxRate) || line.taxRate < 0 || line.taxRate > 100))
    || (line.lineType === "service" || line.lineType === "fixed_asset"
      ? (!line.description || !(line.quantity > 0) || !(line.unitCost > 0) || !Number.isFinite(line.quantity * line.unitCost))
      : (!line.productId || !line.warehouseId || !(line.quantity > 0) || !(line.factor > 0) || line.unitCost < 0 || !Number.isFinite(line.baseQuantity))))) return "Une ligne comporte une nature, une désignation, un article, un entrepôt, une quantité, un coût ou un taux de taxe invalide.";
  return "";
}
function totals(lines) {
  return round(lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0));
}
function statusLabel(status) {
  return ({ draft:"Brouillon", ordered:"Commandée", partially_received:"Partiellement reçue", received:"Reçue", validated:"Validée", cancelled:"Annulée" })[status] || status;
}
function deliveryStateLabel(state) {
  return ({late:"En retard",due_today:"À livrer aujourd’hui",due_soon:"À livrer sous 7 jours",missing_date:"Date à renseigner",on_track:"Dans les délais",received:"Réceptionnée",draft:"Brouillon",cancelled:"Annulée"})[state] || "—";
}
function newNumber(type) {
  const p = data();
  const year = new Date().getFullYear();
  if (type === "order") return "BC-" + year + "-" + String(p.nextOrderNumber++).padStart(4, "0");
  return "FAF-" + year + "-" + String(p.nextInvoiceNumber++).padStart(4, "0");
}
function renderList() {
  const p = data();
  const docs = [...p.documents].sort((a,b) => String(b.date).localeCompare(String(a.date)) || Number(b.id)-Number(a.id));
  const orders = docs.filter(doc => doc.type === "order");
  const invoices = docs.filter(doc => doc.type === "invoice");
  const deliveryDashboard = buildPurchaseDeliveryDashboard(orders, today());
  const deliverySummaryById = new Map(deliveryDashboard.summaries.map(item => [String(item.orderId), item]));
  const deliveryAlertRows = deliveryDashboard.alerts.map(item => {
    const order = orders.find(doc => String(doc.id) === String(item.orderId));
    return `<tr><td>${esc(item.number)}</td><td>${esc(supplierName(order?.supplierId))}</td><td>${esc(item.expectedDeliveryDate || "À planifier")}</td><td>${esc(deliveryStateLabel(item.deliveryState))}</td><td class="num">${item.remainingBase}</td><td><button class="secondary" data-delivery-open="${esc(item.orderId)}">Suivre</button></td></tr>`;
  }).join("");
  const outstandingByCurrency=new Map(); for(const invoice of invoices.filter(item=>item.status==="validated"&&item.accountingPostedAt)){const balance=supplierInvoiceBalance(invoice);if(balance>0.001){const currency=invoice.currency||store.settings.currency||"MAD";outstandingByCurrency.set(currency,round((outstandingByCurrency.get(currency)||0)+balance));}}
  const outstandingSummary=[...outstandingByCurrency].map(([currency,amount])=>money(amount)+" "+currency).join(" · ")||"Aucune dette fournisseur non réglée.";
  const payablesSchedule=buildSupplierPayablesSchedule(invoices.map(invoice=>({...invoice,balance:supplierInvoiceBalance(invoice),supplierName:supplierName(invoice.supplierId)})));
  const forecast=supplierCashOutflowForecast(invoices.map(invoice=>({...invoice,balance:supplierInvoiceBalance(invoice)})),today(),30);
  const currencySummary=map=>Object.entries(map||{}).map(([currency,amount])=>money(amount)+" "+currency).join(" · ")||"—";
  const bucketLabels={upcoming:"À venir",due_today:"À payer aujourd’hui",overdue_1_30:"Retard 1–30 jours",overdue_31_60:"Retard 31–60 jours",overdue_61_90:"Retard 61–90 jours",overdue_90_plus:"Retard supérieur à 90 jours",undated:"Sans échéance"};
  const payablesRows=payablesSchedule.items.map(item=>`<tr><td>${esc(item.number)}</td><td>${esc(item.supplierName||supplierName(item.supplierId))}</td><td>${esc(item.dueDate||"Non définie")}</td><td>${esc(bucketLabels[item.bucket]||item.bucket)}</td><td class="num">${money(item.balance)} ${esc(item.currency)}</td><td><button class="secondary" data-payable-open="${esc(item.invoiceId)}">Ouvrir</button></td></tr>`).join("");
  const reconciliationRows=(p.reconciliations||[]).slice().reverse().map(item=>`<tr><td>${esc(item.date)}</td><td>${esc(item.reference)}</td><td>${esc(item.currency||"")}</td><td class="num">${money(item.amount)}</td><td>${item.status==="matched_with_tolerance"?"Rapproché avec tolérance":"Rapproché"}</td><td>${(item.allocations||[]).map(allocation=>esc(allocation.invoiceNumber)).join(", ")}</td></tr>`).join("");
  const rows = docs.map(doc => {
    const delivery = doc.type === "order" ? deliverySummaryById.get(String(doc.id)) : null;
    return `<tr>
      <td>${esc(doc.number)}</td><td>${doc.type === "order" ? "Commande" : "Facture fournisseur"}</td>
      <td>${esc(supplierName(doc.supplierId))}</td><td>${esc(doc.date)}</td>
      <td>${esc(doc.type==="invoice"?(doc.dueDate||"—"):(delivery?.expectedDeliveryDate||"—"))}</td>
      <td>${esc(statusLabel(doc.status))}${delivery?.isOpen ? '<br><small class="muted">'+esc(deliveryStateLabel(delivery.deliveryState))+'</small>' : ""}</td>
      <td class="num">${money(doc.total)} ${esc(doc.currency || store.settings.currency || "MAD")}</td>
      <td><button class="secondary" data-purchase-open="${doc.id}">Ouvrir</button></td>
    </tr>`;
  }).join("");
  $app.innerHTML = `
    <section class="card">
      <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap">
        <div><h2>Achats</h2><p class="muted">Fournisseurs, commandes, factures et rapprochement des réceptions.</p></div>
        <div class="actions"><button id="pa-supplier">Nouveau fournisseur</button><button id="pa-order">Nouvelle commande</button><button id="pa-invoice">Nouvelle facture</button><button class="secondary" id="pa-reconcile">Rapprocher un paiement groupé</button></div>
      </div>
      <div class="grid cols-3">
        <div class="calculator-result"><strong>${p.suppliers.length}</strong><br><span class="muted">Fournisseurs</span></div>
        <div class="calculator-result"><strong>${orders.filter(x => ["ordered","partially_received"].includes(x.status)).length}</strong><br><span class="muted">Commandes en cours</span></div>
        <div class="calculator-result"><strong>${invoices.filter(x => x.status === "validated").length}</strong><br><span class="muted">Factures validées</span></div>
      </div>
      <p><strong>Dettes fournisseurs comptabilisées :</strong> ${esc(outstandingSummary)}</p>
    </section>
    <section class="card"><h2>Suivi des livraisons fournisseurs</h2>
      <div class="grid cols-3">
        <div class="calculator-result"><strong>${deliveryDashboard.totals.late}</strong><br><span class="muted">Commandes en retard</span></div>
        <div class="calculator-result"><strong>${deliveryDashboard.totals.dueSoon + deliveryDashboard.totals.dueToday}</strong><br><span class="muted">Livraisons à échéance sous 7 jours</span></div>
        <div class="calculator-result"><strong>${deliveryDashboard.totals.partial}</strong><br><span class="muted">Commandes partiellement reçues</span></div>
      </div>
      <p>${deliveryDashboard.totals.missingDate} commande(s) en cours sans date prévisionnelle. Les alertes sont recalculées à chaque ouverture du module et ne déclenchent aucun envoi externe.</p>
      <div class="table-wrap"><table><thead><tr><th>Commande</th><th>Fournisseur</th><th>Livraison prévue</th><th>Alerte</th><th>Reliquat (base)</th><th>Action</th></tr></thead><tbody>${deliveryAlertRows||'<tr><td colspan="6">Aucune alerte de livraison.</td></tr>'}</tbody></table></div>
    </section>
    <section class="card"><h2>Échéancier des dettes fournisseurs</h2><div class="grid cols-3"><div class="calculator-result"><strong>${payablesSchedule.totals.overdue}</strong><br><span class="muted">Factures en retard</span></div><div class="calculator-result"><strong>${payablesSchedule.totals.dueToday}</strong><br><span class="muted">À payer aujourd’hui</span></div><div class="calculator-result"><strong>${payablesSchedule.totals.upcoming}</strong><br><span class="muted">Échéances à venir</span></div></div><p><strong>Décaissements prévus sur 30 jours :</strong> ${esc(currencySummary(forecast.amountByCurrency))}</p><div class="table-wrap"><table><thead><tr><th>Facture</th><th>Fournisseur</th><th>Échéance</th><th>Situation</th><th>Solde dû</th><th>Action</th></tr></thead><tbody>${payablesRows||'<tr><td colspan=6>Aucune dette fournisseur échue ou à venir.</td></tr>'}</tbody></table></div></section><section class="card"><h2>Documents d'achat</h2>
      <div class="table-wrap"><table><thead><tr><th>Référence</th><th>Type</th><th>Fournisseur</th><th>Date</th><th>Échéance</th><th>État</th><th class="num">Total</th><th>Action</th></tr></thead><tbody>${rows || '<tr><td colspan="8">Aucun document d’achat enregistré.</td></tr>'}</tbody></table></div>
    </section>
    <section class="card"><h2>Rapprochements de paiements groupés</h2><div class="table-wrap"><table><thead><tr><th>Date</th><th>Référence</th><th>Devise</th><th>Montant</th><th>État</th><th>Factures</th></tr></thead><tbody>${reconciliationRows||'<tr><td colspan="6">Aucun rapprochement enregistré.</td></tr>'}</tbody></table></div></section>
    <section class="card"><h2>Règle d'entrée en stock</h2><p>${stockState?.settings?.purchase_trigger === "supplier_invoice" ? "L'entrée en stock est déclenchée à la validation de la facture fournisseur." : "L'entrée en stock est déclenchée à la réception physique. Les réceptions partielles sont prises en charge."}</p><p class="muted">Les factures et commandes sont synchronisées dans l'espace professionnel. Les quantités physiques sont inscrites dans le journal serveur de stock.</p></section>`;
  document.getElementById("pa-supplier").addEventListener("click", openSupplier);
  document.getElementById("pa-order").addEventListener("click", () => openDocument("order"));
  document.getElementById("pa-invoice").addEventListener("click", () => openDocument("invoice"));
  document.getElementById("pa-reconcile").addEventListener("click", openSupplierMultiInvoiceReconciliation);
  $app.querySelectorAll("[data-purchase-open]").forEach(button => button.addEventListener("click", () => openDetail(Number(button.dataset.purchaseOpen))));
  $app.querySelectorAll("[data-payable-open]").forEach(button => button.addEventListener("click", () => openDetail(Number(button.dataset.payableOpen))));
  $app.querySelectorAll("[data-delivery-open]").forEach(button => button.addEventListener("click", () => openDetail(Number(button.dataset.deliveryOpen))));
}
function openSupplier() {
  const p = data();
  const { box } = modal(`<h2>Nouveau fournisseur</h2>
    <label>Nom / raison sociale</label><input id="ps-name" maxlength="180" required>
    <div class="grid cols-2"><div><label>Code fournisseur</label><input id="ps-code" maxlength="40"></div><div><label>Identifiant fiscal</label><input id="ps-tax" maxlength="80"></div></div>
    <div class="grid cols-2"><div><label>Téléphone</label><input id="ps-phone" maxlength="60"></div><div><label>E-mail</label><input id="ps-email" type="email" maxlength="180"></div></div>
    <div class="grid cols-2"><div><label>Délai de paiement par défaut (jours)</label><input id="ps-terms" type="number" min="0" max="3650" step="1" value="30"></div><div><label>Délai de livraison habituel (jours, facultatif)</label><input id="ps-lead-time" type="number" min="0" max="3650" step="1" placeholder="Non renseigné"></div><div><label>Adresse</label><textarea id="ps-address" maxlength="500"></textarea></div></div><div id="ps-error" class="errors"></div>
    <div class="actions"><button id="ps-save">Enregistrer</button><button class="secondary" data-close>Annuler</button></div>`);
  box.querySelector("#ps-save").addEventListener("click", () => {
    const name = box.querySelector("#ps-name").value.trim();
    const code = box.querySelector("#ps-code").value.trim();
    if (!name) { box.querySelector("#ps-error").textContent = "Le nom du fournisseur est obligatoire."; return; }
    if (code && p.suppliers.some(item => item.code.toLowerCase() === code.toLowerCase())) { box.querySelector("#ps-error").textContent = "Ce code fournisseur existe déjà."; return; }
    const paymentTermsDays=Number(box.querySelector("#ps-terms").value);
    if(!Number.isInteger(paymentTermsDays)||paymentTermsDays<0||paymentTermsDays>3650){box.querySelector("#ps-error").textContent="Le délai de paiement doit être compris entre 0 et 3 650 jours.";return;}
    const leadInput=box.querySelector("#ps-lead-time").value.trim();
    const leadTimeDays=leadInput===""?null:Number(leadInput);
    if(leadTimeDays!==null&&(!Number.isInteger(leadTimeDays)||leadTimeDays<0||leadTimeDays>3650)){box.querySelector("#ps-error").textContent="Le délai de livraison doit être compris entre 0 et 3 650 jours.";return;}
    p.suppliers.push({ id:p.nextSupplierId++, name, code, taxNumber:box.querySelector("#ps-tax").value.trim(), phone:box.querySelector("#ps-phone").value.trim(), email:box.querySelector("#ps-email").value.trim(), address:box.querySelector("#ps-address").value.trim(), paymentTermsDays, leadTimeDays, active:true, createdAt:new Date().toISOString() });
    box.closest("dialog").close(); persist("Fournisseur enregistré."); renderList();
  });
}
function openDocument(type, options = {}) {
  const p = data();
  const suppliers = p.suppliers.filter(item => item.active !== false);
  if (!suppliers.length) { toast("Créez d'abord un fournisseur."); openSupplier(); return; }
  if (type === "order" && (!(stockState?.products || []).some(item => item.active !== false && item.product_type !== "service") || !(stockState?.warehouses || []).length)) { toast("Créez d'abord au moins un article physique et un entrepôt dans Gestion de stock."); return; }
  const orders = p.documents.filter(doc => doc.type === "order" && doc.status !== "cancelled");
  const suggestedAccounts = type === "invoice" ? suggestSupplierInvoiceAccounts(store, stockState?.settings?.accountingMode || "perpetual") : null;
  const initialLines = Array.isArray(options.replenishmentLines) ? options.replenishmentLines : [];
  const initialLineRows = initialLines.length ? initialLines.map((line,index) => lineRow(index,line)).join("") : lineRow(0);
  const { box } = modal(`<h2>${options.fromReplenishment ? "Brouillon de commande — réapprovisionnement" : type === "order" ? "Nouvelle commande fournisseur" : "Nouvelle facture fournisseur"}</h2>
    ${options.fromReplenishment ? '<p class="muted">Les quantités sont proposées en unité de base. Choisissez le fournisseur, vérifiez les entrepôts et renseignez les prix unitaires avant d’enregistrer. Aucun envoi ni mouvement de stock ne sera déclenché.</p>' : ""}
    <div class="grid cols-2"><div><label>Fournisseur</label><select id="pd-supplier">${options.fromReplenishment ? '<option value="">Sélectionner un fournisseur…</option>' : ""}${suppliers.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></div>
    <div><label>Date</label><input id="pd-date" type="date" value="${today()}"></div></div>
    ${type === "order" ? '<div class="grid cols-2"><div><label>Livraison prévisionnelle</label><input id="pd-expected-delivery" type="date"><small class="muted">Calculée depuis le délai fournisseur s’il est renseigné ; modifiable.</small></div><div><label>Commentaire de livraison</label><input id="pd-delivery-note" maxlength="240" placeholder="Consignes ou créneau prévu"></div></div>' : ""}
    ${type === "invoice" ? `<div class="grid cols-2"><div><label>Commande à rapprocher (facultatif)</label><select id="pd-order"><option value="">Facture sans commande liée</option>${orders.map(o => `<option value="${o.id}">${esc(o.number)} — ${esc(supplierName(o.supplierId))}</option>`).join("")}</select></div><div><label>Échéance de paiement</label><input id="pd-due-date" type="date" value="${addSupplierPaymentTerms(today(),p.suppliers[0]?.paymentTermsDays ?? 30)}"></div></div>` : type === "order" ? '<div class="grid cols-2"><div><label>Livraison prévisionnelle</label><input id="pd-expected-delivery" type="date"><small class="muted">Préremplie uniquement si un délai de livraison fournisseur est renseigné ; modifiable avant enregistrement.</small></div><div><label>Commentaire de livraison (facultatif)</label><input id="pd-delivery-note" maxlength="240" placeholder="Consignes ou créneau prévu"></div></div>' : ""}
    <label>${type === "invoice" ? "Référence de facture fournisseur *" : "Référence de commande fournisseur"}</label><input id="pd-reference" maxlength="120" ${type === "invoice" ? "required" : ""} placeholder="${type === "invoice" ? "N° de facture du fournisseur" : "N° de commande fournisseur"}">
    <label>Devise</label><input id="pd-currency" maxlength="3" value="${esc(store.settings.currency || "MAD")}">
    ${type === "invoice" ? '<div class="grid cols-2"><div><label>Taux de conversion vers ' + esc(store.settings.currency || "MAD") + '</label><input id="pd-exchange-rate" type="number" min="0.000001" step="0.000001" value="1"></div><div><label>Taux de taxe fournisseur (%)</label><input id="pd-tax-rate" type="number" min="0" max="100" step="0.01" value="0"></div></div><label><input id="pd-tax-recoverable" type="checkbox" checked> Taxe récupérable</label><h3>Imputation comptable proposée automatiquement</h3><p class="muted">Les comptes sont préremplis selon le plan ' + esc(suggestedAccounts.planName) + ' ; vérifiez les suggestions et adaptez-les si nécessaire avant validation.</p><div class="grid cols-2"><div><label>Compte fournisseur (passif)</label><select id="pd-account-supplier">' + accountOptions("liability", suggestedAccounts?.accounts.supplier || "", "supplier") + '</select></div><div><label>Compte de stock (actif, inventaire permanent)</label><select id="pd-account-stock">' + accountOptions("asset", suggestedAccounts?.accounts.stock || "", "stock") + '</select></div><div><label>Compte d’achats (charge, inventaire périodique)</label><select id="pd-account-purchases">' + accountOptions("expense", suggestedAccounts?.accounts.purchases || "", "purchases") + '</select></div><div><label>TVA récupérable sur charges (actif)</label><select id="pd-account-vat">' + accountOptions("asset", suggestedAccounts?.accounts.inputVat || "", "inputVat") + '</select></div><div><label>TVA récupérable sur immobilisations (actif)</label><select id="pd-account-vat-fixed-assets">'+ accountOptions("asset", suggestedAccounts?.accounts.inputVatFixedAssets || "", "inputVatFixedAssets") + '</select></div><div><label>Prestations de services (charge)</label><select id="pd-account-services">' + accountOptions("expense", suggestedAccounts?.accounts.services || "", "services") + '</select></div><div><label>Immobilisations (actif)</label><select id="pd-account-fixed-assets">' + accountOptions("asset", suggestedAccounts?.accounts.fixedAssets || "", "fixedAssets") + '</select></div></div><p class="muted">Les marchandises sont imputées au stock ou aux achats selon le mode d’inventaire ; les services et immobilisations utilisent leurs comptes dédiés.</p>' + (String(store.settings.plan || "").toLowerCase() === "cgnc" ? '<p class="muted"><strong>CGNC :</strong> un seul compte de stock est sélectionné pour les lignes physiques de cette facture. Pour une facture mêlant marchandises, matières premières ou fournitures de natures différentes, ne validez pas une imputation unique sans vérification comptable.</p>' : "") + '' : ""}
    <h3>Lignes d'achat</h3><div class="table-wrap"><table><thead><tr><th>Article physique</th><th>Entrepôt</th><th>Unité</th><th>Quantité</th><th>Coût unitaire HT</th><th>TVA % (défaut)</th><th>Lot / séries (facture)</th><th></th></tr></thead><tbody id="pd-lines">${initialLineRows}</tbody></table></div>
    <button type="button" class="secondary" id="pd-add-line">Ajouter une ligne de marchandise</button>
    ${type === "invoice" ? '<h3>Services et immobilisations</h3><div class="table-wrap"><table><thead><tr><th>Nature</th><th>Désignation</th><th>Quantité</th><th>Coût unitaire HT</th><th>TVA % (défaut)</th><th></th></tr></thead><tbody id="pd-extra-lines">' + extraLineRow(0) + '</tbody></table></div><button type="button" class="secondary" id="pd-add-extra-line">Ajouter une prestation ou immobilisation</button>' : ""}
    <p id="pd-total" class="calculator-result">Total : 0,00</p><div id="pd-error" class="errors"></div>
    <div class="actions"><button id="pd-save">${options.fromReplenishment ? "Enregistrer le brouillon" : "Enregistrer " + (type === "order" ? "la commande" : "la facture")}</button><button class="secondary" data-close>Annuler</button></div>`);
  const tbody = box.querySelector("#pd-lines");
  const extraTbody = box.querySelector("#pd-extra-lines");
  const bindExtraRows = () => extraTbody?.querySelectorAll("[data-extra-line]").forEach(row => {
    row.querySelector(".pa-extra-remove").addEventListener("click", () => { if (extraTbody.children.length > 1) row.remove(); updateTotal(); });
    row.querySelectorAll("input,select").forEach(el => el.addEventListener("input", updateTotal));
  });
  const bindRows = () => {
    tbody.querySelectorAll("[data-purchase-line]").forEach(row => {
      row.querySelector(".pa-product").addEventListener("change", () => refreshLineUnits(row));
      row.querySelector(".pa-remove").addEventListener("click", () => { if (tbody.children.length > 1 || type === "invoice") row.remove(); updateTotal(); });
      row.querySelectorAll("input,select").forEach(el => el.addEventListener("input", updateTotal));
    });
  };
  const updateTotal = () => { const lines=readLines(box), ht=totals(lines), fallback=num(box.querySelector("#pd-tax-rate")?.value), vat=round(lines.reduce((sum,line)=>sum+Math.round((line.quantity*line.unitCost*(line.taxRate===null?fallback:line.taxRate)/100+Number.EPSILON)*100)/100,0)); box.querySelector("#pd-total").textContent="HT : "+money(ht)+" | TVA : "+money(vat)+" | TTC : "+money(round(ht+vat))+" "+box.querySelector("#pd-currency").value; };
  bindRows(); bindExtraRows(); updateTotal();
  box.querySelector("#pd-tax-rate")?.addEventListener("input", updateTotal);
  box.querySelector("#pd-add-line").addEventListener("click", () => { tbody.insertAdjacentHTML("beforeend", lineRow(tbody.children.length)); bindRows(); updateTotal(); });
  box.querySelector("#pd-add-extra-line")?.addEventListener("click", () => { extraTbody.insertAdjacentHTML("beforeend", extraLineRow(extraTbody.children.length)); bindExtraRows(); updateTotal(); });
  if(type==="invoice"){const dueInput=box.querySelector("#pd-due-date");const refreshDueDate=()=>{const supplier=p.suppliers.find(item=>String(item.id)===box.querySelector("#pd-supplier").value);dueInput.value=addSupplierPaymentTerms(box.querySelector("#pd-date").value||today(),supplier?.paymentTermsDays??30);};box.querySelector("#pd-date").addEventListener("change",refreshDueDate);box.querySelector("#pd-supplier").addEventListener("change",refreshDueDate);}
  if(type==="order"){const eta=box.querySelector("#pd-expected-delivery");const refreshEta=()=>{const supplier=p.suppliers.find(item=>String(item.id)===box.querySelector("#pd-supplier").value);eta.value=supplier?.leadTimeDays==null?"":addDeliveryDays(box.querySelector("#pd-date").value||today(),supplier.leadTimeDays);};box.querySelector("#pd-date").addEventListener("change",refreshEta);box.querySelector("#pd-supplier").addEventListener("change",refreshEta);refreshEta();}
  box.querySelector("#pd-currency").addEventListener("input", () => {
    if (type === "invoice") {
      const currency = box.querySelector("#pd-currency").value.trim().toUpperCase();
      box.querySelector("#pd-exchange-rate").value = currency === String(store.settings.currency || "").toUpperCase() ? "1" : "";
    }
    updateTotal();
  });
  if (type === "invoice") box.querySelector("#pd-order").addEventListener("change", event => {
    const order = p.documents.find(doc => String(doc.id) === event.target.value);
    if (!order) return;
    if (String(order.supplierId) !== box.querySelector("#pd-supplier").value) box.querySelector("#pd-supplier").value = String(order.supplierId);
    tbody.innerHTML = order.lines.filter(line => !line.lineType || line.lineType === "goods").map((line,index) => lineRow(index,line)).join("");
    if (extraTbody) extraTbody.innerHTML = extraLineRow(0);
    bindRows(); bindExtraRows(); updateTotal();
  });
  box.querySelector("#pd-save").addEventListener("click", () => {
    const lines = readLines(box), error = validateLines(lines);
    const supplierId = Number(box.querySelector("#pd-supplier").value);
    const orderId = type === "invoice" ? Number(box.querySelector("#pd-order")?.value || 0) || null : null;
    if (error) { box.querySelector("#pd-error").textContent = error; return; }
    if (!supplierId || !p.suppliers.some(item => Number(item.id) === supplierId && item.active !== false)) { box.querySelector("#pd-error").textContent = "Sélectionnez un fournisseur actif."; return; }
    const supplierReference = box.querySelector("#pd-reference").value.trim();
    if (type === "invoice") {
      const metadata = validateSupplierInvoiceMetadata({ reference:supplierReference, date:box.querySelector("#pd-date").value || today(), currency:box.querySelector("#pd-currency").value.trim().toUpperCase() || store.settings.currency || "MAD" });
      if (!metadata.ok) { box.querySelector("#pd-error").textContent = metadata.errors[0]; return; }
      const dueDate=box.querySelector("#pd-due-date").value;
      if(!addSupplierPaymentTerms(dueDate,0)){box.querySelector("#pd-error").textContent="La date d’échéance doit être valide.";return;}
      const duplicate = findDuplicateSupplierInvoice(p.documents, supplierId, supplierReference);
      if (duplicate) {
        box.querySelector("#pd-error").textContent = "Cette référence de facture fournisseur existe déjà pour ce fournisseur (" + duplicate.number + "). Vérifiez qu'il ne s'agit pas d'une double saisie.";
        return;
      }
    }
    if (type === "invoice" && orderId) {
      const order = p.documents.find(doc => doc.id === orderId);
      const candidate = { id:null, supplierId, lines };
      const matchingError = validateInvoiceAgainstOrder(order, candidate);
      if (matchingError) { box.querySelector("#pd-error").textContent = matchingError; return; }
    }
    const expectedDeliveryDate=type==="order"?box.querySelector("#pd-expected-delivery").value:"";
    if(type==="order"&&expectedDeliveryDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(expectedDeliveryDate)||Number.isNaN(Date.parse(expectedDeliveryDate+"T00:00:00Z")))){box.querySelector("#pd-error").textContent="La date prévisionnelle de livraison est invalide.";return;}
    const supplier=p.suppliers.find(item=>Number(item.id)===supplierId);
    const doc = { id:p.nextId++, type, number:newNumber(type), supplierId, supplierName:supplierName(supplierId), orderId, date:box.querySelector("#pd-date").value || today(), ...(type==="invoice"?{dueDate:box.querySelector("#pd-due-date").value,paymentTermsDays:Number(supplier?.paymentTermsDays??30)}:{}), ...(type==="order"?{expectedDeliveryDate:expectedDeliveryDate||null,deliveryNote:box.querySelector("#pd-delivery-note").value.trim(),supplierLeadTimeDays:supplier?.leadTimeDays??null}:{}), reference:box.querySelector("#pd-reference").value.trim(), currency:box.querySelector("#pd-currency").value.trim().toUpperCase() || store.settings.currency || "MAD", lines:lines.map(line=>({...line,receivedBase:0,stockPostedBase:0})), total:totals(lines), status:options.fromReplenishment ? "draft" : type === "order" ? "ordered" : "draft", ...(options.fromReplenishment ? { origin:"stock_replenishment", replenishmentCreatedAt:new Date().toISOString() } : {}), createdAt:new Date().toISOString() };
    if (type === "invoice") {
      const exchangeRate = Number(box.querySelector("#pd-exchange-rate").value), taxRate = Number(box.querySelector("#pd-tax-rate").value);
      if (!(exchangeRate > 0) || !Number.isFinite(exchangeRate)) { box.querySelector("#pd-error").textContent = "Le taux de conversion doit être strictement positif."; return; }
      if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) { box.querySelector("#pd-error").textContent = "Le taux de taxe doit être compris entre 0 et 100 %."; return; }
      doc.accounting = { exchangeRate, taxRate, taxRecoverable:box.querySelector("#pd-tax-recoverable").checked, accounts:{ supplier:box.querySelector("#pd-account-supplier").value, stock:box.querySelector("#pd-account-stock").value, purchases:box.querySelector("#pd-account-purchases").value, inputVat:box.querySelector("#pd-account-vat").value, inputVatFixedAssets:box.querySelector("#pd-account-vat-fixed-assets").value, services:box.querySelector("#pd-account-services").value, fixedAssets:box.querySelector("#pd-account-fixed-assets").value } };
    }
    p.documents.push(doc);
    box.closest("dialog").close();
    persist(options.fromReplenishment ? "Brouillon de commande enregistré. Il reste à le vérifier et à le confirmer dans Achats." : type === "order" ? "Commande fournisseur enregistrée." : "Facture fournisseur enregistrée.");
    if (!options.fromReplenishment) renderList();
  });
}
function configureSupplierAccounting(doc) {
  const current = doc.accounting || {};
  const suggestions = suggestSupplierInvoiceAccounts(store, stockState?.settings?.accountingMode || "perpetual");
  const accounts = { ...suggestions.accounts };
  for (const [key, value] of Object.entries(current.accounts || {})) {
    const legacyCgncDefault = suggestions.planId === "cgnc" && ({stock:"314",purchases:"611",inputVat:"4456"})[key] === String(value || "");
    if (String(value || "").trim() && !legacyCgncDefault) accounts[key] = value;
  }
  const { box } = modal('<h2>Imputation comptable — ' + esc(doc.number) + '</h2>' +
    '<p class="muted">Suggestions du plan ' + esc(suggestions.planName) + ' ; les comptes déjà enregistrés sont conservés. Vérifiez les comptes proposés avant de sauvegarder.</p>' +
    '<div class="grid cols-2"><div><label>Taux de conversion vers ' + esc(store.settings.currency || "MAD") + '</label><input id="pac-rate" type="number" min="0.000001" step="0.000001" value="' + esc(current.exchangeRate ?? (doc.currency === store.settings.currency ? 1 : "")) + '"></div>' +
    '<div><label>Taux de taxe fournisseur (%)</label><input id="pac-tax" type="number" min="0" max="100" step="0.01" value="' + esc(current.taxRate ?? 0) + '"></div></div>' +
    '<label><input id="pac-recoverable" type="checkbox" ' + (current.taxRecoverable !== false ? "checked" : "") + '> Taxe récupérable</label>' +
    '<label>Compte fournisseur (passif)</label><select id="pac-supplier">' + accountOptions("liability", accounts.supplier, "supplier") + '</select>' +
    '<label>Compte de stock (actif, inventaire permanent)</label><select id="pac-stock">' + accountOptions("asset", accounts.stock, "stock") + '</select>' +
    '<label>Compte d’achats (charge, inventaire périodique)</label><select id="pac-purchases">' + accountOptions("expense", accounts.purchases, "purchases") + '</select>' +
    '<label>TVA récupérable sur charges (actif)</label><select id="pac-vat">' + accountOptions("asset", accounts.inputVat, "inputVat") + '</select>' +
    '<label>TVA récupérable sur immobilisations (actif)</label><select id="pac-vat-fixed-assets">' + accountOptions("asset", accounts.inputVatFixedAssets, "inputVatFixedAssets") + '</select>' +
    '<label>Prestations de services (charge)</label><select id="pac-services">' + accountOptions("expense", accounts.services, "services") + '</select>' +
    '<label>Immobilisations (actif)</label><select id="pac-fixed-assets">' + accountOptions("asset", accounts.fixedAssets, "fixedAssets") + '</select>' +
    '<div id="pac-error" class="errors"></div><div class="actions"><button id="pac-save">Enregistrer l’imputation</button><button class="secondary" data-close>Annuler</button></div>');
  box.querySelector("#pac-save").addEventListener("click", () => {
    const exchangeRate = Number(box.querySelector("#pac-rate").value), taxRate = Number(box.querySelector("#pac-tax").value);
    if (!(exchangeRate > 0) || !Number.isFinite(exchangeRate)) { box.querySelector("#pac-error").textContent = "Le taux de conversion doit être strictement positif."; return; }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) { box.querySelector("#pac-error").textContent = "Le taux de taxe doit être compris entre 0 et 100 %."; return; }
    doc.accounting = { exchangeRate, taxRate, taxRecoverable:box.querySelector("#pac-recoverable").checked, accounts:{ supplier:box.querySelector("#pac-supplier").value, stock:box.querySelector("#pac-stock").value, purchases:box.querySelector("#pac-purchases").value, inputVat:box.querySelector("#pac-vat").value, inputVatFixedAssets:box.querySelector("#pac-vat-fixed-assets").value, services:box.querySelector("#pac-services").value, fixedAssets:box.querySelector("#pac-fixed-assets").value } };
    persist("Imputation comptable fournisseur enregistrée.");
    box.closest("dialog").close();
    openDetail(doc.id);
  });
}
function openSupplierDueDateEditor(invoice) {
  const {box}=modal(`<h2>Modifier l’échéance — ${esc(invoice.number)}</h2><p class="muted">Cette modification ajuste le suivi de trésorerie sans modifier l’écriture comptable.</p><label>Nouvelle date d’échéance</label><input id="psde-date" type="date" value="${esc(invoice.dueDate||invoice.date||today())}"><div id="psde-error" class="errors"></div><div class="actions"><button id="psde-save">Enregistrer l’échéance</button><button class="secondary" data-close>Annuler</button></div>`);
  box.querySelector("#psde-save").addEventListener("click",()=>{const value=box.querySelector("#psde-date").value;if(!addSupplierPaymentTerms(value,0)){box.querySelector("#psde-error").textContent="Saisissez une date d’échéance valide.";return;}invoice.dueDate=value;invoice.dueDateUpdatedAt=new Date().toISOString();persist("Échéance fournisseur mise à jour.");box.closest("dialog").close();openDetail(invoice.id);});
}
function openOrderDeliveryEditor(doc) {
  const html = '<h2>Prévision de livraison — '+esc(doc.number)+'</h2>'+
    '<div class="grid cols-2"><div><label>Date prévisionnelle</label><input id="pde-date" type="date" value="'+esc(doc.expectedDeliveryDate||'')+'"></div>'+
    '<div><label>Consignes / suivi</label><input id="pde-note" maxlength="240" value="'+esc(doc.deliveryNote||'')+'"></div></div>'+
    '<p class="muted">Cette modification actualise le suivi interne uniquement. Elle ne contacte pas le fournisseur.</p>'+
    '<div id="pde-error" class="errors"></div><div class="actions"><button id="pde-save">Enregistrer le suivi</button><button class="secondary" data-close>Annuler</button></div>';
  const {box}=modal(html);
  box.querySelector('#pde-save').addEventListener('click',()=>{
    const date=box.querySelector('#pde-date').value;
    if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T00:00:00Z')))){box.querySelector('#pde-error').textContent='La date prévisionnelle est invalide.';return;}
    const previous=doc.expectedDeliveryDate||null; doc.expectedDeliveryDate=date||null; doc.deliveryNote=box.querySelector('#pde-note').value.trim();
    doc.deliveryUpdates||=[]; doc.deliveryUpdates.push({previousDate:previous,newDate:doc.expectedDeliveryDate,updatedAt:new Date().toISOString()});
    persist('Suivi de livraison mis à jour.'); box.closest('dialog').close(); renderList();
  });
}
function openDetail(id) {
  const doc = data().documents.find(item => item.id === id);
  if (!doc) return;
  const p = data();
  const linkedOrder = doc.orderId ? p.documents.find(item => item.id === doc.orderId) : null;
  const lines = doc.lines.map(line => {
    const item = product(line.productId);
    const kind=line.lineType==="service"?"Service":line.lineType==="fixed_asset"?"Immobilisation":"Marchandise";
    return `<tr><td>${kind}</td><td>${esc(line.description || item?.name || "Article")}</td><td>${esc(warehouse(line.warehouseId)?.name || "—")}</td><td class="num">${line.quantity} ${esc(line.unit || "")}</td><td class="num">${money(line.unitCost)}</td><td class="num">${line.lineType==="service"||line.lineType==="fixed_asset"?"—":round(line.baseQuantity)+" "+esc(item?.base_unit||"")}</td><td class="num">${line.lineType==="service"||line.lineType==="fixed_asset"?"—":round(num(line.receivedBase))+" / "+round(Math.max(0,num(line.baseQuantity)-num(line.receivedBase)))}</td></tr>`;
  }).join("");
  const remaining = doc.lines.reduce((sum,line) => {
    if (line.lineType === "service" || line.lineType === "fixed_asset") return sum;
    const linkedReceived = orderLinesFor(linkedOrder, line).reduce((sum, item) => sum + num(item.receivedBase), 0);
    const received = doc.type === "order" ? num(line.receivedBase) :
      stockState?.settings?.purchase_trigger === "supplier_invoice" ? num(line.stockPostedBase) :
      doc.orderId ? linkedReceived : num(line.receivedBase);
    return sum + Math.max(0,line.baseQuantity - received);
  },0);
  const orderTracking=doc.type==="order"?summarizePurchaseOrder(doc,today()):null;
  const receiptHistoryRows=(doc.receiptHistory||[]).map(receipt=>"<tr><td>"+esc(receipt.date||"—")+"</td><td>"+esc(new Date(receipt.recordedAt||receipt.date||Date.now()).toLocaleString("fr-FR"))+"</td><td>"+(receipt.lines||[]).map(line=>esc(product(line.productId)?.name||line.productId)+" : "+round(line.quantity)).join("<br>")+"</td></tr>").join("");
  const deliveryUpdateRows=(doc.deliveryUpdates||[]).map(update=>"<tr><td>"+esc(update.previousDate||"Non renseignée")+"</td><td>"+esc(update.newDate||"Non renseignée")+"</td><td>"+esc(new Date(update.updatedAt||Date.now()).toLocaleString("fr-FR"))+"</td></tr>").join("");
  const creditNoteRows=(doc.creditNotes||[]).map(note=>`<tr><td>${esc(note.date)}</td><td>${esc(note.number)}</td><td>${money(note.payableAmount??note.total)} ${esc(doc.currency||"")}</td><td>${note.status==="posted"?"Comptabilisé":"À vérifier"}</td></tr>`).join("");
  const paymentRows=(doc.payments||[]).map(payment=>`<tr><td>${esc(payment.date)}</td><td>${money(payment.amount)} ${esc(doc.currency||"")}</td><td>${payment.method==="cash"?"Caisse":"Banque"}</td><td>${payment.status==="posted"?"Comptabilisé":"À vérifier"}</td></tr>`).join("");
  const supplierBalance=doc.type==="invoice"?supplierInvoiceBalance(doc):0;
  const { box } = modal(`<h2>${esc(doc.number)}</h2><p>${doc.type === "order" ? "Commande fournisseur" : "Facture fournisseur"} · ${esc(supplierName(doc.supplierId))} · ${esc(doc.date)}</p>
    <p>État : <strong>${esc(statusLabel(doc.status))}</strong> · Total : <strong>${money(doc.total)} ${esc(doc.currency)}</strong></p>
    ${orderTracking?"<section class=\"card\"><h3>Suivi de livraison</h3><p>Prévision : <strong>"+esc(orderTracking.expectedDeliveryDate||"Non renseignée")+"</strong> · Situation : <strong>"+esc(deliveryStateLabel(orderTracking.deliveryState))+"</strong></p><p>Quantité commandée : "+orderTracking.orderedBase+" · Reçue : "+orderTracking.receivedBase+" · Reliquat : <strong>"+orderTracking.remainingBase+"</strong> · Avancement : "+orderTracking.progress+" %</p><p>"+esc(doc.deliveryNote||"Aucune consigne de livraison.")+"</p><p>Réceptions enregistrées : "+orderTracking.receiptCount+"</p></section>":""}
    ${doc.type==="invoice"?`<p>Échéance : <strong>${esc(doc.dueDate||"Non définie")}</strong> · Délai fournisseur : ${Number.isInteger(doc.paymentTermsDays)?doc.paymentTermsDays+" jours":"Non renseigné"}</p><p>Montant TTC dû : ${money(supplierInvoicePayable(doc))} · Réglé : ${money(supplierInvoicePaid(doc))} · Avoirs : ${money((doc.creditNotes||[]).reduce((sum,note)=>sum+num(note.payableAmount??note.total),0))} · Reste : <strong>${money(supplierBalance)}</strong></p><h3>Avoirs fournisseurs</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Référence</th><th>Montant</th><th>État</th></tr></thead><tbody>${creditNoteRows||"<tr><td colspan=\"4\">Aucun avoir.</td></tr>"}</tbody></table></div><h3>Historique des règlements</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Montant</th><th>Mode</th><th>État</th></tr></thead><tbody>${paymentRows||"<tr><td colspan=\"4\">Aucun règlement enregistré.</td></tr>"}</tbody></table></div>`:""}
    ${linkedOrder ? `<p>Commande liée : ${esc(linkedOrder.number)}</p>` : ""}
    <div class="table-wrap"><table><thead><tr><th>Nature</th><th>Désignation</th><th>Entrepôt</th><th>Quantité</th><th>Coût unitaire HT</th><th>Quantité de base</th><th>Reçu / reliquat (base)</th></tr></thead><tbody>${lines}</tbody></table></div>
    <p>Quantité de base restant à entrer : <strong>${round(remaining)}</strong></p>
    ${doc.type==="order"?"<h3>Historique des réceptions partielles</h3><div class=\"table-wrap\"><table><thead><tr><th>Date de réception</th><th>Enregistrée le</th><th>Quantités reçues</th></tr></thead><tbody>"+(receiptHistoryRows||"<tr><td colspan=\"3\">Aucune réception enregistrée.</td></tr>")+"</tbody></table></div><h3>Historique des dates prévisionnelles</h3><div class=\"table-wrap\"><table><thead><tr><th>Ancienne date</th><th>Nouvelle date</th><th>Modifiée le</th></tr></thead><tbody>"+(deliveryUpdateRows||"<tr><td colspan=\"3\">Aucune modification de date.</td></tr>")+"</tbody></table></div>":""}
    <div id="pd-detail-actions" class="actions"></div><div id="pd-detail-error" class="errors"></div>
    <div class="actions"><button class="secondary" data-close>Fermer</button></div>`);
  const actions = box.querySelector("#pd-detail-actions");
  const addAction = (label, fn) => { const button = document.createElement("button"); button.textContent = label; button.addEventListener("click", fn); actions.append(button); };
  if (doc.status === "draft" && doc.type === "invoice") addAction("Configurer l’imputation comptable", () => configureSupplierAccounting(doc));
  if (doc.status === "draft" && doc.type === "invoice") addAction("Valider la facture", () => validateInvoice(doc, box));
  if (doc.type === "invoice" && doc.status === "validated" && !doc.accountingPostedAt) addAction("Comptabiliser la facture", () => postSupplierAccounting(doc, box));
  if (doc.type === "invoice" && doc.status === "validated" && doc.accountingPostedAt && supplierBalance > 0.001) addAction("Modifier l’échéance", () => openSupplierDueDateEditor(doc));
  if (doc.type === "invoice" && doc.status === "validated" && doc.accountingPostedAt && supplierBalance > 0.001) addAction("Enregistrer un règlement", () => openSupplierPayment(doc));
  if (doc.type === "invoice" && doc.status === "validated" && doc.accountingPostedAt && supplierBalance > 0.001) addAction("Créer un avoir fournisseur", () => openSupplierCreditNote(doc));
  if (doc.type === "order" && ["draft","ordered","partially_received"].includes(doc.status) && orderTracking?.remainingBase>0) addAction("Mettre à jour la livraison prévue", () => openOrderDeliveryEditor(doc));
  if (doc.type === "order" && doc.status === "draft") addAction("Confirmer la commande", () => {
    doc.status = "ordered";
    doc.confirmedAt = new Date().toISOString();
    persist("Commande confirmée. Vous pouvez désormais enregistrer ses réceptions.");
    box.closest("dialog").close();
    openDetail(doc.id);
  });
  if (doc.type === "order" && ["ordered","partially_received"].includes(doc.status) && remaining > 0) addAction("Enregistrer une réception partielle", () => openReceipt(doc));
  if (doc.type === "invoice" && !doc.orderId && doc.status === "validated" && stockState?.settings?.purchase_trigger === "receipt" && remaining > 0) addAction("Enregistrer la réception physique", () => openReceipt(doc));
  if (doc.type === "invoice" && doc.status === "validating" && doc.pendingInvoiceReceipt) addAction("Réessayer la validation et l’entrée en stock", () => postReceipt(doc, doc.pendingInvoiceReceipt.lines, box, "supplier_invoice").then(async () => { if (!doc.pendingInvoiceReceipt && doc.status === "validating") { doc.status="validated"; doc.validatedAt=new Date().toISOString(); persist("Facture fournisseur validée."); await postSupplierAccounting(doc, box); } }));
  if (["draft","ordered"].includes(doc.status)) addAction("Annuler le document", () => { if (doc.type === "order" && doc.lines.some(line=>num(line.receivedBase)>0)) { box.querySelector("#pd-detail-error").textContent = "Une commande déjà reçue ne peut pas être annulée depuis cette action."; return; } doc.status="cancelled"; persist("Document annulé."); box.closest("dialog").close(); renderList(); });
}
async function postReceipt(doc, requestedLines, box, sourceType, receiptDate = null) {
  const pendingKey = sourceType === "supplier_invoice" ? "pendingInvoiceReceipt" : "pendingReceipt";
  if (!doc[pendingKey]) { doc[pendingKey] = { operationUid:uuid(), lines:requestedLines, sourceType, sourceId:String(doc.id), documentDate:receiptDate || doc.date || today(), attempted:false }; persist(); }
  const pending = doc[pendingKey];
  const requestKey = String(doc.id) + ":" + pendingKey;
  if (activeReceiptOperations.has(requestKey)) return;
  activeReceiptOperations.add(requestKey);
  try {
    // Vérifier toutes les allocations avant d'envoyer la réception au serveur :
    // un refus local après confirmation distante laisserait un mouvement physique orphelin.
    const linkedOrder = sourceType === "supplier_invoice" && doc.orderId
      ? data().documents.find(item => item.id === doc.orderId)
      : null;
    const allocationPlan = sourceType === "supplier_invoice" && doc.orderId
      ? planSupplierInvoiceReceiptAllocation(linkedOrder, doc, pending.lines)
      : { ok: true, allocations: [] };
    if (!allocationPlan.ok) {
      if (!pending.attempted) {
        delete doc[pendingKey];
        if (sourceType === "supplier_invoice") doc.status = "draft";
        persist();
      }
      throw new Error(allocationPlan.error);
    }
    // Marquer l'envoi avant l'appel reseau : apres une reponse incertaine, conserver
    // le meme identifiant idempotent et ne jamais fabriquer une nouvelle reception.
    pending.attempted = true;
    persist();
    const result = await postCloudStockDocument({
      operationUid:pending.operationUid, documentType:"receipt", documentDate:pending.documentDate || doc.date,
      reference:doc.reference || doc.number, note:"Réception fournisseur — " + supplierName(doc.supplierId),
      sourceType:pending.sourceType, sourceId:pending.sourceId,
      lines:pending.lines,
    });
    if (!result?.ok) throw new Error("Le serveur n'a pas confirmé la réception du stock.");
    // L'affectation a déjà été validée intégralement ; son application ne peut plus échouer
    // sur un dépassement de reliquat après que le serveur a inscrit le mouvement.
    for (const allocation of allocationPlan.allocations) {
      allocation.orderLine.receivedBase = round(num(allocation.orderLine.receivedBase) + allocation.quantity);
    }
    for (const line of pending.lines) {
      const baseQty = num(line.quantity);
      const match = doc.lines[Number(line.line_index)];
      if (match) {
        if (sourceType === "supplier_invoice") {
          match.stockPostedBase = round(num(match.stockPostedBase) + baseQty);
        } else match.receivedBase = round(num(match.receivedBase) + baseQty);
      }
    }
    if (linkedOrder) linkedOrder.status = linkedOrder.lines.every(item => num(item.receivedBase) >= item.baseQuantity) ? "received" : "partially_received";
    if (doc.type === "order") {
      doc.receiptHistory ||= [];
      doc.receiptHistory.push({date:pending.documentDate||today(),recordedAt:new Date().toISOString(),operationUid:pending.operationUid,lines:pending.lines.map(line=>({productId:line.product_id,warehouseId:line.warehouse_id,quantity:num(line.quantity)}))});
    }
    delete doc[pendingKey];
    if (doc.type === "order") {
      const fullyReceived=doc.lines.every(line => line.lineType==="service"||line.lineType==="fixed_asset"||num(line.receivedBase)>=num(line.baseQuantity));
      doc.status=fullyReceived?"received":"partially_received";
      if(fullyReceived) doc.receivedAt=new Date().toISOString();
    }
    persist("Entrée de stock fournisseur confirmée.");
    box?.closest("dialog")?.close(); renderList();
  } catch (error) {
    box.querySelector("#pd-detail-error").textContent = (error?.message || "Réception impossible.") + " L'opération est conservée : réessayez sans créer un nouveau mouvement.";
    if (!box.querySelector("#pd-retry")) {
      const retry = document.createElement("button"); retry.id="pd-retry"; retry.textContent="Réessayer la même réception";
      retry.addEventListener("click", () => postReceipt(doc, requestedLines, box, sourceType)); box.querySelector("#pd-detail-actions").append(retry);
    }
  } finally {
    activeReceiptOperations.delete(requestKey);
  }
}
function openReceipt(doc) {
  const { box } = modal(`<h2>Réception fournisseur — ${esc(doc.number)}</h2><p>Renseignez uniquement les quantités reçues à cette date. Le reliquat restera à recevoir.</p>
    <div><label>Date de réception physique</label><input id="pr-date" type="date" value="${today()}"></div>
    <div class="table-wrap"><table><thead><tr><th>Article</th><th>Restant (base)</th><th>Reçu (base)</th><th>Lot / série</th></tr></thead><tbody>${doc.lines.map((line,index) => ({line,index})).filter(({line}) => line.lineType !== "service" && line.lineType !== "fixed_asset").map(({line,index}) => {
      const item=product(line.productId), left=Math.max(0,line.baseQuantity-num(line.receivedBase));
      return `<tr data-receive-line="${index}"><td>${esc(item?.name||"Article")}</td><td>${round(left)}</td><td><input class="pr-qty" type="number" min="0" max="${left}" step="0.0001" value="${left}"></td><td><input class="pr-trace" placeholder="${item?.tracking === "serial" ? "Séries séparées par virgule" : item?.tracking === "lot" ? "Code lot" : "Facultatif"}"></td></tr>`;
    }).join("")}</tbody></table></div><div id="pd-detail-error" class="errors"></div><div id="pd-detail-actions" class="actions"></div>
    <div class="actions"><button id="pr-confirm">Confirmer la réception</button><button class="secondary" data-close>Annuler</button></div>`);
  box.querySelector("#pr-confirm").addEventListener("click", () => {
    const lines=[];
    for (const row of box.querySelectorAll("[data-receive-line]")) {
      const index=Number(row.dataset.receiveLine), source=doc.lines[index], qty=num(row.querySelector(".pr-qty").value);
      if (qty<=0) continue;
      const item=product(source.productId), trace=row.querySelector(".pr-trace").value.trim();
      if (qty > Math.max(0,source.baseQuantity-num(source.receivedBase))) { box.querySelector("#pd-detail-error").textContent="La quantité reçue dépasse le reliquat."; return; }
      const serials=item?.tracking === "serial" ? trace.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean) : [];
      if (item?.tracking === "serial" && serials.length !== qty) { box.querySelector("#pd-detail-error").textContent="Un numéro de série est requis pour chaque unité entière."; return; }
      if (item?.tracking === "lot" && !trace) { box.querySelector("#pd-detail-error").textContent="Le code du lot est obligatoire."; return; }
      lines.push({ line_index:index, product_id:source.productId, warehouse_id:source.warehouseId, quantity:qty, unit_cost:source.baseUnitCost, lot_code:item?.tracking === "lot" ? trace : null, serial_numbers:serials });
    }
    if (!lines.length) { box.querySelector("#pd-detail-error").textContent="Saisissez au moins une quantité reçue."; return; }
    postReceipt(doc, lines, box, "supplier_receipt", box.querySelector("#pr-date").value || today());
  });
}
async function postSupplierAccounting(doc, box) {
  if (doc.accountingPostedAt) return true;
  const reference = "ACHAT FOURNISSEUR " + String(doc.number || doc.id);
  const alreadyPosted = (store.entries || []).find(entry => entry.reference === reference);
  if (alreadyPosted) {
    doc.accountingPostedAt = alreadyPosted.date ? new Date().toISOString() : new Date().toISOString();
    doc.accountingEntryId = alreadyPosted.id || null;
    persist("Écriture fournisseur déjà présente : état de comptabilisation réconcilié.");
    box.closest("dialog")?.close(); renderList(); return true;
  }
  const mode = stockState?.settings?.accountingMode || "perpetual";
  const proposal = buildSupplierInvoiceJournalEntry(store, doc, mode);
  if (!proposal.ok) { box.querySelector("#pd-detail-error").textContent = proposal.errors.join(" "); return false; }
  const result = postSupplierInvoiceJournalEntry(store, doc, mode);
  if (!result.ok) { box.querySelector("#pd-detail-error").textContent = (result.errors || ["Comptabilisation impossible."]).join(" "); return false; }
  doc.accountingPostedAt = new Date().toISOString();
  doc.accountingEntryId = (store.entries || []).find(entry => entry.reference === "ACHAT FOURNISSEUR " + String(doc.number || doc.id))?.id || null;
  persist("Facture fournisseur comptabilisée dans le journal des achats.");
  box.closest("dialog")?.close(); renderList(); return true;
}
async function validateInvoice(doc, box) {
  const linkedOrder = doc.orderId ? data().documents.find(item => String(item.id) === String(doc.orderId)) : null;
  const controlReport = buildSupplierInvoiceControlReport({
    documents: data().documents,
    invoice: doc,
    order: linkedOrder,
    requireReceived: stockState?.settings?.purchase_trigger === "receipt",
  });
  if (!controlReport.ok) {
    box.querySelector("#pd-detail-error").textContent = controlReport.errors[0].message;
    return;
  }
  const proposal = buildSupplierInvoiceJournalEntry(store, doc, stockState?.settings?.accountingMode || "perpetual");
  if (!proposal.ok) { box.querySelector("#pd-detail-error").textContent = proposal.errors.join(" "); return; }
  if (doc.orderId) {
    const order=data().documents.find(item=>item.id===doc.orderId);
    const matchingError=validateInvoiceAgainstOrder(order,doc,{requireReceived:stockState?.settings?.purchase_trigger === "receipt"});
    if (matchingError) { box.querySelector("#pd-detail-error").textContent=matchingError; return; }
  }
  if (stockState?.settings?.purchase_trigger === "supplier_invoice") {
    const lines=[];
    for (const line of doc.lines) {
      if (line.lineType === "service" || line.lineType === "fixed_asset") continue;
      // Chaque facture possède son propre cumul d'entrée ; le cumul reçu de la commande
      // ne doit jamais neutraliser une facture ultérieure portant sur une autre tranche.
      const already=num(line.stockPostedBase);
      const qty=Math.max(0,line.baseQuantity-already);
      if (qty>0) {
        const item=product(line.productId), trace=String(line.trace||"").trim();
        const serials=item?.tracking === "serial" ? trace.split(/[,;\\n]+/).map(value=>value.trim()).filter(Boolean) : [];
        if (item?.tracking === "lot" && !trace) { box.querySelector("#pd-detail-error").textContent="Le code de lot est obligatoire avant la validation de la facture."; return; }
        if (item?.tracking === "serial" && serials.length !== qty) { box.querySelector("#pd-detail-error").textContent="La facture doit contenir un numéro de série par unité entière reçue."; return; }
        lines.push({line_index:doc.lines.indexOf(line),product_id:line.productId,warehouse_id:line.warehouseId,quantity:qty,unit_cost:line.baseUnitCost,lot_code:item?.tracking === "lot" ? trace : null,serial_numbers:serials});
      }
    }
    if (lines.length) {
      doc.status="validating"; persist();
      await postReceipt(doc,lines,box,"supplier_invoice");
      if (doc.pendingInvoiceReceipt || doc.status !== "validating") return;
    }
  }
  doc.status="validated"; doc.validatedAt=new Date().toISOString(); persist("Facture fournisseur validée."); await postSupplierAccounting(doc, box);
}

/**
 * Ouvre le formulaire d'achat existant avec les suggestions du stock.
 * Le fournisseur et les coûts restent à la décision de l'utilisateur.
 */
export async function openReplenishmentPurchaseOrder(suggestions = []) {
  try {
    const remote = await readCloudStock();
    stockState = remote;
    const prepared = prepareStockReplenishmentDraftLines(
      suggestions,
      data().documents,
      remote.products || [],
      remote.warehouses || [],
    );
    if (!prepared.length) {
      toast("Aucune quantité supplémentaire à commander : les commandes ouvertes couvrent déjà les suggestions, ou aucun entrepôt actif n’est disponible.");
      return;
    }
    if (!data().suppliers.some(item => item.active !== false)) {
      toast("Créez d’abord un fournisseur actif dans le module Achats.");
      return;
    }
    openDocument("order", { fromReplenishment:true, replenishmentLines:prepared });
  } catch (error) {
    toast(error?.message || "Impossible de préparer le brouillon de commande.", 6000);
  }
}

export async function viewPurchases(readOnly = false, role = null) {
  const token=++renderToken;
  if (readOnly || role === "reader") { $app.innerHTML='<section class="card"><h2>Achats</h2><p>Accès réservé à l’administrateur et au comptable.</p></section>'; return; }
  if (!hasActiveStockCompany()) { $app.innerHTML='<section class="card"><h2>Achats</h2><p>Le module Achats nécessite un espace professionnel connecté pour garantir la synchronisation et la traçabilité du stock.</p></section>'; return; }
  $app.innerHTML='<section class="card"><p>Chargement des articles, entrepôts et paramètres de stock…</p></section>';
  try {
    const remote=await readCloudStock();
    if (token!==renderToken) return;
    stockState=remote;
    renderList();
  } catch(error) {
    if (token!==renderToken) return;
    $app.innerHTML='<section class="card"><h2>Achats indisponibles</h2><p class="errors"></p><button id="pa-retry">Réessayer</button></section>';
    $app.querySelector(".errors").textContent=error?.message || "Lecture du stock impossible.";
    $app.querySelector("#pa-retry").addEventListener("click",()=>viewPurchases(readOnly,role));
  }
}
