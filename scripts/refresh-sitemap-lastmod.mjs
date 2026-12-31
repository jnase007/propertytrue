#!/usr/bin/env node
/**
 * Stamp every sitemap URL with a lastmod date.
 * Run: node scripts/refresh-sitemap-lastmod.mjs
 * Optional: node scripts/refresh-sitemap-lastmod.mjs 2026-12-31
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const lastmod = process.argv[2] || new Date().toISOString().slice(0, 10);
const sitemapPath = join(ROOT, "sitemap.xml");
let xml = readFileSync(sitemapPath, "utf8");

xml = xml.replace(/<url>([\s\S]*?)<\/url>/g, (block) => {
  if (block.includes("<lastmod>")) {
    return block.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${lastmod}</lastmod>`);
  }
  return block.replace("</loc>", `</loc><lastmod>${lastmod}</lastmod>`);
});

writeFileSync(sitemapPath, xml);
console.log(`Set sitemap lastmod to ${lastmod}`);
