const { loadSignups, saveSignups } = require("../lib/costamesa-tools");

module.exports = async function handler(req, res) {
  const url = new URL(req.url, "https://propertytrue.com");
  const token = url.searchParams.get("token") || "";
  const store = await loadSignups();
  const signup = (store.signups || []).find((row) => row.token === token);
  if (signup) {
    signup.unsubscribed = true;
    await saveSignups(store);
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><title>Unsubscribed</title></head><body><p>${signup ? "You are unsubscribed from the monthly home equity report." : "That unsubscribe link is no longer active."}</p><p><a href="/costamesa">Back to Costa Mesa</a></p></body></html>`);
};
