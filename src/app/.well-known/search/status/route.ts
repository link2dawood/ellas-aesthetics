import { searchPublicContent, publicPageCount } from "@/lib/public-search";
export const dynamic = "force-dynamic";
export function GET() {
  const ok = publicPageCount > 0 && searchPublicContent("hydrafacial").some(result => result.url.endsWith("/treatments/hydrafacial"));
  return Response.json(ok ? { status: "ok", publicPages: publicPageCount } : { status: "unavailable" }, {
    status: ok ? 200 : 503,
    headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" },
  });
}
