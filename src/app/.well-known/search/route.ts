import { isValidPublicSearchQuery, searchPublicContent, renderPublicSearchMarkdown } from "@/lib/public-search";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams.getAll("q");
  const query = params[0];
  const valid = params.length === 1 && isValidPublicSearchQuery(query);
  return new Response(
    valid ? renderPublicSearchMarkdown(searchPublicContent(query)) :
      "# Search results\n\nProvide one non-empty query using the q parameter (maximum 160 characters). Do not include private or personal information.\n",
    {
      status: valid ? 200 : 400,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
