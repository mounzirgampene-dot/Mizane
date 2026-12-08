import { strict as assert } from "node:assert";
import { calculateTaxLine, getActiveTaxRules, getTaxCountryProfile } from "../js/tax-core.js";
import { getCountry } from "../js/countries.js";

// Contrôles de couverture technique et de blocage ; ceci ne constitue pas une certification juridique.
const expected = {
  CM: { name: "Cameroun", currency: "XAF", status: "active", modules: ["VAT"] },
  GA: { name: "Gabon", currency: "XAF", status: "active", modules: ["VAT"] },
  TD: { name: "Tchad", currency: "XAF", status: "active", modules: ["VAT", "IS", "IR", "WITHHOLDING"] },
  CG: { name: "République du Congo (Congo-Brazzaville)", currency: "XAF", status: "review_required", modules: ["IS"] },
  CF: { name: "République centrafricaine", currency: "XAF", status: "research_required", modules: [] },
  GQ: { name: "Guinée équatoriale", currency: "XAF", status: "active", modules: ["VAT"] },
  CD: { name: "République démocratique du Congo", currency: "CDF", status: "active", modules: ["VAT"] }
};

for (const [code, spec] of Object.entries(expected)) {
  const profile = getTaxCountryProfile(code);
  assert.equal(profile.countryName, spec.name, code + " : nom du profil");
  assert.equal(profile.currency, spec.currency, code + " : devise");
  assert.equal(profile.status, spec.status, code + " : statut du profil");
  assert.deepEqual(profile.calculationModules, spec.modules, code + " : modules réellement exposés");
  assert.ok(Array.isArray(profile.legalSources) && profile.legalSources.length >= 2, code + " : références documentaires");
  assert.ok(Array.isArray(profile.rules), code + " : règles sous forme de liste");

  const selector = getCountry(code);
  const selectorNames = { CG: "Congo", CF: "République Centrafricaine", GQ: "Guinée Équatoriale", CD: "Rép. Dém. du Congo" };
  const selectorName = selectorNames[code] || spec.name;
  assert.equal(selector.name, selectorName, code + " : pays présent dans le sélecteur");
  assert.equal(selector.currency, spec.currency, code + " : devise du sélecteur");
}

// Les modules absents ne doivent jamais être calculés, même si des faits informatifs sont affichés.
for (const code of ["CM", "GA", "GQ", "CD"]) {
  for (const taxType of ["IS", "IR", "WITHHOLDING"]) {
    assert.deepEqual(getActiveTaxRules(code, taxType, "2026-12-08"), [], code + " : " + taxType + " non activé");
  }
}

const congo = getTaxCountryProfile("CG");
assert.equal(congo.status, "review_required");
assert.deepEqual(congo.calculationModules, ["IS"]);
assert.equal(congo.taxFacts.find(x => x.taxType === "IS").value, "28 %");
assert.deepEqual(getActiveTaxRules("CG", "IS", "2026-12-08"), [], "CG : IS calculé par module spécialisé, pas par le moteur TVA générique");

// Les profils sans référentiel consolidé restent intégralement bloqués.
for (const code of ["CF"]) {
  const profile = getTaxCountryProfile(code);
  assert.equal(profile.status, "research_required", code + " : profil non validé");
  assert.deepEqual(profile.rules, [], code + " : aucune règle activée");
  assert.deepEqual(profile.calculationModules, [], code + " : aucun calculateur exposé");
  assert.deepEqual(getActiveTaxRules(code, "VAT", "2026-12-08"), [], code + " : aucune règle TVA active");
  assert.equal(calculateTaxLine({ countryCode: code, taxCode: code + "_VAT_STANDARD", baseAmount: 1000, date: "2026-12-08" }).ok, false);
}

// Tests de fumée des règles TVA déjà présentes dans le moteur.
// Les taux réduits exigent une confirmation explicite d'éligibilité.
const vatCases = [
  ["CM", "CM_VAT_STANDARD_INVOICED", 19.25],
  ["GA", "GA_VAT_18", 18],
  ["TD", "TD_VAT_STANDARD_INVOICED", 19.25],
  ["GQ", "GQ_VAT_15", 15],
  ["CD", "CD_VAT_16", 16]
];
for (const [countryCode, taxCode, rate] of vatCases) {
  const result = calculateTaxLine({ countryCode, taxCode, baseAmount: 1000, date: "2026-12-08" });
  assert.equal(result.ok, true, countryCode + " : calcul TVA standard");
  assert.equal(result.rate, rate, countryCode + " : taux");
  assert.equal(result.taxAmount, rate * 10, countryCode + " : montant calculé");
}
for (const [countryCode, taxCode] of [
  ["CM", "CM_VAT_ZERO_EXPORT"],
  ["GA", "GA_VAT_10"],
  ["GA", "GA_VAT_3_IRON"],
  ["GQ", "GQ_VAT_5"],
  ["CD", "CD_VAT_5"],
  ["CD", "CD_VAT_1"],
  ["CD", "CD_VAT_8"]
]) {
  assert.equal(calculateTaxLine({ countryCode, taxCode, baseAmount: 1000, date: "2026-12-08" }).ok, false, countryCode + " : éligibilité non confirmée");
  assert.equal(calculateTaxLine({ countryCode, taxCode, baseAmount: 1000, date: "2026-12-08", eligibilityConfirmed: true }).ok, true, countryCode + " : éligibilité confirmée");
}

const gabon = getTaxCountryProfile("GA");
assert.ok(gabon.rules.some(rule => rule.code === "GA_VAT_3_IRON" && rule.validFrom === "2026-07-17" && rule.eligibilityRequired), "GA : taux 3 % conditionnel et daté");
assert.ok(gabon.legalSources.some(source => source.url.includes("22595-002-2026")), "GA : loi rectificative officielle référencée");
assert.equal(calculateTaxLine({ countryCode: "GA", taxCode: "GA_VAT_3_IRON", baseAmount: 1000, date: "2026-07-16", eligibilityConfirmed: true }).ok, false, "GA : taux 3 % inactif avant le 17 juillet 2026");
const gabonThreePercent = calculateTaxLine({ countryCode: "GA", taxCode: "GA_VAT_3_IRON", baseAmount: 1000, date: "2026-07-17", eligibilityConfirmed: true });
assert.equal(gabonThreePercent.ok, true, "GA : taux 3 % actif à compter du 17 juillet 2026");
assert.equal(gabonThreePercent.rate, 3);

const chad = getTaxCountryProfile("TD");
assert.equal(chad.taxScales.find(scale => scale.taxType === "IR").brackets[0].to, 800000);
assert.ok(chad.legalSources.some(source => source.url.includes("CGI-TCHAD-2026-FINAL.pdf")), "TD : CGI officiel 2026 référencé");

console.log("Phase 2 Afrique centrale — couverture, blocages et calculs TVA : OK");
