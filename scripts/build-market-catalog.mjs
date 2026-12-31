#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const DATA = join(ROOT, "market-data");

function slugFromPath(pathname) {
  const parts = String(pathname || "").split("/").filter(Boolean);
  return parts[parts.length - 1] || "";
}

const cities = [];
const markets = [];

for (const file of readdirSync(DATA).filter((name) => name.endsWith("-data.json"))) {
  const report = JSON.parse(readFileSync(join(DATA, file), "utf8"));
  const site = report.site || {};
  const id = site.slug;
  if (!id) continue;
  const zips = site.zips || report.zips || [];
  cities.push({
    id,
    name: report.city || site.name,
    path: site.path || `/${id}`,
    zips,
  });
  markets.push({
    id,
    kind: "city",
    name: report.city || site.name,
    city: report.city || site.name,
    cityId: id,
    path: site.path || `/${id}`,
    zips,
    aliases: [site.name, report.city].filter(Boolean),
  });
  for (const sub of site.submarkets || []) {
    const subId = slugFromPath(sub.path);
    if (!subId) continue;
    markets.push({
      id: subId,
      kind: "neighborhood",
      name: sub.name,
      city: report.city || site.name,
      cityId: id,
      path: sub.path,
      zips,
      aliases: [sub.name],
    });
  }
}

const costaMesa = cities.find((city) => city.id === "costamesa" || city.name === "Costa Mesa");
if (costaMesa) {
  const extras = [
    ["eastside", "Eastside", "/costamesa/eastside"],
    ["mesa-verde", "Mesa Verde", "/costamesa/mesa-verde"],
    ["westside", "Westside", "/costamesa/westside"],
    ["south-coast-metro", "South Coast Metro", "/costamesa/south-coast-metro"],
    ["sobeca", "SoBeCa", "/costamesa/sobeca"],
    ["college-park", "College Park", "/costamesa/college-park"],
    ["mesa-del-mar", "Mesa del Mar", "/costamesa/college-park"],
  ];
  for (const [id, name, path] of extras) {
    if (markets.some((market) => market.id === id)) continue;
    markets.push({
      id,
      kind: "neighborhood",
      name,
      city: "Costa Mesa",
      cityId: costaMesa.id,
      path,
      zips: costaMesa.zips,
      aliases: [name, `${name} Costa Mesa`],
    });
  }
  const cityMarket = markets.find((market) => market.id === costaMesa.id);
  if (cityMarket) cityMarket.id = "costa-mesa";
  costaMesa.id = "costa-mesa";
  for (const market of markets) {
    if (market.cityId === "costamesa") market.cityId = "costa-mesa";
  }
}

const catalog = { cities, markets };
writeFileSync(join(ROOT, "costamesa", "market-catalog.json"), JSON.stringify(catalog));
console.log(`Wrote ${cities.length} cities and ${markets.length} markets.`);
