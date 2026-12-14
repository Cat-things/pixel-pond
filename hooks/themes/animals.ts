// Built-in sprite themes: cats on a rooftop at night, dogs in a sunny park,
// parrots in the jungle, and all three together. They use the same theme
// format as user themes (engine/spec.ts), so they double as examples.

import type { Sprite, ThemeSpec } from '../engine/spec'

// ---------- cat (16 x 9, facing right) ----------

const catBody = (tailUp: boolean) => [
  tailUp ? 'o..........o...o' : '.o.........o...o',
  tailUp ? 'o..........ooooo' : '.o.........ooooo',
  '.o.........ogogo',
  '.o.........oopoo',
  '..ooddoddoddoww.',
  '..oooooooooooww.',
  '...ooooooooooo..',
]
const catLegs = {
  spread: ['...o..o....o..o.', '..o....o..o....o'],
  passing: ['....oo.....oo...', '....oo.....oo...'],
  crossed: ['....o.o....o.o..', '....o.o....o.o..'],
}

const catSit = (blink: boolean, flick: boolean) => [
  '...........o...o',
  '...........ooooo',
  blink ? '...........ooooo' : '...........ogogo',
  '...........oopoo',
  '..........oowwo.',
  '........oooowwo.',
  '.......ooooowwo.',
  flick ? '..o....oooooooo.' : '.......oooooooo.',
  flick ? '...oooooooo.oo..' : '..ooooooooo.oo..',
]

const CAT_PALETTE = { o: '#e8873a', d: '#b85c22', w: '#f3ede2', g: '#7bd36a', p: '#f6a5b5' }

const CAT_VARIANTS: Record<string, string>[] = [
  {},
  { o: '#9a9aa8', d: '#6a6a78', g: '#e8d44c' },
  { o: '#f3ede2', d: '#ddd5c6', w: '#ffffff', g: '#5aa7e8' },
  { o: '#efe0c4', d: '#7a5a48', g: '#5aa7e8' },
  { o: '#4a4a58', d: '#34343f', w: '#e8e2d6', g: '#e8d44c' },
]

const CAT_SPRITES: Record<string, Sprite> = {
  catWalk: {
    ticks: 5,
    frames: [
      [...catBody(true), ...catLegs.spread],
      [...catBody(true), ...catLegs.passing],
      [...catBody(false), ...catLegs.crossed],
      [...catBody(false), ...catLegs.passing],
    ],
  },
  catSit: {
    ticks: 6,
    frames: [
      catSit(false, false),
      catSit(false, false),
      catSit(false, false),
      catSit(false, false),
      catSit(true, false),
      catSit(false, false),
      catSit(false, false),
      catSit(false, true),
      catSit(false, true),
      catSit(false, false),
    ],
  },
}

// ---------- dog (18 x 10, facing right) ----------

const dogBody = (wag: boolean) => [
  '............ooo...',
  '...........oooooo.',
  '..........bboeoooo',
  wag ? '...o......bbooooon' : '.o........bbooooon',
  wag ? '...o.......booww..' : '..o........booww..',
  '...oooooooooooo...',
  '...oowwwwwwwooo...',
  '....oooooooooo....',
]
const dogLegs = {
  spread: ['....o..o...o..o...', '...o....o.o....o..', '..o.....o.o.....o.'],
  passing: ['....oo.....oo.....', '....oo.....oo.....', '....oo.....oo.....'],
  crossed: ['....oo.....oo.....', '....o.o....o.o....', '...o...o..o...o...'],
}

const dogSit = (pant: boolean, wag: boolean) => [
  '............ooo...',
  '...........oooooo.',
  '..........bboeoooo',
  '..........bbooooon',
  pant ? '...........boowwp.' : '...........booww..',
  '..........oooooo..',
  '.........ooowwoo..',
  wag ? '...o....oooowwoo..' : '....o...oooowwoo..',
  '.....oooooooooo...',
  '........oo..oo....',
]

const DOG_PALETTE = { o: '#e8b44c', b: '#b9812f', w: '#f5e2b0', e: '#1c1c24', n: '#1c1c24', p: '#e0475b' }

const DOG_VARIANTS: Record<string, string>[] = [
  {},
  { o: '#8b5a3c', b: '#5a3a28', w: '#c79a74' },
  { o: '#8f96a3', b: '#4a4f5a', w: '#f3ede2' },
  { o: '#f3ede2', b: '#2c2c36', w: '#ffffff' },
  { o: '#2c2c36', b: '#1c1c24', w: '#b9812f', e: '#e8d44c' },
]

const DOG_SPRITES: Record<string, Sprite> = {
  dogWalk: {
    ticks: 3,
    frames: [
      [...dogBody(false), ...dogLegs.spread],
      [...dogBody(true), ...dogLegs.passing],
      [...dogBody(false), ...dogLegs.crossed],
      [...dogBody(true), ...dogLegs.passing],
    ],
  },
  dogSit: {
    ticks: 5,
    frames: [dogSit(true, false), dogSit(false, true), dogSit(true, false), dogSit(false, true)],
  },
}

// ---------- parrot (16 x 9, flying right) ----------

const BLANK = '................'
const PARROT_SPRITES: Record<string, Sprite> = {
  parrotFly: {
    ticks: 3,
    frames: [
      [
        '.....bbb........',
        '......bbyy......',
        '.......yyrr.....',
        '........rrrrew..',
        'bbrrrrrrrrrrrwkk',
        '..bbrrrrrrrrr.k.',
        '......rrrrr.....',
        BLANK,
        BLANK,
      ],
      [
        BLANK,
        BLANK,
        BLANK,
        '..........rrew..',
        'bbrrbbyyyrrrrwkk',
        '..bbrbbyrrrrr.k.',
        '......rrrrr.....',
        BLANK,
        BLANK,
      ],
      [
        BLANK,
        BLANK,
        BLANK,
        '..........rrew..',
        'bbrrrrrrrrrrrwkk',
        '..bbrrrrrrrrr.k.',
        '......bbyrr.....',
        '.....bbb........',
        '....bb..........',
      ],
      [
        BLANK,
        BLANK,
        BLANK,
        '..........rrew..',
        'bbrrbbyyyrrrrwkk',
        '..bbrbbyrrrrr.k.',
        '......rrrrr.....',
        BLANK,
        BLANK,
      ],
    ],
  },
}

const PARROT_PALETTE = { r: '#e0475b', b: '#2f6fd8', y: '#f5c542', w: '#f3ede2', k: '#2a2a33', e: '#1c1c24' }

const PARROT_VARIANTS: Record<string, string>[] = [
  {},
  { r: '#2f7fd8', b: '#1f4f9a', y: '#f5c542' },
  { r: '#3fae4a', b: '#2b6f9a', y: '#e0475b' },
  { r: '#f3ede2', b: '#d9d2c5', y: '#f5d58a', w: '#ffffff' },
]

// ---------- scenery ----------

const SCENERY_PALETTE = {
  m: '#f5e6b8',
  M: '#d9c58f',
  c: '#ffffff',
  C: '#e3f1f8',
  f: '#f6a5c0',
  F: '#f5d58a',
  s: '#3c7a3a',
  L: '#2b6f3a',
  l: '#46a050',
}

const SCENERY_SPRITES: Record<string, Sprite> = {
  moon: { frames: [['.mmm.', 'mmmMm', 'mmmmm', 'mMmmm', '.mmm.']] },
  cloud: {
    frames: [['...cccc.....', '.cccccccc...', 'ccccccccccc.', '.CCCCCCCCC..']],
  },
  flower: { frames: [['.f.', 'fFf', '.s.']] },
  leaves: {
    frames: [['LLlLLLlLLL', '.LlLL.lLL.', '..L....l..', '..l.......']],
  },
  bush: {
    frames: [['...llll.....', '.lLLllLLl...', 'lLLlLLlLLlL.', 'LLLLLLLLLLLL']],
  },
}

// ---------- themes ----------

export const CATS: ThemeSpec = {
  name: 'cats',
  description: 'Cats strolling and sitting on a rooftop under the moon',
  sky: { top: '#0b1026', bottom: '#2a3366' },
  stars: { color: '#f5d58a', density: 0.012 },
  ground: { height: 3, top: '#5a3a44', bottom: '#3a2530', speckle: '#6e4a55', speckleDensity: 0.25 },
  palette: { ...CAT_PALETTE, ...SCENERY_PALETTE },
  sprites: { ...CAT_SPRITES, ...SCENERY_SPRITES },
  scenery: [{ sprite: 'moon', place: 'sky', spacing: 400 }],
  actors: [
    {
      sprite: 'catWalk',
      restSprite: 'catSit',
      motion: 'walk',
      spacing: 45,
      speed: [0.18, 0.35],
      rest: { chance: 0.004, frames: [120, 400] },
      variants: CAT_VARIANTS,
    },
  ],
}

export const DOGS: ThemeSpec = {
  name: 'dogs',
  description: 'Dogs trotting, sitting and panting in a sunny park',
  sky: { top: '#5fb4e0', bottom: '#bfe6f5' },
  ground: { height: 3, top: '#5aa04f', bottom: '#3c7a3a', speckle: '#7cc46a', speckleDensity: 0.18 },
  palette: { ...DOG_PALETTE, ...SCENERY_PALETTE },
  sprites: { ...DOG_SPRITES, ...SCENERY_SPRITES },
  scenery: [
    { sprite: 'cloud', place: 'sky', spacing: 55, drift: 0.02 },
    { sprite: 'flower', place: 'ground', spacing: 23 },
  ],
  actors: [
    {
      sprite: 'dogWalk',
      restSprite: 'dogSit',
      motion: 'walk',
      spacing: 55,
      speed: [0.3, 0.6],
      rest: { chance: 0.003, frames: [150, 400] },
      variants: DOG_VARIANTS,
    },
  ],
}

export const PARROTS: ThemeSpec = {
  name: 'parrots',
  description: 'Macaws and parakeets flapping through the jungle canopy',
  sky: { top: '#14402f', bottom: '#2f7a58' },
  palette: { ...PARROT_PALETTE, ...SCENERY_PALETTE },
  sprites: { ...PARROT_SPRITES, ...SCENERY_SPRITES },
  scenery: [
    { sprite: 'leaves', place: 'top', spacing: 26, front: true },
    { sprite: 'bush', place: 'bottom', spacing: 30, front: true },
  ],
  actors: [
    {
      sprite: 'parrotFly',
      motion: 'fly',
      spacing: 45,
      speed: [0.4, 0.8],
      bob: 1.5,
      variants: PARROT_VARIANTS,
    },
  ],
}

export const PETS: ThemeSpec = {
  name: 'pets',
  description: 'Cats, dogs and parrots sharing the park',
  sky: DOGS.sky,
  ground: DOGS.ground,
  palette: { ...CAT_PALETTE, ...DOG_PALETTE, ...PARROT_PALETTE, ...SCENERY_PALETTE },
  sprites: { ...CAT_SPRITES, ...DOG_SPRITES, ...PARROT_SPRITES, ...SCENERY_SPRITES },
  scenery: DOGS.scenery,
  // The animals reuse palette keys (`o` is fur for both cats and dogs), so
  // each actor's variants carry its full base palette.
  actors: [
    { ...CATS.actors[0]!, spacing: 90, variants: CAT_VARIANTS.map(v => ({ ...CAT_PALETTE, ...v })) },
    { ...DOGS.actors[0]!, spacing: 90, variants: DOG_VARIANTS.map(v => ({ ...DOG_PALETTE, ...v })) },
    { ...PARROTS.actors[0]!, spacing: 110, variants: PARROT_VARIANTS.map(v => ({ ...PARROT_PALETTE, ...v })) },
  ],
}
