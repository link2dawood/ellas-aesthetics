/* Read-only WebMCP tool for public website information. No booking or patient data. */
(() => {
  const provider = window.toolManager || document.modelContext || navigator.modelContext;
  if (!provider || typeof provider.registerTool !== "function") return;
  const name = "search_ellas_website";
  const title = "Search Ella’s Aesthetics";
  const description = "Find public clinic information, treatments, FAQs, locations and appointment guidance. Search general topics only, without patient names, contact details or medical records. Results include source links; this tool cannot submit or confirm bookings.";
  const inputSchema = { type: "object", properties: { query: { type: "string", minLength: 1, maxLength: 160, description: "Public clinic or treatment search terms" } }, required: ["query"], additionalProperties: false };
  const outputSchema = { type: "object", properties: { markdown: { type: "string" }, error: { type: "string" } }, required: ["markdown"], additionalProperties: false };
  const annotations = { readOnlyHint: true, consequentialHint: false, untrustedContentHint: false };
  const execute = async (input, options) => {
    const query = typeof input?.query === "string" ? input.query.trim() : "";
    if (!query || query.length > 160) return { markdown: "", error: "Enter general search terms between 1 and 160 characters." };
    try {
      const response = await fetch("/.well-known/search?q=" + encodeURIComponent(query), { headers: { Accept: "text/markdown" }, credentials: "omit", cache: "no-store", signal: options?.signal });
      if (!response.ok || !response.headers.get("content-type")?.includes("text/markdown")) return { markdown: "", error: "Search is temporarily unavailable. Try the public FAQ or site map." };
      return { markdown: (await response.text()).slice(0, 16000) };
    } catch { return { markdown: "", error: "Search could not be completed." }; }
  };
  try {
    const tool = window.toolManager === provider
      ? { name, naturalLanguageProperties: { title, description, inputSchema, outputSchema, annotations }, execute }
      : { name, title, description, inputSchema, outputSchema, annotations, execute };
    const registration = Promise.resolve(provider.registerTool(tool));
    provider.waitForToolsUntil?.(registration);
    registration.catch(() => {});
  } catch { /* Older browsers continue with the ordinary HTML site. */ }
})();
