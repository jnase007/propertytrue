#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = new URL(".", import.meta.url).pathname;
const replacement = `<input type="hidden" name="neighborhood" value="\${selected}" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>`;

for (const name of readdirSync(dir).filter((file) => file.startsWith("build-") && file.endsWith(".mjs"))) {
  const file = join(dir, name);
  let text = readFileSync(file, "utf8");
  const before = text;
  text = text.replace(
    /(<form class="cm-form" data-tool="home-value"[\s\S]*?)<div><label>(?:Area|Submarket|Village) \*<\/label><select required name="neighborhood">\$\{(?:areaOptions|neighborhoodOptions|villageOptions)\([^)]*\)\}<\/select><\/div>/,
    `$1${replacement}`,
  );
  text = text.replace(
    /(<form class="cm-form" data-tool="home-value"[\s\S]*?<label>)Street address \*/g,
    "$1Home address *",
  );
  if (text.includes('data-tool="home-value"') && !text.includes("address-autocomplete.js")) {
    text = text.replace(
      /<script src="\/costamesa\/costamesa\.js[^"]*"><\/script>/g,
      `<script src="/costamesa/address-autocomplete.js?v=addr-1" defer></script>\n  <script src="/costamesa/costamesa.js?v=lead-3"></script>`,
    );
    text = text.replace("</head>", `  <link rel="stylesheet" href="/costamesa/address-autocomplete.css?v=addr-1" />\n</head>`);
  }
  if (text !== before) writeFileSync(file, text);
}

const costa = join(dir, "build-costamesa.mjs");
let costaText = readFileSync(costa, "utf8");
costaText = costaText.replace(
  /<div><label>Submarket \*<\/label><select required name="neighborhood">\$\{neighborhoodOptions\(scope\)\}<\/select><\/div>/,
  `<input type="hidden" name="neighborhood" value="costa-mesa" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>`,
);
writeFileSync(costa, costaText);
console.log("Updated home-value builders.");
