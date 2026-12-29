import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
const single = !!process.env.SINGLE;
export default defineConfig({
  base: './', define: { __SINGLE__: single, __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version) }, publicDir: single ? false : 'public', plugins: [preact(), ...(single ? [viteSingleFile()] : [])],
  build: { target: 'chrome80', chunkSizeWarningLimit: 2000, assetsInlineLimit: single ? 1e8 : 4096 },
});
