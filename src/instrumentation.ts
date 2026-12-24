import type { Instrumentation } from "next";
import { diagnosticRoute, scrubDiagnostic, sentryEnabled } from "@/lib/server-diagnostics";
const enabled = () => sentryEnabled(process.env.SENTRY_ENABLED, process.env.SENTRY_DSN);
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !enabled()) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    defaultIntegrations: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
      frameContextLines: 0,
    },
    tracesSampleRate: undefined,
    beforeSendLog: () => null,
    beforeSendMetric: () => null,
    beforeSendTransaction: () => null,
    sendClientReports: false,
    beforeBreadcrumb: () => null,
    beforeSend: scrubDiagnostic,
  });
}
export const onRequestError: Instrumentation.onRequestError = async (_error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !enabled()) return;
  // Framework route templates are used only if explicitly general information.
  const area = diagnosticRoute(context.routePath);
  if (!area) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureMessage("Public information page failed", { level: "error", tags: { source: "ellas-generic-error", area } });
};
