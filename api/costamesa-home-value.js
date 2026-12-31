const { estimateHome, notifyJustin, readBody } = require("../lib/costamesa-tools");
const { matchMarket } = require("../lib/market-match");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end("Method not allowed");
    return;
  }
  try {
    const input = await readBody(req);
    if (!input.address || !input.email || !input.name || !input.phone) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Address and contact details are required to unlock the estimate." }));
      return;
    }
    const matched = matchMarket({
      address: input.address,
      city: input.city || input.city_manual,
      zip: input.zip || input.zip_manual,
      neighborhoodName: input.neighborhood_name,
      neighborhood: input.neighborhood,
    });
    if (matched.id) input.neighborhood = matched.id;
    const estimate = await estimateHome(input);
    const marketLabel = matched.name || matched.city || "Orange County";
    await notifyJustin(`PropertyTrue ${marketLabel} — instant home value`, {
      form_type: "instant_home_value",
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      city: matched.city || input.city || input.city_manual,
      zip: matched.zip || input.zip || input.zip_manual,
      neighborhood: input.neighborhood,
      neighborhood_name: matched.neighborhoodName,
      market: matched.name,
      market_path: matched.path,
      beds: input.beds,
      baths: input.baths,
      sqft: input.sqft,
      lot: input.lot,
      condition: input.condition,
      renovations: input.renovations,
      estimate_low: estimate.low,
      estimate_high: estimate.high,
      estimate_source: estimate.source,
    });
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ...estimate, notified: true, market: matched.name, market_path: matched.path, city: matched.city, zip: matched.zip }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The estimate could not be completed. Email justin@brandastic.com." }));
  }
};
