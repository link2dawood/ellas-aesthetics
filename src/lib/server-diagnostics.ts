/** Diagnostics deliberately contain no request URLs, payloads, user info,
 * treatment details, actual error text or stack traces. */
export function diagnosticRoute(routePath: string): string | null {
  if (["/", "/about", "/locations", "/services", "/faq", "/site-map", "/testimonials", "/blog", "/blogs"].includes(routePath)) return routePath;
  return null;
}
export function sentryEnabled(enabled: string | undefined, dsn: string | undefined): boolean {
  if (enabled !== "1" || !dsn) return false;
  try {
    const parsed = new URL(dsn);
    return parsed.protocol === "https:" && /^[a-z0-9.-]+\.ingest(?:\.[a-z]+)?\.sentry\.io$/i.test(parsed.hostname) &&
      !!parsed.username && !parsed.password && !parsed.port && /^\/\d+$/.test(parsed.pathname) && !parsed.search && !parsed.hash;
  } catch { return false; }
}
export function scrubDiagnostic(event: { event_id?: string; timestamp?: number; tags?: Record<string, unknown> }) {
  const route = typeof event.tags?.area === "string" ? diagnosticRoute(event.tags.area) : null;
  if (!route || event.tags?.source !== "ellas-generic-error") return null;
  // Rebuild from an allowlist rather than assuming that specific SDK fields are the only PII risks.
  return {
    event_id: event.event_id,
    timestamp: event.timestamp,
    type: undefined,
    platform: "javascript",
    level: "error" as const,
    message: "Public information page failed",
    fingerprint: ["ellas-public-page-error", route],
    tags: { area: route, source: "ellas-generic-error" },
  };
}
