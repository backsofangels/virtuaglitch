// In "..." and `...` (mini-notation) an apostrophe is always a parse error.
// U+02BC is a letter for the parser; same length, so source locations stay valid.
const TOKENS = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\\n])*'|("(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)/g;

export const fixApostrophes = (code: string): string =>
  code.replace(TOKENS, (token, mini) => (mini ? mini.replace(/['’]/g, 'ʼ') : token));
