#!/usr/bin/env node
/**
 * Put the shared address field on every public form that asks for a property
 * address or a community. Run: node scripts/apply-address-forms.mjs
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

function addressBlock() {
  return `<div style="grid-column:1/-1"><label>Home address *</label><input required name="address" autocomplete="street-address" placeholder="Start typing the street address" /></div>
        <input type="hidden" name="neighborhood" value="" />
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

function ensureHidden(form) {
  if (form.includes('name="market_path"')) return form;
  return form.replace(
    /(<input[^>]*name="address"[^>]*>)/,
    `$1
        <input type="hidden" name="neighborhood" value="" />
        <input type="hidden" name="city" value="" />
        <input type="hidden" name="zip" value="" />
        <input type="hidden" name="market" value="" />
        <input type="hidden" name="market_path" value="" />
        <input type="hidden" name="neighborhood_name" value="" />
        <div class="cm-address-fallback" data-address-fallback hidden>
          <div><label>City *</label><input name="city_manual" autocomplete="address-level2" /></div>
          <div><label>ZIP *</label><input name="zip_manual" inputmode="numeric" autocomplete="postal-code" /></div>
        </div>
        <p class="cm-address-match" data-address-match hidden></p>`,
  );
}

function rewriteForm(form) {
  let next = form;
  next = next.replace(/<label>Street address \*<\/label>/g, "<label>Home address *</label>");
  next = next.replace(/<div><label>(?:Area|Submarket|Village) \*<\/label><select required name="neighborhood">[\s\S]*?<\/select><\/div>/, "");
  next = next.replace(/<fieldset class="cm-checks"><legend>Areas<\/legend>[\s\S]*?<\/fieldset>/, addressBlock());
  next = next.replace(/<div><label>(?:Area|Neighborhood)<\/label><(?:input|select)[^>]*name="neighborhood"[\s\S]*?(?:<\/select>|<\/div>)/, addressBlock());
  if (next.includes('name="address"')) next = ensureHidden(next);
  next = next.replace(/(<input[^>]*name="address"[^>]*)(>)/, (full, start, end) => {
    if (start.includes("placeholder=")) return full;
    return `${start} placeholder="Start typing the street address"${end}`;
  });
  return next;
}

function rewriteHtml(html) {
  const needs = html.includes('data-tool="equity-report"')
    || html.includes('data-tool="off-market"')
    || html.includes('listing_alert')
    || html.includes("data-lookup")
    || html.includes('data-tool="home-value"');
  if (!needs) return html;
  let next = html.replace(/<form\b[\s\S]*?<\/form>/g, (form) => {
    if (
      form.includes('data-tool="equity-report"')
      || form.includes('data-tool="off-market"')
      || form.includes("listing_alert")
      || form.includes("data-lookup")
      || form.includes('data-tool="home-value"')
    ) return rewriteForm(form);
    return form;
  });
  if (!next.includes("address-autocomplete.css")) {
    next = next.replace("</head>", `  <link rel="stylesheet" href="/costamesa/address-autocomplete.css?v=addr-2" />\n</head>`);
  } else {
    next = next.replace(/address-autocomplete\.css\?v=[^"]+/, "address-autocomplete.css?v=addr-2");
  }
  if (!next.includes("address-autocomplete.js")) {
    if (next.includes("costamesa.js")) {
      next = next.replace(/<script src="\/costamesa\/costamesa\.js[^"]*"><\/script>/, `<script src="/costamesa/address-autocomplete.js?v=addr-2" defer></script>\n  <script src="/costamesa/costamesa.js?v=lead-3"></script>`);
    } else {
      next = next.replace("</body>", `  <script src="/costamesa/address-autocomplete.js?v=addr-2" defer></script>\n</body>`);
    }
  } else {
    next = next.replace(/address-autocomplete\.js\?v=[^"]+/, "address-autocomplete.js?v=addr-2");
  }
  if (next.includes("costamesa.js")) next = next.replace(/costamesa\.js\?v=[^"]+/, "costamesa.js?v=lead-3");
  return next;
}

let changed = 0;
for (const file of [...walk(join(ROOT, "sites")), join(ROOT, "index.html"), join(ROOT, "markets.html")]) {
  let html;
  try { html = readFileSync(file, "utf8"); } catch { continue; }
  const next = rewriteHtml(html);
  if (next !== html) {
    writeFileSync(file, next);
    changed += 1;
  }
}
console.log(`Updated ${changed} pages.`);
