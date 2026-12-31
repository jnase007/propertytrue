const { configuredPin, hasValidSession } = require("../lib/admin-session");
const { fileMeta, readPlanFile, renderPlansPage } = require("../lib/admin-plans");

function send(res, status, body, headers) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (headers) {
    Object.keys(headers).forEach((key) => res.setHeader(key, headers[key]));
  }
  res.end(body);
}

function unauthorized(res) {
  send(
    res,
    401,
    "Unauthorized. Sign in at /admin before opening Plans & Research.",
    { "Content-Type": "text/plain; charset=utf-8" }
  );
}

function requestUrl(req) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "propertytrue.com")
    .split(",")[0]
    .trim();
  return new URL(req.url || "/", "https://" + host);
}

function fileNameFrom(req, url) {
  const queryName = String(url.searchParams.get("file") || "").trim();
  if (queryName) return queryName;
  const path = url.pathname.replace(/\/+$/, "");
  const marker = "/admin/plans/files/";
  const idx = path.indexOf(marker);
  if (idx >= 0) return decodeURIComponent(path.slice(idx + marker.length));
  return "";
}

module.exports = async function handler(req, res) {
  const method = String(req.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    send(res, 405, "Method not allowed.", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }

  const secret = configuredPin();
  if (!secret || !hasValidSession(req, secret)) {
    unauthorized(res);
    return;
  }

  const url = requestUrl(req);
  const fileName = fileNameFrom(req, url);
  if (fileName) {
    const meta = fileMeta(fileName);
    if (!meta) {
      send(res, 404, "Not found.", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    const body = await readPlanFile(fileName);
    if (!body) {
      send(res, 503, "Plans archive is unavailable.", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    const download = url.searchParams.get("download") === "1";
    const disposition = download ? "attachment" : "inline";
    send(res, 200, method === "HEAD" ? "" : body, {
      "Content-Type": meta.type,
      "Content-Disposition": disposition + '; filename="' + meta.download + '"',
    });
    return;
  }

  try {
    const html = await renderPlansPage();
    send(res, 200, method === "HEAD" ? "" : html, { "Content-Type": "text/html; charset=utf-8" });
  } catch (err) {
    send(res, err.statusCode || 500, "Plans archive is unavailable.", {
      "Content-Type": "text/plain; charset=utf-8",
    });
  }
};
