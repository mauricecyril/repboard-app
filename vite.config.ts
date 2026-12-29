import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
const single = !!process.env.SINGLE;
/** After a build: tells the service worker which files to keep for offline use, and puts the licenses next to the site. */
const finish = { name: 'repboard-finish', apply: 'build' as const, writeBundle(o: { dir?: string }) {
  const d = o.dir!; if (single || !existsSync(`${d}/sw.js`)) return;
  const files = ['./', './manifest.webmanifest', './icon.png', ...readdirSync(`${d}/assets`).map((f) => `./assets/${f}`)];
  writeFileSync(`${d}/sw.js`, readFileSync(`${d}/sw.js`, 'utf8').replace('/*FILES*/', files.map((f) => JSON.stringify(f)).join(',')));
  writeFileSync(`${d}/licenses.txt`, ['LICENSE-EXCEPTION.md', 'THIRD-PARTY-NOTICES.md', 'LICENSE'].map((f) => readFileSync(f, 'utf8')).join('\n\n----------------------------------------\n\n'));
} };
export default defineConfig({
  base: './', define: { __SINGLE__: single, __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version) }, publicDir: single ? false : 'public', plugins: [preact(), finish, ...(single ? [viteSingleFile()] : [])],
  build: { target: 'chrome80', chunkSizeWarningLimit: 2000, assetsInlineLimit: single ? 1e8 : 4096 },
});
