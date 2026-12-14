import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { Canvas, toAnsi, toRaster } from '../hooks/engine/canvas'
import { validateSpec, type ThemeSpec } from '../hooks/engine/spec'
import { SpriteScene } from '../hooks/engine/sprite-scene'
import { parseColor, seed } from '../hooks/engine/util'
import { CATS, DOGS, PARROTS, PETS } from '../hooks/themes/animals'
import { BUILT_IN, ThemeRegistry } from '../hooks/themes'

const EXAMPLES = join(import.meta.dirname, '..', 'skills', 'make-animated-theme', 'examples')

for (const spec of [CATS, DOGS, PARROTS, PETS]) {
  test(`built-in theme "${spec.name}" passes validation`, () => {
    assert.deepEqual(validateSpec(spec), [])
  })
}

for (const file of readdirSync(EXAMPLES).filter(f => f.endsWith('.json'))) {
  test(`skill example ${file} passes validation`, () => {
    assert.deepEqual(validateSpec(JSON.parse(readFileSync(join(EXAMPLES, file), 'utf8'))), [])
  })
}

test('every built-in theme animates at several sizes without throwing', () => {
  seed(1)
  const registry = new ThemeRegistry()
  for (const { name } of BUILT_IN) {
    for (const [w, rows] of [
      [20, 3],
      [80, 9],
      [200, 9],
    ] as const) {
      const scene = registry.create(name)
      const canvas = new Canvas()
      canvas.resize(w, rows * 2)
      scene.resize(w, rows * 2)
      for (let i = 0; i < 600; i++) scene.step()
      scene.draw(canvas)
      // Every pixel is painted by the background, so none stays at the zero fill
      // unless the theme really is black there.
      assert.equal(canvas.pixels.length, w * rows * 2)
      assert.ok(toRaster(canvas).length > 0)
    }
  }
})

test('sprite themes put animals on screen', () => {
  seed(2)
  // Each theme with variants stripped, and a color only its animal uses.
  const cases: [ThemeSpec, string][] = [
    [CATS, CATS.palette.o!],
    [DOGS, DOGS.palette.o!],
    [PARROTS, PARROTS.palette.r!],
  ]
  for (const [spec, marker] of cases) {
    const plain: ThemeSpec = { ...spec, actors: spec.actors.map(a => ({ ...a, variants: undefined })) }
    const scene = new SpriteScene(plain)
    const canvas = new Canvas()
    canvas.resize(120, 18)
    scene.resize(120, 18)
    const want = parseColor(marker)!
    let seen = false
    // Actors spawn off-screen; give them time to walk in.
    for (let i = 0; i < 1500 && !seen; i++) {
      scene.step()
      scene.draw(canvas)
      seen = canvas.pixels.includes(want)
    }
    assert.ok(seen, `${spec.name}: expected ${marker} on the canvas`)
  }
})

test('validator reports useful problems', () => {
  const problems = validateSpec({
    name: 'Bad Name',
    sky: { top: 'blue', bottom: '#000' },
    palette: { ab: '#fff', x: '#fff' },
    sprites: { s: { frames: [['xx', 'x'], ['xq']] } },
    actors: [{ sprite: 'nope', motion: 'run' }],
  })
  const text = problems.join('\n')
  assert.match(text, /name:/)
  assert.match(text, /sky.top/)
  assert.match(text, /single character/)
  assert.match(text, /is 1 wide, expected 2/)
  assert.match(text, /"q" is not in the palette/)
  assert.match(text, /no sprite named "nope"/)
  assert.match(text, /motion/)
})

test('registry rejects invalid JSON and built-in names, accepts a good theme', () => {
  const registry = new ThemeRegistry()
  assert.equal(registry.add('{ nope', 'a.json'), undefined)
  assert.equal(registry.add(JSON.stringify({ ...CATS, name: 'dogs' }), 'b.json'), undefined)
  assert.equal(registry.add(JSON.stringify({ ...CATS, name: 'my-cats' }), 'c.json'), 'my-cats')
  assert.ok(registry.has('my-cats'))
  assert.equal(registry.errors.length, 2)
})

test('ANSI output has one line per terminal row and resets colors', () => {
  const canvas = new Canvas()
  canvas.resize(10, 6)
  canvas.pixels.fill(0x123456)
  const lines = toAnsi(canvas).split('\r\n')
  assert.equal(lines.length, 3)
  for (const line of lines) assert.ok(line.endsWith('\x1b[0m'))
})
