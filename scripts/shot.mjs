// node scripts/shot.mjs <out> <url> [w] [h] — quick screenshot for local checks.
import { chromium } from 'playwright-core';
const [, , out, url, w = 1600, h = 900] = process.argv;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await p.goto(url); await p.waitForFunction(() => document.title === 'done', null, { timeout: 60000 }); await p.screenshot({ path: out, fullPage: true }); await b.close();
