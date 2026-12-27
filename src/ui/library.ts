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
    name: 'Lyric video',
    code: `setbpm(90)

text(line).block(.85)
  .split("words").enter("up").ease("bounce").anim(.25).stagger(.05)
  .eachColor("white yellow")
`,
    song: `non dormire / ancora
l'alba è già / qui
resta con me`,
  },
  {
    name: 'Lettere a onda',
    code: `setbpm(60)

text("<SVEGLIA ADESSO>").fsize(300)
  .split("letters").enter("up").exit("fade").stagger(.02)
  .eachColor("red orange yellow cyan")
  .eachWeight(sine.range(100, 900))
  .eachY(sine.range(-.15, .15))
`,
    song: '',
  },
  {
    name: 'Caleidoscopio',
    code: `text("<GIRA SOGNA>")
  .color("<orange cyan>")
  .fsize(260).x(.68).kaleid("<6 8>")
`,
    song: '',
  },
  {
    name: 'Scia',
    code: `text("scia").fsize(240)
  .x(sine.range(.25, .75)).y(sine.range(.35, .65).fast(2))
  .trail(.93)
`,
    song: '',
  },
  {
    name: 'Trailer',
    code: `setbpm(120)

$: text("<QUESTA [E LA] TUA STORIA>").font("anton").fsize(saw.range(300, 360))
  .enter("<zoom wipe drop scramble>").anim(.1).shake("<0 [.5 0] 0 0>")

$: text("<~ ~ ~ ADESSO>").y(.82).fsize(90).box("red").enter("left").anim(.1)
`,
    song: '',
  },
  {
    name: 'Muro',
    code: `text("SUONA").font("anton").fsize(220).wall(5).marquee(.15).outline("<0 3>")
`,
    song: '',
  },
  {
    name: 'Cerchio',
    code: `$: text('GIRA INTORNO A ME · ').font("bebas").fsize(110).circle(400).rot(saw.slow(4))

$: text("ORA").font("playfair").fsize(260).tilty(sine.range(-.12, .12).slow(2)).extrude(36).color("orange")
`,
    song: '',
  },
];

export interface Entry {
  name: string;
  group: 'Testo' | 'Aspetto' | 'Composizione' | 'Animazione' | 'Effetti' | 'Camera' | '3D e media' | 'Per lettera' | 'Tempo';
  args: string;
  info: string;
  example: string;
  insert?: string; // present: listed among the effects, added at the cursor
}

export const REFERENCE: Entry[] = [
  { name: 'text', group: 'Testo', args: 'parole', info: 'Crea le parole. "..." è mini-notazione, \'...\' è testo letterale.', example: `text("NON DORMIRE")` },
  { name: 'line', group: 'Testo', args: '', info: 'La riga corrente del brano. PagGiù passa alla successiva.', example: `text(line)` },
  { name: 'split', group: 'Testo', args: '"letters" | "words" | "lines"', info: 'Divide il testo in pezzi animati uno per uno.', example: `text('ciao').split("letters")`, insert: '.split("letters")' },
  { name: 'block', group: 'Testo', args: '0..1', info: 'Ogni riga si allarga fino a questa parte dello schermo.', example: `text('uno\\ndue').block(.9)`, insert: '.block(.9)' },

  { name: 'fsize', group: 'Aspetto', args: 'pixel', info: 'Grandezza, sul lato corto di 1080 pixel.', example: `text("a").fsize("<200 320>")` },
  { name: 'font', group: 'Aspetto', args: '"inter" | "anton" | "bebas" | "oswald" | "playfair" | "mono" | "caveat" | "rubik"', info: 'Il carattere. anton, bebas e rubik hanno un solo peso.', example: `text("a b c").font("<anton playfair caveat>")`, insert: '.font("anton")' },
  { name: 'weight', group: 'Aspetto', args: '100..900', info: 'Peso del font.', example: `text("a").weight(sine.range(100, 900))` },
  { name: 'color', group: 'Aspetto', args: 'colore CSS', info: 'Il .color() di Strudel: cambia all\'inizio dell\'evento.', example: `text("a").color("<red cyan>")`, insert: '.color("<orange cyan>")' },
  { name: 'x', group: 'Aspetto', args: '0..1', info: 'Posizione orizzontale, 0.5 è il centro.', example: `text("a").x(saw)` },
  { name: 'y', group: 'Aspetto', args: '0..1', info: 'Posizione verticale, 0.5 è il centro.', example: `text("a").y(.8)` },
  { name: 'rot', group: 'Aspetto', args: 'giri', info: 'Rotazione: 0.25 sono 90° in senso orario.', example: `text("a").rot(saw.slow(4))`, insert: '.rot(saw.slow(4))' },

  { name: 'enter', group: 'Animazione', args: '"fade" | "up" | "down" | "left" | "right" | "drop" | "zoom" | "spin" | "flip" | "blur" | "wipe" | "scramble"', info: 'Come arriva ogni pezzo.', example: `text("a").enter("up")`, insert: '.enter("up")' },
  { name: 'exit', group: 'Animazione', args: '"fade" | "up" | "down" | "left" | "right" | "drop" | "zoom" | "spin" | "flip" | "blur" | "wipe" | "scramble"', info: 'Come se ne va.', example: `text("a").exit("fade")`, insert: '.exit("fade")' },
  { name: 'ease', group: 'Animazione', args: '"out" | "linear" | "back" | "elastic" | "bounce"', info: 'Curva di entrata e uscita.', example: `text("a").enter("up").ease("bounce")`, insert: '.ease("bounce")' },
  { name: 'anim', group: 'Animazione', args: 'cicli', info: 'Durata di entrata e uscita.', example: `text("a").enter("fade").anim(.25)`, insert: '.anim(.25)' },
  { name: 'stagger', group: 'Animazione', args: 'cicli', info: 'Ritardo tra un pezzo e il successivo.', example: `text('ab').split("letters").enter("up").stagger(.05)`, insert: '.stagger(.05)' },

  { name: 'tracking', group: 'Aspetto', args: "multipli di fsize", info: "Spazio tra le lettere.", example: "text(\"ciao mondo\").tracking(saw.range(0, .5))", insert: ".tracking(saw.range(0, .5))" },
  { name: 'stretchx', group: 'Aspetto', args: "0.1..8", info: "Tira in larghezza.", example: "text(\"ciao mondo\").stretchx(2)", insert: ".stretchx(2)" },
  { name: 'stretchy', group: 'Aspetto', args: "0.1..8", info: "Tira in altezza.", example: "text(\"ciao mondo\").stretchy(2.5)", insert: ".stretchy(2.5)" },
  { name: 'skew', group: 'Aspetto', args: "giri", info: "Inclina.", example: "text(\"ciao mondo\").skew(.04)", insert: ".skew(.04)" },
  { name: 'outline', group: 'Aspetto', args: "pixel", info: "Lettere vuote, solo il contorno.", example: "text(\"ciao mondo\").outline(4)", insert: ".outline(4)" },
  { name: 'box', group: 'Aspetto', args: "colore CSS", info: "Riquadro evidenziatore dietro.", example: "text(\"ciao mondo\").box(\"red\")", insert: ".box(\"red\")" },
  { name: 'underline', group: 'Aspetto', args: "colore CSS", info: "Sottolineatura.", example: "text(\"ciao mondo\").underline(\"orange\")", insert: ".underline(\"orange\")" },
  { name: 'ghost', group: 'Aspetto', args: "copie", info: "Copie sfalsate dietro (eco).", example: "text(\"ciao mondo\").ghost(4)", insert: ".ghost(4)" },
  { name: 'extrude', group: 'Aspetto', args: "pixel", info: "Spessore, finto 3D.", example: "text(\"ciao mondo\").extrude(30)", insert: ".extrude(30)" },
  { name: 'wall', group: 'Composizione', args: "righe", info: "Riempie lo schermo di ripetizioni.", example: "text(\"ciao mondo\").wall(5)", insert: ".wall(5)" },
  { name: 'marquee', group: 'Composizione', args: "schermi per ciclo", info: "La parola scorre ripetuta, senza salti.", example: "text(\"ciao mondo\").marquee(.25)", insert: ".marquee(.25)" },
  { name: 'circle', group: 'Composizione', args: "raggio in pixel", info: "Lettere su un cerchio. Ruotalo con .rot().", example: "text(\"ciao mondo\").circle(380).rot(saw.slow(4))", insert: ".circle(380).rot(saw.slow(4))" },
  { name: 'shake', group: 'Camera', args: "0..1", info: "Trema tutta l'inquadratura.", example: "text(\"ciao mondo\").shake(\"0 0 0 .6\")", insert: ".shake(\"0 0 0 .6\")" },
  { name: 'camzoom', group: 'Camera', args: "0.1..6", info: "Avvicina o allontana tutta l'inquadratura.", example: "text(\"ciao mondo\").camzoom(saw.range(1, 1.3))", insert: ".camzoom(saw.range(1, 1.3))" },
  { name: 'tiltx', group: '3D e media', args: "giri, max .24", info: "Inclina in prospettiva attorno all'asse orizzontale.", example: "text(\"ciao mondo\").tiltx(.15)", insert: ".tiltx(.15)" },
  { name: 'tilty', group: '3D e media', args: "giri, max .24", info: "Ruota in prospettiva attorno all'asse verticale.", example: "text(\"ciao mondo\").tilty(sine.range(-.1, .1))", insert: ".tilty(sine.range(-.1, .1))" },
  { name: 'fill', group: '3D e media', args: "nome di un file", info: "Immagine o video dentro le lettere. Carica il file in Media.", example: "text(\"ciao\").fill(\"foto\")" },
  { name: 'knockout', group: '3D e media', args: 'colore CSS o nome di un file', info: 'Spazio negativo: lo schermo si copre e le lettere sono buchi.', example: `text("ciao").knockout("white")`, insert: '.knockout("white")' },
  { name: 'backdrop', group: '3D e media', args: "nome di un file", info: "Immagine o video dietro le parole. Carica il file in Media.", example: "text(\"ciao\").backdrop(\"foto\")" },
  { name: 'glitch', group: 'Effetti', args: '0..1', info: 'Fasce spostate e colori separati, su tutta l\'immagine.', example: `text("a").glitch("0 0 0 .8")`, insert: '.glitch("0 0 0 .8")' },
  { name: 'kaleid', group: 'Effetti', args: '2..24', info: 'Caleidoscopio. Riflette ciò che è fuori centro: sposta il testo con .x().', example: `text("a").x(.68).kaleid(8)`, insert: '.x(.68).kaleid(8)' },
  { name: 'trail', group: 'Effetti', args: '0..0.98', info: 'Scia. Si vede su sfondo scuro.', example: `text("a").x(sine).trail(.9)`, insert: '.trail(.9)' },

  { name: 'eachColor', group: 'Per lettera', args: 'pattern di colori', info: 'Colori che scorrono lungo i pezzi.', example: `text('abc').split("letters").eachColor("red yellow cyan")`, insert: '.eachColor("red yellow cyan")' },
  { name: 'eachWeight', group: 'Per lettera', args: '100..900', info: 'Onda di peso.', example: `text('abc').split("letters").eachWeight(sine.range(100, 900))`, insert: '.eachWeight(sine.range(100, 900))' },
  { name: 'eachRot', group: 'Per lettera', args: 'giri', info: 'Rotazione di ogni pezzo.', example: `text('abc').split("letters").eachRot(sine.range(-.05, .05))`, insert: '.eachRot(sine.range(-.05, .05))' },
  { name: 'eachScale', group: 'Per lettera', args: '0..5', info: 'Grandezza di ogni pezzo.', example: `text('abc').split("letters").eachScale(sine.range(.8, 1.2))`, insert: '.eachScale(sine.range(.8, 1.2))' },
  { name: 'eachY', group: 'Per lettera', args: 'multipli di fsize', info: 'Onda verticale.', example: `text('abc').split("letters").eachY(sine.range(-.2, .2))`, insert: '.eachY(sine.range(-.2, .2))' },

  { name: 'setbpm', group: 'Tempo', args: 'battiti al minuto', info: 'Tempo. 1 ciclo sono 4 battiti.', example: `setbpm(90)\ntext("a")` },
];
