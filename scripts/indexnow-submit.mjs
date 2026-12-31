#!/usr/bin/env node
/**
 * Submit changed sitemap URLs to IndexNow.
 *
 * Usage:
 *   node scripts/indexnow-submit.mjs
 *   node scripts/indexnow-submit.mjs --all
 *   node scripts/indexnow-submit.mjs --dry-run
 *   node scripts/indexnow-submit.mjs --base https://propertytrue.com
 *
 * Changed URLs are sitemap locs whose lastmod is today, plus any URL whose
 * mapped HTML file changed versus HEAD~1. If git history is unavailable, the
 * script submits URLs with today's lastmod. Use --all to submit the full sitemap.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const seo = JSON.parse(readFileSync(join(ROOT, "config/seo.json"), "utf8"));
const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const submitAll = args.has("--all");
const baseArgIndex = process.argv.indexOf("--base");
const base = (baseArgIndex >= 0 ? process.argv[baseArgIndex + 1] : "https://propertytrue.com").replace(/\/$/, "");

const key = seo.indexNow.key;
const host = seo.indexNow.host;
const keyLocation = seo.indexNow.keyLocation;
const endpoint = seo.indexNow.endpoint;
const today = new Date().toISOString().slice(0, 10);

function sitemapEntries() {
  const xml = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
  const entries = [];
  const blocks = xml.match(/<url>[\s\S]*?<\/url>/g) || [];
  for (const block of blocks) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] || "";
    if (loc) entries.push({ loc, lastmod });
  }
  return entries;
}

function pathFromLoc(loc) {
  const url = new URL(loc);
  return url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "");
}

function htmlCandidates(pathname) {
  if (pathname === "/") return ["index.html"];
  if (pathname.endsWith(".html")) return [pathname.slice(1)];
  const clean = pathname.replace(/^\//, "");
  return [
    `${clean}.html`,
    `${clean}/index.html`,
    `sites/${clean}-path/index.html`,
    `sites/${clean.replaceAll("/", "-")}-path/index.html`,
  ];
}

function changedFiles() {
  try {
    const out = execFileSync("git", ["diff", "--name-only", "HEAD~1", "HEAD"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    return new Set(out.split("\n").map((line) => line.trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

function collectUrls() {
  const entries = sitemapEntries();
  if (submitAll) return entries.map((entry) => entry.loc);

  const changed = changedFiles();
  const urls = new Set();

  for (const entry of entries) {
    if (entry.lastmod === today) urls.add(entry.loc);
    const pathname = pathFromLoc(entry.loc);
    for (const candidate of htmlCandidates(pathname)) {
      if (changed.has(candidate)) urls.add(entry.loc);
    }
  }

  if (changed.has("sitemap.xml") || changed.has("robots.txt") || changed.has("llms.txt")) {
    urls.add(`${base}/`);
    urls.add(`${base}/costamesa`);
  }

  if (urls.size === 0) {
    for (const entry of entries) {
      if (entry.lastmod === today) urls.add(entry.loc);
    }
  }

  return [...urls];
}

async function waitForKeyFile() {
  const keyUrl = `${base}/${key}.txt`;
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      const response = await fetch(keyUrl, { redirect: "follow" });
      const body = (await response.text()).trim();
      if (response.ok && body === key) return;
      console.log(`Key file not ready yet (${response.status}); attempt ${attempt}/12`);
    } catch (error) {
      console.log(`Key file fetch failed; attempt ${attempt}/12: ${error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 10000));
  }
  throw new Error(`IndexNow key file was not live at ${keyUrl}`);
}

async function main() {
  if (!existsSync(join(ROOT, `${key}.txt`))) {
    throw new Error(`Missing IndexNow key file ${key}.txt`);
  }

  const urlList = collectUrls().filter((loc) => loc.startsWith("https://propertytrue.com"));
  if (urlList.length === 0) {
    console.log("No changed sitemap URLs to submit.");
    return;
  }

  const payload = { host, key, keyLocation, urlList };
  console.log(`IndexNow ${dryRun ? "dry run" : "submit"}: ${urlList.length} URL(s)`);
  for (const loc of urlList) console.log(`  ${loc}`);

  if (dryRun) return;

  if (!args.has("--skip-wait")) {
    await waitForKeyFile();
  }

  let response;
  let text = "";
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    text = await response.text();
    console.log(`IndexNow response ${response.status}${text ? `: ${text}` : ""}`);
    if (response.status === 200 || response.status === 202) break;
    const pendingVerify = response.status === 403 && text.includes("SiteVerificationNotCompleted");
    if (!pendingVerify || attempt === 6) break;
    console.log(`IndexNow key verification still pending; retry ${attempt}/6`);
    await new Promise((resolve) => setTimeout(resolve, 15000));
  }
  if (response.status !== 200 && response.status !== 202) {
    process.exitCode = 1;
  }
}

await main();
