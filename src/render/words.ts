// Draws the words of one frame on the 2D canvas that the final shader then reads.
import { FONTS } from '../engine/fonts';
import { layout, type Piece } from '../engine/layout';
import { NUMBERS, type NumberEffect } from '../engine/effects';
import type { Moment, Word } from '../engine/scene';
import type { Media, Picture } from './media';
import { createPerspective } from './perspective';

// asking for a weight the file does not have would make the browser fake a bold
const cssFont = ({ font, fsize }: Word, weight: number) => {
  const { family, min, max } = FONTS[font];
  return `${Math.round(Math.min(max, Math.max(min, weight)))} ${fsize}px "${family}"`;
};

const MAX_TILES = 30; // per row: a tiny word repeated must not freeze the page

const ready = (picture?: Picture) =>
  !!picture && (picture instanceof HTMLVideoElement ? picture.readyState >= 2 : picture.complete && picture.naturalWidth > 0);

/** Fills the whole area with the picture, cropping what does not fit. */
function cover(ctx: CanvasRenderingContext2D, picture: Picture, w: number, h: number) {
  const pw = picture instanceof HTMLVideoElement ? picture.videoWidth : picture.naturalWidth;
  const ph = picture instanceof HTMLVideoElement ? picture.videoHeight : picture.naturalHeight;
  const k = Math.max(w / pw, h / ph);
  ctx.drawImage(picture, (w - pw * k) / 2, (h - ph * k) / 2, pw * k, ph * k);
}

export function createWordPainter(media: Media) {
  // cut, filled or tilted words are drawn apart first: the letters, and what goes behind them
  const face = document.createElement('canvas');
  const faceCtx = face.getContext('2d')!;
  const under = document.createElement('canvas');
  const underCtx = under.getContext('2d')!;
  // the depth of one fading piece
  const solid = document.createElement('canvas');
  const solidCtx = solid.getContext('2d')!;
  // negative space: one sheet over the screen, with the words cut out of it
  const sheet = document.createElement('canvas');
  const sheetCtx = sheet.getContext('2d')!;
  let perspective: ReturnType<typeof createPerspective> | undefined;
  let used = new Set<string>();
  let missing = '';

  function picture(name: string) {
    used.add(name);
    const found = media.get(name);
    if (found instanceof HTMLVideoElement && found.paused) found.play().catch(() => {});
    if (!found) missing = name;
    return ready(found) ? found : undefined;
  }

  // fill: the letters. stroke: a thick contour. cut: the inside, removed at full strength even while fading
  type Mode = 'fill' | 'stroke' | 'cut';

  /** Moves the origin to the piece, the same way for its letters and for what is behind them. */
  function place(ctx: CanvasRenderingContext2D, word: Word, piece: Piece) {
    ctx.translate(piece.dx, piece.dy);
    ctx.rotate(piece.rot * 2 * Math.PI);
    ctx.scale(piece.scale, piece.scale * (piece.sy ?? 1));
    // shortcut: Safari has no canvas filter, there blur is just the fade
    if (piece.blur) {
      // the browser blurs the whole canvas unless told where the letters are
      const extra = (piece.blur * 3) / Math.max(0.01, piece.scale) + (word.outline ?? 0) + (word.extrude ?? 0) + word.fsize * 0.5;
      const half = ctx.measureText(piece.text).width / 2 + (Math.abs(piece.spacing ?? 0) * piece.text.length) / 2 + extra;
      ctx.beginPath();
      ctx.rect(-half, -word.fsize * 0.5 - extra, half * 2, word.fsize + extra * 2);
      ctx.clip();
      ctx.filter = `blur(${piece.blur}px)`;
    }
    if (piece.spacing) {
      ctx.letterSpacing = `${parseFloat(ctx.letterSpacing) + piece.spacing}px`;
      ctx.translate(piece.spacing / 2, 0); // centred text counts the space after the last letter too
    }
    if (piece.mask !== undefined) {
      // room for accents, outline and depth, so nothing pops in when the mask goes away
      const extra = (word.outline ?? 0) + (word.extrude ?? 0);
      const half = word.fsize * 0.65 + extra;
      ctx.beginPath();
      ctx.rect(-1e4, -half, 2e4, half * 2);
      ctx.clip();
      ctx.translate(0, piece.mask * half * 2);
    }
  }

  /** One copy of the word around the current origin, `depth` pixels of extrusion behind it. */
  function pieces(ctx: CanvasRenderingContext2D, word: Word, list: Piece[], mode: Mode, depth = 0) {
    for (const piece of list) {
      ctx.save();
      ctx.font = cssFont(word, piece.weight ?? word.weight);
      if (piece.color) ctx.fillStyle = piece.color;
      ctx.globalAlpha *= mode === 'cut' ? Math.ceil(piece.alpha) : piece.alpha;
      place(ctx, word, piece);
      if (piece.reveal) {
        // generous around the text: script fonts stick out of their measured width
        const width = ctx.measureText(piece.text).width + word.fsize * 0.4;
        const [from, to] = piece.reveal;
        ctx.beginPath();
        ctx.rect((from - 0.5) * width, -word.fsize, (to - from) * width, word.fsize * 2);
        ctx.clip();
      }
      if (mode === 'stroke') {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = word.outline! * 2;
        ctx.lineJoin = 'round';
        ctx.strokeText(piece.text, 0, 0);
      } else if (depth) {
        ctx.fillStyle = `color-mix(in srgb, ${ctx.fillStyle} 40%, black)`;
        if (ctx.globalAlpha === 1) for (let d = depth; d > 0; d -= 3) ctx.fillText(piece.text, d, d);
        else {
          // overlapping copies would add up to a solid block: join them first, then fade them as one
          const { width, height } = ctx.canvas;
          if (solid.width !== width || solid.height !== height) Object.assign(solid, { width, height });
          solidCtx.resetTransform();
          solidCtx.clearRect(0, 0, width, height);
          solidCtx.setTransform(ctx.getTransform());
          for (const key of ['font', 'letterSpacing', 'textAlign', 'textBaseline', 'fillStyle'] as const) (solidCtx as any)[key] = ctx[key];
          for (let d = depth; d > 0; d -= 3) solidCtx.fillText(piece.text, d, d);
          ctx.resetTransform();
          ctx.drawImage(solid, 0, 0);
        }
      } else ctx.fillText(piece.text, 0, 0);
      ctx.restore();
    }
  }

  /** Highlight box and underline, behind the letters. */
  function marks(ctx: CanvasRenderingContext2D, word: Word, list: Piece[]) {
    for (const piece of list) {
      ctx.save();
      ctx.font = cssFont(word, piece.weight ?? word.weight);
      place(ctx, word, piece);
      const width = ctx.measureText(piece.text).width;
      const [from, to] = piece.reveal ?? [0, 1];
      const size = word.fsize;
      ctx.globalAlpha *= piece.alpha;
      const bar = (color: string, pad: number, top: number, height: number) => {
        ctx.fillStyle = 'transparent'; // kept if the colour is not valid CSS
        ctx.fillStyle = color;
        const full = width + pad * 2;
        ctx.fillRect(-full / 2 + from * full, top, (to - from) * full, height);
      };
      if (word.box) bar(word.box, size * 0.12, -size * 0.55, size * 1.1);
      if (word.underline) bar(word.underline, 0, size * 0.48, size * 0.09);
      ctx.restore();
    }
  }

  /** Box, underline, echo and extrusion. */
  function behind(ctx: CanvasRenderingContext2D, word: Word, list: Piece[]) {
    if (word.box || word.underline) marks(ctx, word, list);
    const copies = Math.round(word.ghost ?? 0);
    for (let i = copies; i > 0; i--) {
      ctx.save();
      ctx.globalAlpha = 0.5 * (1 - (i - 1) / copies);
      ctx.translate(-i * word.fsize * 0.07, -i * word.fsize * 0.07);
      pieces(ctx, word, list, 'fill');
      ctx.restore();
    }
    if (word.extrude) pieces(ctx, word, list, 'fill', word.extrude);
  }

  type Layer = (ctx: CanvasRenderingContext2D, word: Word, list: Piece[]) => void;

  /** Sets the font of the word and returns its pieces. */
  function arrange(ctx: CanvasRenderingContext2D, word: Word, w: number, h: number) {
    ctx.font = cssFont(word, word.weight);
    ctx.letterSpacing = `${(word.tracking ?? 0) * word.fsize}px`;
    return layout(word, (text) => ctx.measureText(text).width, { w, h });
  }

  /** How many instants the motion between two moments with the same words needs, so that the copies do not show. */
  function steps(now: Moment, then: Moment, w: number, h: number) {
    let most = 1;
    now.words.forEach((word, index) => {
      const old = then.words[index];
      const [list, before] = [arrange(solidCtx, word, w, h), arrange(solidCtx, old, w, h)];
      const far = (key: NumberEffect) => Math.abs((word[key] ?? NUMBERS[key][0]) - (old[key] ?? NUMBERS[key][0]));
      const reach = Math.max(word.circle ?? 0, ...list.map((piece) => Math.abs(piece.dx) + (piece.text.length * word.fsize * piece.scale) / 3));
      const whole =
        Math.hypot((word.x - old.x) * w, (word.y - old.y) * h) +
        (Math.abs(word.rot - old.rot) * 2 * Math.PI + far('stretchx') + far('stretchy') + far('tracking') + Math.abs(word.fsize / old.fsize - 1)) * reach +
        (far('camzoom') * w) / 2 +
        Math.abs((word.marquee ?? 0) * (now.cycle - then.cycle)) * w;
      list.forEach((piece, i) => {
        const o = before[i];
        if (!o || !piece.alpha) return;
        const size = (piece.text.length * word.fsize) / 2;
        const moved =
          whole +
          Math.hypot(piece.dx - o.dx, piece.dy - o.dy) +
          (Math.abs(piece.scale - o.scale) + Math.abs(piece.rot - o.rot) * 2 * Math.PI) * size +
          Math.abs((piece.sy ?? 1) - (o.sy ?? 1)) * word.fsize * piece.scale +
          (Math.abs((piece.mask ?? 0) - (o.mask ?? 0)) * 1.3 + Math.abs((piece.reveal?.[0] ?? 0) - (o.reveal?.[0] ?? 0))) * word.fsize * piece.scale +
          (Math.abs((piece.spacing ?? 0) - (o.spacing ?? 0)) * piece.text.length) / 2;
        // a blurred piece hides wider gaps
        most = Math.max(most, moved / Math.max(4, Math.min(piece.blur ?? 0, o.blur ?? 0) * 1.5));
      });
    });
    return Math.ceil(most);
  }

  /** Runs a layer on the word and its repetitions, at their places on a canvas of size w x h. */
  function paint(ctx: CanvasRenderingContext2D, word: Word, cycle: number, w: number, h: number, layer: Layer) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff'; // kept if the colour is not valid CSS
    ctx.fillStyle = word.color;
    const spacing = (word.tracking ?? 0) * word.fsize;
    const list = arrange(ctx, word, w, h);

    const lines = word.text.split('\n');
    const widest = word.block ? word.block * w : Math.max(...lines.map((line) => ctx.measureText(line).width));
    const cell = widest * (word.stretchx ?? 1) + word.fsize * 0.4;
    const repeat = (word.wall || word.marquee) && cell > 1;
    const rows = word.wall ? Array.from({ length: Math.round(word.wall) }, (_, i) => ((i + 0.5) * h) / Math.round(word.wall!)) : [word.y * h];

    rows.forEach((y, row) => {
      // alternate rows run the other way
      const travel = cycle * (word.marquee ?? 0) * w * (row % 2 ? -1 : 1) + (row % 2 ? cell / 2 : 0);
      let places = [word.x * w];
      if (repeat) {
        const first = ((((word.x * w + travel) % cell) + cell) % cell) - cell;
        places = Array.from({ length: Math.min(MAX_TILES, Math.ceil((w - first) / cell) + 1) }, (_, i) => first + i * cell);
      }
      for (const x of places) {
        ctx.save();
        // text is centred including the spacing after its last letter
        ctx.translate(x + spacing / 2, y);
        ctx.rotate(word.rot * 2 * Math.PI);
        ctx.transform(1, 0, -Math.tan((word.skew ?? 0) * 2 * Math.PI), 1, 0, 0);
        ctx.scale(word.stretchx ?? 1, word.stretchy ?? 1);
        layer(ctx, word, list);
        ctx.restore();
      }
    });
    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, word: Word, cycle: number, w: number, h: number) {
    const inside = word.fill ? picture(word.fill) : undefined;
    const tilted = word.tiltx || word.tilty;
    const letters: Layer = (c, one, list) => pieces(c, one, list, 'fill');
    if (!word.outline && !inside && !tilted)
      return paint(ctx, word, cycle, w, h, (c, one, list) => {
        behind(c, one, list);
        letters(c, one, list);
      });

    for (const canvas of [face, under]) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    faceCtx.clearRect(0, 0, w, h);
    underCtx.clearRect(0, 0, w, h);
    paint(underCtx, word, cycle, w, h, behind);
    if (word.outline) {
      // thick stroke, then the letters cut out of it: variable fonts overlap their own contours
      paint(faceCtx, word, cycle, w, h, (c, one, list) => pieces(c, one, list, 'stroke'));
      faceCtx.globalCompositeOperation = 'destination-out';
      paint(faceCtx, word, cycle, w, h, (c, one, list) => pieces(c, one, list, 'cut'));
    } else paint(faceCtx, word, cycle, w, h, letters);
    if (inside) {
      faceCtx.globalCompositeOperation = 'source-in';
      cover(faceCtx, inside, w, h);
    }
    faceCtx.globalCompositeOperation = 'source-over';
    underCtx.drawImage(face, 0, 0);
    ctx.drawImage(tilted ? (perspective ??= createPerspective())(under, word.tiltx ?? 0, word.tilty ?? 0) : under, 0, 0);
  }

  /** Draws the sheet for the knockout words, and returns the words that could not be cut from it. */
  function negative(ctx: CanvasRenderingContext2D, words: Word[], cycle: number, w: number, h: number) {
    const value = words.find((word) => word.knockout)?.knockout;
    if (!value) return words;
    // a loaded file wins over a colour of the same name
    const isColour = !media.get(value) && CSS.supports('color', value);
    const image = isColour ? undefined : picture(value);
    if (!isColour && !image) return words; // not there yet: plain words, never a black screen

    if (sheet.width !== w || sheet.height !== h) {
      sheet.width = w;
      sheet.height = h;
    }
    sheetCtx.resetTransform();
    sheetCtx.globalCompositeOperation = 'source-over';
    // the sheet stays still and covers the screen, the camera moves only the holes
    if (image) cover(sheetCtx, image, w, h);
    else {
      sheetCtx.fillStyle = value;
      sheetCtx.fillRect(0, 0, w, h);
    }
    sheetCtx.setTransform(ctx.getTransform());
    sheetCtx.globalCompositeOperation = 'destination-out';
    for (const word of words) if (word.knockout) draw(sheetCtx, word, cycle, w, h);
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(sheet, 0, 0);
    ctx.restore();
    return words.filter((word) => !word.knockout);
  }

  return {
    steps,
    /** Returns the name of a file the code asks for and is not loaded, or ''. */
    frame(ctx: CanvasRenderingContext2D, words: Word[], cycle: number, w: number, h: number, background: string) {
      used = new Set();
      missing = '';
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      // the camera moves the whole picture: the strongest shake and zoom win
      const shake = Math.max(0, ...words.map((word) => word.shake ?? 0)) * 80;
      const zoom = words.reduce((z, word) => (Math.abs((word.camzoom ?? 1) - 1) > Math.abs(z - 1) ? word.camzoom! : z), 1);
      const jolt = (seed: number) => ((Math.abs(Math.sin(Math.floor(cycle * 48) * seed) * 43758.5453) % 1) - 0.5) * shake;
      ctx.translate(w / 2 + jolt(12.9898), h / 2 + jolt(78.233));
      ctx.scale(zoom, zoom);
      const drift = Math.max(0, ...words.map((word) => word.drift ?? 0));
      if (drift) {
        // slow waves that never line up, slightly closer so that a backdrop keeps covering the edges
        const wave = (speed: number, phase: number) => Math.sin(cycle * speed + phase) + 0.5 * Math.sin(cycle * speed * 2.3 + phase * 2);
        ctx.translate(wave(1.1, 0) * drift * 20, wave(1.4, 2) * drift * 14);
        ctx.rotate(wave(0.8, 4) * drift * 0.009);
        ctx.scale(1 + drift * 0.08, 1 + drift * 0.08);
      }
      ctx.translate(-w / 2, -h / 2);
      const behind = words.find((word) => word.backdrop)?.backdrop;
      const scenery = behind ? picture(behind) : undefined;
      if (scenery) {
        ctx.save();
        // shortcut: fixed dimming so text stays readable, add a control if a show wants it brighter
        ctx.globalAlpha = 0.55;
        cover(ctx, scenery, w, h);
        ctx.restore();
      }
      // words without knockout go on top of the sheet
      for (const word of negative(ctx, words, cycle, w, h)) draw(ctx, word, cycle, w, h);
      ctx.restore();
      // videos nobody is showing do not need to decode
      for (const name of media.names()) {
        const other = media.get(name);
        if (!used.has(name) && other instanceof HTMLVideoElement && !other.paused) other.pause();
      }
      return missing;
    },
  };
}
