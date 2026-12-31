import { next, rewrite } from "@vercel/functions";
import {
  MARKDOWN_404,
  OTHER_VALID_PATHS,
  PUBLIC_MARKDOWN_PATHS,
} from "./lib/agent-markdown";
import {
  RE_MARKDOWN_404,
  RE_PUBLIC_MARKDOWN_PATHS,
} from "./lib/re-markdown";

const MARKDOWN_TYPE = "text/markdown; charset=utf-8";

const COMMUNITY_HOSTS: Record<string, string> = {
  "re.propertytrue.com": "re",
  "re.localhost": "re",
  "eastside.propertytrue.com": "eastside",
  "eastside.localhost": "eastside",
  "mesaverde.propertytrue.com": "mesaverde",
  "mesaverde.localhost": "mesaverde",
  "westside.propertytrue.com": "westside",
  "westside.localhost": "westside",
  "southcoastmetro.propertytrue.com": "southcoastmetro",
  "southcoastmetro.localhost": "southcoastmetro",
  "sobeca.propertytrue.com": "sobeca",
  "sobeca.localhost": "sobeca",
  "collegepark.propertytrue.com": "collegepark",
  "collegepark.localhost": "collegepark",
};

const PREVIEW_SITES = new Set([
  "re",
  "eastside",
  "mesaverde",
  "westside",
  "southcoastmetro",
  "sobeca",
  "collegepark",
]);

type AcceptEntry = { type: string; q: number };

function parseAccept(header: string | null): AcceptEntry[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => {
      const [rawType, ...params] = part.trim().split(";");
      const type = rawType.trim().toLowerCase();
      let q = 1;
      for (const param of params) {
        const [key, value] = param.trim().split("=");
        if (key === "q") {
          const parsed = Number(value);
          q = Number.isFinite(parsed) ? parsed : 0;
        }
      }
      return { type, q };
    })
    .filter((entry) => entry.type);
}

function qualityFor(entries: AcceptEntry[], type: string): number | null {
  const exact = entries.find((entry) => entry.type === type);
  return exact ? exact.q : null;
}

export function wantsMarkdown(acceptHeader: string | null): boolean {
  const entries = parseAccept(acceptHeader);
  const markdownQ = qualityFor(entries, "text/markdown");
  if (markdownQ === null || markdownQ <= 0) return false;
  const htmlQ = qualityFor(entries, "text/html");
  if (htmlQ === null) return true;
  return markdownQ >= htmlQ;
}

function mergeVary(existing: string | null): string {
  const parts = (existing || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.some((part) => part.toLowerCase() === "accept")) {
    parts.push("Accept");
  }
  return parts.join(", ");
}

function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function requestHost(request: Request, url: URL): string {
  const forwarded = request.headers.get("x-forwarded-host");
  const host = (forwarded || request.headers.get("host") || url.host || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  return host.replace(/:\d+$/, "");
}

function isPreviewHost(host: string): boolean {
  return host.endsWith(".vercel.app") || host === "localhost" || host === "127.0.0.1";
}

function isMainSiteHost(host: string): boolean {
  return host === "propertytrue.com" || host === "www.propertytrue.com" || isPreviewHost(host);
}

function isPrivatePath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/");
}

function isCostamesaStatic(pathname: string): boolean {
  return (
    pathname.startsWith("/costamesa/assets/") ||
    pathname === "/costamesa/costamesa.css" ||
    pathname === "/costamesa/costamesa.js" ||
    pathname === "/costamesa/retention.css" ||
    pathname === "/costamesa/retention.js" ||
    pathname === "/costamesa/market-report.css" ||
    pathname === "/costamesa/market-report.js" ||
    pathname === "/costamesa/address-autocomplete.css" ||
    pathname === "/costamesa/address-autocomplete.js" ||
    pathname === "/costamesa/market-catalog.json" ||
    pathname === "/costamesa/README.md"
  );
}

function isAssetPath(pathname: string): boolean {
  if (pathname.startsWith("/assets/")) return true;
  if (isCostamesaStatic(pathname)) return true;
  if (pathname.startsWith("/agent-md/")) return true;
  if (pathname.startsWith("/re-md/")) return true;
  if (pathname.startsWith("/_vercel/")) return true;
  return /\.(?:css|js|mjs|map|jpg|jpeg|png|gif|svg|webp|ico|mp4|webm|woff2?|ttf|eot|txt|xml|json|pdf|md)$/i.test(
    pathname,
  );
}

function markdownFileFor(pathname: string): string {
  return pathname === "/" ? "/agent-md/index.md" : `/agent-md${pathname}.md`;
}

function markdownHeaders(): HeadersInit {
  return {
    "Content-Type": MARKDOWN_TYPE,
    Vary: "Accept, Accept-Encoding",
    "Cache-Control": "public, max-age=0, must-revalidate",
    "X-Content-Type-Options": "nosniff",
  };
}

function markdownNotFound(body = MARKDOWN_404): Response {
  const headers = new Headers(markdownHeaders());
  headers.set("Content-Length", String(new TextEncoder().encode(body).length));
  return new Response(body, { status: 404, headers });
}

function continueHtml(): Response {
  return next({
    headers: { Vary: mergeVary("Accept-Encoding") },
  });
}

function redirect(location: string, status = 301): Response {
  return new Response(null, {
    status,
    headers: {
      Location: location,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

function siteFilePath(site: string, publicPath: string): string {
  if (publicPath === "/") return `/sites/${site}/index.html`;
  if (publicPath === "/sitemap.xml") return `/sites/${site}/sitemap.xml`;
  if (publicPath === "/robots.txt") return `/sites/${site}/robots.txt`;
  if (publicPath === "/llms.txt") return `/sites/${site}/llms.txt`;
  return `/sites/${site}${publicPath}`;
}

function markdownKey(site: string, publicPath: string): string {
  return `${site}:${publicPath}`;
}

function serveSite(request: Request, site: string, publicPath: string, fileSite = site): Response {
  const wantsMd = wantsMarkdown(request.headers.get("accept"));

  if (publicPath === "/sitemap.xml" || publicPath === "/robots.txt" || publicPath === "/llms.txt") {
    return rewrite(new URL(siteFilePath(site, publicPath), request.url));
  }

  if (isAssetPath(publicPath) || isPrivatePath(publicPath)) {
    return next();
  }

  const key = markdownKey(site, publicPath === "/index.html" ? "/" : publicPath);
  if (wantsMd && RE_PUBLIC_MARKDOWN_PATHS.has(key)) {
    const mdPath = publicPath === "/" ? `/re-md/${site}/index.md` : `/re-md/${site}${publicPath}.md`;
    return rewrite(new URL(mdPath, request.url), { headers: markdownHeaders() });
  }

  if (wantsMd) {
    return markdownNotFound(RE_MARKDOWN_404);
  }

  const htmlPath = publicPath === "/index.html" ? "/" : publicPath;
  const filePath =
    htmlPath === "/"
      ? `/sites/${fileSite}/index.html`
      : `/sites/${fileSite}${htmlPath}/index.html`;
  return rewrite(new URL(filePath, request.url), {
    headers: { Vary: mergeVary("Accept-Encoding, Host") },
  });
}

function previewSiteFromPath(pathname: string): { site: string; publicPath: string } | null {
  if (pathname === "/re") return { site: "re", publicPath: "/" };
  if (!pathname.startsWith("/re/")) return null;
  const rest = pathname.slice(3);
  const first = rest.split("/").filter(Boolean)[0];
  if (first && PREVIEW_SITES.has(first) && first !== "re") {
    const publicPath = rest.slice(first.length + 1) || "/";
    return { site: first, publicPath: publicPath.startsWith("/") ? publicPath : `/${publicPath}` };
  }
  return { site: "re", publicPath: rest || "/" };
}

const LIVE_COMMUNITY_PATHS: Record<string, { site: string; folder: string }> = {
  "/costamesa/mesa-verde": { site: "mesaverde", folder: "mesaverde-path" },
  "/costamesa/eastside": { site: "eastside", folder: "eastside-path" },
  "/costamesa/westside": { site: "westside", folder: "westside-path" },
  "/costamesa/south-coast-metro": { site: "southcoastmetro", folder: "southcoastmetro-path" },
  "/costamesa/sobeca": { site: "sobeca", folder: "sobeca-path" },
  "/costamesa/college-park": { site: "collegepark", folder: "collegepark-path" },
};

function communityPublicPath(pathname: string): { site: string; folder: string; publicPath: string } | null {
  for (const [prefix, target] of Object.entries(LIVE_COMMUNITY_PATHS)) {
    if (pathname === prefix) return { ...target, publicPath: "/" };
    if (pathname.startsWith(prefix + "/")) {
      return { ...target, publicPath: pathname.slice(prefix.length) || "/" };
    }
  }
  return null;
}

export default function middleware(request: Request) {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return next();
  }

  const url = new URL(request.url);
  const host = requestHost(request, url);
  const pathname = normalizePath(url.pathname);
  const siteParam = url.searchParams.get("site");

  if (isCostamesaStatic(pathname)) {
    return next();
  }

  const hostSite = COMMUNITY_HOSTS[host];
  if (hostSite) {
    if (pathname === "/re" || pathname.startsWith("/re/")) {
      const stripped = pathname === "/re" ? "/" : pathname.slice(3) || "/";
      return redirect(`https://${host}${stripped}${url.search}`);
    }
    return serveSite(request, hostSite, pathname);
  }

  if (isMainSiteHost(host)) {
    if (pathname === "/admin/plans" || pathname.startsWith("/admin/plans/")) {
      const dest = new URL("/api/admin-plans", request.url);
      if (pathname.startsWith("/admin/plans/files/")) {
        dest.searchParams.set("file", pathname.slice("/admin/plans/files/".length));
      }
      url.searchParams.forEach((value, key) => {
        if (key !== "file") dest.searchParams.set(key, value);
      });
      return rewrite(dest, {
        headers: {
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }
    if (pathname === "/markets" || pathname === "/markets/") {
      return rewrite(new URL("/markets.html", request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/costamesa") {
      return rewrite(new URL("/sites/costamesa-path/index.html", request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/huntingtonbeach" || pathname.startsWith("/huntingtonbeach/")) {
      const inner = pathname === "/huntingtonbeach" ? "/" : pathname.slice("/huntingtonbeach".length) || "/";
      const file = inner === "/" ? "/sites/huntingtonbeach-path/index.html" : `/sites/huntingtonbeach-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/coronadelmar" || pathname.startsWith("/coronadelmar/")) {
      const inner = pathname === "/coronadelmar" ? "/" : pathname.slice("/coronadelmar".length) || "/";
      const file = inner === "/" ? "/sites/coronadelmar-path/index.html" : `/sites/coronadelmar-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/lagunabeach" || pathname.startsWith("/lagunabeach/")) {
      const inner = pathname === "/lagunabeach" ? "/" : pathname.slice("/lagunabeach".length) || "/";
      const file = inner === "/" ? "/sites/lagunabeach-path/index.html" : `/sites/lagunabeach-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/lagunaniguel" || pathname.startsWith("/lagunaniguel/")) {
      const inner = pathname === "/lagunaniguel" ? "/" : pathname.slice("/lagunaniguel".length) || "/";
      const file = inner === "/" ? "/sites/lagunaniguel-path/index.html" : `/sites/lagunaniguel-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/newportbeach" || pathname.startsWith("/newportbeach/")) {
      const inner = pathname === "/newportbeach" ? "/" : pathname.slice("/newportbeach".length) || "/";
      const file = inner === "/" ? "/sites/newportbeach-path/index.html" : `/sites/newportbeach-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/sanclemente" || pathname.startsWith("/sanclemente/")) {
      const inner = pathname === "/sanclemente" ? "/" : pathname.slice("/sanclemente".length) || "/";
      const file = inner === "/" ? "/sites/sanclemente-path/index.html" : `/sites/sanclemente-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/danapoint" || pathname.startsWith("/danapoint/")) {
      const inner = pathname === "/danapoint" ? "/" : pathname.slice("/danapoint".length) || "/";
      const file = inner === "/" ? "/sites/danapoint-path/index.html" : `/sites/danapoint-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/lakeforest" || pathname.startsWith("/lakeforest/")) {
      const inner = pathname === "/lakeforest" ? "/" : pathname.slice("/lakeforest".length) || "/";
      const file = inner === "/" ? "/sites/lakeforest-path/index.html" : `/sites/lakeforest-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/tustin" || pathname.startsWith("/tustin/")) {
      const inner = pathname === "/tustin" ? "/" : pathname.slice("/tustin".length) || "/";
      const file = inner === "/" ? "/sites/tustin-path/index.html" : `/sites/tustin-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/fountainvalley" || pathname.startsWith("/fountainvalley/")) {
      const inner = pathname === "/fountainvalley" ? "/" : pathname.slice("/fountainvalley".length) || "/";
      const file = inner === "/" ? "/sites/fountainvalley-path/index.html" : `/sites/fountainvalley-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/lagunahills" || pathname.startsWith("/lagunahills/")) {
      const inner = pathname === "/lagunahills" ? "/" : pathname.slice("/lagunahills".length) || "/";
      const file = inner === "/" ? "/sites/lagunahills-path/index.html" : `/sites/lagunahills-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/alisoviejo" || pathname.startsWith("/alisoviejo/")) {
      const inner = pathname === "/alisoviejo" ? "/" : pathname.slice("/alisoviejo".length) || "/";
      const file = inner === "/" ? "/sites/alisoviejo-path/index.html" : `/sites/alisoviejo-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/ranchosantamargarita" || pathname.startsWith("/ranchosantamargarita/")) {
      const inner = pathname === "/ranchosantamargarita" ? "/" : pathname.slice("/ranchosantamargarita".length) || "/";
      const file = inner === "/" ? "/sites/ranchosantamargarita-path/index.html" : `/sites/ranchosantamargarita-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/sanjuancapistrano" || pathname.startsWith("/sanjuancapistrano/")) {
      const inner = pathname === "/sanjuancapistrano" ? "/" : pathname.slice("/sanjuancapistrano".length) || "/";
      const file = inner === "/" ? "/sites/sanjuancapistrano-path/index.html" : `/sites/sanjuancapistrano-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/orange" || pathname.startsWith("/orange/")) {
      const inner = pathname === "/orange" ? "/" : pathname.slice("/orange".length) || "/";
      const file = inner === "/" ? "/sites/orange-path/index.html" : `/sites/orange-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/anaheim" || pathname.startsWith("/anaheim/")) {
      const inner = pathname === "/anaheim" ? "/" : pathname.slice("/anaheim".length) || "/";
      const file = inner === "/" ? "/sites/anaheim-path/index.html" : `/sites/anaheim-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/yorbalinda" || pathname.startsWith("/yorbalinda/")) {
      const inner = pathname === "/yorbalinda" ? "/" : pathname.slice("/yorbalinda".length) || "/";
      const file = inner === "/" ? "/sites/yorbalinda-path/index.html" : `/sites/yorbalinda-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/villapark" || pathname.startsWith("/villapark/")) {
      const inner = pathname === "/villapark" ? "/" : pathname.slice("/villapark".length) || "/";
      const file = inner === "/" ? "/sites/villapark-path/index.html" : `/sites/villapark-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/sealbeach" || pathname.startsWith("/sealbeach/")) {
      const inner = pathname === "/sealbeach" ? "/" : pathname.slice("/sealbeach".length) || "/";
      const file = inner === "/" ? "/sites/sealbeach-path/index.html" : `/sites/sealbeach-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/losalamitos" || pathname.startsWith("/losalamitos/")) {
      const inner = pathname === "/losalamitos" ? "/" : pathname.slice("/losalamitos".length) || "/";
      const file = inner === "/" ? "/sites/losalamitos-path/index.html" : `/sites/losalamitos-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/cypress" || pathname.startsWith("/cypress/")) {
      const inner = pathname === "/cypress" ? "/" : pathname.slice("/cypress".length) || "/";
      const file = inner === "/" ? "/sites/cypress-path/index.html" : `/sites/cypress-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/buenapark" || pathname.startsWith("/buenapark/")) {
      const inner = pathname === "/buenapark" ? "/" : pathname.slice("/buenapark".length) || "/";
      const file = inner === "/" ? "/sites/buenapark-path/index.html" : `/sites/buenapark-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/fullerton" || pathname.startsWith("/fullerton/")) {
      const inner = pathname === "/fullerton" ? "/" : pathname.slice("/fullerton".length) || "/";
      const file = inner === "/" ? "/sites/fullerton-path/index.html" : `/sites/fullerton-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/brea" || pathname.startsWith("/brea/")) {
      const inner = pathname === "/brea" ? "/" : pathname.slice("/brea".length) || "/";
      const file = inner === "/" ? "/sites/brea-path/index.html" : `/sites/brea-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/placentia" || pathname.startsWith("/placentia/")) {
      const inner = pathname === "/placentia" ? "/" : pathname.slice("/placentia".length) || "/";
      const file = inner === "/" ? "/sites/placentia-path/index.html" : `/sites/placentia-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/lahabra" || pathname.startsWith("/lahabra/")) {
      const inner = pathname === "/lahabra" ? "/" : pathname.slice("/lahabra".length) || "/";
      const file = inner === "/" ? "/sites/lahabra-path/index.html" : `/sites/lahabra-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/gardengrove" || pathname.startsWith("/gardengrove/")) {
      const inner = pathname === "/gardengrove" ? "/" : pathname.slice("/gardengrove".length) || "/";
      const file = inner === "/" ? "/sites/gardengrove-path/index.html" : `/sites/gardengrove-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/westminster" || pathname.startsWith("/westminster/")) {
      const inner = pathname === "/westminster" ? "/" : pathname.slice("/westminster".length) || "/";
      const file = inner === "/" ? "/sites/westminster-path/index.html" : `/sites/westminster-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/santaana" || pathname.startsWith("/santaana/")) {
      const inner = pathname === "/santaana" ? "/" : pathname.slice("/santaana".length) || "/";
      const file = inner === "/" ? "/sites/santaana-path/index.html" : `/sites/santaana-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/stanton" || pathname.startsWith("/stanton/")) {
      const inner = pathname === "/stanton" ? "/" : pathname.slice("/stanton".length) || "/";
      const file = inner === "/" ? "/sites/stanton-path/index.html" : `/sites/stanton-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/lapalma" || pathname.startsWith("/lapalma/")) {
      const inner = pathname === "/lapalma" ? "/" : pathname.slice("/lapalma".length) || "/";
      const file = inner === "/" ? "/sites/lapalma-path/index.html" : `/sites/lapalma-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/missionviejo" || pathname.startsWith("/missionviejo/")) {
      const inner = pathname === "/missionviejo" ? "/" : pathname.slice("/missionviejo".length) || "/";
      const file = inner === "/" ? "/sites/missionviejo-path/index.html" : `/sites/missionviejo-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    if (pathname === "/irvine" || pathname.startsWith("/irvine/")) {
      const inner = pathname === "/irvine" ? "/" : pathname.slice("/irvine".length) || "/";
      const file = inner === "/" ? "/sites/irvine-path/index.html" : `/sites/irvine-path${inner.endsWith("/") ? `${inner}index.html` : inner.includes(".") ? inner : `${inner}/index.html`}`;
      return rewrite(new URL(file, request.url), {
        headers: { Vary: mergeVary("Accept-Encoding, Host") },
      });
    }
    const communityPath = communityPublicPath(pathname);
    if (communityPath) {
      return serveSite(request, communityPath.site, communityPath.publicPath, communityPath.folder);
    }
    if (pathname.startsWith("/costamesa/")) {
      return redirect(`${url.origin}/costamesa`, 302);
    }
  }

  if (isPreviewHost(host) && siteParam && PREVIEW_SITES.has(siteParam)) {
    const dest = siteParam === "re" ? "/re/" : `/re/${siteParam}/`;
    return redirect(`${url.origin}${dest}`, 302);
  }

  const preview = isPreviewHost(host) ? previewSiteFromPath(pathname) : null;
  if (preview) {
    return serveSite(request, preview.site, preview.publicPath);
  }

  if (pathname.startsWith("/sites/") || isAssetPath(pathname) || isPrivatePath(pathname)) {
    return next();
  }

  const markdownPath = pathname === "/index.html" ? "/" : pathname;
  const wantsMd = wantsMarkdown(request.headers.get("accept"));

  if (wantsMd && PUBLIC_MARKDOWN_PATHS.has(markdownPath)) {
    return rewrite(new URL(markdownFileFor(markdownPath), request.url), {
      headers: markdownHeaders(),
    });
  }

  if (
    PUBLIC_MARKDOWN_PATHS.has(markdownPath) ||
    OTHER_VALID_PATHS.has(pathname) ||
    OTHER_VALID_PATHS.has(markdownPath)
  ) {
    return continueHtml();
  }

  if (wantsMd) {
    return markdownNotFound();
  }

  return continueHtml();
}

export const config = {
  matcher: ["/", "/index.html", "/robots.txt", "/sitemap.xml", "/llms.txt", "/((?!assets/|_vercel/|favicon\\.ico).*)"],
};
