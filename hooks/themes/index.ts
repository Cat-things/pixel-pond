// The theme registry: built-in themes plus any user themes loaded from JSON.

import type { Scene } from '../engine/canvas'
import type { ThemeSpec } from '../engine/spec'
import { validateSpec } from '../engine/spec'
import { SpriteScene } from '../engine/sprite-scene'
import { CATS, DOGS, PARROTS, PETS } from './animals'
import { Pond } from './pond'

export type SceneOptions = { avoidOverlap?: boolean }

export type ThemeInfo = { name: string; description: string; source: 'built-in' | string }

const SPRITE_THEMES: ThemeSpec[] = [CATS, DOGS, PARROTS, PETS]

export const BUILT_IN: ThemeInfo[] = [
  { name: 'pond', description: 'Koi swimming under lily pads and lotus flowers', source: 'built-in' },
  ...SPRITE_THEMES.map(t => ({ name: t.name, description: t.description ?? '', source: 'built-in' as const })),
]

export const DEFAULT_THEME = 'pond'

/** Holds the user themes loaded so far, keyed by name, and the files that failed to load. */
export class ThemeRegistry {
  private readonly user = new Map<string, { spec: ThemeSpec; source: string }>()
  errors: { source: string; problems: string[] }[] = []

  /** Parses and validates one theme file's text. Returns its name, or undefined when it was rejected. */
  add(text: string, source: string): string | undefined {
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch (e) {
      this.errors.push({ source, problems: [`not valid JSON: ${(e as Error).message}`] })
      return undefined
    }
    const problems = validateSpec(raw)
    if (problems.length > 0) {
      this.errors.push({ source, problems })
      return undefined
    }
    const spec = raw as ThemeSpec
    if (spec.name === 'pond' || SPRITE_THEMES.some(t => t.name === spec.name)) {
      this.errors.push({ source, problems: [`name "${spec.name}" is taken by a built-in theme`] })
      return undefined
    }
    this.user.set(spec.name, { spec, source })
    return spec.name
  }

  clear(): void {
    this.user.clear()
    this.errors = []
  }

  list(): ThemeInfo[] {
    return [
      ...BUILT_IN,
      ...[...this.user.values()].map(u => ({ name: u.spec.name, description: u.spec.description ?? '', source: u.source })),
    ]
  }

  has(name: string): boolean {
    return name === 'pond' || SPRITE_THEMES.some(t => t.name === name) || this.user.has(name)
  }

  /** Builds a fresh scene for a theme name, falling back to the default for an unknown one. */
  create(name: string, options: SceneOptions = {}): Scene {
    if (name === 'pond') return new Pond(options.avoidOverlap !== false)
    const spec = SPRITE_THEMES.find(t => t.name === name) ?? this.user.get(name)?.spec
    if (!spec) return new Pond(options.avoidOverlap !== false)
    return new SpriteScene(spec)
  }
}
