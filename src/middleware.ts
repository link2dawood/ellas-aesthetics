import { NextRequest, NextResponse } from "next/server";
import { isPublicMarkdownPath, prefersMarkdown, publicPageVary } from "@/lib/markdown-negotiation";

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!isPublicMarkdownPath(path) || !["GET", "HEAD"].includes(request.method)) return NextResponse.next();
  // App Router navigation and prefetch requests must retain the normal RSC protocol.
  const flight = request.headers.has("rsc") || request.headers.has("next-router-state-tree") || request.headers.has("next-router-prefetch") || request.nextUrl.searchParams.has("_rsc");
  if (!flight && prefersMarkdown(request.headers.get("accept"))) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/api/public-markdown";
    destination.search = "";
    destination.searchParams.set("path", path);
    const response = NextResponse.rewrite(destination);
    response.headers.set("Vary", publicPageVary);
    return response;
  }
  const response = NextResponse.next();
  response.headers.set("Vary", publicPageVary);
  return response;
}

export const config = {
  matcher: ["/", "/about", "/book", "/contact", "/faq", "/gallery", "/locations", "/teen-care", "/doctors", "/blog/:path*", "/testimonials", "/reels", "/site-map", "/services", "/privacy-policy", "/terms-and-conditions", "/branches/:path*", "/treatments/:path*"],
};
