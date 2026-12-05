import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../js/tax.js", import.meta.url), "utf8");
assert.match(source, /function internationalNav\(profile\)/);
assert.match(source, /modules\.has\("IS"\)/);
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
console.log("Interface fiscale internationale : navigation commune et modules conditionnels OK");
