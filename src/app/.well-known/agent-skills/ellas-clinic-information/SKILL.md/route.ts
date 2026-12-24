import { skillMarkdown, publicDiscoveryHeaders } from "@/lib/public-discovery";
export const dynamic = "force-static";
export function GET() {
  return new Response(skillMarkdown, { headers: { ...publicDiscoveryHeaders, "Content-Type": "text/markdown; charset=utf-8" } });
}
