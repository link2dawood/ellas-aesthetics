export function activeReelIndex(feedHeight: number, scrollTop: number, count: number): number | null {
  if (feedHeight <= 0 || count <= 0 || !Number.isFinite(scrollTop)) return null;
  return Math.min(count-1, Math.max(0, Math.round(scrollTop/feedHeight)));
}

export function shouldAutoplayReel(active: boolean, hidden: boolean, reduceMotion: boolean, userPaused: boolean) {
  return active && !hidden && !reduceMotion && !userPaused;
}
