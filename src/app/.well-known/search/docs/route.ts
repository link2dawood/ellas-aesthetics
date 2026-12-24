import { publicSearchDocsHtml, publicDiscoveryHeaders } from "@/lib/public-discovery";
export const dynamic = "force-static";
export function GET() {
  return new Response(publicSearchDocsHtml, { headers: { ...publicDiscoveryHeaders, "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
