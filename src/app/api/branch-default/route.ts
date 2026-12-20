import { resolveBranchCity } from "@/lib/branch-default";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  // Trust platform geolocation only on Vercel, not client-supplied IP headers.
  const branch = process.env.VERCEL === "1"
    ? resolveBranchCity(request.headers.get("x-vercel-ip-city"), request.headers.get("x-vercel-ip-country"))
    : null;
  return Response.json({ branch }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
