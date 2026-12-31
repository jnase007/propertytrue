#!/usr/bin/env node
/**
 * Inject site-wide PropertyTrue Organization + Person JSON-LD into every HTML page.
 * Run: node scripts/inject-entity-jsonld.mjs
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { entityJsonLdScript } from "../lib/entity-jsonld.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const MARKER = 'id="propertytrue-entity"';
const SNIPPET = `  ${entityJsonLdScript()}\n`;

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git" || name === "private") continue;
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, files);
    else if (name.endsWith(".html")) files.push(full);
  }
  return files;
}

let updated = 0;
let skipped = 0;

for (const file of walk(ROOT)) {
  const html = readFileSync(file, "utf8");
  if (!html.includes("</head>")) {
    skipped += 1;
    continue;
  }
  if (html.includes(MARKER)) {
    skipped += 1;
    continue;
  }
  writeFileSync(file, html.replace("</head>", `${SNIPPET}</head>`));
  updated += 1;
}

console.log(`Injected entity JSON-LD into ${updated} HTML files (${skipped} skipped).`);
