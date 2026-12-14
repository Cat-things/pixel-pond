# pixel-pond

Animated block-pixel scenes for your coding agent's terminal: koi gliding under lily
pads, cats strolling across a moonlit roof, dogs trotting through a park, parrots
flapping through the jungle. It runs as a band above the **Claude Code** prompt, or
in a split pane beside **Codex**, Gemini CLI, aider or any other terminal tool.

![Koi pond](assets/pond.png)
![Cats](assets/cats.png)
![Dogs](assets/dogs.png)
![Parrots](assets/parrots.png)

Each terminal cell is a half block, so pixels are square, and everything animates at
about 15 frames per second in 24-bit color. You can design your own themes too, with
a skill that works in both Claude Code and Codex.

## Themes

| Theme | What you get |
| --- | --- |
| `pond` | Kohaku, sanke, showa, ogon and chagoi koi with wagging tails, flapping fins and shadows, under lily pads and lotus flowers, over caustic ripples |
| `cats` | Orange, gray, white, cream and charcoal cats walking a rooftop at night. They sit down, blink and flick their tails. Moon and twinkling stars |
| `dogs` | Golden, chocolate, gray, white and black dogs trotting through a sunny park with wagging tails. They sit and pant. Clouds and flowers |
| `parrots` | Scarlet macaws, blue-and-golds, green parakeets and cockatoos flapping through jungle foliage |
| `pets` | Cats, dogs and parrots sharing the park |
| yours | Any theme you make (see [Make your own](#make-your-own-theme)) |

## Claude Code

At the prompt of a Claude Code terminal session:

```
/plugin install pixel-pond --marketplace Cat-things/pixel-pond
```

Answer `y` to add the marketplace, then pick a scope (user scope is first). The band
appears above the prompt right away.

| Command | What it does |
| --- | --- |
| `/pond` | Hide or show the band |
| `/pond cats` | Switch theme (remembered across sessions) |
| `/pond list` | List built-in and custom themes, and any custom theme that failed to load |
| `/pond reload` | Re-read your custom theme files |

Collapsing the band (`ctrl+x ctrl+a`) pauses the animation. Set the default theme,
and whether koi avoid overlapping, from the plugin's row in `/config`.

## Codex and any other terminal

The same themes run as a standalone renderer (Node 20+):

```sh
npx pixel-pond cats            # animate in this terminal (q quits, n next theme, space pause)
npx pixel-pond split parrots   # open it in a pane below, then run codex in the original pane
```

`split` works in tmux, Windows Terminal and WezTerm. Elsewhere, open a second pane
yourself and run `npx pixel-pond <theme> --rows 9`.

Install it globally to drop the `npx`:

```sh
npm install -g pixel-pond
pixel-pond split dogs && codex
```

| Command | What it does |
| --- | --- |
| `pixel-pond [theme]` | Animate a theme (`--rows`, `--fps`, `--file theme.json`) |
| `pixel-pond split [theme]` | Open the animation in a new pane below |
| `pixel-pond list` | List themes |
| `pixel-pond validate <file>` | Check a theme file and explain every problem |
| `pixel-pond frame [theme]` | Print one frame and exit (screenshots, READMEs, MOTDs) |
| `pixel-pond install-skill [codex\|claude]` | Install the theme-making skill |

## Make your own theme

A theme is one JSON file: a sky, an optional ground, a palette, pixel-art sprites
drawn with one character per pixel, and the actors that walk, fly or swim with them.
Drop it in `~/.pixel-pond/themes/` (or `.pixel-pond/themes/` in a project) and it shows
up in both Claude Code and the CLI.

The **make-animated-theme** skill walks your agent through designing one: picking a
palette, drawing walk cycles and wing flaps, validating, and previewing.

- **Claude Code:** it comes with the plugin. Ask *"make me a pixel-pond theme with
  frogs hopping on lily pads"*.
- **Codex:** run `npx pixel-pond install-skill codex` once, then ask Codex the same.

A tiny theme looks like this (see
[`skills/make-animated-theme/examples`](skills/make-animated-theme/examples) for full
ones, and the [skill](skills/make-animated-theme/SKILL.md) for every field):

```json
{
  "name": "night-bats",
  "sky": { "top": "#0d0b1f", "bottom": "#2b1e46" },
  "stars": { "color": "#f5e6b8" },
  "palette": { "b": "#5a4a80", "B": "#7c6aa6", "e": "#f5c542" },
  "sprites": {
    "bat": {
      "frames": [
        ["b...b.b...b", "bb..bBb..bb", ".bbbBeBbbb.", "...bBBBb...", ".....b....."],
        ["....b.b....", "....bBb....", "..bbBeBbb..", ".bb.BBB.bb.", "b....b....b"]
      ]
    }
  },
  "actors": [{ "sprite": "bat", "motion": "fly", "spacing": 30, "speed": [0.35, 0.7] }]
}
```

Share yours: open a pull request adding it to
`skills/make-animated-theme/examples/`.

## Development

```sh
npm install
npm test              # theme validation and rendering tests
npm run typecheck     # the Claude Code mod and the CLI
npm start -- cats     # run the CLI from source
npm run build         # bundle dist/pixel-pond.mjs
claude --plugin-dir . # load the mod from this folder
```

- `hooks/engine/`: the canvas, the theme format and its validator, and the sprite
  engine, shared by the mod and the CLI.
- `hooks/themes/`: the koi pond (procedural), the animal themes, and the registry.
- `hooks/register.tsx`: the Claude Code mod.
- `cli/pixel-pond.ts`: the standalone renderer.
- `skills/make-animated-theme/`: the theme-making skill.

Contributions welcome, especially new animals. Good first issues are labeled
`good first issue`.

## License

MIT
