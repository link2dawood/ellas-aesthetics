/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    const pagePatterns = ["/", "/about", "/book", "/contact", "/faq", "/gallery", "/locations", "/teen-care", "/doctors", "/blog/:path*", "/testimonials", "/reels", "/site-map", "/services", "/privacy-policy", "/terms-and-conditions", "/branches/:path*", "/treatments/:path*"];
    return [{
      source: "/",
      headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain", </sitemap.xml>; rel="sitemap"; type="application/xml", </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", </.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json", </.well-known/search/docs>; rel="service-doc"' }],
    }, ...pagePatterns.map(source => ({ source, headers: [{ key: "Vary", value: "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept" }] }))];
  },
};

export default nextConfig;
