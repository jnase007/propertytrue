const { estimateHome, notifyJustin, readBody } = require("../lib/costamesa-tools");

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
    const estimate = await estimateHome(input);
    let notified = false;
    try {
      await notifyJustin("PropertyTrue Costa Mesa — instant home value", {
      form_type: "instant_home_value",
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      neighborhood: input.neighborhood,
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
      notified = true;
    } catch (err) {
      notified = false;
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ...estimate, notified }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The estimate could not be completed. Email justin@brandastic.com." }));
  }
};
