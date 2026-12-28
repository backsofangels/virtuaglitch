// Ready-made patterns and the reference. A test runs every example, so they cannot go stale.
import type { Saved } from './store';

export const EXAMPLES: Saved[] = [
  {
    name: 'White rabbit',
    code: `text("<FOLLOW THE WHITE RABBIT>*2")
  .fsize("<200 320>")
  .weight(sine.range(100, 900).slow(2))
  .glitch("0 0 0 .8")
`,
    song: '',
  },
  {
    name: 'Sound and words',
    code: `setbpm(120)

$: s("bd ~ sd ~, hh*8").gain(.55)
$: note("c2 c2 eb2 g1").s("sawtooth").lpf(700).gain(.6)
$: text("<FOLLOW THE WHITE RABBIT>*4").font("anton").fsize(320)
  .glitch("0 0 0 .8")
`,
    song: '',
  },
  {
    name: 'Lyric video',
    code: `setbpm(90)

text(line).block(.85)
  .split("words").enter("rise").exit("rise").ease("expo").anim(.3).stagger(.04)
  .motionblur(.6)
  .eachColor("white yellow")
`,
    song: `don't fall / asleep
the sunrise is / almost here
stay with me`,
  },
  {
    name: 'Opening titles',
    code: `setbpm(80)

$: text("<IN_A_WORLD OF_NOISE ONE_VOICE REMAINS>").font("bebas").fsize(230)
  .split("letters").enter("<rise track slam blur>").exit("<rise track fade blur>")
  .ease("expo").anim(.4).stagger(.02).overlap(1)
  .tracking(.06).camzoom(saw.range(1, 1.07))
  .motionblur(.7).glow(.5).film(.6).drift(.4)
`,
    song: '',
  },
  {
    name: 'Steel trailer',
    code: `setbpm(100)

$: s("bd ~ ~ ~").gain(.8)
$: text("<BUILT_TO FALL MADE_TO RISE>").font("anton").fsize(330)
  .enter("<wipe slam wipe slam>").exit("wipe").ease("expo").anim(.25)
  .shine(1).extrude(36).tilty(sine.range(-.06, .06).slow(4))
  .shake("<.4 1 .4 1>").glitch("<0 [0 0 0 .7]>")
  .motionblur(.6).glow(.5).film(.6)
`,
    song: '',
  },
  {
    name: 'Letter wave',
    code: `setbpm(60)

text("<WAKE UP>").fsize(300)
  .split("letters").enter("up").exit("fade").stagger(.02)
  .eachColor("red orange yellow cyan")
  .eachWeight(sine.range(100, 900))
  .eachY(sine.range(-.15, .15))
`,
    song: '',
  },
  {
    name: 'Kaleidoscope',
    code: `text("<SPIN DREAM>")
  .color("<orange cyan>")
  .fsize(260).x(.68).kaleid("<6 8>")
`,
    song: '',
  },
  {
    name: 'Trail',
    code: `text("trail").fsize(240)
  .x(sine.range(.25, .75)).y(sine.range(.35, .65).fast(2))
  .trail(.93)
`,
    song: '',
  },
  {
    name: 'Trailer',
    code: `setbpm(120)

$: text("<THIS [IS YOUR] OWN_STORY>").font("anton").fsize(saw.range(300, 360))
  .enter("<zoom wipe drop scramble>").anim(.1).shake("<0 [.5 0] 0 0>")

$: text("<~ ~ ~ NOW>").y(.82).fsize(90).box("red").enter("left").anim(.1)
`,
    song: '',
  },
  {
    name: 'Wall',
    code: `text("LOUD").font("anton").fsize(220).wall(5).marquee(.15).outline("<0 3>")
`,
    song: '',
  },
  {
    name: 'Circle',
    code: `$: text('SPINNING AROUND ME · ').font("bebas").fsize(110).circle(400).rot(saw.slow(4))

$: text("NOW").font("playfair").fsize(260).tilty(sine.range(-.12, .12).slow(2)).extrude(36).color("orange")
`,
    song: '',
  },
];

export interface Entry {
  name: string;
  group: 'Text' | 'Look' | 'Composition' | 'Animation' | 'Effects' | 'Camera' | '3D and media' | 'Per letter' | 'Tempo' | 'Sound';
  args: string;
  info: string;
  example: string;
  insert?: string; // present: listed among the effects, added at the cursor
}

export const REFERENCE: Entry[] = [
  { name: 'text', group: 'Text', args: 'words', info: 'Creates the words. "..." is mini-notation, \'...\' is literal text.', example: `text("FOLLOW THE RABBIT")` },
  { name: 'line', group: 'Text', args: '', info: 'The current lyric line. PgDn moves to the next one.', example: `text(line)` },
  { name: 'split', group: 'Text', args: '"letters" | "words" | "lines"', info: 'Splits the text into pieces animated one by one.', example: `text('hello').split("letters")`, insert: '.split("letters")' },
  { name: 'block', group: 'Text', args: '0..1', info: 'Each line widens to this share of the screen.', example: `text('one\\ntwo').block(.9)`, insert: '.block(.9)' },

  { name: 'fsize', group: 'Look', args: 'pixels', info: 'Size, on a short side of 1080 pixels.', example: `text("a").fsize("<200 320>")` },
  { name: 'font', group: 'Look', args: '"inter" | "anton" | "bebas" | "oswald" | "playfair" | "mono" | "caveat" | "rubik"', info: 'The typeface. anton, bebas and rubik have a single weight.', example: `text("a b c").font("<anton playfair caveat>")`, insert: '.font("anton")' },
  { name: 'weight', group: 'Look', args: '100..900', info: 'Font weight.', example: `text("a").weight(sine.range(100, 900))` },
  { name: 'color', group: 'Look', args: 'CSS colour', info: 'Strudel\'s .color(): changes when the event starts.', example: `text("a").color("<red cyan>")`, insert: '.color("<orange cyan>")' },
  { name: 'x', group: 'Look', args: '0..1', info: 'Horizontal position, 0.5 is the centre.', example: `text("a").x(saw)` },
  { name: 'y', group: 'Look', args: '0..1', info: 'Vertical position, 0.5 is the centre.', example: `text("a").y(.8)` },
  { name: 'rot', group: 'Look', args: 'turns', info: 'Rotation: 0.25 is 90° clockwise.', example: `text("a").rot(saw.slow(4))`, insert: '.rot(saw.slow(4))' },

  { name: 'enter', group: 'Animation', args: '"fade" | "up" | "down" | "left" | "right" | "drop" | "zoom" | "spin" | "flip" | "blur" | "wipe" | "scramble" | "rise" | "track" | "slam"', info: 'How each piece arrives.', example: `text("a").enter("up")`, insert: '.enter("up")' },
  { name: 'exit', group: 'Animation', args: '"fade" | "up" | "down" | "left" | "right" | "drop" | "zoom" | "spin" | "flip" | "blur" | "wipe" | "scramble" | "rise" | "track" | "slam"', info: 'How it leaves.', example: `text("a").exit("fade")`, insert: '.exit("fade")' },
  { name: 'ease', group: 'Animation', args: '"out" | "expo" | "smooth" | "linear" | "back" | "elastic" | "bounce"', info: 'Curve of entrance and exit.', example: `text("a").enter("up").ease("bounce")`, insert: '.ease("bounce")' },
  { name: 'anim', group: 'Animation', args: 'cycles', info: 'Length of entrance and exit.', example: `text("a").enter("fade").anim(.25)`, insert: '.anim(.25)' },
  { name: 'stagger', group: 'Animation', args: 'cycles', info: 'Delay between one piece and the next.', example: `text('ab').split("letters").enter("up").stagger(.05)`, insert: '.stagger(.05)' },

  { name: 'overlap', group: 'Animation', args: '0..1', info: 'How much of the exit plays over the next word: 1 is all of it.', example: `text("a b").enter("up").exit("up").overlap(1)`, insert: '.enter("rise").exit("rise").overlap(1)' },
  { name: 'motionblur', group: 'Animation', args: '0..1', info: 'Blurs what moves, like a film camera. Heavier to draw.', example: `text("a b").enter("left").motionblur(.7)`, insert: '.motionblur(.7)' },

  { name: 'tracking', group: 'Look', args: "multiples of fsize", info: 'Space between letters.', example: "text(\"hello world\").tracking(saw.range(0, .5))", insert: ".tracking(saw.range(0, .5))" },
  { name: 'stretchx', group: 'Look', args: "0.1..8", info: 'Stretches the width.', example: "text(\"hello world\").stretchx(2)", insert: ".stretchx(2)" },
  { name: 'stretchy', group: 'Look', args: "0.1..8", info: 'Stretches the height.', example: "text(\"hello world\").stretchy(2.5)", insert: ".stretchy(2.5)" },
  { name: 'skew', group: 'Look', args: "turns", info: 'Slants.', example: "text(\"hello world\").skew(.04)", insert: ".skew(.04)" },
  { name: 'outline', group: 'Look', args: "pixels", info: 'Hollow letters, outline only.', example: "text(\"hello world\").outline(4)", insert: ".outline(4)" },
  { name: 'shine', group: 'Look', args: '0..1', info: 'Metal letters crossed by a light, once per event.', example: `text("hello world").shine(1)`, insert: '.shine(1)' },
  { name: 'box', group: 'Look', args: "CSS colour", info: 'Highlight box behind.', example: "text(\"hello world\").box(\"red\")", insert: ".box(\"red\")" },
  { name: 'underline', group: 'Look', args: "CSS colour", info: 'Underline.', example: "text(\"hello world\").underline(\"orange\")", insert: ".underline(\"orange\")" },
  { name: 'ghost', group: 'Look', args: "copies", info: 'Offset copies behind (echo).', example: "text(\"hello world\").ghost(4)", insert: ".ghost(4)" },
  { name: 'extrude', group: 'Look', args: "pixels", info: 'Depth, fake 3D.', example: "text(\"hello world\").extrude(30)", insert: ".extrude(30)" },
  { name: 'wall', group: 'Composition', args: "rows", info: 'Fills the screen with repetitions.', example: "text(\"hello world\").wall(5)", insert: ".wall(5)" },
  { name: 'marquee', group: 'Composition', args: "screens per cycle", info: 'The word scrolls, repeated, without jumps.', example: "text(\"hello world\").marquee(.25)", insert: ".marquee(.25)" },
  { name: 'circle', group: 'Composition', args: "radius in pixels", info: 'Letters on a circle. Turn it with .rot().', example: "text(\"hello world\").circle(380).rot(saw.slow(4))", insert: ".circle(380).rot(saw.slow(4))" },
  { name: 'shake', group: 'Camera', args: "0..1", info: 'A hit that shakes the camera and dies out. Starts again with every event.', example: "text(\"hello world\").shake(\"0 0 0 .6\")", insert: ".shake(\"0 0 0 .6\")" },
  { name: 'camzoom', group: 'Camera', args: "0.1..6", info: 'Moves the whole picture closer or further.', example: "text(\"hello world\").camzoom(saw.range(1, 1.3))", insert: ".camzoom(saw.range(1, 1.3))" },
  { name: 'drift', group: 'Camera', args: '0..1', info: 'The camera floats slowly, as if held by hand.', example: `text("hello world").drift(.5)`, insert: '.drift(.5)' },
  { name: 'tiltx', group: '3D and media', args: "turns, max .24", info: 'Tilts in perspective around the horizontal axis.', example: "text(\"hello world\").tiltx(.15)", insert: ".tiltx(.15)" },
  { name: 'tilty', group: '3D and media', args: "turns, max .24", info: 'Turns in perspective around the vertical axis.', example: "text(\"hello world\").tilty(sine.range(-.1, .1))", insert: ".tilty(sine.range(-.1, .1))" },
  { name: 'fill', group: '3D and media', args: "file name", info: 'Picture or video inside the letters. Load the file in Media.', example: "text(\"hello\").fill(\"photo\")" },
  { name: 'knockout', group: '3D and media', args: 'CSS colour or file name', info: 'Negative space: the screen is covered and the letters are holes.', example: `text("hello").knockout("white")`, insert: '.knockout("white")' },
  { name: 'backdrop', group: '3D and media', args: "file name", info: 'Picture or video behind the words. Load the file in Media.', example: "text(\"hello\").backdrop(\"photo\")" },
  { name: 'glitch', group: 'Effects', args: '0..1', info: 'Torn bands, lost blocks and split colours, in bursts, on the whole image.', example: `text("a").glitch("0 0 0 .8")`, insert: '.glitch("0 0 0 .8")' },
  { name: 'kaleid', group: 'Effects', args: '2..24', info: 'Kaleidoscope. Reflects what is off centre: move the text with .x().', example: `text("a").x(.68).kaleid(8)`, insert: '.x(.68).kaleid(8)' },
  { name: 'glow', group: 'Effects', args: '0..1', info: 'Light spreads around bright shapes.', example: `text("a").color("orange").glow(.7)`, insert: '.glow(.7)' },
  { name: 'film', group: 'Effects', args: '0..1', info: 'Grain, darker corners and colour fringes near the edges.', example: `text("a").film(.6)`, insert: '.film(.6)' },
  { name: 'trail', group: 'Effects', args: '0..0.98', info: 'Trail. Shows on a dark background.', example: `text("a").x(sine).trail(.9)`, insert: '.trail(.9)' },

  { name: 'eachColor', group: 'Per letter', args: 'colour pattern', info: 'Colours that run along the pieces.', example: `text('abc').split("letters").eachColor("red yellow cyan")`, insert: '.eachColor("red yellow cyan")' },
  { name: 'eachWeight', group: 'Per letter', args: '100..900', info: 'Weight wave.', example: `text('abc').split("letters").eachWeight(sine.range(100, 900))`, insert: '.eachWeight(sine.range(100, 900))' },
  { name: 'eachRot', group: 'Per letter', args: 'turns', info: 'Rotation of each piece.', example: `text('abc').split("letters").eachRot(sine.range(-.05, .05))`, insert: '.eachRot(sine.range(-.05, .05))' },
  { name: 'eachScale', group: 'Per letter', args: '0..5', info: 'Size of each piece.', example: `text('abc').split("letters").eachScale(sine.range(.8, 1.2))`, insert: '.eachScale(sine.range(.8, 1.2))' },
  { name: 'eachY', group: 'Per letter', args: 'multiples of fsize', info: 'Vertical wave.', example: `text('abc').split("letters").eachY(sine.range(-.2, .2))`, insert: '.eachY(sine.range(-.2, .2))' },

  { name: 's', group: 'Sound', args: 'sound name', info: 'Plays a sound. Drums: bd sd hh oh cp cb ht lt, cr (crash), sh (shaker). Synths: sine, sawtooth, square, triangle, white, pink.', example: `s("bd sd, hh*8")` },
  { name: 'note', group: 'Sound', args: 'note names', info: 'Plays notes. Pick the synth with .s().', example: `note("c2 eb2 g2").s("sawtooth")` },
  { name: 'lpf', group: 'Sound', args: 'Hz', info: 'Low-pass filter: a darker sound.', example: `note("c2").s("sawtooth").lpf(600)` },
  { name: 'gain', group: 'Sound', args: '0..1', info: 'Volume.', example: `s("hh*8").gain(.4)` },
  { name: 'room', group: 'Sound', args: '0..1', info: 'Reverb.', example: `s("cp").room(.6)` },
  { name: 'delay', group: 'Sound', args: '0..1', info: 'Echo.', example: `s("cp").delay(.5)` },
  { name: 'setbpm', group: 'Tempo', args: 'beats per minute', info: 'Tempo. 1 cycle is 4 beats.', example: `setbpm(90)\ntext("a")` },
];
