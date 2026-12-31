const { notifyJustin, readBody } = require("../lib/costamesa-tools");
const { matchMarket } = require("../lib/market-match");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end("Method not allowed");
    return;
  }
  try {
    const input = await readBody(req);
    if (!input.name || !input.email || !input.phone || !input.address) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Address, name, email, and phone are required." }));
      return;
    }
    const matched = matchMarket({
      address: input.address,
      city: input.city || input.city_manual,
      zip: input.zip || input.zip_manual,
      neighborhoodName: input.neighborhood_name,
      neighborhood: input.neighborhood,
    });
    await notifyJustin(`PropertyTrue ${matched.name || "Orange County"} — off-market buyer request`, {
      form_type: "off_market",
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      city: matched.city,
      zip: matched.zip,
      neighborhood: matched.neighborhoodName || matched.name,
      market: matched.name,
      market_path: matched.path,
      neighborhoods: matched.id ? [matched.id] : input.neighborhoods,
      price_range: input.priceRange || input.budget,
      beds: input.beds,
      baths: input.baths,
      must_haves: input.mustHaves,
      timeline: input.timeline,
      notes: input.notes,
    });
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The request could not be sent. Email justin@brandastic.com." }));
  }
};
