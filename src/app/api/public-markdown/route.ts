import { isPublicMarkdownPath, publicPageVary } from "@/lib/markdown-negotiation";
import { fetchPublicHtml, htmlToPublicMarkdown } from "@/lib/public-markdown";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// No-store is deliberate: a CDN must never cache this representation as ordinary HTML.
const headers = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Vary": publicPageVary,
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!isPublicMarkdownPath(path)) return new Response("# Page not found\n", { status: 404, headers });
  try {
    const html = await fetchPublicHtml(path);
    return new Response(htmlToPublicMarkdown(html, path), { headers });
  } catch {
    return new Response("# Public content temporarily unavailable\n\nPlease retry the canonical HTML page.\n", { status: 503, headers: { ...headers, "Retry-After": "60" } });
  }
}
