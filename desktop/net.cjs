// Finds other Repboard screens on the local network and talks to them.
// It speaks the same protocol as android/app/src/main/java/app/repboard/{Discovery,Link}.kt.
const { WebSocket, WebSocketServer } = require('ws');
const { Roku } = require('./roku.cjs');
const { Bonjour } = require('bonjour-service');

const TV = 'repboard', SYNC = 'repsync', MAX = 4 << 20, BEAT = 20000;
/** IPv4 is the simplest address to reach. Link-local IPv6 would also need the network card's name. */
const addressOf = (s) => (s.addresses ?? []).find((a) => /^\d+\.\d+\.\d+\.\d+$/.test(a) && !a.startsWith('169.254.')) ?? s.referer?.address;

/** Drops a connection that stops answering. */
function beat(ws) {
  let ok = true; ws.on('pong', () => { ok = true; });
  const t = setInterval(() => { if (!ok) { ws.terminate(); return; } ok = false; if (ws.readyState === WebSocket.OPEN) ws.ping(); }, BEAT);
  ws.on('close', () => clearInterval(t));
}
/** Web pages always send an Origin header and Repboard never does, so browsers are turned away. */
function serve(ready, open, port = 0) {
  const s = new WebSocketServer({ port, maxPayload: MAX, verifyClient: ({ req }) => !req.headers.origin });
  s.on('listening', () => ready(s.address().port)); s.on('error', () => undefined);
  s.on('connection', (ws) => { if (s.clients.size > 8) { ws.close(); return; } ws.on('error', () => undefined); beat(ws); open(ws); });
  return s;
}

class Net {
  /** `emit(type, data)` passes events to the page. */
  constructor(emit) { this.emit = emit; this.conns = new Map(); this.peers = new Map(); this.tvs = new Map(); this.roku = new Roku(); this.n = 0; }
  get mdns() { return (this.bonjour ??= new Bonjour(undefined, () => undefined)); }
  find(type, map, tell) {
    map.clear(); tell();
    const b = this.mdns.find({ type });
    b.on('up', (s) => { const host = addressOf(s); if (host) { map.set(s.name, { host, port: s.port }); tell(); } });
    b.on('down', (s) => { if (map.delete(s.name)) tell(); });
    return b;
  }

  /* This computer as the TV */
  startHost(name) {
    if (this.host) return;
    this.host = serve((port) => { this.hostAd = this.mdns.publish({ name: name.slice(0, 60), type: TV, port }); }, (ws) => { ws.on('message', (m) => this.emit('host', String(m))); this.emit('host', '{"t":"hello"}'); });
  }
  hostSend(json) { for (const c of this.host?.clients ?? []) if (c.readyState === WebSocket.OPEN) c.send(json); }
  stopHost() { this.hostAd?.stop?.(); this.hostAd = undefined; for (const c of this.host?.clients ?? []) c.terminate(); this.host?.close(); this.host = undefined; }

  /* This computer as the remote */
  scan(on) {
    this.search?.stop(); this.search = undefined; const tell = () => this.emit('tvs', [...[...this.tvs.keys()].map((name) => ({ id: 'app:' + name, name, kind: 'app' })), ...this.roku.list()]); this.roku.scan(on, tell); if (!on) return;
    this.search = this.find(TV, this.tvs, tell);
  }
  link(state, name = '', error = '') { this.emit('link', { state, name, error }); }
  connect(id) {
    if (id.startsWith('roku:')) { this.drop(); this.toRoku(id.slice(5), 0); return; }
    const name = id.replace(/^app:/, ''), t = this.tvs.get(name); this.drop();
    if (!t) { this.link('off', '', 'That TV is no longer on the network.'); return; }
    this.target = { name, ...t, tries: 0 }; this.open(this.target);
  }
  toRoku(host, tries) {
    const name = this.roku.found.get(host) ?? 'Roku'; if (!this.roku.found.has(host)) { this.link('off', '', 'That TV is no longer on the network.'); return; } this.link('connecting', name);
    const c = (this.box = this.roku.open(host, (up, error) => {
      if (this.box !== c && this.box) return; if (up) { tries = 0; this.link('on', name); return; }
      // The Roku keeps the class running, so a dropped connection is tried again.
      if (error === 'lost' && tries < 5) { this.link('connecting', name); this.again = setTimeout(() => this.toRoku(host, tries + 1), 800 * (tries + 1)); return; }
      this.box = undefined; this.link('off', '', error === 'lost' ? `Lost the connection to ${name}.` : error);
    }, (m) => { if (this.box === c) this.emit('msg', m); }));
  }
  open(t) {
    this.link('connecting', t.name);
    const ws = (this.client = new WebSocket(`ws://${t.host}:${t.port}/`, { handshakeTimeout: 5000, maxPayload: MAX })); beat(ws);
    ws.on('open', () => { t.tries = 0; if (this.client === ws) this.link('on', t.name); }); ws.on('error', () => undefined);
    ws.on('message', (m) => { if (this.client === ws) this.emit('msg', String(m)); });
    // The TV keeps the class running, so a dropped connection is retried quietly for a while.
    ws.on('close', () => { if (this.client !== ws || this.target !== t) return; this.client = undefined; if (t.tries++ < 5) { this.link('connecting', t.name); setTimeout(() => { if (this.target === t && !this.client) this.open(t); }, 800 * t.tries); } else { this.target = undefined; this.link('off', '', `Lost the connection to ${t.name}.`); } });
  }
  drop() { clearTimeout(this.again); this.box?.close(); this.box = undefined; const c = this.client; this.target = undefined; this.client = undefined; c?.terminate(); }
  disconnect() { this.drop(); this.link('off'); }
  linkSend(json) { if (this.box) { this.box.send(json); return; } if (this.client?.readyState === WebSocket.OPEN) this.client.send(json); }

  /* Sync between devices. The page does the pairing and encryption. */
  syncStart(name) {
    if (this.syncer) return; this.me = name;
    this.syncer = serve((port) => { this.syncAd = this.mdns.publish({ name, type: SYNC, port }); }, (ws) => this.join(ws, false, ''));
    this.syncSearch = this.find(SYNC, this.peers, () => this.emit('sync', { t: 'peers', list: [...this.peers.keys()].filter((n) => n !== name) }));
  }
  join(ws, out, peer) {
    const c = ++this.n, up = () => { this.conns.set(c, ws); this.emit('sync', { t: 'open', c, out, peer }); };
    ws.on('error', () => undefined); ws.on('message', (d) => this.emit('sync', { t: 'msg', c, d: String(d) })); ws.on('close', () => { this.conns.delete(c); this.emit('sync', { t: 'close', c, peer }); });
    if (out) { beat(ws); ws.on('open', up); } else up();
  }
  syncOpen(peer) { const t = this.peers.get(peer); if (!t) { this.emit('sync', { t: 'close', c: 0, peer }); return; } this.join(new WebSocket(`ws://${t.host}:${t.port}/`, { handshakeTimeout: 5000, maxPayload: MAX }), true, peer); }
  syncSend(c, text) { const w = this.conns.get(c); if (w?.readyState === WebSocket.OPEN) w.send(text); }
  syncClose(c) { this.conns.get(c)?.close(); }
  syncStop() { this.syncAd?.stop?.(); this.syncSearch?.stop(); for (const w of this.conns.values()) w.terminate(); this.syncer?.close(); this.syncAd = this.syncSearch = this.syncer = undefined; this.peers.clear(); }

  close() { this.stopHost(); this.scan(false); this.drop(); this.syncStop(); const b = this.bonjour; this.bonjour = undefined; return new Promise((r) => { if (!b) return r(); setTimeout(r, 400); b.unpublishAll(() => b.destroy(() => r())); }); }
}
module.exports = { Net };
