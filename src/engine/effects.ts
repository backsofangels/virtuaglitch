// The numeric effects added to .font, .enter and friends: [neutral value, min, max]
export const NUMBERS = {
  tracking: [0, -0.3, 3], // letter spacing, in multiples of fsize
  stretchx: [1, 0.1, 8],
  stretchy: [1, 0.1, 8],
  skew: [0, -0.2, 0.2], // turns
  outline: [0, 0, 40], // pixels: hollow letters
  wall: [0, 0, 12], // rows of repeated words
  marquee: [0, -8, 8], // screen widths per cycle
  shake: [0, 0, 1], // camera
  shine: [0, 0, 1], // polished metal, and a light that crosses it
  camzoom: [1, 0.1, 6], // camera
  circle: [0, 0, 900], // radius in pixels
  ghost: [0, 0, 12], // trailing copies
  extrude: [0, 0, 120], // depth in pixels
  tiltx: [0, -0.24, 0.24], // turns, in perspective
  tilty: [0, -0.24, 0.24],
  overlap: [0, 0, 1], // share of the exit that plays over the next word
  motionblur: [0, 0, 1], // shutter
  glow: [0, 0, 1],
  film: [0, 0, 1], // grain, vignette, colour fringes
  drift: [0, 0, 1], // camera held by hand
} as const;
export type NumberEffect = keyof typeof NUMBERS;

// values passed through as text: a CSS colour, or the name of a loaded file
export const STRINGS = ['box', 'underline', 'fill', 'backdrop', 'knockout'] as const;
export type StringEffect = (typeof STRINGS)[number];

export type Effects = Partial<Record<NumberEffect, number> & Record<StringEffect, string>>;
