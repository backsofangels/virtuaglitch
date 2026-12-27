// Strudel ships no type definitions
declare module '@strudel/*';
declare module 'superdough';

declare module '*?raw' {
  const text: string;
  export default text;
}
