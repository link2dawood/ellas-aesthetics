import { openApiDocument, publicDiscoveryJson } from "@/lib/public-discovery";
export const dynamic = "force-static";
export function GET() {
  return publicDiscoveryJson(openApiDocument, "application/vnd.oai.openapi+json");
}
