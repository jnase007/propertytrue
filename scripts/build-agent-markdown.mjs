#!/usr/bin/env node
/**
 * Generate lib/agent-markdown.ts from the public HTML pages in sitemap.xml.
 * Skips /deals paths. Run: npm run build:markdown
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://propertytrue.com";
const SKIP_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "svg",
  "template",
  "iframe",
  "video",
  "source",
  "canvas",
  "button",
  "input",
  "select",
  "textarea",
]);
const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);
const BLOCK_TAGS = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "div",
  "dl",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "ul",
]);

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function parseAttrs(raw) {
  const attrs = {};
  const re = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match;
  while ((match = re.exec(raw))) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}

function parseHtml(html) {
  const root = { type: "element", tag: "root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w:-]*)\b([^>]*)\/?>|[^<]+/g;
  let match;
  while ((match = re.exec(html))) {
    const token = match[0];
    const parent = stack[stack.length - 1];
    if (token.startsWith("<!--")) continue;
    if (token.startsWith("</")) {
      const tag = match[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    if (token.startsWith("<")) {
      const tag = match[1].toLowerCase();
      const rawAttrs = match[2] || "";
      const selfClosing = /\/>$/.test(token) || VOID_TAGS.has(tag);
      const node = { type: "element", tag, attrs: parseAttrs(rawAttrs), children: [] };
      parent.children.push(node);
      if (!selfClosing) stack.push(node);
      continue;
    }
    parent.children.push({ type: "text", text: decodeEntities(token) });
  }
  return root;
}

function findTag(node, tag) {
  if (node.type === "element" && node.tag === tag) return node;
  for (const child of node.children || []) {
    const found = findTag(child, tag);
    if (found) return found;
  }
  return null;
}

function absUrl(href, pageUrl) {
  if (!href) return "";
  try {
    return new URL(href, pageUrl).href;
  } catch {
    return href;
  }
}

function collapseWs(text) {
  return text.replace(/\s+/g, " ");
}

function isHidden(node) {
  if (node.attrs?.["aria-hidden"] === "true") return true;
  if (node.attrs?.hidden !== undefined) return true;
  return false;
}

function renderInline(node, pageUrl) {
  if (!node) return "";
  if (node.type === "text") return collapseWs(node.text);
  if (node.type !== "element") return "";
  if (SKIP_TAGS.has(node.tag) || isHidden(node)) return "";
  if (node.tag === "br") return "\n";
  if (node.tag === "img") {
    const alt = (node.attrs.alt || "").trim();
    return alt ? alt : "";
  }
  const inner = (node.children || []).map((child) => renderInline(child, pageUrl)).join("");
  if (node.tag === "a") {
    const href = absUrl(node.attrs.href, pageUrl);
    if (/\/admin(?:\/|$)/.test(href)) return "";
    const label = inner.trim() || (node.attrs["aria-label"] || "").trim() || href;
    return href ? `[${label}](${href})` : label;
  }
  if (node.tag === "strong" || node.tag === "b") return inner.trim() ? `**${inner.trim()}**` : "";
  if (node.tag === "em" || node.tag === "i") return inner.trim() ? `*${inner.trim()}*` : "";
  if (node.tag === "code") return inner.trim() ? `\`${inner.trim()}\`` : "";
  return inner;
}

function renderBlocks(node, pageUrl, ctx) {
  if (!node) return;
  if (node.type === "text") {
    const text = collapseWs(node.text).trim();
    if (text) ctx.blocks.push(text);
    return;
  }
  if (node.type !== "element") return;
  if (SKIP_TAGS.has(node.tag) || isHidden(node)) return;

  if (/^h[1-6]$/.test(node.tag)) {
    const text = renderInline(node, pageUrl).replace(/\n+/g, " ").trim();
    if (text) ctx.blocks.push(`${"#".repeat(Number(node.tag[1]))} ${text}`);
    return;
  }
  if (node.tag === "p" || node.tag === "blockquote") {
    const text = renderInline(node, pageUrl).replace(/\n+/g, " ").trim();
    if (text) ctx.blocks.push(node.tag === "blockquote" ? `> ${text}` : text);
    return;
  }
  if (node.tag === "hr") {
    ctx.blocks.push("---");
    return;
  }
  if (node.tag === "ul" || node.tag === "ol") {
    const items = [];
    let index = 1;
    for (const child of node.children || []) {
      if (child.type !== "element" || child.tag !== "li") continue;
      const text = renderInline(child, pageUrl).replace(/\n+/g, " ").trim();
      if (!text) continue;
      items.push(node.tag === "ol" ? `${index}. ${text}` : `- ${text}`);
      index += 1;
    }
    if (items.length) ctx.blocks.push(items.join("\n"));
    return;
  }
  if (node.tag === "pre") {
    const text = (node.children || [])
      .map((child) => (child.type === "text" ? child.text : renderInline(child, pageUrl)))
      .join("")
      .replace(/\n+$/, "");
    if (text.trim()) ctx.blocks.push("```\n" + text + "\n```");
    return;
  }
  if (node.tag === "a") {
    const href = absUrl(node.attrs.href, pageUrl);
    if (/\/admin(?:\/|$)/.test(href)) return;
    const hasBlocks = (node.children || []).some(
      (child) => child.type === "element" && (BLOCK_TAGS.has(child.tag) || child.tag === "h3" || child.tag === "p" || child.tag === "div"),
    );
    if (hasBlocks) {
      for (const child of node.children || []) renderBlocks(child, pageUrl, ctx);
      const heading = (node.children || []).find((child) => child.type === "element" && /^h[1-6]$/.test(child.tag));
      const label = heading
        ? renderInline(heading, pageUrl).replace(/\n+/g, " ").trim()
        : (node.attrs["aria-label"] || "").trim() || href;
      if (href) ctx.blocks.push(`[${label}](${href})`);
      return;
    }
    const text = renderInline(node, pageUrl).replace(/\n+/g, " ").trim();
    if (text) ctx.blocks.push(text);
    return;
  }
  if (node.tag === "table") {
    const rows = [];
    const walkRows = (n) => {
      if (n.type !== "element") return;
      if (n.tag === "tr") {
        const cells = (n.children || [])
          .filter((c) => c.type === "element" && (c.tag === "td" || c.tag === "th"))
          .map((c) => renderInline(c, pageUrl).replace(/\n+/g, " ").trim());
        if (cells.length) rows.push(cells);
        return;
      }
      for (const child of n.children || []) walkRows(child);
    };
    walkRows(node);
    if (rows.length) {
      const width = Math.max(...rows.map((r) => r.length));
      const padded = rows.map((r) => [...r, ...Array(width - r.length).fill("")]);
      const header = padded[0];
      const lines = [
        `| ${header.join(" | ")} |`,
        `| ${header.map(() => "---").join(" | ")} |`,
        ...padded.slice(1).map((r) => `| ${r.join(" | ")} |`),
      ];
      ctx.blocks.push(lines.join("\n"));
    }
    return;
  }

  if (BLOCK_TAGS.has(node.tag) || node.tag === "body" || node.tag === "root" || node.tag === "html") {
    for (const child of node.children || []) renderBlocks(child, pageUrl, ctx);
    return;
  }

  const text = renderInline(node, pageUrl).replace(/\n+/g, " ").trim();
  if (text) ctx.blocks.push(text);
}

function canonicalFromHtml(html, fallback) {
  const match = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
  return match ? match[1] : fallback;
}

function htmlToMarkdown(html, pageUrl) {
  const tree = parseHtml(html);
  const body = findTag(tree, "body") || tree;
  const ctx = { blocks: [] };
  renderBlocks(body, pageUrl, ctx);
  const canonical = canonicalFromHtml(html, pageUrl);
  const markdown = ctx.blocks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  return `${markdown}\n\nCanonical URL: ${canonical}\n`;
}

function sitemapPaths() {
  const xml = readFileSync(join(ROOT, "sitemap.xml"), "utf8");
  const locs = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)].map((m) => m[1].trim());
  return locs.map((loc) => {
    const url = new URL(loc);
    return url.pathname === "" ? "/" : url.pathname;
  });
}

function fileForPath(pathname) {
  if (pathname === "/") return "index.html";
  return pathname.replace(/^\//, "");
}

function tsString(value) {
  return JSON.stringify(value);
}

const pages = {};
for (const pathname of sitemapPaths()) {
  if (
    pathname === "/deals.html" ||
    pathname === "/deals" ||
    pathname.startsWith("/deals/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    continue;
  }
  const file = fileForPath(pathname);
  const html = readFileSync(join(ROOT, file), "utf8");
  const pageUrl = pathname === "/" ? `${ORIGIN}/` : `${ORIGIN}${pathname}`;
  pages[pathname] = htmlToMarkdown(html, pageUrl);
}

const otherValid = [
  "/index.html",
  "/404.html",
  "/truestorage-returns-calculator.html",
  "/truehold-menifee.html",
  "/truehold-menifee-deck.html",
  "/truehold-returns-calculator.html",
  "/trustorage-menifee.html",
  "/trustorage-menifee-deck.html",
  "/trustorage-returns-calculator.html",
];

const markdown404 = `# Page not found

The requested page does not exist.

- [Home](${ORIGIN}/)
- [Sitemap](${ORIGIN}/sitemap.xml)
- [llms.txt](${ORIGIN}/llms.txt)
`;

const entries = Object.entries(pages)
  .map(([path, md]) => `  ${tsString(path)}: ${tsString(md)},`)
  .join("\n");

const output = `/* Generated by scripts/build-agent-markdown.mjs. Do not edit by hand. */
export const SITE_ORIGIN = ${tsString(ORIGIN)};

export const MARKDOWN_PAGES: Record<string, string> = {
${entries}
};

export const PUBLIC_MARKDOWN_PATHS = new Set(Object.keys(MARKDOWN_PAGES));

export const OTHER_VALID_PATHS = new Set(${tsString(otherValid)});

export const MARKDOWN_404 = ${tsString(markdown404)};
`;

mkdirSync(join(ROOT, "lib"), { recursive: true });
writeFileSync(join(ROOT, "lib/agent-markdown.ts"), output);

const agentMdDir = join(ROOT, "agent-md");
mkdirSync(agentMdDir, { recursive: true });
for (const [pathname, markdown] of Object.entries(pages)) {
  const fileName = pathname === "/" ? "index.md" : `${pathname.replace(/^\//, "")}.md`;
  writeFileSync(join(agentMdDir, fileName), markdown);
}
writeFileSync(join(agentMdDir, "404.md"), markdown404);
console.log(`Wrote lib/agent-markdown.ts and agent-md/*.md for ${Object.keys(pages).length} public pages.`);
