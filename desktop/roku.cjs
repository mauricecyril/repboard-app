// Finds Roku TVs and players, opens the Repboard channel on them and talks to it.
// It does the same as android/app/src/main/java/app/repboard/Roku.kt.
const dgram = require('dgram'), net = require('net'), http = require('http'), os = require('os');

const PORT = 8765, ECP = 8060, GROUP = '239.255.255.250', MAX = 1 << 20;
const ASK = `M-SEARCH * HTTP/1.1\r\nHost: ${GROUP}:1900\r\nMan: "ssdp:discover"\r\nMX: 2\r\nST: roku:ecp\r\n\r\n`;
const tag = (xml, ...names) => { for (const n of names) { const m = new RegExp(`<${n}>([^<]+)</${n}>`).exec(xml); if (m) return m[1].replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim(); } return ''; };
/** Only an address of the Roku that answered, never one it names for somebody else. */
const located = (text, from) => (/^HTTP\/1\.1 200/i.test(text) && /^ST:\s*roku:ecp/im.test(text) && /^\d+\.\d+\.\d+\.\d+$/.test(from) ? from : '');
function ask(method, host, path, port = ECP) {
  return new Promise((done) => {
    const r = http.request({ method, host, port, path, timeout: 4000, headers: { 'Content-Length': 0 } }, (res) => { let s = ''; res.setEncoding('utf8'); res.on('data', (d) => { if (s.length < 60000) s += d; }); res.on('end', () => done({ code: res.statusCode, text: s })); res.on('error', () => done({ code: 0, text: '' })); });
    r.on('timeout', () => r.destroy()); r.on('error', () => done({ code: 0, text: '' })); r.end();
  });
}

class Roku {
  constructor(opts = {}) { this.found = new Map(); this.port = opts.port ?? PORT; this.ecp = opts.ecp ?? ECP; }
  scan(on, tell) {
    clearInterval(this.timer); for (const s of this.socks ?? []) try { s.close(); } catch { /* closed */ } this.socks = []; if (!on) return;
    this.found.clear();
    // Computers often have several networks, so every one is asked.
    for (const a of Object.values(os.networkInterfaces()).flat().filter((x) => x.family === 'IPv4' && !x.internal)) {
      const s = dgram.createSocket({ type: 'udp4', reuseAddr: true }); s.on('error', () => undefined);
      s.on('message', async (m, r) => { const host = located(String(m), r.address); if (!host || this.found.has(host)) return; this.found.set(host, 'Roku'); const i = await ask('GET', host, '/query/device-info', this.ecp); this.found.set(host, (tag(i.text, 'user-device-name', 'friendly-device-name', 'model-name') || 'Roku').slice(0, 60)); tell(); });
      s.bind(0, a.address, () => { try { s.setMulticastInterface(a.address); s.setMulticastTTL(2); } catch { /* not on this network */ } }); this.socks.push(s);
    }
    const go = () => { for (const s of this.socks) try { s.send(ASK, 1900, GROUP, () => undefined); } catch { /* not ready yet */ } };
    setTimeout(go, 100); this.timer = setInterval(go, 4000);
  }
  list() { return [...this.found].map(([host, name]) => ({ id: `roku:${host}`, name, kind: 'roku' })); }
  /** `state(up, error)` and `message(text)` report back. Returns something to send and close with. */
  open(host, state, message) {
    let sock = null, over = false, up = false, asked = false, buf = '', tries = 0, timer;
    const end = (error = '') => { if (over) return; over = true; clearTimeout(timer); sock?.destroy(); state(false, error); };
    const dial = () => {
      if (over) return; let open = false; const s = sock = net.connect({ host, port: this.port }); s.setTimeout(3000, () => { if (!open) s.destroy(); }); s.setNoDelay(true);
      s.on('connect', () => { open = up = true; tries = 0; s.setTimeout(0); s.setKeepAlive(true, 10000); s.write('{"t":"hello"}\n'); state(true, ''); });
      s.on('data', (d) => { buf += d.toString('utf8'); if (buf.length > MAX) { end(); return; } const l = buf.split('\n'); buf = l.pop(); for (const x of l) if (x) message(x); }); s.on('error', () => undefined);
      s.on('close', async () => {
        if (over || s !== sock) return; buf = '';
        if (open) { end('lost'); return; }
        if (!asked) { asked = true; const r = await ask('POST', host, '/launch/dev', this.ecp); if (r.code === 404) { end('Add the Repboard channel to this Roku first. The Roku guide has the steps.'); return; } if (r.code === 0) { end('That Roku did not answer. Check that it is on and on the same Wi-Fi.'); return; } if (r.code >= 400) { end('This Roku does not let apps open channels. Open Repboard on the Roku, then tap it here again.'); return; } }
        if (++tries > 20) { end('Repboard did not open on the Roku. Open it there, then tap it here again.'); return; } timer = setTimeout(dial, 1000);
      });
    };
    dial();
    return { send: (s) => { if (up && !over) sock.write(s + '\n'); }, close: () => { over = true; clearTimeout(timer); sock?.destroy(); } };
  }
}
module.exports = { Roku, located, tag };
