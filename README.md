<p align="center">
  <img src="docs/header.webp" alt="virtuaglitch: live coding kinetic typography" />
</p>

<p align="center">
  <b><a href="https://backsofangels.github.io/virtuaglitch/">▶ Try it in the browser</a></b>
</p>

**Write code, words move.** virtuaglitch is live kinetic typography, with sound, using the pattern syntax of
[Strudel](https://strudel.cc): for lyric videos, stage visuals, glitches and kaleidoscopes. Change the code, press
Ctrl+Enter, and time keeps running.

Nothing to install, no account: it is a static site.

## Getting started

Paste into the editor and press **Ctrl+Enter**:

```js
setbpm(120)                              // 1 cycle = 4 beats
text("<FOLLOW THE WHITE RABBIT>*2")
  .fsize("<200 320>")                    // pixels on a 1080 high screen
  .weight(sine.range(100, 900).slow(2))  // 100..900
  .glitch("0 0 0 .8")                    // 0..1
```

Every value can be a number, a pattern (`"<200 320>"`) or a signal (`sine`, `saw`).
For several texts at once, write one `$: text(...)` line for each.

| Key | Action |
|---|---|
| Ctrl+Enter or Alt+Enter | apply the code (the button reads **Update** while the clock runs) |
| Ctrl+. or Alt+. | stop everything |
| Alt+W / Alt+Q | jump to the next / previous `$:` block |
| Ctrl+Shift+Z | redo |
| PageDown / PageUp | next / previous line of the song (presentation clickers work too) |
| Ctrl+Shift+H | hide or show the code, leaving only the output |

If the code has an error, the previous version stays on air.

## What you can do

The full list, with an example for each function, is in the **Reference** tab of the site.

| Area | Functions |
|---|---|
| Text | `text` `line` `split` `block` `font` |
| Look | `fsize` `weight` `color` `x` `y` `rot` `tracking` `stretchx` `stretchy` `skew` `outline` `shine` `box` `underline` `ghost` `extrude` |
| Composition | `wall` `marquee` `circle` |
| Animation | `enter` `exit` `overlap` `ease` `anim` `stagger` `motionblur` |
| Effects | `glitch` `kaleid` `trail` `glow` `film` |
| Camera | `shake` `camzoom` `drift` |
| 3D and media | `tiltx` `tilty` `fill` `backdrop` `knockout` |
| Per letter | `eachColor` `eachWeight` `eachRot` `eachScale` `eachY` |
| Tempo | `setbpm` |
| Sound | `s` `note` `lpf` `gain` `room` `delay` |

### Letters, words, lines

```js
text('FOLLOW THE\nWHITE RABBIT')   // \n breaks the line (only inside '...')
  .split("letters")           // letters, words, lines
  .enter("up")                // fade, up, down, left, right, drop, zoom, spin, flip, blur, wipe, scramble,
                              // rise (from behind an edge), track (letters close in), slam (from the viewer)
  .exit("spin")
  .stagger(.02)               // delay between one piece and the next, in cycles
```

Entrance and exit last 1/8 of a cycle (less for short events): change it with `.anim()`. Pick the curve with
`.ease()`: `out`, `expo`, `smooth`, `linear`, `back`, `elastic`, `bounce`. A `stagger` that is too large gets reduced, so every
letter has time to appear. With both `enter` and `exit`, each takes at most half of the event.

The exit normally ends with the event. `.overlap(1)` plays it over the next word instead, so one pushes the
other away; values in between split it.

### Film look

```js
text("<IN_A_WORLD OF_NOISE>").font("bebas").fsize(260)
  .split("letters").enter("rise").exit("rise").overlap(1)
  .ease("expo").anim(.4).stagger(.02)
  .motionblur(.7)             // blurs what moves
  .glow(.5).film(.6)          // light halo; grain, dark corners, colour fringes
  .drift(.4)                  // slow hand-held camera
  .shine(1)                   // metal letters, crossed by a light
```

`motionblur` draws moving words up to 16 times per frame: leave it out if the picture stutters.

### A different value for each letter

```js
text('WAKE UP').split("letters")
  .eachColor("red yellow cyan")          // colour
  .eachWeight(sine.range(100, 900))      // weight
  .eachRot(sine.range(-.05, .05))        // turns, added to .rot()
  .eachScale(sine.range(.8, 1.2))        // size
  .eachY(sine.range(-.2, .2))            // offset, in multiples of fsize
```

Piece i of n reads the pattern at time `t + i/n`: one cycle of the pattern covers the whole text, and the values
run along the letters. With `.fast(2)` the wave repeats twice, with `.slow(2)` you see half of it.

### Fonts

```js
text("a b c").font("<anton playfair caveat>")   // inter, anton, bebas, oswald, playfair, mono, caveat, rubik
```

### Shape, composition, camera, 3D

```js
text("HELLO")
  .tracking(.3)              // letter spacing, in multiples of fsize
  .stretchx(.8).stretchy(2)  // stretched
  .skew(.05)                 // slanted, in turns
  .outline(4)                // outline only, in pixels
  .box("red")                // highlight behind (.underline("orange"))
  .ghost(4)                  // echo (.extrude(30): depth)

text("LOUD").wall(5).marquee(.2)        // repeated rows that scroll
text('SPIN WITH ME · ').circle(400).rot(saw.slow(4))
text("NOW").tiltx(.15).tilty(sine.range(-.1, .1))          // perspective, up to .24 turns
text("BOOM").shake("0 0 0 .6").camzoom(saw.range(1, 1.3))   // moves the whole picture
```

### Colour, rotation, kaleidoscope, trail

```js
text("GLITCH")
  .color("<orange cyan>")   // CSS colours, this is Strudel's .color()
  .rot(saw)                 // turns: 0.25 = 90° clockwise
  .kaleid(8)                // mirrored slices, 0 = off (up to 24)
  .trail(.9)                // trail, 0..0.98
  .x(.68)                   // the kaleidoscope reflects what is off centre
```

`.x()` and `.y()` go from 0 to 1 (0.5 is the centre). `glitch`, `kaleid` and `trail` apply to the whole image,
using the highest value among the visible words.

### Pictures and videos

Load them in the **Media** tab; each one gets a name taken from its file.

```js
text("CITY").font("anton").fsize(500).fill("skyline")   // inside the letters
text("NOW").backdrop("skyline")                          // behind, dimmed; a colour works too: .backdrop("#1f2cff")
text("VOID").fsize(600).knockout("white")               // negative space: full screen, letters cut out
text("VOID").knockout("skyline").backdrop("sea")        // the backdrop shows through the holes
```

Videos play muted and looped. The files stay in that browser only: they do **not** travel with links or project
files. If a file is missing the words are drawn normally and its name is shown below the editor.

### Song lyrics

Write the lyrics in the **Song** tab, one line at a time; ` / ` breaks a line in two.
In the code, `line` is the current line: the entrance restarts on every change, and with `.exit()` the old line
leaves over the new one.

```js
text(line).block(.9)          // each line 90% of the screen wide
  .split("words").enter("up")
  .ease("bounce")
  .anim(.25)
  .stagger(.05)
```

With `.block()` the width decides the size; lines that do not fit in height get smaller.

## Sound

The audio is Strudel's own engine, on the same clock as the words. Lines with `s()` or `note()` play, lines with
`text()` show.

```js
$: s("bd ~ sd ~, hh*8").gain(.55)
$: note("c2 c2 eb2 g1").s("sawtooth").lpf(700).gain(.6)
$: text("<FOLLOW THE WHITE RABBIT>*4")
```

- Drums: `bd` (synthesized), `sd` `hh` `oh` `cp` `cb` `ht` `lt` `cr`/`crash` `sh`/`shaker` (CC0 samples).
- Synths: `sine` `sawtooth` `square` `triangle` `white` `pink`.

The sample banks of strudel.cc are **not** included, because they do not declare a license: code that names them
shows "unknown sound" and stays silent. Scales and chords are not included either.

## Words and phrases

| You write | Result |
|---|---|
| `"WHITE RABBIT"` | mini-notation: two events |
| `"WHITE_RABBIT"` | one event, `_` becomes a space |
| `'Wake up, Neo!'` | literal text, one event |
| `cat('one!', 'two?')` | one phrase per cycle |

Accents and apostrophes work inside `"..."`. Inside `'...'` use `’` or `\'`.
Inside `"..."` punctuation has its Strudel meaning (`!` repeats, `?` drops at random, `,` stacks,
`|` chooses, `:` builds a list): to write it on screen use `'...'`.

## Differences from Strudel

virtuaglitch functions read their value on every frame, not only when the event starts: so `sine` animates a word
while it is on screen. The exception is `.color()`, which is Strudel's own. It is `fsize` because `size` in Strudel
is the reverb.

## Tabs under the editor

| Tab | What it does |
|---|---|
| Song | song lyrics and current line |
| Patterns | ready-made examples, which start at once unless your own work is on air, and your saved ones (new, duplicate, delete); "Previous work" brings back the last work replaced by loading something, only one |
| Effects | one click adds the effect to the code |
| Media | pictures and videos to use inside the letters, around them or behind |
| Reference | every added function, with search |
| Export | project as a `.json` file, shareable link, PNG of the frame |
| Settings | font size, line numbers, wrap; 16:9, 9:16 or 1:1 output and background; hide the code |

Clicking the open tab folds it and gives the editor more room.

Code, lyrics, patterns and settings stay in the browser: that is not a backup, download the project for that.

> [!CAUTION]
> The code is JavaScript and runs in the page. **Read a link or a file you got from someone else before pressing
> Apply.** A link contains the whole project, lyrics included.

## Flash limiter

> [!WARNING]
> It lowers the risk for people with photosensitivity, but it is **not a certification**.

On by default: if the image would switch between light and dark (or saturated red) more than 3 times a second, the
previous frame is held. Changes over a small area (fewer than 4 cells out of 64: for example two single letters at
the default size) are not counted and go through. Fast movement across the whole screen (a kaleidoscope with `rot`)
counts as flashing too: the image stutters.

## Development

Requires Node 24.

```sh
npm install       # dependencies
npm run dev       # local: http://localhost:5173
npm test          # tests
npm run build     # type check and static build into dist/
npm run preview   # try the build locally
```

- `src/engine`: from code to "what to draw at time t" (no DOM)
- `src/audio`: sound, through Strudel's `superdough`
- `src/render`: text on a 2D canvas, pictures and videos, solid 3D letters (`solid.ts`), WebGL2 shader, flash limiter
- `src/ui`: editor, buttons, keys, tabs (`panel.ts`), saving (`store.ts`), examples and reference (`library.ts`)

TypeScript and Vite, no framework. Every push to `main` runs tests and build, then publishes to GitHub Pages
(`.github/workflows/pages.yml`).

## Credits and license

Patterns and sound come from [Strudel](https://strudel.cc), by the Strudel contributors
([source](https://codeberg.org/uzu/strudel), AGPL-3.0-or-later). virtuaglitch is an independent project, not
affiliated with them. Drum samples from [VCSL](https://github.com/sgossner/VCSL), CC0
([details](public/samples/SOURCES.txt)).

[AGPL-3.0-or-later](LICENSE). Fonts under the [SIL OFL 1.1](public/fonts-OFL.txt): Inter in the repository, Anton,
Bebas Neue, Oswald, Playfair Display, Space Mono, Caveat and Rubik Glitch from the Fontsource packages.
