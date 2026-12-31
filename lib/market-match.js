const fs = require("fs");
const path = require("path");

const CATALOG_PATH = path.join(__dirname, "..", "costamesa", "market-catalog.json");

function loadCatalog() {
  return JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
}

function norm(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function zipOf(value) {
  const match = String(value || "").match(/\b(\d{5})\b/);
  return match ? match[1] : "";
}

function matchMarket(input, catalog = loadCatalog()) {
  const cityName = norm(input.city);
  const neighborhoodName = norm(input.neighborhoodName || input.neighborhood_name);
  const zip = zipOf(input.zip || input.address);
  const haystack = norm([input.address, input.neighborhoodName, input.city, input.zip].filter(Boolean).join(" "));

  const cities = catalog.cities || [];
  const markets = catalog.markets || [];

  let city = cities.find((item) => norm(item.name) === cityName) || null;
  if (!city && zip) {
    const zipCities = cities.filter((item) => (item.zips || []).includes(zip));
    if (zipCities.length === 1) city = zipCities[0];
  }

  const inCity = city ? markets.filter((item) => item.cityId === city.id) : markets;
  let market = null;
  if (neighborhoodName) {
    market = inCity.find((item) => norm(item.name) === neighborhoodName || (item.aliases || []).some((alias) => norm(alias) === neighborhoodName)) || null;
  }
  if (!market && haystack) {
    const named = inCity
      .filter((item) => item.kind === "neighborhood")
      .filter((item) => {
        const names = [item.name, ...(item.aliases || [])].map(norm).filter((name) => name.length > 3);
        return names.some((name) => haystack.includes(name));
      })
      .sort((a, b) => norm(b.name).length - norm(a.name).length);
    if (named.length) market = named[0];
  }
  if (!market && zip) {
    const zipMarkets = inCity.filter((item) => item.kind === "neighborhood" && (item.zips || []).includes(zip));
    if (zipMarkets.length === 1) market = zipMarkets[0];
  }
  if (!market && city) {
    market = markets.find((item) => item.id === city.id) || null;
  }
  if (!market && input.neighborhood && markets.some((item) => item.id === input.neighborhood)) {
    market = markets.find((item) => item.id === input.neighborhood);
  }

  return {
    id: market ? market.id : "",
    name: market ? market.name : "",
    city: market ? market.city : (city ? city.name : String(input.city || "").trim()),
    cityId: market ? market.cityId : (city ? city.id : ""),
    path: market ? market.path : (city ? city.path : ""),
    zip: zip || String(input.zip || "").trim(),
    neighborhoodName: market && market.kind === "neighborhood" ? market.name : String(input.neighborhoodName || "").trim(),
  };
}

module.exports = { loadCatalog, matchMarket, zipOf };
