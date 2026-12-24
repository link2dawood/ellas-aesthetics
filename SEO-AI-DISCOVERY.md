# Search and AI discovery

Public `/llms.txt` is generated from the canonical routes, clinic and treatment data, FAQs and article directory. It is an informational Markdown directory for tools which choose to use it, not a ranking directive. Keep it factual and do not add private records, hidden instructions, prices, unverified clinician credentials, guaranteed outcomes or fabricated review data. The guide includes every canonical page in the XML sitemap and links to original branch reviews.

- The XML sitemap derives from canonical page, branch, treatment, local-guide and blog definitions. `/site-map` is the human-readable directory; it links to both the XML and text guides. All canonical URLs are linked directly from the homepage.
- Public routes remain allowed by `robots.txt`; `/api/` remains excluded. This does not change any model-training choice or firewall settings. Search-bot accessibility is not a guarantee of indexing or citation.
- Organization, Website, LocalBusiness, BreadcrumbList, Article, Service and treatment ItemList markup are supported by the visible site content. Only confirmed hours are marked up. No self-serving review stars, invented medical credentials, fabricated dates, or FAQ rich-result eligibility claims are used.
- Educational questions use visible, server-rendered answers, relevant clinical references, local contacts and clear appointment actions. Verify changes with the relevant team before altering treatment or clinician facts.

Primary references: [Google generative AI search optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [Google local business structured data](https://developers.google.com/search/docs/appearance/structured-data/local-business), [llms.txt proposal](https://llmstxt.org/), [OpenAI crawler controls](https://developers.openai.com/api/docs/bots). Google Search does not use llms.txt for ranking. Continue to prioritize useful, accurate content and standard SEO.

Before publishing, run `npm run build`, `npm run typecheck`, and `npm test`; verify the public canonical URLs, `/llms.txt`, `/robots.txt`, and both sitemaps. Search Console submission is a separate owner-directed step. Indexing and actual AI-answer visibility must be measured with real evidence rather than assumed from deployment.

## Public agent interoperability

The public site provides an HTTP Link catalog, a negotiated Markdown representation of canonical public HTML (no cookies or forwarded input), and a bounded, read-only search endpoint with an actual OpenAPI description, status and documentation. `/.well-known/ai-catalog.json` describes the search API and public MCP server. Agent Skills offers a simple text-only guide with a digest. The signed-out Poppy manifest advertises web and read-only API access. The browser WebMCP registration exposes only search, not any form submission. The stateless `/mcp` transport implements MCP 2025-11-25 with public content search only.

The public robots.txt uses Content Signals to allow search and AI input while expressing no-training preference; it retains `/api/` exclusions and explicit search/training bot groups. This is a preference, not technical enforcement by all crawlers. No OAuth issuer, login or Auth.md registration is fabricated: this site does not offer agent sign-in. No appointment queue, customer data or booking submission is exposed through discovery tools. No new paid service is required.

Discovery route tests validate search results, correct MIME types, linked resource identifiers, skill digest, bounded requests, read-only tools and refusal of unsupported or private operations. Markdown and normal browser responses must remain separate and preserve canonical links. Verify actual capabilities on the public domain before announcing agent-readiness scores.
