import { createHash } from "node:crypto";

const origin = "https://www.ellasaesthetics.pk";
const search = origin + "/.well-known/search";
const docs = search + "/docs";
const openapi = search + "/openapi.json";
const status = search + "/status";
const skillName = "ellas-clinic-information";
const skillDescription = "Find and cite public information on Ella’s Aesthetics locations, consultation options and educational treatment guides.";
const skillUrl = origin + "/.well-known/agent-skills/" + skillName + "/SKILL.md";

export const publicDiscoveryHeaders = {
  "Cache-Control": "public, max-age=3600",
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
};

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Ella’s Aesthetics public website search",
    description: "Read-only keyword search of published clinic and treatment information. No patient data, personal medical advice, appointment access or booking operations.",
    version: "1.0.0",
  },
  servers: [{ url: origin }],
  paths: {
    "/.well-known/search": {
      get: {
        operationId: "searchPublicClinicInformation",
        summary: "Retrieve source-linked public content",
        description: "Search public information by keyword or natural-language question. Returns Markdown excerpts, not a generated answer. Do not include private or personal information in queries.",
        parameters: [{
          name: "q", in: "query", required: true,
          description: "Non-empty search query; maximum 160 characters. Use general terms only.",
          schema: { type: "string", minLength: 1, maxLength: 160 },
        }],
        responses: {
          "200": { description: "Up to ten matching public records or a no-match notice", content: { "text/markdown": { schema: { type: "string" } } } },
          "400": { description: "Invalid or missing q parameter", content: { "text/markdown": { schema: { type: "string" } } } },
        },
        security: [],
      },
    },
    "/.well-known/search/status": {
      get: {
        operationId: "publicSearchStatus",
        summary: "Check whether the public search index is available",
        responses: {
          "200": { description: "Search index ready", content: { "application/json": { schema: { type: "object", required: ["status", "publicPages"], properties: { status: { const: "ok" }, publicPages: { type: "integer" } } } } } },
          "503": { description: "Search index unavailable", content: { "application/json": { schema: { type: "object", required: ["status"], properties: { status: { const: "unavailable" } } } } } },
        },
        security: [],
      },
    },
  },
};

export const apiCatalogDocument = {
  linkset: [{
    anchor: search,
    "service-desc": [{ href: openapi, type: "application/vnd.oai.openapi+json" }],
    "service-doc": [{ href: docs, type: "text/html" }],
    status: [{ href: status, type: "application/json" }],
  }],
};

export const skillMarkdown = [
  "---",
  "name: " + skillName,
  "description: " + skillDescription,
  "---",
  "",
  "# Public clinic information",
  "",
  "This skill helps locate public information. It cannot access patient records, verify appointment availability, reserve a time, submit a booking, or advise on individual treatment suitability.",
  "",
  "- Find a location using the [locations directory](" + origin + "/locations).",
  "- Find treatment explanations in the [services directory](" + origin + "/services), or the [clinic FAQs](" + origin + "/faq).",
  "- Search public information with a GET request to " + search + "?q={query}. Use a URL-encoded keyword query of up to 160 characters; do not include names, patient details, or private medical information. Results contain excerpts and source URLs.",
  "- Read the relevant source pages and link them when presenting factual information. Explain that clinic treatment and appointment availability require direct confirmation.",
  "- Use the [contact page](" + origin + "/contact) or [consultation request page](" + origin + "/book) for human contact options; the public search service does not send requests or book appointments.",
  "",
].join("\n");

export const agentSkillsIndex = {
  $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
  skills: [{
    name: skillName,
    type: "skill-md",
    description: skillDescription,
    url: skillUrl,
    digest: "sha256:" + createHash("sha256").update(skillMarkdown, "utf8").digest("hex"),
  }],
};

export const aiCatalogDocument = {
  specVersion: "1.0",
  host: { displayName: "Ella’s Aesthetics", documentationUrl: docs },
  entries: [
    {
      identifier: "urn:air:www.ellasaesthetics.pk:clinic-search:openapi",
      type: "application/vnd.oai.openapi+json",
      url: openapi,
      displayName: "Public clinic information search",
      description: "Search public clinic locations, service descriptions and educational frequently asked questions.",
      representativeQueries: [
        "Where is Ella’s Multan clinic?",
        "Which HydraFacial consultations are listed?",
        "How can I prepare for a laser hair removal consultation?",
      ],
    },
    {
      identifier: "urn:air:www.ellasaesthetics.pk:clinic-search:mcp",
      type: "application/mcp-server-card+json",
      url: origin + "/mcp/server-card",
      displayName: "Ella’s public clinic search MCP server",
      description: "Read-only tools that retrieve source-linked public clinic information; no appointment or patient access.",
      representativeQueries: [
        "Find the Multan clinic address and contact details.",
        "Search published HydraFacial treatment information.",
        "Find consultation preparation guidance on the clinic website.",
      ],
    },
    {
      identifier: "urn:air:www.ellasaesthetics.pk:clinic-information:skill",
      type: "application/agent-skills+md",
      url: skillUrl,
      displayName: "Ella’s public clinic information",
      description: skillDescription,
      representativeQueries: [
        "Find the official clinic contact details.",
        "Read the clinic’s treatment information and sources.",
        "How can I request a consultation?",
      ],
    },
  ],
};

export const poppyManifest = {
  protocol_version: "1.0",
  organization: {
    name: "Ella’s Aesthetics",
    domain: new URL(origin).hostname,
    logo_uri: origin + "/media/ellas-logo-square.png",
  },
  web: {},
  apis: [{ type: "openapi", url: openapi, description: "Read-only retrieval of published clinic information. No sign-in, patient records or appointment actions." }],
};

export const publicSearchDocsHtml = [
  "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"robots\" content=\"noindex\"><title>Ella’s Aesthetics public search API</title></head>",
  "<body style=\"font:1rem/1.65 system-ui,sans-serif;max-width:48rem;margin:2rem auto;padding:1rem\"><main><h1>Public clinic information search API</h1>",
  "<p>Search the published titles, descriptions, branch details and frequently asked questions on the Ella’s Aesthetics website. This is a read-only retrieval API, not an AI diagnosis, a booking system or a private data service.</p>",
  "<h2>Request</h2><p>Send a GET request to <code>/.well-known/search?q={query}</code>. URL-encode one non-empty query of at most 160 characters. Do not include patient names, personal identifiers, or medical details in queries.</p>",
  "<p>Example: <a href=\"/.well-known/search?q=hydrafacial%20multan\">Search HydraFacial in Multan</a>.</p>",
  "<h2>Response</h2><p>Returns up to ten matching public records in <code>text/markdown; charset=utf-8</code>, starting with a Search results heading and linking to source pages. An invalid query returns HTTP 400; an unmatched query returns HTTP 200 with a no-match notice.</p>",
  "<p>The service does not generate medical recommendations, submit appointment requests or verify available appointment slots. Confirm details and suitability with the clinic.</p>",
  "<ul><li><a href=\"/.well-known/search/openapi.json\">OpenAPI 3.1 description</a></li><li><a href=\"/.well-known/search/status\">Search status</a></li><li><a href=\"/.well-known/api-catalog\">API catalog</a></li><li><a href=\"/site-map\">Website directory</a></li><li><a href=\"/privacy-policy\">Privacy policy</a></li></ul></main></body></html>",
].join("");

export function publicDiscoveryJson(data: unknown, contentType = "application/json") {
  return new Response(JSON.stringify(data, null, 2) + "\n", {
    headers: { ...publicDiscoveryHeaders, "Content-Type": contentType },
  });
}
