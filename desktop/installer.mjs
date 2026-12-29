// Turns out/win-unpacked into a setup file. electron-builder can do this too, but only with Wine when it runs on Linux.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const here = import.meta.dirname, out = path.join(here, 'out'), app = path.join(out, 'win-unpacked'), { version } = JSON.parse(readFileSync(path.join(here, 'package.json'), 'utf8'));
const find = (dir, test, deep = 6) => { if (!deep || !existsSync(dir)) return; for (const n of readdirSync(dir)) { const f = path.join(dir, n), d = statSync(f).isDirectory(); if (!d && test(f)) return f; const r = d && find(f, test, deep - 1); if (r) return r; } };
const cache = process.env.ELECTRON_BUILDER_CACHE ?? (process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA, 'electron-builder', 'Cache') : path.join(homedir(), '.cache', 'electron-builder'));
const place = process.platform === 'win32' ? 'Bin' : process.platform === 'darwin' ? 'mac' : 'linux', nsis = process.env.MAKENSIS ?? find(cache, (f) => /^makensis(\.exe)?$/i.test(path.basename(f)) && f.split(path.sep).includes(place)) ?? 'makensis';
const files = [], dirs = [], walk = (rel) => { for (const n of readdirSync(path.join(app, rel))) { const r = path.join(rel, n); if (statSync(path.join(app, r)).isDirectory()) { walk(r); dirs.push(r); } else files.push(r); } }; walk('');
const win = (f) => `"$INSTDIR\\${f.split(path.sep).join('\\')}"`; writeFileSync(path.join(out, 'remove.nsh'), [...files.map((f) => `Delete ${win(f)}`), ...dirs.map((f) => `RMDir ${win(f)}`)].join('\n'));
const icon = find(path.join(out, '.icon-ico'), (f) => f.endsWith('.ico')), to = path.join(out, `Repboard-Setup-${version}.exe`);
const root = path.dirname(path.dirname(nsis)); execFileSync(nsis, ['-V2', `-DOUT=${to}`, `-DAPP=${app}`, `-DICON=${icon}`, `-DVERSION=${version}`, `-DREMOVE=${path.join(out, 'remove.nsh')}`, path.join(here, 'installer.nsi')], { stdio: 'inherit', env: { ...process.env, ...(existsSync(path.join(root, 'Include')) ? { NSISDIR: root } : {}) } });
console.log(to);
