#!/usr/bin/env node
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const apiHandlers = {
  "/api/costamesa-home-value": require("../api/costamesa-home-value.js"),
  "/api/costamesa-equity-report": require("../api/costamesa-equity-report.js"),
  "/api/costamesa-off-market": require("../api/costamesa-off-market.js"),
  "/api/costamesa-unsubscribe": require("../api/costamesa-unsubscribe.js"),
  "/api/costamesa-lookup": require("../api/costamesa-lookup.js"),
  "/api/lead": require("../api/lead.js"),
};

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
  ".ico": "image/x-icon",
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

function mapPath(pathname) {
  if (
    pathname.startsWith("/costamesa/assets/") ||
    pathname === "/costamesa/costamesa.css" ||
    pathname === "/costamesa/costamesa.js" ||
    pathname === "/costamesa/retention.css" ||
    pathname === "/costamesa/retention.js" ||
    pathname === "/costamesa/market-report.css" ||
    pathname === "/costamesa/market-report.js" ||
    pathname === "/costamesa/address-autocomplete.css" ||
    pathname === "/costamesa/address-autocomplete.js" ||
    pathname === "/costamesa/market-catalog.json"
  ) {
    return pathname;
  }
  if (pathname === "/markets" || pathname === "/markets/") {
    return "/markets.html";
  }
  if (pathname === "/thank-you" || pathname === "/thank-you/") {
    return "/thank-you.html";
  }
  if (pathname === "/costamesa" || pathname === "/costamesa/") {
    return "/sites/costamesa-path/index.html";
  }
  if (pathname === "/huntingtonbeach" || pathname.startsWith("/huntingtonbeach/")) {
    const inner = pathname === "/huntingtonbeach" || pathname === "/huntingtonbeach/" ? "/" : pathname.slice("/huntingtonbeach".length);
    if (inner === "/") return "/sites/huntingtonbeach-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/huntingtonbeach-path${clean}`;
  }
  if (pathname === "/coronadelmar" || pathname.startsWith("/coronadelmar/")) {
    const inner = pathname === "/coronadelmar" || pathname === "/coronadelmar/" ? "/" : pathname.slice("/coronadelmar".length);
    if (inner === "/") return "/sites/coronadelmar-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/coronadelmar-path${clean}`;
  }
  if (pathname === "/lagunabeach" || pathname.startsWith("/lagunabeach/")) {
    const inner = pathname === "/lagunabeach" || pathname === "/lagunabeach/" ? "/" : pathname.slice("/lagunabeach".length);
    if (inner === "/") return "/sites/lagunabeach-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/lagunabeach-path${clean}`;
  }
  if (pathname === "/lagunaniguel" || pathname.startsWith("/lagunaniguel/")) {
    const inner = pathname === "/lagunaniguel" || pathname === "/lagunaniguel/" ? "/" : pathname.slice("/lagunaniguel".length);
    if (inner === "/") return "/sites/lagunaniguel-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/lagunaniguel-path${clean}`;
  }
  if (pathname === "/newportbeach" || pathname.startsWith("/newportbeach/")) {
    const inner = pathname === "/newportbeach" || pathname === "/newportbeach/" ? "/" : pathname.slice("/newportbeach".length);
    if (inner === "/") return "/sites/newportbeach-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/newportbeach-path${clean}`;
  }
  if (pathname === "/sanclemente" || pathname.startsWith("/sanclemente/")) {
    const inner = pathname === "/sanclemente" || pathname === "/sanclemente/" ? "/" : pathname.slice("/sanclemente".length);
    if (inner === "/") return "/sites/sanclemente-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/sanclemente-path${clean}`;
  }
  if (pathname === "/danapoint" || pathname.startsWith("/danapoint/")) {
    const inner = pathname === "/danapoint" || pathname === "/danapoint/" ? "/" : pathname.slice("/danapoint".length);
    if (inner === "/") return "/sites/danapoint-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/danapoint-path${clean}`;
  }
  if (pathname === "/lakeforest" || pathname.startsWith("/lakeforest/")) {
    const inner = pathname === "/lakeforest" || pathname === "/lakeforest/" ? "/" : pathname.slice("/lakeforest".length);
    if (inner === "/") return "/sites/lakeforest-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/lakeforest-path${clean}`;
  }
  if (pathname === "/tustin" || pathname.startsWith("/tustin/")) {
    const inner = pathname === "/tustin" || pathname === "/tustin/" ? "/" : pathname.slice("/tustin".length);
    if (inner === "/") return "/sites/tustin-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/tustin-path${clean}`;
  }
  if (pathname === "/fountainvalley" || pathname.startsWith("/fountainvalley/")) {
    const inner = pathname === "/fountainvalley" || pathname === "/fountainvalley/" ? "/" : pathname.slice("/fountainvalley".length);
    if (inner === "/") return "/sites/fountainvalley-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/fountainvalley-path${clean}`;
  }
  if (pathname === "/lagunahills" || pathname.startsWith("/lagunahills/")) {
    const inner = pathname === "/lagunahills" || pathname === "/lagunahills/" ? "/" : pathname.slice("/lagunahills".length);
    if (inner === "/") return "/sites/lagunahills-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/lagunahills-path${clean}`;
  }
  if (pathname === "/alisoviejo" || pathname.startsWith("/alisoviejo/")) {
    const inner = pathname === "/alisoviejo" || pathname === "/alisoviejo/" ? "/" : pathname.slice("/alisoviejo".length);
    if (inner === "/") return "/sites/alisoviejo-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/alisoviejo-path${clean}`;
  }
  if (pathname === "/ranchosantamargarita" || pathname.startsWith("/ranchosantamargarita/")) {
    const inner = pathname === "/ranchosantamargarita" || pathname === "/ranchosantamargarita/" ? "/" : pathname.slice("/ranchosantamargarita".length);
    if (inner === "/") return "/sites/ranchosantamargarita-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/ranchosantamargarita-path${clean}`;
  }
  if (pathname === "/sanjuancapistrano" || pathname.startsWith("/sanjuancapistrano/")) {
    const inner = pathname === "/sanjuancapistrano" || pathname === "/sanjuancapistrano/" ? "/" : pathname.slice("/sanjuancapistrano".length);
    if (inner === "/") return "/sites/sanjuancapistrano-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/sanjuancapistrano-path${clean}`;
  }
  if (pathname === "/orange" || pathname.startsWith("/orange/")) {
    const inner = pathname === "/orange" || pathname === "/orange/" ? "/" : pathname.slice("/orange".length);
    if (inner === "/") return "/sites/orange-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/orange-path${clean}`;
  }
  if (pathname === "/anaheim" || pathname.startsWith("/anaheim/")) {
    const inner = pathname === "/anaheim" || pathname === "/anaheim/" ? "/" : pathname.slice("/anaheim".length);
    if (inner === "/") return "/sites/anaheim-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/anaheim-path${clean}`;
  }
  if (pathname === "/yorbalinda" || pathname.startsWith("/yorbalinda/")) {
    const inner = pathname === "/yorbalinda" || pathname === "/yorbalinda/" ? "/" : pathname.slice("/yorbalinda".length);
    if (inner === "/") return "/sites/yorbalinda-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/yorbalinda-path${clean}`;
  }
  if (pathname === "/villapark" || pathname.startsWith("/villapark/")) {
    const inner = pathname === "/villapark" || pathname === "/villapark/" ? "/" : pathname.slice("/villapark".length);
    if (inner === "/") return "/sites/villapark-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/villapark-path${clean}`;
  }
  if (pathname === "/sealbeach" || pathname.startsWith("/sealbeach/")) {
    const inner = pathname === "/sealbeach" || pathname === "/sealbeach/" ? "/" : pathname.slice("/sealbeach".length);
    if (inner === "/") return "/sites/sealbeach-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/sealbeach-path${clean}`;
  }
  if (pathname === "/losalamitos" || pathname.startsWith("/losalamitos/")) {
    const inner = pathname === "/losalamitos" || pathname === "/losalamitos/" ? "/" : pathname.slice("/losalamitos".length);
    if (inner === "/") return "/sites/losalamitos-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/losalamitos-path${clean}`;
  }
  if (pathname === "/cypress" || pathname.startsWith("/cypress/")) {
    const inner = pathname === "/cypress" || pathname === "/cypress/" ? "/" : pathname.slice("/cypress".length);
    if (inner === "/") return "/sites/cypress-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/cypress-path${clean}`;
  }
  if (pathname === "/buenapark" || pathname.startsWith("/buenapark/")) {
    const inner = pathname === "/buenapark" || pathname === "/buenapark/" ? "/" : pathname.slice("/buenapark".length);
    if (inner === "/") return "/sites/buenapark-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/buenapark-path${clean}`;
  }
  if (pathname === "/fullerton" || pathname.startsWith("/fullerton/")) {
    const inner = pathname === "/fullerton" || pathname === "/fullerton/" ? "/" : pathname.slice("/fullerton".length);
    if (inner === "/") return "/sites/fullerton-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/fullerton-path${clean}`;
  }
  if (pathname === "/brea" || pathname.startsWith("/brea/")) {
    const inner = pathname === "/brea" || pathname === "/brea/" ? "/" : pathname.slice("/brea".length);
    if (inner === "/") return "/sites/brea-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/brea-path${clean}`;
  }
  if (pathname === "/placentia" || pathname.startsWith("/placentia/")) {
    const inner = pathname === "/placentia" || pathname === "/placentia/" ? "/" : pathname.slice("/placentia".length);
    if (inner === "/") return "/sites/placentia-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/placentia-path${clean}`;
  }
  if (pathname === "/lahabra" || pathname.startsWith("/lahabra/")) {
    const inner = pathname === "/lahabra" || pathname === "/lahabra/" ? "/" : pathname.slice("/lahabra".length);
    if (inner === "/") return "/sites/lahabra-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/lahabra-path${clean}`;
  }
  if (pathname === "/gardengrove" || pathname.startsWith("/gardengrove/")) {
    const inner = pathname === "/gardengrove" || pathname === "/gardengrove/" ? "/" : pathname.slice("/gardengrove".length);
    if (inner === "/") return "/sites/gardengrove-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/gardengrove-path${clean}`;
  }
  if (pathname === "/westminster" || pathname.startsWith("/westminster/")) {
    const inner = pathname === "/westminster" || pathname === "/westminster/" ? "/" : pathname.slice("/westminster".length);
    if (inner === "/") return "/sites/westminster-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/westminster-path${clean}`;
  }
  if (pathname === "/santaana" || pathname.startsWith("/santaana/")) {
    const inner = pathname === "/santaana" || pathname === "/santaana/" ? "/" : pathname.slice("/santaana".length);
    if (inner === "/") return "/sites/santaana-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/santaana-path${clean}`;
  }
  if (pathname === "/stanton" || pathname.startsWith("/stanton/")) {
    const inner = pathname === "/stanton" || pathname === "/stanton/" ? "/" : pathname.slice("/stanton".length);
    if (inner === "/") return "/sites/stanton-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/stanton-path${clean}`;
  }
  if (pathname === "/lapalma" || pathname.startsWith("/lapalma/")) {
    const inner = pathname === "/lapalma" || pathname === "/lapalma/" ? "/" : pathname.slice("/lapalma".length);
    if (inner === "/") return "/sites/lapalma-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/lapalma-path${clean}`;
  }
  if (pathname === "/missionviejo" || pathname.startsWith("/missionviejo/")) {
    const inner = pathname === "/missionviejo" || pathname === "/missionviejo/" ? "/" : pathname.slice("/missionviejo".length);
    if (inner === "/") return "/sites/missionviejo-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/missionviejo-path${clean}`;
  }
  if (pathname === "/irvine" || pathname.startsWith("/irvine/")) {
    const inner = pathname === "/irvine" || pathname === "/irvine/" ? "/" : pathname.slice("/irvine".length);
    if (inner === "/") return "/sites/irvine-path/index.html";
    const clean = inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`;
    return `/sites/irvine-path${clean}`;
  }
  const livePaths = {
    "/costamesa/mesa-verde": "mesaverde-path",
    "/costamesa/eastside": "eastside-path",
    "/costamesa/westside": "westside-path",
    "/costamesa/south-coast-metro": "southcoastmetro-path",
    "/costamesa/sobeca": "sobeca-path",
    "/costamesa/college-park": "collegepark-path",
  };
  for (const [prefix, folder] of Object.entries(livePaths)) {
    if (pathname === prefix || pathname.startsWith(prefix + "/")) {
      const inner = pathname.slice(prefix.length) || "/";
      return inner === "/" ? `/sites/${folder}/index.html` : `/sites/${folder}${inner}`;
    }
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
  if (apiHandlers[url.pathname]) {
    Promise.resolve(apiHandlers[url.pathname](req, res)).catch(() => {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Request failed" }));
    });
    return;
  }
  const mapped = mapPath(url.pathname);
  const file = resolveFile(mapped);
  if (!file) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end(`Not found: ${mapped}`);
    return;
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(PORT, () => {
  console.log(`Community preview on http://127.0.0.1:${PORT}/costamesa/mesa-verde`);
});
