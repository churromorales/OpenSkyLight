/** Keep a fullscreen family display near the layout's 1280 × 800 design size. */
export function kioskZoomFactor(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 1
  return Math.max(1, Math.min(width / 1280, height / 800))
}
