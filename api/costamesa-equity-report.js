const { matchMarket } = require("../lib/market-match");
const {
  estimateHome,
  notifyJustin,
  loadSignups,
  saveSignups,
  newToken,
  canSpamFooter,
  sendResend,
  chartHtml,
  readBody,
} = require("../lib/costamesa-tools");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end("Method not allowed");
    return;
  }
  try {
    const input = await readBody(req);
    if (!input.address || !input.email || !input.name || !input.purchasePrice || !input.purchaseYear) {
      res.statusCode = 400;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Home details, purchase price, purchase year, name, and email are required." }));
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
    const token = newToken();
    const month = new Date().toISOString().slice(0, 7);
    const store = await loadSignups();
    const signup = {
      id: token,
      token,
      createdAt: new Date().toISOString(),
      unsubscribed: false,
      name: input.name,
      email: input.email,
      phone: input.phone || "",
      address: input.address,
      neighborhood: input.neighborhood,
      beds: input.beds,
      baths: input.baths,
      sqft: input.sqft,
      lot: input.lot,
      condition: input.condition,
      purchasePrice: Number(input.purchasePrice),
      purchaseYear: Number(input.purchaseYear),
      history: [{ month, value: estimate.mid }],
    };
    store.signups = (store.signups || []).filter((row) => row.email !== signup.email || row.address !== signup.address);
    store.signups.push(signup);
    await saveSignups(store);
    await notifyJustin(`PropertyTrue ${matched.name || "Orange County"} — monthly equity report signup`, {
      form_type: "equity_report",
      name: signup.name,
      email: signup.email,
      phone: signup.phone,
      address: signup.address,
      neighborhood: signup.neighborhood,
      city: matched.city,
      zip: matched.zip,
      market: matched.name,
      market_path: matched.path,
      purchase_price: signup.purchasePrice,
      purchase_year: signup.purchaseYear,
      estimate_low: estimate.low,
      estimate_high: estimate.high,
    });
    const origin = `https://${req.headers["x-forwarded-host"] || req.headers.host || "propertytrue.com"}`;
    const unsubscribeUrl = `${origin}/api/costamesa-unsubscribe?token=${token}`;
    const emailed = await sendResend(
      signup.email,
      "Your Costa Mesa home equity report",
      `${chartHtml(signup, estimate)}<p>${canSpamFooter(unsubscribeUrl)}</p>`,
    );
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true, estimate, emailed }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The signup could not be saved. Email justin@brandastic.com." }));
  }
};
