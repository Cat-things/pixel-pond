import type { EngineInterface, Register } from 'claude-code'

import { Canvas, toRaster, type Scene } from './engine/canvas'
import { DEFAULT_THEME, ThemeRegistry } from './themes'

const KEY = 'pond'
const ROWS = 9
const FRAME_MS = 66
const STORE_KEY = 'theme'

type Stored = { theme: string; configTheme: string }

// User themes live in ~/.pixel-pond/themes and <project>/.pixel-pond/themes, one JSON file each.
async function loadUserThemes($: EngineInterface, registry: ThemeRegistry): Promise<void> {
  registry.clear()
  const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
  const dirs = [home ? `${home}/.pixel-pond/themes` : undefined, '.pixel-pond/themes'].filter(
    (d): d is string => d !== undefined,
  )
  for (const dir of dirs) {
    if (!(await $.fs.exists(dir))) continue
    for (const entry of await $.fs.list(dir)) {
      if (entry.kind !== 'file' || !entry.name.endsWith('.json')) continue
      const path = `${dir}/${entry.name}`
      try {
        registry.add(await $.fs.read(path), path)
      } catch (e) {
        registry.errors.push({ source: path, problems: [(e as Error).message] })
      }
    }
  }
}

export const register: Register = (on, options) => {
  const avoidOverlap = options.avoidOverlap !== false
  const configTheme = typeof options.theme === 'string' && options.theme !== '' ? options.theme : DEFAULT_THEME
  const registry = new ThemeRegistry()
  const canvas = new Canvas()
  let themeName = configTheme
  let scene: Scene = registry.create(themeName, { avoidOverlap })
  let site: string | undefined
  let columns = 0
  let rows = 0
  let isVisible = true
  let isPainting = false

  const frame = (): string => {
    canvas.resize(columns, rows * 2)
    scene.resize(columns, rows * 2)
    scene.step()
    scene.draw(canvas)
    return toRaster(canvas)
  }

  const useTheme = (name: string) => {
    themeName = name
    scene = registry.create(name, { avoidOverlap })
  }

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pond',
      description: 'Animated pond band: toggle it, or /pond <theme>, /pond list, /pond reload',
    })

    await loadUserThemes($, registry)
    const stored = (await $.store.get(STORE_KEY)) as Stored | undefined
    // A theme picked with /pond wins until the /config option is changed again.
    if (stored && stored.configTheme === configTheme && registry.has(stored.theme)) {
      useTheme(stored.theme)
    } else if (registry.has(configTheme)) {
      useTheme(configTheme)
    }

    $.clock.every(FRAME_MS, async () => {
      if (!isVisible || site === undefined || columns === 0 || isPainting) {
        return
      }
      isPainting = true
      try {
        const result = await $.ui.blit({ requestId: site, key: KEY, cells: frame(), columns, rows })
        if ('deny' in result) {
          site = undefined
          $.ui.invalidate('ui.render')
        }
      } finally {
        isPainting = false
      }
    })

    return next(e)
  })

  on('command.run', { command: 'pond' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()

    if (arg === '' || arg === 'on' || arg === 'off') {
      isVisible = arg === '' ? !isVisible : arg === 'on'
      $.ui.invalidate('ui.render')
      return { text: isVisible ? `Pond shown (${themeName}).` : 'Pond hidden.' }
    }
    if (arg === 'list' || arg === 'reload') {
      if (arg === 'reload') await loadUserThemes($, registry)
      const lines = registry.list().map(t => {
        const mark = t.name === themeName ? '*' : ' '
        const from = t.source === 'built-in' ? '' : ` (${t.source})`
        return `${mark} ${t.name.padEnd(10)} ${t.description}${from}`
      })
      for (const { source, problems } of registry.errors) {
        lines.push('', `Skipped ${source}:`, ...problems.slice(0, 8).map(p => `  - ${p}`))
      }
      lines.push('', 'Switch with /pond <name>. Make your own with the make-animated-theme skill.')
      return { text: lines.join('\n') }
    }
    if (!registry.has(arg)) {
      return { text: `No theme named "${arg}". Run /pond list to see them.` }
    }
    useTheme(arg)
    isVisible = true
    await $.store.set(STORE_KEY, { theme: arg, configTheme } satisfies Stored)
    $.ui.invalidate('ui.render')
    return { text: `Switched to ${arg}.` }
  })

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.hasSurvey || !isVisible) {
      site = undefined
      return next(e)
    }
    if (e.props.isCollapsed) {
      site = undefined
    } else {
      site = e.requestId
    }
    columns = Math.max(20, Math.min(512, e.props.bodyColumns))
    rows = Math.max(3, Math.min(ROWS, e.props.maxRows))

    const { Box, Raster } = $.ui.resolve(e)

    return (
      <Box>
        <Raster key={KEY} columns={columns} rows={rows} cells={frame()} />
      </Box>
    )
  })
}
