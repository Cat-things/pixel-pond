// Small numeric helpers shared by every scene: a seeded random source,
// value noise, and 0xRRGGBB color math.

let rngState = 0x9e3779b9

/** Uniform random number in [0, 1). Deterministic after `seed()`. */
export function rand(): number {
  rngState = (rngState + 0x6d2b79f5) | 0
  let t = rngState
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Resets the random source, so a run can be reproduced (tests, previews). */
export function seed(value: number): void {
  rngState = value | 0
}

/** Random number in [min, max). */
export function between(min: number, max: number): number {
  return min + rand() * (max - min)
}

/** Random element of a non-empty list. */
export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)]!
}

/** Stable pseudo-random value in [0, 1) for an integer grid point. */
export function hash(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Smooth 2D value noise in [0, 1). */
export function noise(x: number, y: number, s: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy, s)
  const b = hash(ix + 1, iy, s)
  const c = hash(ix, iy + 1, s)
  const d = hash(ix + 1, iy + 1, s)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

/** Linear blend of two 0xRRGGBB colors; t = 0 gives a, t = 1 gives b. */
export function mix(a: number, b: number, t: number): number {
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t
  const bl = (a & 255) + ((b & 255) - (a & 255)) * t
  return ((r & 255) << 16) | ((g & 255) << 8) | (bl & 255)
}

/** Scales a color's brightness by k (k < 1 darkens, k > 1 brightens). */
export function shade(c: number, k: number): number {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * k))
  const g = Math.min(255, Math.round(((c >> 8) & 255) * k))
  const b = Math.min(255, Math.round((c & 255) * k))
  return (r << 16) | (g << 8) | b
}

/** Parses `#rgb` or `#rrggbb` into 0xRRGGBB, or returns undefined. */
export function parseColor(text: string): number | undefined {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())
  if (!m) return undefined
  let hex = m[1]!
  if (hex.length === 3) hex = hex[0]! + hex[0]! + hex[1]! + hex[1]! + hex[2]! + hex[2]!
  return parseInt(hex, 16)
}
