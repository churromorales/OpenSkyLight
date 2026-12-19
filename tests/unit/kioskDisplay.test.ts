import { describe, expect, it } from 'vitest'
import { kioskZoomFactor } from '../../src/shared/kioskDisplay'

describe('kiosk display scaling', () => {
  it('keeps the design size and smaller displays at normal scale', () => {
    expect(kioskZoomFactor(1280, 800)).toBe(1)
    expect(kioskZoomFactor(1200, 800)).toBe(1)
  })
  it('scales high-resolution screens while leaving room for the full layout', () => {
    for (const [width, height] of [[1920, 1080], [2560, 1440], [3840, 2160]]) {
      const zoom = kioskZoomFactor(width, height)
      expect(zoom).toBeGreaterThan(1)
      expect(width / zoom).toBeGreaterThanOrEqual(1280)
      expect(height / zoom).toBeGreaterThanOrEqual(800)
    }
  })
  it('ignores invalid display sizes', () => {
    expect(kioskZoomFactor(0, 0)).toBe(1)
    expect(kioskZoomFactor(NaN, 800)).toBe(1)
  })
})
