// The theme file format. A theme is plain JSON: a background, a palette of
// one-character color keys, pixel-art sprites drawn with those keys, and
// the actors and scenery that use the sprites. See
// skills/make-animated-theme/SKILL.md for the authoring guide.

import { parseColor } from './util'

/** A color written as `#rgb` or `#rrggbb`. */
export type Color = string

/** One animation: a list of frames, each a list of equal-length pixel rows. */
export type Sprite = {
  frames: string[][]
  /** Scene frames each sprite frame stays on screen (default 4, about 15 fps). */
  ticks?: number
}

export type Actor = {
  /** Sprite drawn while the actor moves. Sprites face right; left-moving actors are mirrored. */
  sprite: string
  /** Sprite drawn while the actor rests (a sitting cat). Needs `rest`. */
  restSprite?: string
  /** `walk` keeps feet on the ground line, `fly` roams the sky above it, `swim` uses the whole height. */
  motion: 'walk' | 'fly' | 'swim'
  /** One actor per this many terminal columns, at least one (default 50). */
  spacing?: number
  /** Pixels per frame, picked at random in [min, max] for each actor (default [0.25, 0.5]). */
  speed?: [number, number]
  /** Vertical bobbing amplitude in pixels (default 0 for walk, 1 for fly and swim). */
  bob?: number
  /** Chance per frame to stop and rest, and how many frames a rest lasts. */
  rest?: { chance: number; frames: [number, number] }
  /** Chance per frame to turn around (default 0.001). */
  turnChance?: number
  /** Palette overrides, one picked at random per actor (fur colors, plumage). */
  variants?: Record<string, Color>[]
  /** Draws a soft shadow on the ground under walking actors (default true). */
  shadow?: boolean
}

export type Scenery = {
  sprite: string
  /** `sky` floats in the upper area, `ground` stands on the ground line, `top` hangs from the top edge, `bottom` sits on the bottom edge. */
  place: 'sky' | 'ground' | 'top' | 'bottom'
  /** One copy per this many columns (default 40). Use a large value for a single moon. */
  spacing?: number
  /** Horizontal drift in pixels per frame; wraps around (default 0). */
  drift?: number
  /** Draw above actors instead of behind them (default false). */
  front?: boolean
}

export type ThemeSpec = {
  /** Lower-case id used by `/pond <name>` and the CLI. */
  name: string
  description?: string
  sky: { top: Color; bottom: Color }
  ground?: { height: number; top: Color; bottom: Color; speckle?: Color; speckleDensity?: number }
  stars?: { color: Color; density?: number }
  /** One-character keys to colors. `.` and space are always transparent. */
  palette: Record<string, Color>
  sprites: Record<string, Sprite>
  actors: Actor[]
  scenery?: Scenery[]
}

/**
 * Checks a parsed theme and returns a list of human-readable problems
 * (empty when the theme is valid). Never throws.
 */
export function validateSpec(raw: unknown): string[] {
  const errors: string[] = []
  const err = (msg: string) => errors.push(msg)
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return ['theme must be a JSON object']
  const t = raw as Record<string, unknown>

  const color = (where: string, v: unknown) => {
    if (typeof v !== 'string' || parseColor(v) === undefined) err(`${where}: expected a color like "#a1b2c3", got ${JSON.stringify(v)}`)
  }
  const obj = (where: string, v: unknown): Record<string, unknown> | undefined => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
      err(`${where}: expected an object`)
      return undefined
    }
    return v as Record<string, unknown>
  }
  const range = (where: string, v: unknown) => {
    if (!Array.isArray(v) || v.length !== 2 || typeof v[0] !== 'number' || typeof v[1] !== 'number' || v[0] > v[1]) {
      err(`${where}: expected [min, max] numbers with min <= max`)
    }
  }

  if (typeof t.name !== 'string' || !/^[a-z0-9][a-z0-9-]{0,31}$/.test(t.name)) {
    err('name: expected lower-case letters, digits and dashes (max 32), e.g. "fireflies"')
  }
  const sky = obj('sky', t.sky)
  if (sky) {
    color('sky.top', sky.top)
    color('sky.bottom', sky.bottom)
  }
  if (t.ground !== undefined) {
    const g = obj('ground', t.ground)
    if (g) {
      if (typeof g.height !== 'number' || g.height < 1 || g.height > 12) err('ground.height: expected a number of pixels from 1 to 12')
      color('ground.top', g.top)
      color('ground.bottom', g.bottom)
      if (g.speckle !== undefined) color('ground.speckle', g.speckle)
    }
  }
  if (t.stars !== undefined) {
    const s = obj('stars', t.stars)
    if (s) color('stars.color', s.color)
  }

  const keys = new Set<string>(['.', ' '])
  const palette = obj('palette', t.palette)
  if (palette) {
    for (const [k, v] of Object.entries(palette)) {
      if ([...k].length !== 1) err(`palette.${k}: keys must be a single character`)
      else if (k === '.' || k === ' ') err(`palette: "${k}" is reserved for transparent pixels`)
      color(`palette.${k}`, v)
      keys.add(k)
    }
  }

  const spriteNames = new Set<string>()
  const sprites = obj('sprites', t.sprites)
  if (sprites) {
    for (const [name, sv] of Object.entries(sprites)) {
      spriteNames.add(name)
      const s = obj(`sprites.${name}`, sv)
      if (!s) continue
      if (!Array.isArray(s.frames) || s.frames.length === 0) {
        err(`sprites.${name}.frames: expected at least one frame`)
        continue
      }
      let width = -1
      let height = -1
      s.frames.forEach((frame: unknown, fi: number) => {
        const where = `sprites.${name}.frames[${fi}]`
        if (!Array.isArray(frame) || frame.length === 0 || frame.some(r => typeof r !== 'string')) {
          err(`${where}: expected a list of pixel-row strings`)
          return
        }
        if (height === -1) height = frame.length
        else if (frame.length !== height) err(`${where}: has ${frame.length} rows, frame 0 has ${height}`)
        frame.forEach((row: string, ri: number) => {
          const chars = [...row]
          if (width === -1) width = chars.length
          else if (chars.length !== width) err(`${where} row ${ri}: is ${chars.length} wide, expected ${width}`)
          for (const ch of chars) {
            if (!keys.has(ch)) {
              err(`${where} row ${ri}: "${ch}" is not in the palette`)
              break
            }
          }
        })
      })
      if (height > 40 || width > 80) err(`sprites.${name}: at most 80 wide and 40 tall`)
      if (s.ticks !== undefined && (typeof s.ticks !== 'number' || s.ticks < 1)) err(`sprites.${name}.ticks: expected a number >= 1`)
    }
  }

  if (!Array.isArray(t.actors)) err('actors: expected a list (it may be empty)')
  else {
    t.actors.forEach((av: unknown, i: number) => {
      const a = obj(`actors[${i}]`, av)
      if (!a) return
      if (typeof a.sprite !== 'string' || !spriteNames.has(a.sprite)) err(`actors[${i}].sprite: no sprite named ${JSON.stringify(a.sprite)}`)
      if (a.restSprite !== undefined && (typeof a.restSprite !== 'string' || !spriteNames.has(a.restSprite))) {
        err(`actors[${i}].restSprite: no sprite named ${JSON.stringify(a.restSprite)}`)
      }
      if (a.motion !== 'walk' && a.motion !== 'fly' && a.motion !== 'swim') err(`actors[${i}].motion: expected "walk", "fly" or "swim"`)
      if (a.speed !== undefined) range(`actors[${i}].speed`, a.speed)
      if (a.spacing !== undefined && (typeof a.spacing !== 'number' || a.spacing < 8)) err(`actors[${i}].spacing: expected a number >= 8`)
      if (a.rest !== undefined) {
        const r = obj(`actors[${i}].rest`, a.rest)
        if (r) {
          if (typeof r.chance !== 'number' || r.chance < 0 || r.chance > 1) err(`actors[${i}].rest.chance: expected 0..1`)
          range(`actors[${i}].rest.frames`, r.frames)
        }
      }
      if (a.variants !== undefined) {
        if (!Array.isArray(a.variants)) err(`actors[${i}].variants: expected a list of palette overrides`)
        else
          a.variants.forEach((v: unknown, vi: number) => {
            const vo = obj(`actors[${i}].variants[${vi}]`, v)
            if (vo) for (const [k, c] of Object.entries(vo)) color(`actors[${i}].variants[${vi}].${k}`, c)
          })
      }
    })
  }

  if (t.scenery !== undefined) {
    if (!Array.isArray(t.scenery)) err('scenery: expected a list')
    else
      t.scenery.forEach((sv: unknown, i: number) => {
        const s = obj(`scenery[${i}]`, sv)
        if (!s) return
        if (typeof s.sprite !== 'string' || !spriteNames.has(s.sprite)) err(`scenery[${i}].sprite: no sprite named ${JSON.stringify(s.sprite)}`)
        if (!['sky', 'ground', 'top', 'bottom'].includes(s.place as string)) err(`scenery[${i}].place: expected "sky", "ground", "top" or "bottom"`)
      })
  }

  return errors
}
