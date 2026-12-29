// Repboard for Windows, Mac and Linux: the same app in its own window, with the local network, Bluetooth and a second screen.
const { app, BrowserWindow, ipcMain, Menu, net, powerSaveBlocker, protocol, screen, session, shell } = require('electron');
const { hostname } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { Net } = require('./net.cjs');

const HOME = 'app://repboard/index.html', WWW = path.join(__dirname, 'www');
// `npm start` runs from the source folder, where the built app is one level up.
const root = app.isPackaged ? WWW : path.join(__dirname, '..', 'dist');
const icon = path.join(root, 'icon.png'), ours = (u) => { try { const x = new URL(u); return x.protocol === 'app:' && x.host === 'repboard'; } catch { return false; } };
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.setAppUserModelId('app.repboard.desktop');
// The coach voice and heart rate sensors are switched off by default on Linux.
if (process.platform === 'linux') { app.commandLine.appendSwitch('enable-speech-dispatcher'); app.commandLine.appendSwitch('enable-experimental-web-platform-features'); /* Phones and small boards without WebGL 2, such as the first PinePhone, draw the coach in software. Only our own pages are ever loaded. */ app.commandLine.appendSwitch('enable-unsafe-swiftshader'); }
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null, awake = null, choose = null;
const send = (type, data) => { if (win && !win.isDestroyed()) win.webContents.send('rep', type, data); };
const lan = new Net(send), name = () => hostname().replace(/\.local$/, '') || 'Computer';
const web = { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false };

function tvMode(on) { if (!win) return; lan.stopHost(); lan.syncStop(); lan.scan(false); lan.drop(); void win.loadURL(on ? HOME + '?tv=1' : HOME); win.setFullScreen(on); menu(on); }
function menu(tv = false) {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Repboard', submenu: [...(process.platform === 'darwin' ? [{ role: 'about' }, { type: 'separator' }] : []), { label: tv ? 'Leave TV mode' : 'Use this computer as a TV', accelerator: 'CmdOrCtrl+T', click: () => tvMode(!tv) }, { type: 'separator' }, ...(process.platform === 'darwin' ? [{ role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }] : []), { role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }] },
  ]));
}
const does = {
  keepAwake(on) { if (on && awake === null) awake = powerSaveBlocker.start('prevent-display-sleep'); else if (!on && awake !== null) { powerSaveBlocker.stop(awake); awake = null; } },
  startHost: () => lan.startHost(name()), hostSend: (s) => lan.hostSend(String(s)), scan: (on) => lan.scan(!!on), connect: (id) => lan.connect(String(id)), disconnect: () => lan.disconnect(), linkSend: (s) => lan.linkSend(String(s)),
  syncStart: (n) => lan.syncStart(String(n).slice(0, 60)), syncOpen: (p) => lan.syncOpen(String(p)), syncSend: (c, s) => lan.syncSend(Number(c), String(s)), syncClose: (c) => lan.syncClose(Number(c)), syncStop: () => lan.syncStop(),
  btPick: (id) => { const f = choose; choose = null; f?.(String(id ?? '')); }, tvMode: (on) => tvMode(!!on),
};
const mine = (e) => win && e.sender === win.webContents && e.senderFrame && ours(e.senderFrame.url);
ipcMain.on('rep', (e, n, a) => { if (mine(e) && Object.hasOwn(does, n) && Array.isArray(a)) does[n](...a); });
ipcMain.on('rep-name', (e) => { e.returnValue = name(); });

function guard(w) {
  w.webContents.on('will-navigate', (e, u) => { if (!ours(u)) e.preventDefault(); });
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (ours(url)) {
      // The TV screen goes to the second display when there is one.
      const here = screen.getDisplayMatching(win.getBounds()), other = screen.getAllDisplays().find((d) => d.id !== here.id), b = other?.workArea;
      return { action: 'allow', overrideBrowserWindowOptions: { ...(b ? { x: b.x, y: b.y, width: b.width, height: b.height, fullscreen: true } : { width: 1280, height: 720 }), title: 'Repboard TV', icon, backgroundColor: '#17191c', autoHideMenuBar: true, webPreferences: web } };
    }
    if (/^https:/.test(url)) void shell.openExternal(url); return { action: 'deny' };
  });
  w.webContents.on('did-create-window', guard);
}
function open() {
  win = new BrowserWindow({ width: 1280, height: 860, minWidth: 320, minHeight: 320, title: 'Repboard', icon, backgroundColor: '#17191c', autoHideMenuBar: true, webPreferences: web });
  guard(win); win.on('closed', () => { win = null; app.quit(); });
  // Sensors keep appearing while the page shows the list, and the user picks one there.
  win.webContents.on('select-bluetooth-device', (e, list, done) => { e.preventDefault(); choose = done; send('bt', list.map((d) => ({ id: d.deviceId, name: d.deviceName }))); });
  menu(); if (process.argv.includes('--tv')) tvMode(true); else void win.loadURL(HOME);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  void app.whenReady().then(() => {
    protocol.handle('app', (r) => {
      const u = new URL(r.url), f = path.normalize(path.join(root, decodeURIComponent(u.pathname)));
      return u.host === 'repboard' && f.startsWith(root + path.sep) ? net.fetch(pathToFileURL(f).href) : new Response('', { status: 404 });
    });
    const ok = new Set(['media', 'notifications', 'screen-wake-lock', 'fullscreen']);
    session.defaultSession.setPermissionRequestHandler((w, p, done, d) => done(ours(w.getURL()) && ok.has(p) && !(d.mediaTypes ?? []).includes('video')));
    session.defaultSession.setPermissionCheckHandler((_, p, origin) => ours(origin) && (ok.has(p) || p === 'bluetooth'));
    open();
  });
  app.on('window-all-closed', () => app.quit());
  let bye = false; app.on('before-quit', (e) => { if (bye) return; bye = true; e.preventDefault(); void lan.close().finally(() => app.quit()); });
}
