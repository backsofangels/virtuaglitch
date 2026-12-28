// Draws the words of one frame on the 2D canvas that the final shader then reads.
import { FONTS } from '../engine/fonts';
import { EASES, layout, type Piece } from '../engine/layout';
import { NUMBERS, type NumberEffect } from '../engine/effects';
import type { Moment, Word } from '../engine/scene';
import type { Media, Picture } from './media';
import { cameraAt } from './camera';
import { createSolid, type Solid } from './solid';

// asking for a weight the file does not have would make the browser fake a bold
const cssFont = ({ font, fsize }: Word, weight: number) => {
  const { family, min, max } = FONTS[font];
  return `${Math.round(Math.min(max, Math.max(min, weight)))} ${fsize}px "${family}"`;
};

const FAINT = 1 / 255; // below this a piece is not visible, but would cost as much as the others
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
  // cut, filled or solid words are drawn apart first: the letters, and what goes behind them
  const face = document.createElement('canvas');
  const faceCtx = face.getContext('2d')!;
  const under = document.createElement('canvas');
  const underCtx = under.getContext('2d')!;
  // the instants of a solid word, averaged
  const mean = document.createElement('canvas');
  // where wide blurs are made, in small
  const small = document.createElement('canvas');
  const smallCtx = small.getContext('2d')!;
  const measureCtx = document.createElement('canvas').getContext('2d')!;
  // solid words, with their motion blur already in, for the current frame
  const solids = new Map<Word, HTMLCanvasElement>();
  const spare: HTMLCanvasElement[] = [];
  // negative space: one sheet over the screen, with the words cut out of it
  const sheet = document.createElement('canvas');
  const sheetCtx = sheet.getContext('2d')!;
  let solid: ReturnType<typeof createSolid> | undefined;
  let used = new Set<string>();
  let missing = '';

  // a loaded file wins over a colour of the same name
  const isColour = (value: string) => !media.get(value) && CSS.supports('color', value);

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
    if (piece.blur && piece.blur > 0.3) {
      // the browser blurs the whole canvas unless told where the letters are
      const { a, b } = ctx.getTransform(); // blur is in pixels of the canvas, the rest in those of the word
      const extra = (piece.blur * 3) / Math.max(0.01, Math.hypot(a, b)) + (word.outline ?? 0) + word.fsize * 0.5;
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
      // room for accents and outline, so nothing pops in when the mask goes away
      const half = word.fsize * 0.65 + (word.outline ?? 0);
      ctx.beginPath();
      ctx.rect(-1e4, -half, 2e4, half * 2);
      ctx.clip();
      ctx.translate(0, piece.mask * half * 2);
    }
  }

  /** The current colour, uncovered up to a soft edge that is hotter than the rest. */
  function uncover(ctx: CanvasRenderingContext2D, [from, to]: [number, number], width: number, soft: number, heat = 65) {
    const color = String(ctx.fillStyle);
    // the same colour without opacity: plain "transparent" is black and would dirty the edge
    const clear = color.startsWith('#') ? `${color.slice(0, 7)}00` : color.startsWith('rgba') ? color.replace(/[\d.]+\)$/, '0)') : 'transparent';
    const hot = `color-mix(in srgb, ${color} ${100 - heat}%, white)`;
    const entering = from === 0;
    const full = width + 2 * soft;
    // on the way out the picture is mirrored: it empties from the left
    const [start, end] = entering ? [-full / 2, full / 2] : [full / 2, -full / 2];
    const gradient = ctx.createLinearGradient(start, 0, end, 0);
    const edge = soft + (entering ? to : 1 - from) * (width + soft);
    const stop = (at: number, c: string) => gradient.addColorStop(Math.min(1, Math.max(0, at / full)), c);
    stop(edge - 2.4 * soft, color);
    stop(edge - soft, hot);
    stop(edge, clear);
    return gradient;
  }

  /** One copy of the word around the current origin. */
  function pieces(ctx: CanvasRenderingContext2D, word: Word, list: Piece[], mode: Mode) {
    const base = { letterSpacing: ctx.letterSpacing, textAlign: ctx.textAlign, textBaseline: ctx.textBaseline, fillStyle: ctx.fillStyle };
    for (const piece of list) {
      if (piece.alpha < FAINT) continue;
      ctx.save();
      ctx.font = cssFont(word, piece.weight ?? word.weight);
      if (piece.color) ctx.fillStyle = piece.color;
      ctx.globalAlpha *= mode === 'cut' ? Math.ceil(piece.alpha) : piece.alpha;
      const { width: w, height: h } = ctx.canvas;
      const matrix = ctx.getTransform();
      place(ctx, word, piece);
      // a wide blur has no detail: made 2, 4, 8... times smaller it looks the same and costs far less.
      // what is left is always under 6, so the call below does not come back here
      const shrink = 2 ** Math.floor(Math.log2((piece.blur ?? 0) / 3));
      if (shrink > 1) {
        // one size for all: changing it for every letter is slower than the blur
        if (small.width !== Math.ceil(w / 2) || small.height !== Math.ceil(h / 2)) Object.assign(small, { width: Math.ceil(w / 2), height: Math.ceil(h / 2) });
        const [sw, sh] = [Math.ceil(w / shrink), Math.ceil(h / shrink)];
        smallCtx.resetTransform();
        smallCtx.clearRect(0, 0, sw + 1, sh + 1);
        for (const name of ['letterSpacing', 'textAlign', 'textBaseline', 'fillStyle'] as const) (smallCtx as any)[name] = base[name];
        smallCtx.setTransform(new DOMMatrix().scale(1 / shrink).multiply(matrix));
        pieces(smallCtx, word, [{ ...piece, alpha: 1, blur: piece.blur! / shrink }], mode);
        ctx.filter = 'none';
        ctx.resetTransform();
        ctx.drawImage(small, 0, 0, sw, sh, 0, 0, sw * shrink, sh * shrink);
        ctx.restore();
        continue;
      }
      // the inside of an outline is always cut whole: the contour alone carries the soft edge
      if (piece.reveal && mode !== 'cut') {
        // generous around the text: script fonts stick out of their measured width
        const width = ctx.measureText(piece.text).width + word.fsize * 0.4;
        ctx.fillStyle = uncover(ctx, piece.reveal, width, word.fsize * 0.45);
      }
      if (mode === 'stroke') {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = word.outline! * 2;
        ctx.lineJoin = 'round';
        ctx.strokeText(piece.text, 0, 0);
      } else ctx.fillText(piece.text, 0, 0);
      ctx.restore();
    }
  }

  /** Highlight box and underline, behind the letters. */
  function marks(ctx: CanvasRenderingContext2D, word: Word, list: Piece[]) {
    for (const piece of list) {
      if (piece.alpha < FAINT) continue;
      ctx.save();
      ctx.font = cssFont(word, piece.weight ?? word.weight);
      place(ctx, word, piece);
      const width = ctx.measureText(piece.text).width;
      const size = word.fsize;
      ctx.globalAlpha *= piece.alpha;
      const bar = (color: string, pad: number, top: number, height: number) => {
        ctx.fillStyle = 'transparent'; // kept if the colour is not valid CSS
        ctx.fillStyle = color;
        const full = width + pad * 2;
        if (piece.reveal) ctx.fillStyle = uncover(ctx, piece.reveal, full, size * 0.45, 0);
        ctx.fillRect(-full / 2, top, full, height);
      };
      if (word.box) bar(word.box, size * 0.12, -size * 0.55, size * 1.1);
      if (word.underline) bar(word.underline, 0, size * 0.48, size * 0.09);
      ctx.restore();
    }
  }

  /** Box, underline and echo. */
  function behind(ctx: CanvasRenderingContext2D, word: Word, list: Piece[]) {
    if (word.box || word.underline) marks(ctx, word, list);
    const copies = Math.round(word.ghost ?? 0);
    for (let i = copies; i > 0; i--) {
      ctx.save();
      ctx.globalAlpha = 0.45 * (1 - (i - 1) / copies) ** 2;
      ctx.translate(0, -i * word.fsize * 0.17);
      pieces(ctx, word, list, 'fill');
      ctx.restore();
    }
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
    const [camera, earlier] = [cameraAt(now), cameraAt(then)];
    const travel =
      Math.hypot(camera.x - earlier.x, camera.y - earlier.y) + ((Math.abs(camera.rot - earlier.rot) + Math.abs(camera.zoom - earlier.zoom)) * w) / 2;
    let most = 1;
    let blurred = 0;
    now.words.forEach((word, index) => {
      const old = then.words[index];
      const [list, before] = [arrange(measureCtx, word, w, h), arrange(measureCtx, old, w, h)];
      const far = (key: NumberEffect) => Math.abs((word[key] ?? NUMBERS[key][0]) - (old[key] ?? NUMBERS[key][0]));
      const reach = Math.max(word.circle ?? 0, ...list.map((piece) => Math.abs(piece.dx) + (piece.text.length * word.fsize * piece.scale) / 3));
      const whole =
        travel +
        Math.hypot((word.x - old.x) * w, (word.y - old.y) * h) +
        (Math.abs(word.rot - old.rot) * 2 * Math.PI + far('stretchx') + far('stretchy') + far('tracking') + Math.abs(word.fsize / old.fsize - 1)) * reach +
        Math.abs((word.marquee ?? 0) * (now.cycle - then.cycle)) * w;
      list.forEach((piece, i) => {
        const o = before[i];
        if (!o || piece.alpha < FAINT) return;
        if ((piece.blur ?? 0) > 0.3) blurred++;
        const size = (piece.text.length * word.fsize) / 2;
        const moved =
          whole +
          Math.hypot(piece.dx - o.dx, piece.dy - o.dy) +
          (Math.abs(piece.scale - o.scale) + Math.abs(piece.rot - o.rot) * 2 * Math.PI) * size +
          Math.abs((piece.sy ?? 1) - (o.sy ?? 1)) * word.fsize * piece.scale +
          Math.abs((piece.mask ?? 0) - (o.mask ?? 0)) * 1.3 * word.fsize * piece.scale +
          (Math.abs((piece.spacing ?? 0) - (o.spacing ?? 0)) * piece.text.length) / 2;
        // a blurred piece hides wider gaps
        most = Math.max(most, moved / Math.max(4, Math.min(piece.blur ?? 0, o.blur ?? 0) * 1.5));
      });
    });
    // blurred letters are the slow ones, and hide the gaps by themselves
    return Math.min(Math.ceil(most), Math.max(5, 16 - blurred));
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

  const isSolid = (word: Word) => !!(word.tiltx || word.tilty || word.extrude || word.shine);
  const hasBehind = (word: Word) => !!(word.box || word.underline || word.ghost);

  /** How the word is lit and turned. The light crosses it once per event, or once per cycle. */
  function solidLook(word: Word, w: number, h: number): Solid {
    // where the lines are once everything has arrived
    const list = arrange(measureCtx, { ...word, enter: undefined, exit: undefined, each: undefined }, w, h);
    const crowd = word.wall || word.marquee;
    const unit = word.fsize * Math.max(0.1, ...list.map((p) => p.scale)) * (word.stretchy ?? 1);
    const lines = word.text.split('\n').map((line) => measureCtx.measureText(line).width);
    const half = crowd ? w / 2 : word.circle || ((word.block ? word.block * w : Math.max(...lines)) / 2) * (word.stretchx ?? 1);
    // waits for the entrance, then crosses and leaves a pause
    const period = Math.min(1, Math.max(0.25, word.duration));
    const t = word.age >= word.duration ? 1 : Math.min(1, Math.max(0, (((word.age % period) / period) - 0.1) / 0.65));
    return {
      tiltx: word.tiltx ?? 0,
      tilty: word.tilty ?? 0,
      depth: word.extrude ?? 0,
      metal: word.shine ?? 0,
      unit,
      x: crowd ? 0 : (word.x - 0.5) * w,
      y: crowd ? 0 : (word.y - 0.5) * h,
      light: (EASES.smooth(t) * 2 - 1) * (half / unit + 1.2),
    };
  }

  const clean = (canvas: HTMLCanvasElement, w: number, h: number) => {
    const ctx = canvas.getContext('2d')!;
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    else ctx.clearRect(0, 0, w, h);
    return ctx;
  };

  /** The letters alone, flat, on the `face` canvas. */
  function flat(word: Word, inside: Picture | undefined, cycle: number, w: number, h: number) {
    clean(face, w, h);
    if (word.outline) {
      // thick stroke, then the letters cut out of it: variable fonts overlap their own contours
      paint(faceCtx, word, cycle, w, h, (c, one, list) => pieces(c, one, list, 'stroke'));
      faceCtx.globalCompositeOperation = 'destination-out';
      paint(faceCtx, word, cycle, w, h, (c, one, list) => pieces(c, one, list, 'cut'));
    } else paint(faceCtx, word, cycle, w, h, (c, one, list) => pieces(c, one, list, 'fill'));
    if (inside) {
      faceCtx.globalCompositeOperation = 'source-in';
      cover(faceCtx, inside, w, h);
    }
    faceCtx.globalCompositeOperation = 'source-over';
    return face;
  }

  /** Solid words are slow: with motion blur, the instants are averaged flat and made solid once. */
  function prepare(moments: Moment[], w: number, h: number) {
    solids.clear();
    let count = 0;
    moments[0].words.forEach((word, index) => {
      if (!isSolid(word)) return;
      const inside = word.fill ? picture(word.fill) : undefined;
      const canvas = (spare[count++] ??= document.createElement('canvas'));
      const ctx = clean(canvas, w, h);
      const look = solidLook(word, w, h);
      const render = (solid ??= createSolid());
      const average = (one: (moment: Moment) => HTMLCanvasElement) => {
        if (moments.length < 2) return one(moments[0]);
        const sum = clean(mean, w, h);
        sum.globalCompositeOperation = 'lighter';
        sum.globalAlpha = 1 / moments.length;
        for (const moment of moments) sum.drawImage(one(moment), 0, 0);
        return mean;
      };
      if (hasBehind(word)) {
        const back = average((moment) => {
          clean(under, w, h);
          paint(underCtx, moment.words[index], moment.cycle, w, h, behind);
          return under;
        });
        ctx.drawImage(render(back, { ...look, depth: 0, metal: 0 }), 0, 0);
      }
      ctx.drawImage(render(average((moment) => flat(moment.words[index], inside, moment.cycle, w, h)), look), 0, 0);
      for (const moment of moments) solids.set(moment.words[index], canvas);
    });
  }

  function draw(ctx: CanvasRenderingContext2D, word: Word, cycle: number, w: number, h: number) {
    const inside = word.fill ? picture(word.fill) : undefined;
    const done = solids.get(word);
    if (done) return ctx.drawImage(done, 0, 0);
    if (hasBehind(word)) paint(ctx, word, cycle, w, h, behind);
    if (word.outline || inside) ctx.drawImage(flat(word, inside, cycle, w, h), 0, 0);
    else paint(ctx, word, cycle, w, h, (c, one, list) => pieces(c, one, list, 'fill'));
  }

  /** Draws the sheet for the knockout words, and returns the words that could not be cut from it. */
  function negative(ctx: CanvasRenderingContext2D, words: Word[], cycle: number, w: number, h: number) {
    const value = words.find((word) => word.knockout)?.knockout;
    if (!value) return words;
    const flood = isColour(value);
    const image = flood ? undefined : picture(value);
    if (!flood && !image) return words; // not there yet: plain words, never a black screen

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
    prepare,
    /** Returns the name of a file the code asks for and is not loaded, or ''. */
    frame(ctx: CanvasRenderingContext2D, words: Word[], cycle: number, w: number, h: number, background: string) {
      used = new Set();
      missing = '';
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      const camera = cameraAt({ words, cycle });
      ctx.translate(w / 2 + camera.x, h / 2 + camera.y);
      ctx.rotate(camera.rot);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-w / 2, -h / 2);
      const behind = words.find((word) => word.backdrop)?.backdrop;
      const flood = !!behind && isColour(behind);
      const scenery = behind && !flood ? picture(behind) : undefined;
      if (flood) {
        ctx.save();
        ctx.resetTransform(); // a colour has no edges to show
        ctx.fillStyle = behind;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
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
