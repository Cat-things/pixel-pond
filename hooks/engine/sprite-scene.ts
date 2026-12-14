// Runs a ThemeSpec: paints the background, then scenery and actors from
// their pixel-art sprites, animating, moving, resting and turning them.

import type { Canvas, Scene } from './canvas'
import type { Actor, Scenery, ThemeSpec } from './spec'
import { between, hash, mix, parseColor, pick, rand, shade } from './util'

const TRANSPARENT = -1

/** A sprite frame as colors, plus its mirror for left-facing actors. */
type Bitmap = { w: number; h: number; right: Int32Array; left: Int32Array }

type Compiled = { frames: Bitmap[]; ticks: number; w: number; h: number }

type ActorState = {
  def: Actor
  move: Compiled
  rest?: Compiled
  x: number
  y: number
  baseY: number
  targetY: number
  dir: 1 | -1
  speed: number
  tick: number
  restLeft: number
  phase: number
}

type SceneryState = { def: Scenery; sprite: Compiled; x: number; y: number }

export class SpriteScene implements Scene {
  private readonly spec: ThemeSpec
  private readonly cache = new Map<string, Compiled>()
  private readonly skyTop: number
  private readonly skyBottom: number
  private width = 0
  private height = 0
  private frame = 0
  private actors: ActorState[] = []
  private scenery: SceneryState[] = []

  constructor(spec: ThemeSpec) {
    this.spec = spec
    this.skyTop = parseColor(spec.sky.top) ?? 0
    this.skyBottom = parseColor(spec.sky.bottom) ?? 0
  }

  /** The first pixel row of the ground, or the canvas height when there is none. */
  private get groundTop(): number {
    return this.spec.ground ? Math.max(1, this.height - this.spec.ground.height) : this.height
  }

  private compile(name: string, overrides?: Record<string, string>): Compiled {
    const key = overrides ? `${name}|${JSON.stringify(overrides)}` : name
    const hit = this.cache.get(key)
    if (hit) return hit
    const palette = new Map<string, number>()
    for (const [k, v] of Object.entries({ ...this.spec.palette, ...overrides })) {
      const c = parseColor(v)
      if (c !== undefined) palette.set(k, c)
    }
    const sprite = this.spec.sprites[name]!
    const frames = sprite.frames.map(rows => {
      const h = rows.length
      const w = Math.max(...rows.map(r => [...r].length))
      const right = new Int32Array(w * h).fill(TRANSPARENT)
      const left = new Int32Array(w * h).fill(TRANSPARENT)
      rows.forEach((row, y) => {
        ;[...row].forEach((ch, x) => {
          const c = palette.get(ch)
          if (c === undefined) return
          right[y * w + x] = c
          left[y * w + (w - 1 - x)] = c
        })
      })
      return { w, h, right, left }
    })
    const compiled = {
      frames,
      ticks: Math.max(1, sprite.ticks ?? 4),
      w: Math.max(...frames.map(f => f.w)),
      h: Math.max(...frames.map(f => f.h)),
    }
    this.cache.set(key, compiled)
    return compiled
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return
    this.width = width
    this.height = height

    this.actors = []
    for (const def of this.spec.actors) {
      const count = Math.max(1, Math.round(width / (def.spacing ?? 50)))
      for (let i = 0; i < count; i++) {
        const variant = def.variants && def.variants.length > 0 ? pick(def.variants) : undefined
        const a = this.spawn(def, variant)
        a.x = (width / count) * (i + rand() * 0.8) - a.move.w / 2
        this.actors.push(a)
      }
    }

    this.scenery = []
    for (const def of this.spec.scenery ?? []) {
      const sprite = this.compile(def.sprite)
      const spacing = Math.max(sprite.w + 2, def.spacing ?? 40)
      const count = Math.max(1, Math.round(width / spacing))
      for (let i = 0; i < count; i++) {
        const x = (width / count) * (i + 0.15 + rand() * 0.7) - sprite.w / 2
        this.scenery.push({ def, sprite, x, y: this.sceneryY(def, sprite) })
      }
    }
  }

  private sceneryY(def: Scenery, sprite: Compiled): number {
    switch (def.place) {
      case 'top':
        return 0
      case 'bottom':
        return this.height - sprite.h
      case 'ground':
        return this.groundTop - sprite.h + 1
      case 'sky':
        return Math.floor(between(0, Math.max(1, this.groundTop * 0.45 - sprite.h / 2)))
    }
  }

  private laneRange(def: Actor, h: number): [number, number] {
    if (def.motion === 'swim') return [0, Math.max(0, this.height - h)]
    // Flyers stay above the ground and keep a pixel clear of it.
    return [0, Math.max(0, this.groundTop - h - 1)]
  }

  private spawn(def: Actor, variant?: Record<string, string>): ActorState {
    const move = this.compile(def.sprite, variant)
    const rest = def.restSprite ? this.compile(def.restSprite, variant) : undefined
    const [lo, hi] = def.speed ?? [0.25, 0.5]
    const dir: 1 | -1 = rand() < 0.5 ? 1 : -1
    let y: number
    if (def.motion === 'walk') {
      // Feet overlap the ground's first row; a random pixel of depth keeps a crowd from lining up.
      y = this.groundTop - move.h + 1 + (this.spec.ground && this.spec.ground.height > 2 && rand() < 0.4 ? 1 : 0)
    } else {
      const [a, b] = this.laneRange(def, move.h)
      y = between(a, b + 1)
    }
    return {
      def,
      move,
      rest,
      x: dir === 1 ? -move.w - rand() * this.width * 0.3 : this.width + rand() * this.width * 0.3,
      y,
      baseY: y,
      targetY: y,
      dir,
      speed: between(lo, hi),
      tick: Math.floor(rand() * 100),
      restLeft: 0,
      phase: rand() * Math.PI * 2,
    }
  }

  step(): void {
    this.frame++
    for (const a of this.actors) {
      a.tick++
      const def = a.def
      const onScreen = a.x > 0 && a.x + a.move.w < this.width

      if (a.restLeft > 0) {
        a.restLeft--
        continue
      }
      if (a.rest && def.rest && onScreen && rand() < def.rest.chance) {
        a.restLeft = Math.round(between(def.rest.frames[0], def.rest.frames[1]))
        a.tick = 0
        continue
      }
      if (onScreen && rand() < (def.turnChance ?? 0.001)) a.dir = a.dir === 1 ? -1 : 1

      a.x += a.speed * a.dir

      if (def.motion !== 'walk') {
        const [lo, hi] = this.laneRange(def, a.move.h)
        if (Math.abs(a.targetY - a.baseY) < 0.5 && rand() < 0.01) a.targetY = between(lo, hi + 1)
        a.baseY += (a.targetY - a.baseY) * 0.03
        a.y = a.baseY
      }

      const gone = a.dir === 1 ? a.x > this.width + 2 : a.x + a.move.w < -2
      if (gone) {
        const variant = def.variants && def.variants.length > 0 ? pick(def.variants) : undefined
        Object.assign(a, this.spawn(def, variant))
      }
    }
    for (const s of this.scenery) {
      const drift = s.def.drift ?? 0
      if (drift === 0) continue
      s.x += drift
      if (drift > 0 && s.x > this.width) s.x = -s.sprite.w
      if (drift < 0 && s.x + s.sprite.w < 0) s.x = this.width
    }
  }

  draw(canvas: Canvas): void {
    this.paintBackground(canvas)
    for (const s of this.scenery) if (!s.def.front) this.paintScenery(canvas, s)
    // Shadows first so no actor is darkened by another's shadow.
    for (const a of this.actors) if (a.def.motion === 'walk' && a.def.shadow !== false) this.paintShadow(canvas, a)
    const order = [...this.actors].sort((p, q) => p.y + p.move.h - (q.y + q.move.h))
    for (const a of order) this.paintActor(canvas, a)
    for (const s of this.scenery) if (s.def.front) this.paintScenery(canvas, s)
  }

  private paintBackground(canvas: Canvas): void {
    const { width: W, height: H } = this
    const px = canvas.pixels
    const groundTop = this.groundTop
    const g = this.spec.ground
    const gTop = g ? (parseColor(g.top) ?? 0) : 0
    const gBottom = g ? (parseColor(g.bottom) ?? 0) : 0
    const speckle = g?.speckle ? parseColor(g.speckle) : undefined
    const speckleDensity = g?.speckleDensity ?? 0.12
    const star = this.spec.stars ? parseColor(this.spec.stars.color) : undefined
    const starDensity = this.spec.stars?.density ?? 0.015
    for (let y = 0; y < H; y++) {
      const isGround = g !== undefined && y >= groundTop
      const row = isGround
        ? mix(gTop, gBottom, (y - groundTop) / Math.max(1, H - groundTop - 1))
        : mix(this.skyTop, this.skyBottom, y / Math.max(1, groundTop - 1))
      for (let x = 0; x < W; x++) {
        let c = row
        if (isGround && speckle !== undefined && hash(x, y, 7) < speckleDensity) c = speckle
        else if (!isGround && star !== undefined) {
          const h = hash(x, y, 3)
          if (h < starDensity) {
            const twinkle = 0.5 + 0.5 * Math.sin(this.frame * 0.06 + h * 9000)
            c = mix(row, star, 0.35 + 0.65 * twinkle)
          }
        }
        px[y * W + x] = c
      }
    }
  }

  private blit(canvas: Canvas, bmp: Bitmap, x0: number, y0: number, left: boolean): void {
    const src = left ? bmp.left : bmp.right
    const W = this.width
    const H = this.height
    const px = canvas.pixels
    const ox = Math.round(x0)
    const oy = Math.round(y0)
    for (let y = 0; y < bmp.h; y++) {
      const ty = oy + y
      if (ty < 0 || ty >= H) continue
      for (let x = 0; x < bmp.w; x++) {
        const tx = ox + x
        if (tx < 0 || tx >= W) continue
        const c = src[y * bmp.w + x]!
        if (c !== TRANSPARENT) px[ty * W + tx] = c
      }
    }
  }

  private paintScenery(canvas: Canvas, s: SceneryState): void {
    const f = s.sprite.frames[Math.floor(this.frame / s.sprite.ticks) % s.sprite.frames.length]!
    this.blit(canvas, f, s.x, s.y, false)
  }

  private paintShadow(canvas: Canvas, a: ActorState): void {
    const y = Math.min(this.height - 1, Math.round(a.y) + a.move.h)
    if (y < 0) return
    const W = this.width
    const x0 = Math.round(a.x) + 1
    for (let x = x0; x < x0 + a.move.w - 2; x++) {
      if (x < 0 || x >= W) continue
      canvas.pixels[y * W + x] = shade(canvas.pixels[y * W + x]!, 0.7)
    }
  }

  private paintActor(canvas: Canvas, a: ActorState): void {
    const resting = a.restLeft > 0 && a.rest !== undefined
    const anim = resting ? a.rest! : a.move
    const f = anim.frames[Math.floor(a.tick / anim.ticks) % anim.frames.length]!
    const bob = a.def.bob ?? (a.def.motion === 'walk' ? 0 : 1)
    const dy = resting ? 0 : Math.sin(this.frame * 0.12 + a.phase) * bob
    // Rest sprites may differ in size: keep their feet on the same line.
    const y = a.y + a.move.h - anim.h + dy
    const x = a.x + (a.move.w - anim.w) / 2
    this.blit(canvas, f, x, y, a.dir === -1)
  }
}
