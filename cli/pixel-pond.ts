// Standalone renderer: draws any pixel-pond theme in a plain terminal, so it
// runs beside Codex, Gemini CLI, aider, or any other agent in a split pane.

import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { Canvas, toAnsi } from '../hooks/engine/canvas'
import { validateSpec } from '../hooks/engine/spec'
import { DEFAULT_THEME, ThemeRegistry } from '../hooks/themes'

const VERSION = '0.4.0'
const SELF = fileURLToPath(import.meta.url)

const HELP = `pixel-pond ${VERSION}: animated pixel-art band for any terminal

Usage
  pixel-pond [theme]              animate a theme in this terminal (q quits)
  pixel-pond split [theme]        open the animation in a new pane below (tmux, Windows Terminal, WezTerm)
  pixel-pond list                 list built-in and user themes
  pixel-pond validate <file>      check a theme JSON file and report problems
  pixel-pond frame [theme]        print one frame and exit (for screenshots and READMEs)
  pixel-pond install-skill [codex|claude]
                                copy the make-animated-theme skill to Codex (~/.agents/skills)
                                or Claude Code (~/.claude/skills)

Options
  --rows <n>      height in terminal rows (default: the whole pane)
  --fps <n>       frames per second (default 15)
  --file <path>   load a theme from a JSON file and show it
  --frames <n>    with "frame": advance this many frames first (default 120)

Keys while animating
  q / ctrl+c quit, n next theme, space pause

User themes are read from ~/.pixel-pond/themes/*.json and ./.pixel-pond/themes/*.json.`

type Args = { command: string; positional: string[]; flags: Map<string, string> }

function parseArgs(argv: string[]): Args {
  const flags = new Map<string, string>()
  const positional: string[] = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!
    if (a === '-h' || a === '--help') flags.set('help', '1')
    else if (a === '-v' || a === '--version') flags.set('version', '1')
    else if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=', 2)
      flags.set(k!, v ?? argv[++i] ?? '')
    } else positional.push(a)
  }
  const commands = ['split', 'list', 'validate', 'frame', 'install-skill', 'run']
  const command = positional[0] && commands.includes(positional[0]) ? positional.shift()! : 'run'
  return { command, positional, flags }
}

function loadRegistry(): ThemeRegistry {
  const registry = new ThemeRegistry()
  for (const dir of [join(homedir(), '.pixel-pond', 'themes'), resolve('.pixel-pond', 'themes')]) {
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.json')) continue
      const path = join(dir, name)
      registry.add(readFileSync(path, 'utf8'), path)
    }
  }
  return registry
}

function fail(message: string): never {
  process.stderr.write(`pixel-pond: ${message}\n`)
  process.exit(1)
}

function pickTheme(registry: ThemeRegistry, args: Args): string {
  const file = args.flags.get('file')
  if (file) {
    const name = registry.add(readFileSync(file, 'utf8'), file)
    if (!name) {
      const problems = registry.errors.at(-1)?.problems ?? []
      fail(`${file} is not a valid theme:\n${problems.map(p => `  - ${p}`).join('\n')}`)
    }
    return name
  }
  const name = args.positional[0] ?? DEFAULT_THEME
  if (!registry.has(name)) fail(`no theme named "${name}". Run "pixel-pond list".`)
  return name
}

function list(): void {
  const registry = loadRegistry()
  for (const t of registry.list()) {
    const from = t.source === 'built-in' ? '' : `  (${t.source})`
    process.stdout.write(`${t.name.padEnd(10)} ${t.description}${from}\n`)
  }
  for (const { source, problems } of registry.errors) {
    process.stdout.write(`\nSkipped ${source}:\n${problems.map(p => `  - ${p}`).join('\n')}\n`)
  }
}

function validate(file: string | undefined): void {
  if (!file) fail('usage: pixel-pond validate <theme.json>')
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    fail(`${file}: ${(e as Error).message}`)
  }
  const problems = validateSpec(raw)
  if (problems.length === 0) {
    process.stdout.write(`${file}: valid theme "${(raw as { name: string }).name}"\n`)
    return
  }
  process.stdout.write(`${file}: ${problems.length} problem(s)\n${problems.map(p => `  - ${p}`).join('\n')}\n`)
  process.exit(1)
}

function frame(args: Args): void {
  const registry = loadRegistry()
  const name = pickTheme(registry, args)
  const columns = Number(args.flags.get('columns') ?? process.stdout.columns ?? 80)
  const rows = Number(args.flags.get('rows') ?? 9)
  const steps = Number(args.flags.get('frames') ?? 120)
  const scene = registry.create(name)
  const canvas = new Canvas()
  canvas.resize(columns, rows * 2)
  scene.resize(columns, rows * 2)
  for (let i = 0; i < steps; i++) scene.step()
  scene.draw(canvas)
  process.stdout.write(toAnsi(canvas) + '\n')
}

function run(args: Args): void {
  const registry = loadRegistry()
  let names = registry.list().map(t => t.name)
  let name = pickTheme(registry, args)
  if (!names.includes(name)) names = [...names, name]
  const fps = Math.max(1, Math.min(60, Number(args.flags.get('fps') ?? 15)))
  const fixedRows = args.flags.has('rows') ? Number(args.flags.get('rows')) : undefined
  const out = process.stdout
  if (!out.isTTY) return frame(args)

  let scene = registry.create(name)
  const canvas = new Canvas()
  let paused = false

  const restore = () => {
    out.write('\x1b[0m\x1b[?25h\x1b[?1049l')
    if (process.stdin.isTTY) process.stdin.setRawMode(false)
  }
  const quit = () => {
    restore()
    process.exit(0)
  }
  out.write('\x1b[?1049h\x1b[?25l\x1b[2J')
  process.on('SIGINT', quit)
  process.on('SIGTERM', quit)
  process.on('exit', restore)
  out.on('resize', () => out.write('\x1b[2J'))

  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true)
    process.stdin.resume()
    process.stdin.on('data', (buf: Buffer) => {
      const key = buf.toString()
      if (key === 'q' || key === '\x03' || key === '\x1b') quit()
      else if (key === ' ') paused = !paused
      else if (key === 'n') {
        name = names[(names.indexOf(name) + 1) % names.length]!
        scene = registry.create(name)
        out.write('\x1b[2J')
      }
    })
  }

  setInterval(() => {
    if (paused) return
    const columns = Math.max(20, out.columns ?? 80)
    const rows = Math.max(3, fixedRows ?? out.rows ?? 9)
    canvas.resize(columns, rows * 2)
    scene.resize(columns, rows * 2)
    scene.step()
    scene.draw(canvas)
    out.write('\x1b[H' + toAnsi(canvas))
  }, 1000 / fps)
}

function split(args: Args): void {
  const theme = args.positional[0] ?? DEFAULT_THEME
  const rows = args.flags.get('rows') ?? '9'
  const self = [process.execPath, SELF, theme, '--rows', rows]
  const quoted = self.map(p => (/\s/.test(p) ? `"${p}"` : p)).join(' ')
  let result: ReturnType<typeof spawnSync> | undefined
  if (process.env.TMUX) {
    result = spawnSync('tmux', ['split-window', '-d', '-v', '-l', String(Number(rows) + 0), quoted], { stdio: 'inherit' })
  } else if (process.env.WEZTERM_PANE) {
    result = spawnSync('wezterm', ['cli', 'split-pane', '--bottom', '--cells', rows, '--', ...self], { stdio: 'inherit' })
  } else if (process.env.WT_SESSION) {
    // Split below, sized to the band, then move focus back to the agent's pane.
    result = spawnSync('wt', ['-w', '0', 'sp', '-H', '-s', '0.2', '--', ...self, ';', 'mf', 'up'], {
      stdio: 'inherit',
      shell: false,
    })
  } else {
    process.stdout.write(
      'No supported multiplexer found (tmux, Windows Terminal, WezTerm).\n' +
        'Open a second pane yourself and run:\n\n' +
        `  pixel-pond ${theme} --rows ${rows}\n`,
    )
    return
  }
  if (result.error || result.status !== 0) fail(`could not open a pane: ${result.error?.message ?? `exit ${result.status}`}`)
}

function installSkill(target: string | undefined): void {
  const root = [resolve(dirname(SELF), '..'), resolve(dirname(SELF), '..', '..')].find(r =>
    existsSync(join(r, 'skills', 'make-animated-theme', 'SKILL.md')),
  )
  if (!root) fail('could not find skills/make-animated-theme next to this program')
  const dest =
    target === 'claude'
      ? join(homedir(), '.claude', 'skills', 'make-animated-theme')
      : join(homedir(), '.agents', 'skills', 'make-animated-theme')
  cpSync(join(root, 'skills', 'make-animated-theme'), dest, { recursive: true })
  process.stdout.write(`Installed the make-animated-theme skill to ${dest}\n`)
  if (target !== 'claude') {
    process.stdout.write('Older Codex builds read ~/.codex/skills instead: copy the folder there if Codex does not list it.\n')
  }
}

const args = parseArgs(process.argv.slice(2))
if (args.flags.has('help')) process.stdout.write(HELP + '\n')
else if (args.flags.has('version')) process.stdout.write(VERSION + '\n')
else
  switch (args.command) {
    case 'list':
      list()
      break
    case 'validate':
      validate(args.positional[0])
      break
    case 'frame':
      frame(args)
      break
    case 'split':
      split(args)
      break
    case 'install-skill':
      installSkill(args.positional[0])
      break
    default:
      run(args)
  }
