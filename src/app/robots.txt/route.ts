import { siteOrigin } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  return new Response([
    "# Public clinic pages are available to search and answer engines; no AI training.",
    "User-agent: *",
    "Content-Signal: ai-train=no, search=yes, ai-input=yes",
    "Allow: /",
    "Disallow: /api/",
    "",
    ...["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot"].flatMap(bot => [
      `User-agent: ${bot}`, "Content-Signal: ai-train=no, search=yes, ai-input=yes", "Allow: /", "Disallow: /api/", "",
    ]),
    ...["GPTBot", "ClaudeBot", "CCBot"].flatMap(bot => [
      `User-agent: ${bot}`, "Content-Signal: ai-train=no, search=yes, ai-input=yes", "Disallow: /", "",
    ]),
    `Sitemap: ${siteOrigin}/sitemap.xml`,
    "",
  ].join("\n").replaceAll("User-agent:", "User-Agent:"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
