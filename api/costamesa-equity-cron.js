const {
  estimateHome,
  loadSignups,
  saveSignups,
  canSpamFooter,
  sendResend,
  chartHtml,
} = require("../lib/costamesa-tools");

module.exports = async function handler(req, res) {
  const secret = String(process.env.CRON_SECRET || "").trim();
  const auth = String(req.headers.authorization || "");
  if (!secret || auth !== `Bearer ${secret}`) {
    res.statusCode = 401;
    res.end("Unauthorized");
    return;
  }
  const store = await loadSignups();
  const month = new Date().toISOString().slice(0, 7);
  let sent = 0;
  for (const signup of store.signups || []) {
    if (signup.unsubscribed) continue;
    const estimate = await estimateHome(signup);
    signup.history = Array.isArray(signup.history) ? signup.history : [];
    if (!signup.history.some((point) => point.month === month)) {
      signup.history.push({ month, value: estimate.mid });
    }
    const origin = "https://propertytrue.com";
    const unsubscribeUrl = `${origin}/api/costamesa-unsubscribe?token=${signup.token}`;
    const ok = await sendResend(
      signup.email,
      "Your monthly Costa Mesa home equity report",
      `${chartHtml(signup, estimate)}<p>${canSpamFooter(unsubscribeUrl)}</p>`,
    );
    if (ok) sent += 1;
  }
  await saveSignups(store);
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ ok: true, sent, total: (store.signups || []).length }));
};
