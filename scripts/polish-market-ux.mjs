#!/usr/bin/env node
/**
 * Move hero stats below the photo, shorten hero leads, and remove the stray sticky CTA.
 * Run: node scripts/polish-market-ux.mjs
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

function shortLead(html) {
  return html.replace(/<p class="cm-lead">([\s\S]*?)<\/p>/, (full, text) => {
    const clean = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const sentence = clean.split(/(?<=\.)\s/)[0] || clean;
    const short = sentence.length > 140 ? `${sentence.slice(0, 137).trim()}…` : sentence;
    return `<p class="cm-lead">${short}</p>`;
  });
}

function polish(html) {
  let out = html;
  out = out.replace(/\n?<div class="cm-sticky-cta">[\s\S]*?<\/div>/g, "");
  out = out.replace(/retention\.css\?v=ld-\d+/g, "retention.css?v=ld-3");
  out = out.replace(/retention\.js\?v=ld-\d+/g, "retention.js?v=ld-3");
  out = out.replace(/costamesa\.css\?v=cm-\d+/g, "costamesa.css?v=cm-23");

  if (!out.includes("cm-hero-scroll") || out.includes('id="hero-stats"')) return out;

  const stats = out.match(/<div class="cm-five-stats">[\s\S]*?<\/div><\/div>/);
  out = out.replace(/\n?\s*<p class="cm-five">[\s\S]*?<\/p>/, "");
  out = out.replace(/\n?\s*<div class="cm-five-stats">[\s\S]*?<\/div><\/div>/, "");
  out = shortLead(out);

  if (stats) {
    const block = `\n    <section class="cm-hero-stats" id="hero-stats" data-section="Snapshot"><div class="cm-wrap">${stats[0]}</div></section>`;
    if (out.includes('class="cm-jump"')) {
      out = out.replace(/(<nav class="cm-jump"[\s\S]*?<\/nav>)/, (_, nav) => `${nav}${block}`);
    } else {
      out = out.replace(/(<section class="cm-hero-scroll"[\s\S]*?<\/section>)/, (_, hero) => `${hero}${block}`);
    }
  }
  return out;
}

let changed = 0;
for (const file of walk(join(ROOT, "sites"))) {
  const before = readFileSync(file, "utf8");
  if (!before.includes("costamesa.css") && !before.includes("cm-sticky-cta")) continue;
  const after = polish(before);
  if (after !== before) {
    writeFileSync(file, after);
    changed += 1;
  }
}
console.log(`polished ${changed} pages`);
