import { pageSearchCopy } from "./search-copy";

/** Only the exact public, canonical HTML URLs advertised in the sitemap. */
export function isPublicMarkdownPath(path: string): boolean {
  return Object.prototype.hasOwnProperty.call(pageSearchCopy, path);
}

interface MediaRange { type: string; q: number }
function acceptRanges(header: string): MediaRange[] {
  return header.split(",").map((part) => {
    const [type = "", ...params] = part.trim().toLowerCase().split(";");
    const quality = params.find((parameter) => /^\s*q\s*=/.test(parameter));
    const q = quality === undefined ? 1 : Number(quality.slice(quality.indexOf("=") + 1).trim());
    return { type: type.trim(), q: Number.isFinite(q) && q >= 0 && q <= 1 ? q : 0 };
  });
}

/** Agents must request Markdown explicitly; wildcards/browser defaults preserve HTML. */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const ranges = acceptRanges(accept);
  const explicitMarkdown = ranges.filter((range) => range.type === "text/markdown");
  const markdown = explicitMarkdown.length ? Math.max(...explicitMarkdown.map((range) => range.q)) : 0;
  if (markdown === 0) return false;
  for (const type of ["text/html", "text/*", "*/*"]) {
    const match = ranges.filter((range) => range.type === type);
    if (match.length) return markdown >= Math.max(...match.map((range) => range.q));
  }
  return true;
}

// Preserve framework representation keys as well as the new negotiated media type.
// Supplying the full string keeps it safe if downstream Next replaces rather than merges Vary.
export const publicPageVary = "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Next-Url, Accept";
