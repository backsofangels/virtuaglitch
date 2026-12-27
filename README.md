<p align="center">
  <img src="docs/header.webp" alt="virtuaglitch: live coding di tipografia cinetica" />
</p>

<p align="center">
  <b><a href="https://backsofangels.github.io/virtuaglitch/">▶ Provalo nel browser</a></b>
</p>

**Scrivi codice, le parole si muovono.** virtuaglitch è tipografia cinetica dal vivo, con la sintassi dei pattern di
[Strudel](https://strudel.cc): per lyric video, visual da palco, glitch e caleidoscopi. Cambi il codice, premi
Ctrl+Invio, e il tempo non si ferma.

Niente da installare, niente account: è un sito statico.

![L'editor a sinistra, l'uscita a destra](docs/app.png)

![Negativo, muro di contorni, onde per lettera, eco](docs/gallery.png)

## Primi passi

Incolla nell'editor e premi **Ctrl+Invio**:

```js
setbpm(120)                              // 1 ciclo = 4 battiti
text("<NON DORMIRE>*2")
  .fsize("<200 320>")                    // pixel su uno schermo alto 1080
  .weight(sine.range(100, 900).slow(2))  // 100..900
  .glitch("0 0 0 .8")                    // 0..1
```

Ogni valore può essere un numero, un pattern (`"<200 320>"`) o un segnale (`sine`, `saw`).
Per più testi insieme, una riga `$: text(...)` per ciascuno.

| Tasto | Azione |
|---|---|
| Ctrl+Invio | applica il codice senza fermare il clock |
| Ctrl+. | ferma tutto |
| PagGiù / PagSu | riga successiva / precedente del brano (vanno bene anche i telecomandi da presentazione) |
| Ctrl+Maiusc+H | nasconde o mostra il codice, resta solo l'uscita |

Se il codice ha un errore, resta in onda la versione precedente.

## Cosa si può fare

La lista completa, con un esempio per funzione, è nella scheda **Reference** del sito.

| Cosa | Funzioni |
|---|---|
| Testo | `text` `line` `split` `block` `font` |
| Aspetto | `fsize` `weight` `color` `x` `y` `rot` `tracking` `stretchx` `stretchy` `skew` `outline` `box` `underline` `ghost` `extrude` |
| Composizione | `wall` `marquee` `circle` |
| Animazione | `enter` `exit` `ease` `anim` `stagger` |
| Effetti | `glitch` `kaleid` `trail` |
| Camera | `shake` `camzoom` |
| 3D e media | `tiltx` `tilty` `fill` `backdrop` `knockout` |
| Per lettera | `eachColor` `eachWeight` `eachRot` `eachScale` `eachY` |
| Tempo | `setbpm` |

### Lettere, parole, righe

```js
text('NON DORMIRE\nANCORA')   // \n va a capo (solo in '...')
  .split("letters")           // letters, words, lines
  .enter("up")                // fade, up, down, left, right, drop, zoom, spin, flip, blur, wipe, scramble
  .exit("spin")
  .stagger(.02)               // ritardo tra un pezzo e il successivo, in cicli
```

Entrata e uscita durano 1/8 di ciclo (meno negli eventi brevi): si cambia con `.anim()`. La curva si sceglie con
`.ease()`: `out`, `linear`, `back`, `elastic`, `bounce`. Se `stagger` è troppo alto viene ridotto, così tutte le
lettere fanno in tempo a comparire.

### Valori diversi per ogni lettera

```js
text('SVEGLIA').split("letters")
  .eachColor("red yellow cyan")          // colore
  .eachWeight(sine.range(100, 900))      // peso
  .eachRot(sine.range(-.05, .05))        // giri, sommati a .rot()
  .eachScale(sine.range(.8, 1.2))        // grandezza
  .eachY(sine.range(-.2, .2))            // spostamento, in multipli di fsize
```

Il pezzo numero i di n legge il pattern al tempo `t + i/n`: un ciclo del pattern copre tutto il testo e i valori
scorrono lungo le lettere. Con `.fast(2)` l'onda si ripete due volte, con `.slow(2)` una metà.

### Font

```js
text("a b c").font("<anton playfair caveat>")   // inter, anton, bebas, oswald, playfair, mono, caveat, rubik
```

### Forma, composizione, camera, 3D

```js
text("CIAO")
  .tracking(.3)              // spazio tra lettere, in multipli di fsize
  .stretchx(.8).stretchy(2)  // tirata
  .skew(.05)                 // inclinata, in giri
  .outline(4)                // solo contorno, in pixel
  .box("red")                // evidenziatore dietro (.underline("orange"))
  .ghost(4)                  // eco (.extrude(30): spessore)

text("SUONA").wall(5).marquee(.2)        // righe ripetute che scorrono
text('GIRA CON ME · ').circle(400).rot(saw.slow(4))
text("ORA").tiltx(.15).tilty(sine.range(-.1, .1))          // prospettiva, max .24 giri
text("BUM").shake("0 0 0 .6").camzoom(saw.range(1, 1.3))   // muove tutta l'inquadratura
```

### Colore, rotazione, caleidoscopio, scia

```js
text("GLITCH")
  .color("<orange cyan>")   // colori CSS, è il .color() di Strudel
  .rot(saw)                 // giri: 0.25 = 90° in senso orario
  .kaleid(8)                // spicchi a specchio, 0 = spento (max 24)
  .trail(.9)                // scia, 0..0.98
  .x(.68)                   // il caleidoscopio riflette ciò che è fuori centro
```

`.x()` e `.y()` vanno da 0 a 1 (0.5 è il centro). `glitch`, `kaleid` e `trail` si applicano a tutta l'immagine,
con il valore più alto tra le parole visibili.

### Immagini e video

Caricali nella scheda **Media**; ognuno prende un nome ricavato dal file.

```js
text("CITTA").font("anton").fsize(500).fill("skyline")   // dentro le lettere
text("ORA").backdrop("skyline")                          // dietro, attenuato
text("VUOTO").fsize(600).knockout("white")               // negativo: schermo pieno, lettere bucate
text("VUOTO").knockout("skyline").backdrop("mare")       // nei buchi si vede lo sfondo
```

I video girano in muto e in ciclo. I file restano solo in quel browser: **non** viaggiano con link o file progetto.
Se manca un file le parole si disegnano normali e sotto compare il nome mancante.

### Testo del brano

Scrivi il testo nella scheda **Brano**, una riga per volta; ` / ` va a capo dentro la riga.
Nel codice `line` è la riga corrente: l'entrata riparte a ogni cambio di riga, l'uscita non si applica.

```js
text(line).block(.9)          // ogni riga larga il 90% dello schermo
  .split("words").enter("up")
  .ease("bounce")
  .anim(.25)
  .stagger(.05)
```

Con `.block()` la grandezza la decide la larghezza; se le righe non stanno in altezza si rimpiccioliscono.

## Parole e frasi

| Scrivi | Risultato |
|---|---|
| `"NON DORMIRE"` | mini-notazione: due eventi |
| `"NON_DORMIRE"` | un evento, `_` diventa spazio |
| `'Non dormire, mai!'` | testo letterale, un evento |
| `cat('uno!', 'due?')` | una frase per ciclo |

Accenti e apostrofi funzionano in `"..."`. In `'...'` usa `’` o `\'`.
In `"..."` la punteggiatura ha il significato di Strudel (`!` ripete, `?` toglie a caso, `,` sovrappone,
`|` sceglie, `:` crea una lista): per scriverla usa `'...'`.

## Differenze da Strudel

Le funzioni di virtuaglitch leggono il valore a ogni frame, non solo all'inizio dell'evento: così `sine` anima una
parola mentre è sullo schermo. Fa eccezione `.color()`, che è quello di Strudel. Si usa `fsize` perché `size` in
Strudel è il riverbero.

## Schede sotto l'editor

| Scheda | Cosa fa |
|---|---|
| Brano | testo della canzone, riga corrente |
| Pattern | esempi pronti e i tuoi salvati (nuovo, duplica, elimina); "Lavoro precedente" recupera l'ultimo lavoro sostituito da un caricamento, uno solo |
| Effetti | un clic aggiunge l'effetto al codice |
| Media | immagini e video da usare nelle lettere, attorno o come sfondo |
| Reference | tutte le funzioni aggiunte, con ricerca |
| Export | progetto in file `.json`, link da condividere, PNG del fotogramma |
| Impostazioni | carattere, numeri di riga, a capo; formato 16:9, 9:16 o 1:1 e sfondo; nascondi il codice |

Un clic sulla scheda aperta la richiude e lascia spazio all'editor.

Codice, testo, pattern e impostazioni restano nel browser: non sono un backup, per quello scarica il progetto.

> [!CAUTION]
> Il codice è JavaScript e gira nella pagina. **Leggi un link o un file ricevuto da altri prima di premere Applica.**
> Il link contiene tutto il progetto, testo del brano compreso.

## Limite lampeggi

> [!WARNING]
> Riduce il rischio per chi è fotosensibile, ma **non è una certificazione**.

Attivo di default: se l'immagine cambierebbe più di 3 volte al secondo tra chiaro e scuro (o sul rosso saturo),
trattiene il frame precedente. I cambiamenti su una piccola area (meno di 4 celle su 64: per esempio due lettere
singole alla dimensione predefinita) non vengono contati e passano. Anche movimenti rapidi su tutto lo schermo
(caleidoscopio con `rot`) contano come lampeggi: l'immagine va a scatti.

## Sviluppo

Serve Node 24.

```sh
npm install       # dipendenze
npm run dev       # in locale: http://localhost:5173
npm test          # test
npm run build     # controllo dei tipi e build statica in dist/
npm run preview   # prova la build in locale
```

- `src/engine`: dal codice a "cosa disegnare al tempo t" (nessun DOM)
- `src/render`: testo su canvas 2D, immagini e video, prospettiva, shader WebGL2, limite lampeggi
- `src/ui`: editor, pulsanti, tasti, schede (`panel.ts`), salvataggio (`store.ts`), esempi e reference (`library.ts`)

TypeScript e Vite, senza framework. Ogni push su `main` esegue test e build e pubblica su GitHub Pages
(`.github/workflows/pages.yml`).

## Licenza

[AGPL-3.0-or-later](LICENSE). Font sotto [SIL OFL 1.1](public/fonts-OFL.txt): Inter nel repository, Anton,
Bebas Neue, Oswald, Playfair Display, Space Mono, Caveat e Rubik Glitch dai pacchetti Fontsource.
