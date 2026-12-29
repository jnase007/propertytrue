import { next, rewrite } from "@vercel/functions";
import {
  MARKDOWN_404,
  OTHER_VALID_PATHS,
  PUBLIC_MARKDOWN_PATHS,
} from "./lib/agent-markdown";

const MARKDOWN_TYPE = "text/markdown; charset=utf-8";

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

function isPrivatePath(pathname: string): boolean {
  return (
    pathname === "/deals" ||
    pathname === "/deals.html" ||
    pathname.startsWith("/deals/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/")
  );
}

function isAssetPath(pathname: string): boolean {
  if (pathname.startsWith("/assets/")) return true;
  if (pathname.startsWith("/agent-md/")) return true;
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

function markdownNotFound(): Response {
  const headers = new Headers(markdownHeaders());
  headers.set("Content-Length", String(new TextEncoder().encode(MARKDOWN_404).length));
  return new Response(MARKDOWN_404, { status: 404, headers });
}

function continueHtml(): Response {
  return next({
    headers: {
      Vary: mergeVary("Accept-Encoding"),
    },
  });
}

export default function middleware(request: Request) {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return next();
  }

  const url = new URL(request.url);
  const pathname = normalizePath(url.pathname);

  if (isAssetPath(pathname) || isPrivatePath(pathname)) {
    return next();
  }

  const markdownPath = pathname === "/index.html" ? "/" : pathname;
  const wantsMd = wantsMarkdown(request.headers.get("accept"));

  if (wantsMd && PUBLIC_MARKDOWN_PATHS.has(markdownPath)) {
    return rewrite(new URL(markdownFileFor(markdownPath), request.url), {
      headers: markdownHeaders(),
    });
  }

  if (PUBLIC_MARKDOWN_PATHS.has(markdownPath) || OTHER_VALID_PATHS.has(pathname) || OTHER_VALID_PATHS.has(markdownPath)) {
    return continueHtml();
  }

  if (wantsMd) {
    return markdownNotFound();
  }

  return continueHtml();
}

export const config = {
  matcher: [
    "/",
    "/index.html",
    "/((?!assets/|_vercel/|favicon\\.ico|robots\\.txt|sitemap\\.xml|llms\\.txt).*)",
  ],
};
