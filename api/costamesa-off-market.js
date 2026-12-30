const { notifyJustin, readBody } = require("../lib/costamesa-tools");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end("Method not allowed");
    return;
  }
  try {
    const input = await readBody(req);
    if (!input.name || !input.email || !input.phone) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Name, email, and phone are required." }));
      return;
    }
    try {
    await notifyJustin("PropertyTrue Costa Mesa — off-market buyer request", {
      form_type: "off_market",
      name: input.name,
      email: input.email,
      phone: input.phone,
      neighborhoods: input.neighborhoods,
      price_range: input.priceRange,
      beds: input.beds,
      baths: input.baths,
      must_haves: input.mustHaves,
      timeline: input.timeline,
    });
    } catch (err) {
      // Browser FormSubmit remains the lead path if server notify is blocked.
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The request could not be sent. Email justin@brandastic.com." }));
  }
};
