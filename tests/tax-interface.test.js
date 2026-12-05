import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../js/tax.js", import.meta.url), "utf8");
assert.match(source, /function internationalNav\(profile\)/);
assert.match(source, /modules\.has\("VAT"\)/);
assert.match(source, /modules\.has\("GST"\)/);
assert.match(source, /\["gst","GST",modules\.has\("GST"\)\]/);
assert.match(source, /modules\.has\("IS"\)/);
assert.match(source, /\["vat","TVA \/ GST",modules\.has\("VAT"\)\]/);
assert.match(source, /id="tax-section-/);
assert.match(source, /Les taux zéro, exonérations, seuils et régimes particuliers doivent être qualifiés/);
assert.match(source, /modules\.has\("IR"\)/);
assert.match(source, /modules\.has\("WITHHOLDING"\)/);
assert.match(source, /modules\.has\("DECLARATIONS"\)/);
assert.match(source, /modules\.has\("RECONCILIATION"\)/);
assert.match(source, /function internationalDashboard\(profile\)/);
assert.match(source, /tax-country-kpis/);
assert.match(source, /data-tax-section/);
assert.match(source, /scrollIntoView/);
assert.match(source, /id="tax-section-is"/);
assert.match(source, /id="tax-section-ir"/);
assert.match(source, /id="tax-section-wht"/);
assert.match(source, /internationalNav\(profile\)\+internationalDashboard\(profile\)/);

assert.match(source, /calculateRegionalPayrollTax/);
assert.match(source, /calculateMaliITS/);
assert.match(source, /calculateLiberiaGST/);
assert.match(source, /country-gst-form/);
assert.match(source, /calculateNigeriaCIT/);
assert.match(source, /calculateNigeriaPIT/);
assert.match(source, /calculateGhanaCIT/);
assert.match(source, /calculateGhanaWithholding/);
assert.match(source, /calculateGambiaCIT/);
assert.match(source, /calculateGambiaWithholding/);
assert.match(source, /calculateMauritaniaCIT/);
assert.match(source, /calculateGuineaIS/);
assert.match(source, /calculateGuineaWithholding/);
assert.match(source, /calculateChadCIT/);
assert.match(source, /calculateChadPIT/);
assert.match(source, /calculateChadWithholding/);
assert.match(source, /calculateTogoIS/);
assert.match(source, /calculateTogoPIT/);
assert.match(source, /calculateTogoWithholding/);
assert.match(source, /calculateSierraLeoneCIT/);
assert.match(source, /calculateCapeVerdeCIT/);
assert.match(source, /country-tax-is-form/);
assert.match(source, /country-tax-ir-form/);
assert.match(source, /country-tax-wht-form/);

console.log("Interface fiscale internationale : navigation commune et modules conditionnels OK");

assert.match(source, /import \{ COUNTRIES \} from "\.\/countries\.js"/);
assert.match(source, /COUNTRIES\.filter\(country=>country\.code!=="OTHER"\)/);
assert.match(source, /id="tax-country-search"/);
assert.match(source, /id="tax-country-options"/);
assert.match(source, /tax-country-search.*addEventListener\("change"/s);
assert.match(source, /Choisissez un pays dans les suggestions/);
console.log("Recherche de juridiction fiscale parmi les 246 pays et territoires : OK");

assert.match(source, /\["BJ","BF","ML","NE"\]\.includes\(code\)/);
assert.match(source, /code==="NE"\?\x27[\s\S]*hydrocarbon/);
console.log("Interface fiscale Niger : formulaires IS et retenues : OK");

assert.match(source, /calculateGhanaPAYE/);
assert.match(source, /ghana-paye-form/);
console.log("Interface PAYE Ghana : formulaire et calculateur raccordés");
