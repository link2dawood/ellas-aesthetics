/** Move through a collection continuously in either direction. */
export function nextPhotoIndex(index: number, direction: -1 | 1, count: number): number {
  return count > 0 ? (index + direction + count) % count : 0;
}
