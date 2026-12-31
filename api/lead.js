const { notifyJustin } = require("../lib/costamesa-tools");
const { matchMarket } = require("../lib/market-match");

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function readRaw(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
      resolve({ kind: "object", value: req.body });
      return;
    }
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve({ kind: "raw", value: Buffer.concat(chunks).toString("utf8"), type: String(req.headers["content-type"] || "") }));
    req.on("error", reject);
  });
}

function parseBody(payload) {
  if (payload.kind === "object") return payload.value;
  const raw = payload.value || "";
  if (!raw) return {};
  if (payload.type.includes("application/json")) return JSON.parse(raw);
  return Object.fromEntries(new URLSearchParams(raw));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    send(res, 405, { error: "Use POST." });
    return;
  }
  try {
    const input = parseBody(await readRaw(req));
    if (String(input._honey || "").trim()) {
      send(res, 200, { ok: true, success: true });
      return;
    }
    const name = String(input.name || "").trim();
    const email = String(input.email || "").trim();
    if (!name || !email || !email.includes("@")) {
      send(res, 400, { error: "Name and email are required." });
      return;
    }
    const formType = String(input.form_type || input.form || "request").trim() || "request";
    const matched = input.address || input.city || input.city_manual || input.zip || input.zip_manual
      ? matchMarket({
          address: input.address,
          city: input.city || input.city_manual,
          zip: input.zip || input.zip_manual,
          neighborhoodName: input.neighborhood_name,
          neighborhood: input.neighborhood,
        })
      : null;
    const subjectBase = String(input._subject || `PropertyTrue — ${formType}`).trim();
    const subject = matched && matched.name ? `${subjectBase} — ${matched.name}` : subjectBase;
    await notifyJustin(subject, {
      ...input,
      form_type: formType,
      name,
      email,
      city: (matched && matched.city) || input.city || input.city_manual,
      zip: (matched && matched.zip) || input.zip || input.zip_manual,
      neighborhood: (matched && (matched.neighborhoodName || matched.name)) || input.neighborhood,
      market: matched && matched.name,
      market_path: matched && matched.path,
    });
    send(res, 200, { ok: true, success: true });
  } catch (err) {
    send(res, 500, { error: "The request could not be saved. Email justin@brandastic.com." });
  }
};
