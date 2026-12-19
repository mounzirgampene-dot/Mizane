// MIZANE TVA — indicateurs, alertes descriptives et assistant de lecture.
const round = value => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
const safeDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
const monthIndex = value => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})$/);
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : NaN;
};
const pct = (current, previous) => previous === 0 ? (current === 0 ? 0 : null) : round((current - previous) / Math.abs(previous) * 100);

export function buildVatIntelligence({ series, declarations = [], deadlines = [], today = new Date().toISOString().slice(0,10), changeThreshold = 30 } = {}) {
  if (!series?.ok || !Array.isArray(series.months)) return { ok:false, currencies:[], alerts:[], summary:{}, errors:["Série mensuelle indisponible : analyse impossible."] };
  const currencies = [...new Set(series.months.flatMap(item => Object.keys(item.byCurrency || {})))].sort();
  const alerts = [];
  const metrics = {};
  for (const currency of currencies) {
    const months = series.months.map(item => ({ month:item.month, ...(item.byCurrency?.[currency] || {}) }));
    const populated = months.filter(item => item.byCurrency || item.netVatPayable !== undefined);
    const latest = populated.at(-1) || { month:"", outputVat:0, deductibleInputVat:0, netVatPayable:0, salesBase:0, purchaseBase:0 };
    const previous = populated.length > 1 ? populated.at(-2) : null;
    const change = previous ? pct(Number(latest.netVatPayable || 0), Number(previous.netVatPayable || 0)) : null;
    metrics[currency] = { latest, previous, changePercent:change, months:populated };
    if (previous && change !== null && Math.abs(change) >= Number(changeThreshold)) {
      alerts.push({ severity:"info", code:"vat_net_change", currency, month:latest.month,
        message:"Variation de "+Math.abs(change)+" % de la TVA nette entre "+previous.month+" et "+latest.month+".",
        detail:"Écart descriptif à examiner ; il ne constitue pas à lui seul une anomalie fiscale." });
    } else if (previous && change === null && Number(latest.netVatPayable || 0) !== 0) {
      alerts.push({ severity:"info", code:"vat_new_balance", currency, month:latest.month,
        message:"Un solde TVA apparaît en "+latest.month+" alors que le mois précédent était à zéro.",
        detail:"Vérifiez les opérations et la période de rattachement." });
    }
  }
  for (const deadline of Array.isArray(deadlines)?deadlines:[]) {
    if (deadline.status === "completed" || !safeDate(deadline.dueDate)) continue;
    const days = Math.round((Date.parse(deadline.dueDate+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
    if (days < 0) alerts.push({ severity:"warning",code:"deadline_overdue",deadlineId:deadline.id,message:"Échéance dépassée : "+deadline.title+" ("+deadline.dueDate+").",detail:"Vérifiez le dépôt ou mettez à jour le statut après contrôle." });
    else if (days <= 7) alerts.push({ severity:"warning",code:"deadline_soon",deadlineId:deadline.id,message:"Échéance dans "+days+" jour(s) : "+deadline.title+".",detail:"Date et source à vérifier selon le régime applicable." });
  }
  for (const declaration of Array.isArray(declarations)?declarations:[]) {
    if (["draft","review_required"].includes(declaration.status)) alerts.push({ severity:"warning",code:"declaration_pending",declarationId:declaration.id,currency:declaration.currency,message:"Déclaration à finaliser : "+declaration.countryName+" · "+declaration.startDate+" au "+declaration.endDate+" ("+declaration.currency+").",detail:"Contrôle et validation humaine requis." });
  }
  const severityRank = { warning:0, info:1 };
  alerts.sort((a,b)=>(severityRank[a.severity]??9)-(severityRank[b.severity]??9));
  return { ok:true,year:series.year,currencies,metrics,alerts,summary:{currencyCount:currencies.length,alertCount:alerts.length,warningCount:alerts.filter(x=>x.severity==="warning").length},errors:[] };
}

export function answerVatQuestion(question, intelligence, { declarations = [], deadlines = [], countryName = "", periodLabel = "" } = {}) {
  const q = String(question || "").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim();
  if (!q) return "Posez une question sur la TVA collectée, la TVA déductible, le solde, les variations, les déclarations ou les échéances.";
  if (!intelligence?.ok) return "Les données d'analyse ne sont pas disponibles pour le moment.";
  const currency = intelligence.currencies.find(code => q.includes(code.toLowerCase())) || (intelligence.currencies.length===1?intelligence.currencies[0]:null);
  if (/alerte|anomal|attention|risque/.test(q)) {
    if (!intelligence.alerts.length) return "Aucune alerte descriptive n'est détectée dans les données actuellement disponibles.";
    return intelligence.alerts.map(item=>"• "+item.message+" "+item.detail).join("\n");
  }
  if (/declar|depot|validee|brouillon/.test(q)) {
    const list=(Array.isArray(declarations)?declarations:[]);
    if (!list.length) return "Aucune déclaration n'est enregistrée dans le coffre TVA.";
    return list.map(item=>item.countryName+" · "+item.startDate+" au "+item.endDate+" · "+item.currency+" · "+item.status).join("\n");
  }
  if (/echeance|calendrier|date limite|retard/.test(q)) {
    const list=(Array.isArray(deadlines)?deadlines:[]).filter(x=>x.status!=="completed");
    if (!list.length) return "Aucune échéance ouverte n'est enregistrée. Le calendrier n'invente pas de dates légales : ajoutez uniquement celles confirmées par une source officielle.";
    return list.map(item=>item.dueDate+" · "+item.title+" · "+item.sourceLabel).join("\n");
  }
  if (!currency) return "Plusieurs devises sont présentes ("+intelligence.currencies.join(", ")+"). Précisez le code devise dans votre question afin d'éviter toute addition entre monnaies.";
  const data=intelligence.metrics[currency];
  const latest=data?.latest||{};
  if (/evol|variation|compar|precedent|mois dernier/.test(q)) {
    if (!data?.previous) return "Je ne dispose pas d'un mois précédent exploitable pour comparer la devise "+currency+".";
    const change=data.changePercent===null?"non calculable (mois précédent à zéro)":data.changePercent+" %";
    return "Pour "+currency+", la TVA nette est passée de "+round(data.previous.netVatPayable)+" en "+data.previous.month+" à "+round(latest.netVatPayable)+" en "+latest.month+" ("+change+"). Cette variation est descriptive et doit être rapprochée des factures et avoirs.";
  }
  if (/collect|vente|sortie/.test(q)) return "TVA collectée en "+(latest.month||periodLabel)+" : "+round(latest.outputVat)+" "+currency+".";
  if (/deduct|achat|recuper/.test(q)) return "TVA déductible en "+(latest.month||periodLabel)+" : "+round(latest.deductibleInputVat)+" "+currency+".";
  if (/solde|net|payer|credit/.test(q)) return "TVA nette en "+(latest.month||periodLabel)+" : "+round(latest.netVatPayable)+" "+currency+(Number(latest.netVatPayable||0)<0+"".length?" (crédit net selon le calcul enregistré).":".");
  return "Je peux résumer la TVA collectée, la TVA déductible, le solde net, les variations mensuelles, les déclarations et les échéances. Précisez la devise si plusieurs devises sont présentes.";
}
