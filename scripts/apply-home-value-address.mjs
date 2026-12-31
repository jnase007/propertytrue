#!/usr/bin/env node
/**
 * Replace the home-value community picker with an address field.
 * Run: node scripts/apply-home-value-address.mjs
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (name.endsWith(".html")) files.push(full);
  }
  return files;
}

function selectedValue(selectHtml) {
  const selected = selectHtml.match(/<option value="([^"]+)" selected>/);
  if (selected) return selected[1];
  const first = selectHtml.match(/<option value="([^"]+)"/);
  return first ? first[1] : "";
}

function replacement(defaultId) {
  return `<input type="hidden" name="neighborhood" value="${defaultId}" />
        <input type="hidden" name="city" value="" />
        <input type="hidden" name="zip" value="" />
        <input type="hidden" name="market" value="" />
        <input type="hidden" name="market_path" value="" />
        <input type="hidden" name="neighborhood_name" value="" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>`;
}

function rewriteForm(form) {
  let next = form.replace(
    /<div style="grid-column:1\/-1"><label>Street address \*<\/label><input required name="address" autocomplete="street-address" \/><\/div>/,
    `<div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" placeholder="Start typing the street address" /></div>`,
  );
  next = next.replace(/<div><label>(?:Area|Submarket|Village) \*<\/label><select required name="neighborhood">[\s\S]*?<\/select><\/div>/, (block) => replacement(selectedValue(block)));
  return next;
}

function rewriteHtml(html) {
  if (!html.includes('data-tool="home-value"')) return html;
  let next = html.replace(/<form class="cm-form" data-tool="home-value"[\s\S]*?<\/form>/g, rewriteForm);
  if (!next.includes("address-autocomplete.css")) {
    next = next.replace("</head>", `  <link rel="stylesheet" href="/costamesa/address-autocomplete.css?v=addr-1" />\n</head>`);
  }
  if (!next.includes("address-autocomplete.js")) {
    next = next.replace(/<script src="\/costamesa\/costamesa\.js[^"]*"><\/script>/, `<script src="/costamesa/address-autocomplete.js?v=addr-1" defer></script>\n  <script src="/costamesa/costamesa.js?v=lead-3"></script>`);
  } else {
    next = next.replace(/costamesa\.js\?v=[^"]+/, "costamesa.js?v=lead-3");
  }
  return next;
}

let changed = 0;
for (const file of walk(join(ROOT, "sites"))) {
  const html = readFileSync(file, "utf8");
  const next = rewriteHtml(html);
  if (next !== html) {
    writeFileSync(file, next);
    changed += 1;
  }
}
console.log(`Updated ${changed} home-value pages.`);
