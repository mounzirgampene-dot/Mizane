import { strict as assert } from "node:assert";
import { getTaxCountryProfile } from "../js/tax-core.js";
import { getCountry } from "../js/countries.js";

// Phase 2 central Africa: baseline guardrails.
// This suite verifies the existing implementation state; it does not certify tax law.
const expected = {
  CM: { name: "Cameroun", currency: "XAF", status: "active", modules: ["VAT"] },
  GA: { name: "Gabon", currency: "XAF", status: "active", modules: ["VAT"] },
  TD: { name: "Tchad", currency: "XAF", status: "active", modules: ["VAT", "IS", "IR", "WITHHOLDING"] },
  CG: { name: "République du Congo (Congo-Brazzaville)", currency: "XAF", status: "research_required", modules: [] },
  CF: { name: "République centrafricaine", currency: "XAF", status: "research_required", modules: [] },
  GQ: { name: "Guinée équatoriale", currency: "XAF", status: "active", modules: ["VAT"] },
  CD: { name: "République démocratique du Congo", currency: "CDF", status: "active", modules: ["VAT"] }
};

for (const [code, spec] of Object.entries(expected)) {
  const profile = getTaxCountryProfile(code);
  assert.equal(profile.countryName, spec.name, code + " : nom du profil");
  assert.equal(profile.currency, spec.currency, code + " : devise");
  assert.equal(profile.status, spec.status, code + " : statut initial connu");
  assert.deepEqual(profile.calculationModules, spec.modules, code + " : modules réellement exposés");
  assert.ok(Array.isArray(profile.legalSources) && profile.legalSources.length >= 2, code + " : sources à documenter");
  assert.ok(Array.isArray(profile.rules), code + " : règles présentes sous forme de liste");

  const selector = getCountry(code);
  assert.equal(selector.name, spec.name, code + " : pays présent dans le sélecteur");
  assert.equal(selector.currency, spec.currency, code + " : devise du sélecteur");
}

for (const code of ["CG", "CF"]) {
  const profile = getTaxCountryProfile(code);
  assert.equal(profile.status, "research_required", code + " : profil non validé");
  assert.deepEqual(profile.rules, [], code + " : aucune règle fiscale activée");
  assert.deepEqual(profile.calculationModules, [], code + " : aucun calculateur exposé");
}

console.log("Phase 2 Afrique centrale — inventaire initial et garde-fous : OK");
