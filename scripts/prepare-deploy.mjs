#!/usr/bin/env node
/**
 * Vercel build hook: inject Bing Webmaster verification when configured.
 * Reads BING_MSVALIDATE_01 first, then config/seo.json bingMsValidate01.
 * Leave both empty until Bing issues a code. No HTML edits are required later.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const seo = JSON.parse(readFileSync(join(ROOT, "config/seo.json"), "utf8"));
const token = String(process.env.BING_MSVALIDATE_01 || seo.bingMsValidate01 || "").trim();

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

if (!token) {
  console.log("Bing msvalidate.01 is empty; skipping meta injection.");
  process.exit(0);
}

if (!/^[A-Za-z0-9]+$/.test(token)) {
  throw new Error("BING_MSVALIDATE_01 / bingMsValidate01 must be an alphanumeric Bing token.");
}

const meta = `<meta name="msvalidate.01" content="${token}" />`;
let updated = 0;

for (const file of walk(ROOT)) {
  let html = readFileSync(file, "utf8");
  if (!html.includes("</head>")) continue;
  if (html.includes('name="msvalidate.01"')) {
    html = html.replace(/<meta name="msvalidate\.01" content="[^"]*"\s*\/?>/, meta);
  } else {
    html = html.replace("</head>", `  ${meta}\n</head>`);
  }
  writeFileSync(file, html);
  updated += 1;
}

console.log(`Injected Bing msvalidate.01 into ${updated} HTML files.`);
