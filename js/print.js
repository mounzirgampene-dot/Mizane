// MIZANE — Moteur central des documents imprimables et de leur identité visuelle.
import { invoiceHTML } from "./invoice.js";
import { store, esc } from "./state.js";
export { invoiceHTML };
const TEMPLATES = new Set(["classic","modern","elegant","dynamic","minimal","corporate"]);
const COLOR = /^#[0-9a-f]{6}$/i;
const FONTS = { arial:"Arial,Helvetica,sans-serif", georgia:"Georgia,serif", system:"system-ui,sans-serif", verdana:"Verdana,Geneva,sans-serif", tahoma:"Tahoma,Geneva,sans-serif" };
const validLogo = value => typeof value === "string" && value.length <= 500000 && /^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(value);
function brandingFor(kind, snapshot) {
  const live = store.settings.documentBranding && typeof store.settings.documentBranding === "object" ? store.settings.documentBranding : {};
  const saved = snapshot && typeof snapshot === "object" ? snapshot : {};
  // Les documents conservent leur logo et leurs coordonnées historiques, mais le modèle
  // choisi dans les paramètres reste applicable même aux documents déjà créés.
  const source = { ...live, ...saved, templates: { ...(saved.templates || {}), ...(live.templates || {}) } };
  const templates = source.templates && typeof source.templates === "object" ? source.templates : {};
  const candidate = templates[kind] || templates.default || (kind === "report" ? "classic" : "modern");
  return { template:TEMPLATES.has(candidate)?candidate:"classic", primaryColor:COLOR.test(source.primaryColor||"")?source.primaryColor:"#0f766e",
    logoPosition:["left","center","right"].includes(source.logoPosition)?source.logoPosition:"left",
    logoSize:Math.max(60,Math.min(180,Number(source.logoSize)||110)), fontFamily:FONTS[source.fontFamily]||FONTS.arial, logoDataUrl:validLogo(source.logoDataUrl)?source.logoDataUrl:"",
    phone:String(source.phone||""),email:String(source.email||""),website:String(source.website||""),footerNote:String(source.footerNote||"") };
}
function companyHeader(brand) {
  const s=store.settings||{};
  let activeCompanyName="";
  try { activeCompanyName=localStorage.getItem("mizane_active_company_name_v1") || ""; } catch {}
  const companyName=String(activeCompanyName||s.companyName||"").trim() || "Entreprise";
  const logo=brand.logoDataUrl?'<img class="document-logo" src="'+brand.logoDataUrl+'" alt="Logo de l’entreprise">':'<div class="document-logo-placeholder">'+esc(companyName.slice(0,2).toUpperCase())+'</div>';
  const contacts=[
    ["Adresse",s.address],["Pays",s.country],["Identifiant fiscal",s.taxId],
    ["Téléphone",brand.phone],["E-mail",brand.email],["Site web",brand.website]
  ].filter(([,value])=>String(value||"").trim()).map(([label,value])=>'<div class="document-company-contact"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join("");
  return '<header class="document-brand-header brand-align-'+brand.logoPosition+'"><div class="document-brand-identity">'+logo+'<div class="document-company-details"><strong class="document-company-name">'+esc(companyName)+'</strong>'+(contacts?'<div class="document-company-contacts">'+contacts+'</div>':"")+'</div></div><span class="document-brand-accent" aria-hidden="true"></span></header>';
}
export function printHTML(title, inner, options = {}) {
  let area=document.getElementById("print-area");
  if(!area){area=document.createElement("div");area.id="print-area";document.body.appendChild(area);}
  const kind=["invoice","quote","credit_note"].includes(options.kind)?options.kind:"report";
  const brand=brandingFor(kind,options.brandingSnapshot);
  // Pour les factures historiques, le modèle courant est une surcharge explicite du snapshot.
  if (kind === "invoice" && TEMPLATES.has(options.templateOverride)) brand.template=options.templateOverride;
  const language=store.settings.language||"fr",direction=language==="ar"?"rtl":"ltr";
  const titleBlock=options.hideTitle?"":'<div class="print-head">'+esc(title)+'</div>';
  const footerBlock=options.hideFooter?"":'<div class="print-foot">Édité avec MIZANE — '+esc(store.settings.companyName)+' — '+new Date().toLocaleString()+'</div>';
  area.innerHTML='<div class="print-doc doc-template-'+brand.template+'" dir="'+direction+'" lang="'+esc(language)+'" style="--document-accent:'+brand.primaryColor+';--document-logo-width:'+brand.logoSize+'px;--document-font:'+brand.fontFamily+'">'+companyHeader(brand)+titleBlock+'<main class="document-content">'+inner+'</main>'+(brand.footerNote?'<div class="document-custom-footer">'+esc(brand.footerNote)+'</div>':"")+footerBlock+'</div>';
  window.print();
}
