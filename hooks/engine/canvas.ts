// A pixel buffer and the two ways it reaches a terminal. Each terminal cell
// is an upper half block whose foreground is the top pixel and background
// the bottom one, so pixels are roughly square and a canvas of `rows`
// terminal rows is `rows * 2` pixels tall.

const HALF_BLOCK = 0x2580

export class Canvas {
  width = 0
  height = 0
  pixels = new Uint32Array(0)

  /** Resizes to `width` x `height` pixels. Returns true when the size changed. */
  resize(width: number, height: number): boolean {
    if (width === this.width && height === this.height) return false
    this.width = width
    this.height = height
    this.pixels = new Uint32Array(width * height)
    return true
  }

  get(x: number, y: number): number {
    return this.pixels[y * this.width + x]!
  }

  set(x: number, y: number, color: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    this.pixels[y * this.width + x] = color
  }
}

/** Something that animates on a canvas. Every theme is one of these. */
export interface Scene {
  /** Called with the canvas size in pixels whenever it may have changed. */
  resize(width: number, height: number): void
  /** Advances the animation by one frame. */
  step(): void
  /** Paints the current frame onto every pixel of the canvas. */
  draw(canvas: Canvas): void
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function base64(bytes: Uint8Array): string {
  let out = ''
  let i = 0
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + B64[(n >> 6) & 63]! + B64[n & 63]!
  }
  const rest = bytes.length - i
  if (rest === 1) {
    const n = bytes[i]! << 16
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + '=='
  } else if (rest === 2) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8)
    out += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + B64[(n >> 6) & 63]! + '='
  }
  return out
}

/** Encodes the canvas as Claude Code `Raster` cells (base64 of glyph, fg, bg words). */
export function toRaster(canvas: Canvas): string {
  const { width: W, height: H, pixels } = canvas
  const rows = Math.floor(H / 2)
  const words = new Uint32Array(W * rows * 3)
  let i = 0
  for (let r = 0; r < rows; r++) {
    for (let x = 0; x < W; x++) {
      words[i++] = HALF_BLOCK
      words[i++] = pixels[r * 2 * W + x]!
      words[i++] = pixels[(r * 2 + 1) * W + x]!
    }
  }
  return base64(new Uint8Array(words.buffer))
}

/**
 * Encodes the canvas as 24-bit ANSI text, one line per terminal row, with
 * color codes emitted only where they change. Lines are joined by `\r\n`
 * and end with an attribute reset.
 */
export function toAnsi(canvas: Canvas): string {
  const { width: W, height: H, pixels } = canvas
  const rows = Math.floor(H / 2)
  const lines: string[] = []
  for (let r = 0; r < rows; r++) {
    let line = ''
    let fg = -1
    let bg = -1
    for (let x = 0; x < W; x++) {
      const top = pixels[r * 2 * W + x]!
      const bottom = pixels[(r * 2 + 1) * W + x]!
      if (top !== fg) {
        line += `\x1b[38;2;${(top >> 16) & 255};${(top >> 8) & 255};${top & 255}m`
        fg = top
      }
      if (bottom !== bg) {
        line += `\x1b[48;2;${(bottom >> 16) & 255};${(bottom >> 8) & 255};${bottom & 255}m`
        bg = bottom
      }
      line += '▀'
    }
    lines.push(line + '\x1b[0m')
  }
  return lines.join('\r\n')
}
