#!/usr/bin/env node
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const ROOT = join(new URL("..", import.meta.url).pathname);
const PORT = Number(process.env.PORT || 4177);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
};

const HOSTS = {
  "re.localhost": "re",
  "eastside.localhost": "eastside",
  "mesaverde.localhost": "mesaverde",
  "westside.localhost": "westside",
  "southcoastmetro.localhost": "southcoastmetro",
  "sobeca.localhost": "sobeca",
  "collegepark.localhost": "collegepark",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  const candidates = [clean, `${clean.replace(/\/$/, "")}/index.html`];
  for (const candidate of candidates) {
    const full = join(ROOT, candidate);
    if (existsSync(full) && statSync(full).isFile()) return full;
  }
  return null;
}

function mapPath(host, pathname) {
  const site = HOSTS[host.split(":")[0]];
  if (site) {
    if (pathname === "/sitemap.xml" || pathname === "/robots.txt" || pathname === "/llms.txt") {
      return `/sites/${site}${pathname}`;
    }
    if (pathname.startsWith("/costamesa/") || pathname.startsWith("/assets/")) return pathname;
    return pathname === "/" ? `/sites/${site}/index.html` : `/sites/${site}${pathname}`;
  }
  if (pathname === "/re" || pathname.startsWith("/re/")) {
    const rest = pathname === "/re" ? "/" : pathname.slice(3) || "/";
    const first = rest.split("/").filter(Boolean)[0];
    const sites = ["eastside", "mesaverde", "westside", "southcoastmetro", "sobeca", "collegepark"];
    if (first && sites.includes(first)) {
      const inner = rest.slice(first.length + 1) || "/";
      return inner === "/" ? `/sites/${first}/index.html` : `/sites/${first}${inner.startsWith("/") ? inner : `/${inner}`}`;
    }
    return rest === "/" ? "/sites/re/index.html" : `/sites/re${rest}`;
  }
  return pathname;
}

createServer((req, res) => {
  const host = req.headers.host || "localhost";
  const url = new URL(req.url || "/", `http://${host}`);
  if (url.pathname === "/costamesa" || url.pathname.startsWith("/costamesa/")) {
    res.writeHead(302, { Location: "/re/" });
    res.end();
    return;
  }
  const mapped = mapPath(host, url.pathname);
  const file = resolveFile(mapped);
  if (!file) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end(`Not found: ${mapped}`);
    return;
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(PORT, () => {
  console.log(`Community preview on http://127.0.0.1:${PORT}/re/`);
});
