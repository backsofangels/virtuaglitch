import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // works under any GitHub Pages path
  build: { target: 'es2022' },
});
