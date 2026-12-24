import { aiCatalogDocument, publicDiscoveryJson } from "@/lib/public-discovery";
export const dynamic = "force-static";
export function GET() {
  return publicDiscoveryJson(aiCatalogDocument, "application/ai-catalog+json");
}
