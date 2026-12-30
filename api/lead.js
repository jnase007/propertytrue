const { notifyJustin } = require("../lib/costamesa-tools");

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
    const subject = String(input._subject || `PropertyTrue — ${formType}`).trim();
    await notifyJustin(subject, { ...input, form_type: formType, name, email });
    send(res, 200, { ok: true, success: true });
  } catch (err) {
    send(res, 500, { error: "The request could not be saved. Email justin@brandastic.com." });
  }
};
