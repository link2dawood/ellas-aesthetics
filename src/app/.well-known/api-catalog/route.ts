import { apiCatalogDocument, publicDiscoveryJson } from "@/lib/public-discovery";
export const dynamic = "force-static";
export function GET() {
  return publicDiscoveryJson(apiCatalogDocument, 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"');
}
