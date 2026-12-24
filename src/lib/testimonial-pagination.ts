// Full three-card windows even when the last group has fewer than three remaining.
export function testimonialStarts(total: number, perView: number): number[] {
  if (total <= 0 || perView <= 0) return [0];
  return Array.from(new Set(Array.from({ length: Math.ceil(total / perView) }, (_, i) => Math.min(i * perView, Math.max(0, total - perView)))));
}

export function testimonialWindow(total: number, perView: number, group: number) {
  const starts = testimonialStarts(total, perView);
  const normalized = ((group % starts.length) + starts.length) % starts.length;
  const start = starts[normalized] ?? 0;
  return { group: normalized, start, end: Math.min(start + perView, total), groups: starts.length };
}
