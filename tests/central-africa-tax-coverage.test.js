import { strict as assert } from "node:assert";
import { calculateTaxLine, getActiveTaxRules, getTaxCountryProfile } from "../js/tax-core.js";
import { getCountry } from "../js/countries.js";

// Contrôles de couverture technique et de blocage ; ceci ne constitue pas une certification juridique.
const expected = {
  CM: { name: "Cameroun", currency: "XAF", status: "active", modules: ["VAT"] },
  GA: { name: "Gabon", currency: "XAF", status: "active", modules: ["VAT"] },
  TD: { name: "Tchad", currency: "XAF", status: "active", modules: ["VAT", "IS", "IR", "WITHHOLDING"] },
  CG: { name: "République du Congo (Congo-Brazzaville)", currency: "XAF", status: "research_required", modules: [] },
  CF: { name: "République centrafricaine", currency: "XAF", status: "research_required", modules: [] },
  GQ: { name: "Guinée équatoriale", selectorName: "Guinée Équatoriale", currency: "XAF", status: "active", modules: ["VAT"] },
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
  const selectorName = spec.selectorName ?? (code === "CG" ? "Congo" : code === "CF" ? "République Centrafricaine" : code === "CD" ? "Rép. Dém. du Congo" : spec.name);
  assert.equal(selector.name, selectorName, code + " : pays présent dans le sélecteur");
  assert.equal(selector.currency, spec.currency, code + " : devise du sélecteur");
}

// Les modules absents ne doivent jamais être calculés, même si des faits informatifs sont affichés.
for (const code of ["CM", "GA", "GQ", "CD"]) {
  for (const taxType of ["IS", "IR", "WITHHOLDING"]) {
    assert.deepEqual(getActiveTaxRules(code, taxType, "2026-12-08"), [], code + " : " + taxType + " non activé");
  }
}

// Les profils sans référentiel consolidé restent intégralement bloqués.
for (const code of ["CG", "CF"]) {
  const profile = getTaxCountryProfile(code);
  assert.equal(profile.status, "research_required", code + " : profil non validé");
  assert.deepEqual(profile.rules, [], code + " : aucune règle activée");
  assert.deepEqual(profile.calculationModules, [], code + " : aucun calculateur exposé");
  assert.deepEqual(getActiveTaxRules(code, "VAT", "2026-12-08"), [], code + " : aucune règle TVA active");
  assert.equal(calculateTaxLine({ countryCode: code, taxCode: code + "_VAT_STANDARD", baseAmount: 1000, date: "2026-12-08" }).ok, false);
  if (code === "CG") {
    assert.ok(profile.taxFacts.some(fact => fact.taxType === "IS" && fact.value.includes("28 %")), code + " : taux IS informatif documenté");
    assert.ok(profile.legalSources.some(source => source.url.includes("LOI%20DE%20FINANCES_2026.pdf")), code + " : loi de finances 2026 référencée");
  }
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

const gabonProfile = getTaxCountryProfile("GA");
assert.ok(gabonProfile.rules.some(rule => rule.code === "GA_VAT_3_IRON" && rule.validFrom === "2026-07-17" && rule.eligibilityRequired), "GA : taux 3 % documenté, conditionnel et daté");
assert.ok(gabonProfile.legalSources.some(source => source.url.includes("22595-002-2026")), "GA : loi rectificative officielle référencée");
const gabonBeforeEffectiveDate = calculateTaxLine({ countryCode: "GA", taxCode: "GA_VAT_3_IRON", baseAmount: 1000, date: "2026-07-16", eligibilityConfirmed: true });
assert.equal(gabonBeforeEffectiveDate.ok, false, "GA : le taux 3 % ne s'applique pas avant le 17 juillet 2026");
const gabonAfterEffectiveDate = calculateTaxLine({ countryCode: "GA", taxCode: "GA_VAT_3_IRON", baseAmount: 1000, date: "2026-07-17", eligibilityConfirmed: true });
assert.equal(gabonAfterEffectiveDate.ok, true, "GA : le taux 3 % est disponible à compter du 17 juillet 2026");
assert.equal(gabonAfterEffectiveDate.rate, 3);

const chad = getTaxCountryProfile("TD");
assert.equal(chad.taxScales.find(scale => scale.taxType === "IR").brackets[0].to, 800000);
assert.ok(chad.legalSources.some(source => source.url.includes("CGI-TCHAD-2026-FINAL.pdf")), "TD : CGI officiel 2026 référencé");

console.log("Phase 2 Afrique centrale — couverture, blocages et calculs TVA : OK");
