// Ready-made patterns and the reference. A test runs every example, so they cannot go stale.
import type { Saved } from './store';

// Each one has to show its best within a second or two: words from the first beat, sound, an even tempo.
export const EXAMPLES: Saved[] = [
  {
    name: 'White rabbit',
    code: `setbpm(120)

$: s("bd*4").gain(.7)
$: s("~ cp").room(.4).gain(.35)
$: s("hh*8").gain("[.1 .25]*4")
$: note("a1 a1 [a1 c2] g1").struct("[~ x x x]*4").s("sawtooth")
  .lpf(sine.range(300, 1400).slow(4)).decay(.12).sustain(.2).gain(.4)

$: text("<FOLLOW THE WHITE RABBIT>*2").weight(900).tracking(-.04).fsize("<380 520 460 420>*2")
  .enter("scramble").ease("linear").anim(.12).color("<#8dffb0 #8dffb0 white #8dffb0>*2")
  .glitch("<0 [0 .8] 0 [.4 .9]>").camzoom(saw.range(1, 1.06).fast(2))
  .motionblur(.5).glow(.6).film(.7)
$: text('THE SIGNAL IS OPEN').font("mono").fsize(26).tracking(.3).y(.9).color("#4f9a68")
`,
    song: '',
  },
  {
    name: 'Hands up',
    code: `setbpm(128)

$: s("bd*4").gain(.65).duck("2:3").duckattack(.18).duckdepth(.8)
$: s("[~ oh]*4").gain(.2)
$: s("~ cp ~ cp").room(.2).gain(.35)
$: note("<a1 f1 c2 g1>").struct("[~ x x x]*4").s("sawtooth").lpf(600).decay(.12).sustain(.3).gain(.4).orbit(3)
$: note("<[a3,c4,e4] [f3,a3,c4] [g3,c4,e4] [g3,b3,d4]>").s("supersaw").lpf(2600).room(.4).gain(.24).orbit(2)

$: text("<HANDS_UP ALL_NIGHT FEEL_IT DON'T_STOP>*2").weight(900).tracking(-.06).block(.9)
  .split("letters").enter("rise").exit("rise").overlap(1)
  .ease("expo").anim(.16).stagger(.01)
  .color("#0c0720").backdrop("#5b3dff").camzoom(saw.range(1.06, 1).fast(4))
  .motionblur(.6).film(.5)
`,
    song: '',
  },
  {
    name: 'Steel trailer',
    code: `setbpm(100)

$: s("bd ~ ~ ~").room(.5).gain(.55)
$: s("<~ cr>").room(.5).gain(.3)
$: note("<a1 a1 f1 g1>").s("supersaw").lpf(500).attack(.05).release(.4).gain(.25)

$: text("<BUILT_TO FALL MADE_TO RISE>").font("anton").fsize("<430 620 430 620>")
  .enter("<slam wipe>").exit("wipe").ease("expo").anim(.25)
  .shine(1).extrude(60).tilty(sine.range(-.05, .05).slow(4)).tiltx(-.02)
  .shake("<1 .4>").camzoom(saw.range(1, 1.05))
  .motionblur(.6).glow(.5).film(.7)
`,
    song: '',
  },
  {
    name: 'Liquid gold',
    code: `setbpm(76)

$: note("<[d3,a3,f4] [bb2,f3,d4] [g2,d3,bb3] [a2,e3,c4]>").s("supersaw")
  .lpf(800).attack(.3).release(.6).room(.8).gain(.28)
$: s("bd ~ ~ ~").room(.6).gain(.4)
$: note("[d5 a4 f4 a4]").s("triangle").decay(.3).sustain(0).delay(.5).room(.7).gain(.2)

$: text("<Desire Midas Forever>").font("playfair").weight(800).fsize("<470 470 380>")
  .enter("blur").exit("blur").ease("smooth").anim(.3).overlap(1)
  .color("#ffb45e").shine(1).extrude(24)
  .tilty(sine.range(-.045, .045).slow(3)).tiltx(sine.range(-.02, .03).slow(5))
  .glow(.5).film(.6).drift(.4)
`,
    song: '',
  },
  {
    name: 'Opening titles',
    code: `setbpm(80)

$: note("<[a2,e3,c4] [f2,c3,a3] [c3,g3,e4] [g2,d3,b3]>").s("supersaw")
  .lpf(900).attack(.3).release(.6).room(.8).gain(.3)
$: s("bd ~ ~ ~").room(.7).gain(.6)

$: text("<IN_A_WORLD OF_NOISE ONE_VOICE REMAINS>").weight(300).fsize(120)
  .tracking(saw.range(.32, .42))
  .split("letters").enter("<track blur>").exit("<blur track>")
  .ease("expo").anim(.4).stagger(.02).overlap(1)
  .color("#f1e9dc").motionblur(.7).glow(.7).film(.8).drift(.5)
`,
    song: '',
  },
  {
    name: 'Lyric video',
    code: `setbpm(104)

$: s("bd ~ bd ~").gain(.6)
$: s("~ cp ~ cp").room(.4).gain(.3)
$: s("hh*8").gain("[.08 .2]*4")
$: note("<[a3,c4,e4] [f3,a3,c4] [c3,g3,e4] [g3,b3,d4]>").s("supersaw").lpf(1100).release(.3).room(.5).gain(.22)
$: note("<a1 f1 c2 g1>*1").struct("x ~ x x").s("sawtooth").lpf(500).gain(.35)

// PgDn: next line. The words are in the Song tab
$: text(line).weight(850).tracking(-.045).block(.5)
  .split("words").enter("rise").exit("rise")
  .ease("expo").anim(.3).stagger(.04)
  .color("#ffd9b8").backdrop("#2a120d").camzoom(sine.range(1, 1.04).slow(2))
  .motionblur(.6).film(.6).drift(.4)
`,
    song: `don't fall / asleep
the sunrise is / almost here
stay with me
one more song / one more night`,
  },
  {
    name: 'Filament',
    code: `setbpm(96)

$: s("bd ~ sd ~").room(.3).gain(.42)
$: s("sh*8").gain("[.1 .2]*4")
$: note("<[e3,g3,b3,d4] [a2,g3,c4,e4]>").s("triangle").room(.6).release(.3).gain(.32)
$: note("<e2 a1>").struct("x ~ [~ x] x").s("sawtooth").lpf(400).gain(.35)

$: text("<OPEN MIDNIGHT>").weight(190).fsize("<470 270>").tracking(.04)
  .color("<#ff5a4d #ffb35c>").enter("wipe").exit("fade").ease("smooth").anim(.3)
  .glow(1).film(.7).drift(.4)
$: text("ALL_NIGHT_LONG").font("mono").fsize(34).y(.82).tracking(.6)
  .split("letters").eachColor("[#8fb4ff!7 #1c2740]/2")
`,
    song: '',
  },
  {
    name: 'Kaleidoscope',
    code: `setbpm(110)

$: s("bd*4").gain(.45)
$: s("[~ hh]*4").gain(.25)
$: note("[a3 c4 e4 g4 a4 g4 e4 c4]*2").s("triangle").decay(.12).sustain(0).delay(.5).room(.5).gain(.28)
$: note("<a1 f1>").struct("x*4").s("sawtooth").lpf(sine.range(200, 900).slow(4)).decay(.2).sustain(.2).gain(.28)

$: text("<SPIN DREAM>/2").weight(sine.range(100, 900).slow(8)).fsize(210)
  .wall(5).marquee(.06).rot(saw.slow(32)).kaleid("<10 14>/2")
  .color("<#ff7a4a #7f8cff>/2").trail(.85).glow(.5).film(.5)
`,
    song: '',
  },
  {
    name: 'Vortex',
    code: `setbpm(120)

$: s("bd*4").gain(.5)
$: s("[~ oh]*4").gain(.18)
$: note("<a1 a1 c2 g1>").struct("[~ x x x]*4").s("sawtooth").lpf(700).decay(.1).sustain(.3).gain(.3)

$: text('FALL INTO THE SOUND · '.repeat(4)).weight(800).fsize(62).circle(485).rot(saw.slow(12)).tiltx(.15).color("#3f3a8c")
$: text('FALL INTO THE SOUND · '.repeat(4)).weight(700).fsize(50).circle(390).rot(saw.slow(-9)).tiltx(.15).color("#7a62e8")
$: text('FALL INTO THE SOUND · '.repeat(3)).weight(600).fsize(51).circle(300).rot(saw.slow(7)).tiltx(.15).color("#c4a6ff")

$: text("<LET GO>").weight(900).tracking(-.05).fsize(190)
  .enter("rise").exit("rise").overlap(1).ease("expo").anim(.3)
  .glow(.6).film(.6).drift(.6)
`,
    song: '',
  },
  {
    name: 'Loud poster',
    code: `setbpm(124)

$: s("bd*4").gain(.5)
$: s("~ cp ~ [cp cp]").gain(.3)
$: s("cb(3,8)").gain(.2)
$: note("c2(5,8)").s("square").lpf(500).decay(.12).sustain(.1).gain(.28)

// the letters are holes in a sheet of colour
$: text(cat('PLAY IT\\nLOUD', 'TURN IT\\nUP').slow(2)).weight(900).tracking(-.07).block(.8)
  .enter("rise").exit("rise").overlap(1).ease("expo").anim(.4).motionblur(.5)
  .knockout("#d9d2c3").film(.5)
`,
    song: '',
  },
  {
    name: 'Wall of sound',
    code: `setbpm(126)

$: s("bd*4").gain(.55)
$: s("[~ hh]*4").gain(.25)
$: s("~ cp").room(.3).gain(.35)
$: note("<a1 c2 d2 f2>").struct("x(5,8)").s("sawtooth").lpf(800).decay(.15).sustain(.2).gain(.4)

$: text("<LOUD LOUDER>").weight(900).tracking(-.06).fsize(250).wall(5).marquee("<.2 -.2>").color("#26262c")
$: text("<PLAY IT REALLY LOUD>*2").weight(900).tracking(-.07).fsize("<520 700 400 560>*2").color("#d9ff43")
  .enter("track").ease("expo").anim(.14).shake(.5)
  .motionblur(.6).film(.5)
`,
    song: '',
  },
  {
    name: 'Letter wave',
    code: `setbpm(100)

$: s("bd ~ bd ~, ~ sh*2 ~ sh*2").gain(.42)
$: note("<[c4 e4 g4 b4] [a3 c4 e4 g4] [f3 a3 c4 e4] [g3 b3 d4 f4]>*2").s("triangle").decay(.2).sustain(.1).delay(.4).room(.5).gain(.34)
$: note("<c2 a1 f1 g1>").struct("x ~ x ~").s("triangle").gain(.45)

$: text("<WAKE_UP SUNRISE>").tracking(-.02).block(.88).split("letters")
  .enter("rise").exit("rise").overlap(1).ease("expo").anim(.35).stagger(.025)
  .eachWeight(sine.range(100, 900)).color("#ffd9a0").backdrop("#0f3a30")
  .film(.5)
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
  { name: 'shine', group: 'Look', args: '0..1', info: 'Polished metal with bevelled edges, crossed by a light once per event.', example: `text("hello world").shine(1)`, insert: '.shine(1)' },
  { name: 'box', group: 'Look', args: "CSS colour", info: 'Highlight box behind.', example: "text(\"hello world\").box(\"red\")", insert: ".box(\"red\")" },
  { name: 'underline', group: 'Look', args: "CSS colour", info: 'Underline.', example: "text(\"hello world\").underline(\"orange\")", insert: ".underline(\"orange\")" },
  { name: 'ghost', group: 'Look', args: "copies", info: 'Fading copies that rise behind (echo).', example: "text(\"hello world\").ghost(4)", insert: ".ghost(4)" },
  { name: 'extrude', group: 'Look', args: "pixels", info: 'Solid 3D letters, with lit sides. Tilt them to see more.', example: "text(\"hello world\").extrude(30)", insert: ".extrude(30)" },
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
  { name: 'backdrop', group: '3D and media', args: "colour or file name", info: 'Colour, picture or video behind the words. Load files in Media.', example: "text(\"hello\").backdrop(\"#1f2cff\")" },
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
