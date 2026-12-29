// The small set of things the page may ask of the computer. The page sees it as RepNative, like in the Android app.
const { contextBridge, ipcRenderer } = require('electron');
const q = new URLSearchParams(location.search), call = (name, ...a) => ipcRenderer.send('rep', name, a);
const names = ['keepAwake', 'startHost', 'hostSend', 'scan', 'connect', 'disconnect', 'linkSend', 'syncStart', 'syncOpen', 'syncSend', 'syncClose', 'syncStop', 'btPick', 'tvMode'];
// A TV window beside the app only listens to that app, so it gets nothing.
if (!q.has('win')) contextBridge.exposeInMainWorld('RepNative', {
  desktop: true, isTv: () => false, device: () => ipcRenderer.sendSync('rep-name'),
  on: (f) => { ipcRenderer.on('rep', (_, type, data) => f(type, data)); },
  ...Object.fromEntries(names.map((n) => [n, (...a) => call(n, ...a)])),
});
