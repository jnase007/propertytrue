const crypto = require("crypto");

const COOKIE = "pt_admin_session";
const SESSION_PAYLOAD = "propertytrue-admin-session";

function configuredPin() {
  return String(process.env.ADMIN_PIN || "").trim();
}

function sessionToken(secret) {
  return crypto.createHmac("sha256", secret).update(SESSION_PAYLOAD).digest("hex");
}

function parseCookies(header) {
  const out = {};
  String(header || "")
    .split(";")
    .forEach((part) => {
      const idx = part.indexOf("=");
      if (idx === -1) return;
      const key = part.slice(0, idx).trim();
      const value = part.slice(idx + 1).trim();
      if (!key) return;
      try {
        out[key] = decodeURIComponent(value);
      } catch (err) {
        out[key] = value;
      }
    });
  return out;
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) {
    crypto.timingSafeEqual(left, left);
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

function hasValidSession(req, secret) {
  if (!secret) return false;
  const cookies = parseCookies(req.headers.cookie || req.headers.Cookie);
  const token = cookies[COOKIE] || "";
  return timingSafeEqual(token, sessionToken(secret));
}

module.exports = {
  COOKIE,
  configuredPin,
  hasValidSession,
  sessionToken,
};
