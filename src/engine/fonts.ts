// The names accepted by .font(), all under the SIL Open Font License. min/max: the weights the file really has.
export const FONTS = {
  inter: { family: 'Inter VF', min: 100, max: 900 },
  anton: { family: 'Anton', min: 400, max: 400 },
  bebas: { family: 'Bebas Neue', min: 400, max: 400 },
  oswald: { family: 'Oswald Variable', min: 200, max: 700 },
  playfair: { family: 'Playfair Display Variable', min: 400, max: 900 },
  mono: { family: 'Space Mono', min: 400, max: 700 },
  caveat: { family: 'Caveat Variable', min: 400, max: 700 },
  rubik: { family: 'Rubik Glitch', min: 400, max: 400 },
} as const;
export type FontName = keyof typeof FONTS;
