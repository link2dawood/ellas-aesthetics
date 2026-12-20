export function seekTime(current: number, delta: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.max(0, Math.min(duration, (Number.isFinite(current) ? current : 0) + delta));
}

export function reelShareUrl(origin: string, id: string): string {
  const url = new URL("/reels", origin);
  url.hash = id;
  return url.href;
}

export function backgroundMotionAllowed(reducedMotion: boolean, saveData?: boolean): boolean {
  return !reducedMotion && !saveData;
}
