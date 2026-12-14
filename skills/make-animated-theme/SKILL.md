---
name: make-animated-theme
description: Create a custom animated pixel-art theme for pixel-pond (the animated band above the Claude Code prompt, or the pixel-pond terminal renderer used beside Codex and other agents). Use when the user wants their own animated scene, new animals or creatures, a different background, or to edit, fix or preview a pixel-pond theme JSON file.
---

# Make an animated pixel-pond theme

A theme is one JSON file: a background, a palette of one-character color keys,
pixel-art sprites drawn with those keys, and the actors and scenery that use them.
The same file runs in the Claude Code mod and in the `pixel-pond` terminal renderer.

## Workflow

1. **Pin down the scene.** Ask what animals or things should move, and the setting
   and mood, unless the user already said. One or two actor kinds look best.
2. **Pick a palette.** 4 to 8 colors per creature, plus background colors. Creatures
   need contrast against the sky and ground behind them (a black cat vanishes on a
   night sky; give it a lighter gray).
3. **Draw the sprites** (rules below). Draw every frame at the same size.
4. **Write the file** to `~/.pixel-pond/themes/<name>.json` (all projects) or
   `.pixel-pond/themes/<name>.json` (this project only). The file name doesn't matter;
   the `name` field is the theme's id.
5. **Validate** and fix every problem it reports:
   `pixel-pond validate <file>` (or `npx pixel-pond validate <file>`).
6. **Preview** one frame in the terminal: `pixel-pond frame --file <file>` (add
   `--frames 400` to see actors that start off-screen). Look at the output, and
   fix shapes that don't read well.
7. **Use it.**
   - Claude Code: `/pond reload`, then `/pond <name>`.
   - Codex or any other terminal: `pixel-pond <name>` in a split pane, or
     `pixel-pond split <name>` to open the pane for you.

## The canvas

- Each terminal cell holds two square pixels stacked vertically, so the default
  band of 9 rows is **18 pixels tall**. It is as wide as the terminal (80 to 200+
  columns = pixels).
- The band can shrink to 3 rows (6 px). Sprites taller than the band are clipped.
- Keep walkers at **8 to 11 px tall** with a 2 to 3 px ground, and flyers at
  **5 to 9 px tall**. Widths of 9 to 18 px read well.

## Sprite rules

- A sprite is `{ "frames": [ [row, row, ...], ... ], "ticks": 4 }`.
- One character = one pixel. `.` and space are transparent. Every other character
  must be a key in `palette`.
- Every row of every frame of one sprite has the **same width**, and every frame the
  same number of rows. Count characters carefully; the validator names the row
  that's off.
- **Draw facing right.** Actors moving left are mirrored automatically.
- `ticks` = how many scene frames (at ~15 fps) each sprite frame is shown. 3 is
  brisk, 5 is a stroll, 10+ is slow.
- Readability beats detail at this size: a clear silhouette, 1 px eyes, ears and
  tails that stick out.

### Animation patterns that work

| Motion | Frames |
| --- | --- |
| Four-legged walk | legs spread, legs passing, legs crossed, legs passing (only the 2 leg rows change) |
| Wing flap | wings up, wings level, wings down, wings level |
| Tail wag | alternate the tail pixels between two positions on every other frame |
| Idle (rest sprite) | mostly the same frame, with one blink frame (eyes become fur) and an occasional tail flick |
| Slow crawl | 2 frames, long `ticks` (10 to 14) |

Repeating a frame in the list makes it last longer (`[sit, sit, sit, blink]`).

## File reference

```jsonc
{
  "name": "my-theme",               // lower-case letters, digits, dashes; max 32
  "description": "One line shown in /pond list",
  "sky": { "top": "#0b1026", "bottom": "#2a3366" },   // vertical gradient
  "stars": { "color": "#f5d58a", "density": 0.012 },  // optional twinkling pixels in the sky
  "ground": {                       // optional strip along the bottom
    "height": 3,                    // pixels, 1 to 12
    "top": "#5aa04f", "bottom": "#3c7a3a",
    "speckle": "#7cc46a", "speckleDensity": 0.18      // optional texture
  },
  "palette": { "o": "#e8873a", "w": "#f3ede2" },      // one character each, #rgb or #rrggbb
  "sprites": {
    "walk": { "ticks": 5, "frames": [["..oo..", "..."]] }
  },
  "actors": [
    {
      "sprite": "walk",             // shown while moving
      "restSprite": "sit",          // optional, shown while resting
      "motion": "walk",             // walk: on the ground; fly: above it; swim: anywhere
      "spacing": 45,                // one actor per this many columns (min 1 actor)
      "speed": [0.2, 0.4],          // pixels per frame, random per actor
      "bob": 1.5,                   // vertical bobbing in px (fly/swim default 1, walk 0)
      "rest": { "chance": 0.004, "frames": [120, 400] },  // needs restSprite
      "turnChance": 0.001,          // chance per frame to turn around
      "shadow": true,               // soft ground shadow under walkers
      "variants": [{}, { "o": "#9a9aa8" }]  // palette overrides, one picked per actor
    }
  ],
  "scenery": [
    {
      "sprite": "moon",
      "place": "sky",               // sky | ground | top (hangs) | bottom (sits on the edge)
      "spacing": 400,               // one copy per this many columns; large = just one
      "drift": 0.02,                // px per frame, wraps around (clouds)
      "front": false                // true draws it over the actors (foliage)
    }
  ]
}
```

## Examples

- `examples/night-bats.json`: flyers with a 2-frame flap, moon, stars.
- `examples/garden-snails.json`: slow walkers, textured ground, drifting clouds.
- The built-in `cats`, `dogs`, `parrots` and `pets` themes are in
  `hooks/themes/animals.ts` of the pixel-pond repository, written in this same format
  (built with small helper functions, since they're TypeScript). Read them for a
  full walk cycle with a rest sprite.

## When JSON isn't enough

Water caustics, bodies that bend (the koi), particles and other procedural effects
need code: a class implementing `Scene` (`resize`, `step`, `draw`) in
`hooks/themes/`, registered in `hooks/themes/index.ts`. Suggest that path, and a
pull request to Cat-things/pixel-pond, only when the user wants something a sprite
can't do.
