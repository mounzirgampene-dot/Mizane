// MIZANE — Recherche sémantique commune sur le plan comptable actif.
const STOP_WORDS = new Set([
  "achat","achats","vente","ventes","payer","paiement","paiements","reglement","reglements",
  "facture","factures","operation","operations","de","du","des","la","le","les","un","une",
  "au","aux","pour","par","avec","sur","et","en","a","d","l","chez","mon","ma","mes",
  "notre","nos","son","sa","ses","dans","apres","avant","effectue","effectuer"
]);

// Vocabulaire métier : les mots d'une opération sont rapprochés des intitulés
// réellement présents dans les plans SYSCOHADA, PCG, NCT et CGNC.
const CONCEPTS = {
  fournitures:["fourniture","bureau","papeterie","papier","stylo","cartouche","imprimante","consommable"],
  bureau:["fourniture","fournitures","papeterie","papier","stylo","cartouche"],
  loyer:["location","locations","locatif","locative","loyers","local","locaux","bail"],
  location:["loyer","loyers","locatif","locative","local","locaux","bail"],
  salaire:["salaires","remuneration","remunerations","personnel","paie","bulletin"],
  salaires:["salaire","remuneration","personnel","paie"],
  paie:["salaire","salaires","remuneration","personnel"],
  internet:["telecommunication","telecommunications","telephone","communication","abonnement"],
  wifi:["internet","telecommunication","abonnement"],
  telephone:["telecommunication","telecommunications","mobile","internet"],
  mobile:["telephone","telecommunication","abonnement"],
  electricite:["energie","eau","fourniture","consommable"],
  energie:["electricite","gaz","eau"],
  gaz:["energie","electricite"],
  eau:["energie","electricite","fourniture"],
  carburant:["carburants","essence","gasoil","diesel","transport","vehicule"],
  essence:["carburant","carburants","transport","vehicule"],
  gasoil:["carburant","carburants","transport","vehicule"],
  diesel:["carburant","carburants","transport","vehicule"],
  voiture:["vehicule","transport","materiel"],
  vehicule:["voiture","transport","carburant"],
  reparation:["entretien","maintenance","reparations"],
  reparations:["entretien","maintenance","reparation"],
  entretien:["reparation","reparations","maintenance"],
  assurance:["assurances","prime","primes"],
  assurances:["assurance","prime","primes"],
  banque:["bancaire","banques","frais","interets"],
  bancaire:["banque","banques","frais"],
  commission:["commissions","honoraires","intermediaire"],
  honoraires:["commission","commissions","intermediaires","prestation"],
  publicite:["annonce","communication","publication","marketing"],
  marketing:["publicite","annonce","communication"],
  transport:["transports","deplacement","deplacements","livraison","vehicule"],
  livraison:["transport","transports","expedition"],
  deplacement:["transport","mission","missions","voyage"],
  voyage:["deplacement","mission","transport"],
  hotel:["hebergement","mission","reception"],
  restaurant:["repas","reception","mission"],
  repas:["restaurant","reception","personnel"],
  stock:["stocks","marchandise","marchandises","approvisionnement"],
  marchandises:["marchandise","stock","approvisionnement"],
  matiere:["matieres","approvisionnement","stock"],
  materiel:["equipement","outillage","immobilisation"],
  ordinateur:["informatique","materiel","equipement"],
  informatique:["ordinateur","logiciel","materiel","telecommunication"],
  logiciel:["informatique","licence","brevet"],
  impots:["impot","taxe","taxes","fiscalite"],
  taxes:["taxe","impot","impots"],
  tva:["taxe","etat","fisc"],
  client:["clients","creance","creances"],
  clients:["client","creance","creances"],
  fournisseur:["fournisseurs","dette","dettes"],
  fournisseurs:["fournisseur","dette","dettes"],
  emprunt:["emprunts","pret","prets","credit","credits","interet"],
  credit:["emprunt","emprunts","pret","prets","banque"],
  interet:["interets","emprunt","emprunts","frais financiers"],
  caisse:["especes","liquidite","liquidites"],
  especes:["caisse","liquidite","liquidites"],
  banquecompte:["banque","comptes bancaires"],
  vente:["ventes","chiffre","affaires","marchandises","produits"],
  prestation:["prestations","service","services","honoraires"],
  service:["services","prestation","prestations"],
  subvention:["subventions","aide","aides"],
  amortissement:["amortissements","dotation","dotations"],
  don:["dons","subvention","subventions"],
  formation:["documentation","etude","etudes","personnel"],
  poste:["postal","postaux","telecommunication","affranchissement"],
  timbre:["timbres","enregistrement","fiscal"],
  securite:["sociale","cotisation","cotisations","retraite"],
  retraite:["retraites","sociale","cotisation","cotisations"],
  cotisation:["cotisations","sociale","securite sociale","organisme social","patronale","salariale"],
  cotisations:["cotisation","sociale","securite sociale","organisme social","patronale","salariale"],
  patronale:["patronales","employeur","employeur","charge sociale","cotisation"],
  salariale:["salariales","salarie","retenue","precompte","cotisation","personnel"],
  irpp:["impot","salaire","remuneration","etat","retenue"],
  its:["impot","salaire","remuneration","etat","retenue"],
  impot:["impots","taxe","fiscalite","etat"],
  salaire:["salaires","remuneration","remunerations","personnel","paie","bulletin","impot"],
  immobilier:["immeuble","immeubles","batiment","construction","local","entretien"],
  immeuble:["immobilier","batiment","construction","local","entretien"],
  multirisque:["assurance","assurances","prime","primes","immobilier"],
  vehicule:["voiture","transport","carburant","automobile","assurance"],
  automobile:["vehicule","voiture","transport","assurance"],
  relation:["relations","publique","publicite","communication"],
  relations:["relation","publique","publicite","communication"],
  publique:["relations","relation","publicite","communication"],
  achat:["achats","approvisionnement","fourniture","marchandise","transport"],
  escompte:["escomptes","accorde","accordes","reduction","financier"],
  accorde:["accordee","accordes","escompte","reduction"],
  change:["devises","conversion","perte","gain","bancaire"],
  devise:["devises","change","conversion","etrangere"],
  devises:["devise","change","conversion","etrangere"],
  mobilier:["meuble","meubles","bureau","immobilisation","equipement"],
  meuble:["mobilier","meubles","bureau","immobilisation"],
  logiciel:["informatique","licence","brevet","incorporelle","immobilisation"],
  roulant:["vehicule","voiture","transport","automobile"],
  mobile:["telephone","telecommunication","abonnement","portefeuille","electronique","paiement"],
  money:["mobile","monnaie","electronique","portefeuille","paiement"],
  portefeuille:["mobile","electronique","monnaie","paiement","banque"],
  electronique:["mobile","portefeuille","monnaie","paiement"],
  cheque:["cheques","effet","effets","fournisseur","banque"],
  cheques:["cheque","effet","effets","fournisseur","banque"],
  virement:["virements","transfert","transferts","interne","banque","caisse"],
  virements:["virement","transfert","transferts","interne","banque","caisse"],
  interne:["internes","virement","virements","transfert","transferts"],
  transfert:["transferts","virement","virements","interne"],
  avance:["avances","regularisation","regularisations","periode","charge","produit"],
  avancee:["avance","regularisation","periode"],
  regularisation:["regularisations","regul","avance","charge","produit","periode"],
  regularisations:["regularisation","regul","avance","charge","produit","periode"],
  constatee:["constatees","avance","regularisation","periode"],
  constatees:["constatee","avance","regularisation","periode"],
  charge:["charges","depense","depenses","exploitation","sociale","constatee"],
  produit:["produits","revenu","revenus","exploitation","constate"],
  amortissements:["amortissement","dotation","dotations","immobilisation"],
  dotations:["dotation","amortissement","amortissements"],
};

function normalize(value) {
  return String(value ?? "").toLocaleLowerCase("fr").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function singular(word) {
  if (word.length > 4 && word.endsWith("s")) return word.slice(0,-1);
  return word;
}
function tokens(value) {
  return normalize(value).split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w)).map(singular);
}

export function searchAccountsByDescription(accounts, query, limit = 10) {
  const queryTokens = tokens(query);
  if (!queryTokens.length) return [];
  const normalizedQuery = normalize(query);
  const telecomServiceIntent =
    /\b(facture|factures|paiement|paiements|abonnement|abonnements|frais)\b/.test(normalizedQuery) &&
    /\b(internet|wifi|telephone|mobile)\b/.test(normalizedQuery);
  const merchandiseSaleIntent =
    /\b(vente|ventes)\b/.test(normalizedQuery) &&
    /\b(marchandise|marchandises)\b/.test(normalizedQuery);
  const purchaseTransportIntent =
    /\b(transport|transports)\b/.test(normalizedQuery) &&
    /\b(achat|achats)\b/.test(normalizedQuery);
  const salesTransportIntent =
    /\b(transport|transports)\b/.test(normalizedQuery) &&
    /\b(vente|ventes)\b/.test(normalizedQuery);
  const computerEquipmentIntent =
    /\b(achat|achats|acquisition)\b/.test(normalizedQuery) &&
    /\b(materiel|informatique|ordinateur)\b/.test(normalizedQuery);
  const expandedQuery = new Set(queryTokens);
  for (const token of queryTokens) {
    for (const related of CONCEPTS[token] || []) {
      for (const word of tokens(related)) expandedQuery.add(word);
    }
  }
  const scored = accounts.map((account) => {
    const labelTokens = tokens(account.label);
    const labelSet = new Set(labelTokens);
    let score = 0;
    for (const token of expandedQuery) {
      if (labelSet.has(token)) score += queryTokens.includes(token) ? 5 : 2;
      else if (labelTokens.some((label) => label.startsWith(token) || token.startsWith(label))) score += 1;
    }
    // « Facture internet » décrit normalement une dépense télécom, pas un site web
    // immobilisé ni une vente réalisée sur Internet.
    if (telecomServiceIntent) {
      if (account.type === "expense") score += 8;
      else if (account.type === "asset" || account.type === "income") score -= 3;
      if (labelSet.has("telecommunication") || labelSet.has("telephone") || labelSet.has("abonnement")) score += 6;
    }
    // Une vente de marchandises doit proposer le compte de produits (classe 70),
    // et non les comptes de stock ou d'achats (classe 60).
    if (merchandiseSaleIntent) {
      if (String(account.code).startsWith("701")) score += 24;
      else if (account.type === "expense") score -= 6;
      else if (account.type === "asset") score -= 4;
    }
    // Le transport imputable à l'approvisionnement relève du compte 611,
    // distinct du transport sur ventes (612) et des autres transports (618).
    if (purchaseTransportIntent) {
      if (String(account.code).startsWith("611") || (labelSet.has("transport") && labelSet.has("achats"))) score += 28;
      else if (String(account.code).startsWith("612")) score -= 8;
      else if (String(account.code).startsWith("618")) score -= 3;
      else if (account.type === "asset") score -= 6;
    }
    if (salesTransportIntent) {
      if (String(account.code).startsWith("612") || (labelSet.has("transport") && labelSet.has("ventes"))) score += 28;
      else if (String(account.code).startsWith("611")) score -= 8;
      else if (String(account.code).startsWith("618")) score -= 3;
      else if (account.type === "asset") score -= 6;
    }
    // Un achat d'équipement informatique peut relever d'une immobilisation.
    // Le compte 2442 est donc prioritaire, tout en conservant les comptes de
    // petit matériel et d'équipements en charges parmi les suggestions.
    if (computerEquipmentIntent) {
      if (String(account.code).startsWith("2442")) score += 20;
      else if (String(account.code).startsWith("6056") || String(account.code).startsWith("6058")) score += 8;
      else if (account.type === "income") score -= 4;
    }
    // Les comptes de détail passent avant les comptes collectifs en cas d'égalité.
    return { account, score: score + Math.min(String(account.code).length, 6) * 0.01 };
  });
  return scored.filter((item) => item.score > 0)
    .sort((a,b) => b.score-a.score || String(a.account.code).localeCompare(String(b.account.code),"fr"))
    .slice(0,limit).map((item) => item.account);
}

export function attachAccountAutocomplete(input, accounts, onSelect, displayField = "code", searchMode = "account") {
  if (!input) return;
  const wrapper = document.createElement("div");
  wrapper.className = "account-autocomplete";
  input.parentNode.insertBefore(wrapper, input);
  wrapper.append(input);
  const menu = document.createElement("div");
  menu.className = "account-suggestions hidden";
  menu.setAttribute("role", "listbox");
  // Le menu est placé dans body pour éviter qu'il soit coupé par
  // le conteneur du tableau (défilement horizontal sur mobile).
  document.body.append(menu);
  let matches = [];
  let active = -1;
  const positionMenu = () => {
    const rect = input.getBoundingClientRect();
    const width = Math.min(rect.width, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const roomBelow = window.innerHeight - rect.bottom;
    const maxHeight = Math.min(260, Math.max(120, window.innerHeight - 24));
    const placeAbove = roomBelow < Math.min(220, maxHeight) && rect.top > roomBelow;
    menu.style.position = "fixed";
    menu.style.left = left + "px";
    menu.style.width = width + "px";
    menu.style.maxHeight = maxHeight + "px";
    menu.style.top = placeAbove ? "auto" : (rect.bottom + 4) + "px";
    menu.style.bottom = placeAbove ? (window.innerHeight - rect.top + 4) + "px" : "auto";
  };
  const close = () => { menu.classList.add("hidden"); menu.replaceChildren(); active = -1; };
  const choose = (account) => {
    input.value = String(account[displayField] ?? account.code);
    onSelect(account);
    close();
  };
  const render = () => {
    const query = input.value.trim();
    if (!query) return close();
    if (searchMode === "description") {
      matches = searchAccountsByDescription(accounts, query);
    } else {
      const normalizedQuery = normalize(query);
      matches = accounts.filter((account) =>
        normalize(account.code).startsWith(normalizedQuery) ||
        normalize(account.label).includes(normalizedQuery)
      ).slice(0,10);
    }
    menu.replaceChildren();
    if (!matches.length) return close();
    positionMenu();
    matches.forEach((account,index) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "account-suggestion";
      option.setAttribute("role","option");
      const code = document.createElement("strong");
      code.textContent = account.code;
      const label = document.createElement("span");
      label.textContent = account.label;
      option.append(code,label);
      option.addEventListener("mousedown",(event)=>{event.preventDefault();choose(account);});
      menu.append(option);
      if(index===active) option.classList.add("active");
    });
    menu.classList.remove("hidden");
  };
  input.addEventListener("input",render);
  input.addEventListener("focus",render);
  input.addEventListener("keydown",(event)=>{
    if(menu.classList.contains("hidden")) return;
    if(event.key==="ArrowDown"){event.preventDefault();active=Math.min(active+1,matches.length-1);renderActive();}
    else if(event.key==="ArrowUp"){event.preventDefault();active=Math.max(active-1,0);renderActive();}
    else if(event.key==="Enter"&&active>=0&&matches[active]){event.preventDefault();choose(matches[active]);}
    else if(event.key==="Escape") close();
  });
  input.addEventListener("blur",()=>setTimeout(close,160));
  function renderActive(){
    [...menu.children].forEach((node,index)=>{
      node.classList.toggle("active",index===active);
      node.setAttribute("aria-selected",String(index===active));
    });
  }
}
