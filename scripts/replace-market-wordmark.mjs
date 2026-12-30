#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (name.endsWith(".html") || name.endsWith(".mjs")) files.push(full);
  }
  return files;
}

const logo = `<img src="/assets/PropertyTrue-Logo-Dark.svg" alt="PropertyTrue" width="156" height="17" />`;

function brandBlock(href, label) {
  return `<div class="cm-brand">
        <a class="cm-brand-logo" href="/" aria-label="PropertyTrue">${logo}</a>
        <a class="cm-brand-sub" href="${href}">${label}</a>
        <span class="cm-audience">For Homeowners</span>
      </div>`;
}

let changed = 0;
for (const file of walk(ROOT)) {
  let text = readFileSync(file, "utf8");
  const before = text;
  text = text.replace(
    /<a class="cm-brand" href="([^"]+)"(?: aria-label="[^"]*")?>\s*<span class="cm-wordmark">PROPERTY<span class="true">TRUE<\/span><\/span>\s*<span class="cm-brand-sub">([^<]*)<\/span>\s*<\/a>/g,
    (_, href, label) => brandBlock(href, label)
  );
  text = text.replace(
    /<a class="cm-brand" href="([^"]+)"><span class="cm-wordmark">PROPERTY<span class="true">TRUE<\/span><\/span><span class="cm-brand-sub">([^<]*)<\/span><\/a>/g,
    (_, href, label) => `<div class="cm-brand"><a class="cm-brand-logo" href="/" aria-label="PropertyTrue">${logo}</a><a class="cm-brand-sub" href="${href}">${label}</a>
        <span class="cm-audience">For Homeowners</span></div>`
  );
  text = text.replaceAll("/costamesa/costamesa.css?v=cm-28", "/costamesa/costamesa.css?v=cm-28");
  text = text.replaceAll("/costamesa/costamesa.js?v=cm-25", "/costamesa/costamesa.js?v=cm-25");
  if (text !== before) {
    writeFileSync(file, text);
    changed += 1;
  }
}
console.log("updated", changed);
