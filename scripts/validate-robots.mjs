#!/usr/bin/env node
/**
 * Parse robots.txt and confirm the PropertyTrue crawl rules.
 * Run: node scripts/validate-robots.mjs [path]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const file = process.argv[2] || join(new URL("..", import.meta.url).pathname, "robots.txt");
const text = readFileSync(file, "utf8");
const lines = text.split(/\r?\n/);

const groups = [];
let current = null;
const sitemaps = [];
const errors = [];

for (const [index, raw] of lines.entries()) {
  const line = raw.replace(/#.*$/, "").trim();
  if (!line) continue;
  const match = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
  if (!match) {
    errors.push(`Line ${index + 1}: could not parse "${raw}"`);
    continue;
  }
  const field = match[1].toLowerCase();
  const value = match[2].trim();
  if (field === "user-agent") {
    if (!current || current.rules.length > 0) {
      current = { agents: [value], rules: [] };
      groups.push(current);
    } else {
      current.agents.push(value);
    }
  } else if (field === "allow" || field === "disallow") {
    if (!current) {
      errors.push(`Line ${index + 1}: ${field} before User-agent`);
      continue;
    }
    current.rules.push({ field, value });
  } else if (field === "sitemap") {
    sitemaps.push(value);
  } else {
    errors.push(`Line ${index + 1}: unsupported field ${match[1]}`);
  }
}

const starGroups = groups.filter((group) => group.agents.includes("*"));
if (starGroups.length !== 1) {
  errors.push(`Expected one User-agent: * group, found ${starGroups.length}`);
}

const requiredAgents = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Google-Extended",
  "Bingbot",
];
for (const agent of requiredAgents) {
  if (!groups.some((group) => group.agents.includes(agent))) {
    errors.push(`Missing User-agent: ${agent}`);
  }
}

const star = starGroups[0];
if (star) {
  const allowsRoot = star.rules.some((rule) => rule.field === "allow" && rule.value === "/");
  const disallows = star.rules.filter((rule) => rule.field === "disallow").map((rule) => rule.value);
  for (const path of ["/admin", "/admin/", "/admin/plans", "/api/admin-plans", "/thank-you", "/thank-you.html"]) {
    if (!disallows.includes(path)) errors.push(`User-agent * is missing Disallow: ${path}`);
  }
  if (!allowsRoot) errors.push("User-agent * is missing Allow: /");
}

if (!sitemaps.includes("https://propertytrue.com/sitemap.xml")) {
  errors.push("Missing Sitemap: https://propertytrue.com/sitemap.xml");
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`robots.txt parsed: ${groups.length} group(s), ${sitemaps.length} sitemap(s).`);
