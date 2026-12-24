import { poppyManifest, publicDiscoveryJson } from "@/lib/public-discovery";
export const dynamic = "force-static";
export function GET() {
  return publicDiscoveryJson(poppyManifest);
}
