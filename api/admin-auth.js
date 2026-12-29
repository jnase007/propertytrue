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

function isHttps(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  return proto === "https" || process.env.VERCEL === "1";
}

function cookieHeader(value, req, maxAge) {
  const parts = [
    COOKIE + "=" + encodeURIComponent(value),
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=" + String(maxAge),
  ];
  if (isHttps(req)) parts.push("Secure");
  return parts.join("; ");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    if (typeof req.body === "string") {
      try {
        resolve(req.body ? JSON.parse(req.body) : {});
      } catch (err) {
        reject(err);
      }
      return;
    }
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 4096) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, payload, extraHeaders) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (extraHeaders) {
    Object.keys(extraHeaders).forEach((key) => {
      res.setHeader(key, extraHeaders[key]);
    });
  }
  res.end(JSON.stringify(payload));
}

function hasValidSession(req, secret) {
  if (!secret) return false;
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE] || "";
  return timingSafeEqual(token, sessionToken(secret));
}

module.exports = async function handler(req, res) {
  const secret = configuredPin();
  const method = String(req.method || "GET").toUpperCase();

  if (!secret) {
    send(res, 503, { ok: false, error: "Admin PIN is not configured." });
    return;
  }

  if (method === "GET") {
    send(res, 200, { ok: hasValidSession(req, secret) });
    return;
  }

  if (method === "DELETE") {
    send(res, 200, { ok: true }, { "Set-Cookie": cookieHeader("", req, 0) });
    return;
  }

  if (method !== "POST") {
    send(res, 405, { ok: false, error: "Method not allowed." });
    return;
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    send(res, 400, { ok: false, error: "Invalid request." });
    return;
  }

  const submitted = String((body && body.pin) || "").trim();
  if (!submitted || !timingSafeEqual(submitted, secret)) {
    send(res, 401, { ok: false, error: "Wrong PIN." });
    return;
  }

  send(
    res,
    200,
    { ok: true },
    { "Set-Cookie": cookieHeader(sessionToken(secret), req, 60 * 60 * 12) }
  );
};
