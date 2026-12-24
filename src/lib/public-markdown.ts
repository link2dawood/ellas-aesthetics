import TurndownService from "turndown";
import { isPublicMarkdownPath } from "./markdown-negotiation";

// Turndown already relies on Domino; use the same bounded, non-executing HTML parser.
const { createDocument } = require("@mixmark-io/domino") as { createDocument(html: string): Document };

export const SITE_ORIGIN = "https://www.ellasaesthetics.pk";
export const agentDiscovery = {
  instructions: "Use this read-only search API to find relevant published clinic information with keywords or natural-language queries. Results are returned in Markdown. Do not include personal or patient information in search queries.",
  endpoint: `${SITE_ORIGIN}/.well-known/search?q={query}`,
  method: "GET",
  documentation: `${SITE_ORIGIN}/.well-known/search/docs`,
} as const;

function frontMatter(): string {
  return ["---", "agent:", ...Object.entries(agentDiscovery).map(([key, value]) => `  ${key}: ${JSON.stringify(value)}`), "---", ""].join("\n");
}

export function publicHtmlUrl(path: string, testOrigin = process.env.ELLAS_MARKDOWN_TEST_ORIGIN): URL {
  if (!isPublicMarkdownPath(path)) throw new Error("Unsupported public page");
  // Production is always the live canonical origin. The only test exception is a fixed
  // loopback listener chosen by the developer, never a request-supplied host or URL.
  const origin = testOrigin === "http://127.0.0.1:3392" && !process.env.VERCEL ? testOrigin : SITE_ORIGIN;
  return new URL(path, origin);
}

export function htmlToPublicMarkdown(html: string, path: string): string {
  if (!isPublicMarkdownPath(path)) throw new Error("Unsupported public page");
  const url = new URL(path, SITE_ORIGIN);
  const document = createDocument(html);
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href");
  if (!canonical || new URL(canonical).href !== url.href) throw new Error("Source did not identify the requested canonical page");
  const regions = document.querySelectorAll("main#main");
  const main = regions[0];
  if (regions.length !== 1 || !main) throw new Error("Source page has no unique public content region");
  // Use public HTML, not the RSC payload or embedded JSON. Drop private inputs, UI controls,
  // scripts, embedded documents, hidden markup and decorative elements.
  for (const element of Array.from(main.querySelectorAll("script,style,template,noscript,iframe,object,embed,svg,dialog,[hidden],[aria-hidden='true'],input,textarea,select,option,button,video,audio"))) {
    element.parentNode?.removeChild(element);
  }
  for (const element of Array.from(main.querySelectorAll("a[href]"))) {
    const raw = element.getAttribute("href");
    try {
      const link = new URL(raw ?? "", url);
      if (["https:", "http:", "tel:", "mailto:"].includes(link.protocol) && !link.username && !link.password) element.setAttribute("href", link.href);
      else element.removeAttribute("href");
    } catch { element.removeAttribute("href"); }
  }
  // Preserve meaningful image descriptions without requiring an external image download.
  for (const element of Array.from(main.querySelectorAll("img"))) {
    const alt = element.getAttribute("alt")?.trim();
    if (alt) {
      const paragraph = document.createElement("p");
      paragraph.textContent = `Image: ${alt}`;
      element.parentNode?.replaceChild(paragraph, element);
    } else element.parentNode?.removeChild(element);
  }
  const converter = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
  const markdown = converter.turndown(main.innerHTML).trim();
  if (!markdown || markdown.length < 20) throw new Error("Source page contained no usable public text");
  return `${frontMatter()}\nSource: ${url.href}\n\n${markdown}\n`;
}

export async function fetchPublicHtml(path: string): Promise<string> {
  const url = publicHtmlUrl(path);
  const response = await fetch(url, {
    // No user headers, credentials, cookies, referrer, query, or redirects are forwarded.
    headers: { Accept: "text/html" },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok || !/^text\/html(?:;|$)/i.test(response.headers.get("content-type") ?? "")) throw new Error("Unavailable public HTML");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing public HTML");
  const limit = 2_000_000;
  let size = 0;
  const decoder = new TextDecoder();
  let html = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new Error("Public page too large");
      html += decoder.decode(value, { stream: true });
    }
    return html + decoder.decode();
  } finally { await reader.cancel().catch(() => {}); }
}
