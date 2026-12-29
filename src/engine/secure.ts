// A private channel between two devices on the same network, without a server.
// Pairing swaps fresh keys and shows the same six digits on both screens. One side commits to its key before it sees the
// other's, so somebody in the middle gets a single one-in-a-million guess. After that every message is encrypted with AES-GCM.
import { from64, to64 } from './clips.ts';

export interface Who { id: string; name: string }
export interface Hooks { keyOf(id: string): string | undefined; ready(p: Who): void; /** Both keys are known, so the channel waits for `pair` or for the other side. */ stranger(p: Who, theyKnow: boolean): void; code(p: Who, digits: string): void; paired(p: Who, key: string): void; message(p: Who, m: Record<string, unknown>): void; failed(p: Who | null, why: 'stopped' | 'broken'): void }
type Raw = Record<string, unknown>;
const enc = new TextEncoder(), dec = new TextDecoder(), PART = 60000, MOST = 400, sub = () => globalThis.crypto.subtle;
const buf = (b: Uint8Array) => b as unknown as BufferSource;
const join = (...l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let i = 0; for (const b of l) { o.set(b, i); i += b.length; } return o; };
const hash = async (...l: Uint8Array[]) => new Uint8Array(await sub().digest('SHA-256', buf(join(...l))));
const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const bytes = (v: unknown, n: number) => { const b = typeof v === 'string' && v.length < 400 ? from64(v) : null; if (!b || b.length !== n) throw new Error('bad'); return b; };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
async function derive(secret: Uint8Array, salt: Uint8Array, use: string) { const k = await sub().importKey('raw', buf(secret), 'HKDF', false, ['deriveBits']); return new Uint8Array(await sub().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: buf(salt), info: buf(enc.encode(`repboard ${use}`)) }, k, 256)); }

export class Channel {
  peer: Who | null = null; private n = random(16); private far: Uint8Array | null = null; private key: CryptoKey | null = null; private out = 0; private got = 0; private know = false; private they: boolean | null = null;
  private pub: Uint8Array | null = null; private priv: CryptoKey | null = null; private pn = random(16); private commit: Uint8Array | null = null; private made: string | null = null; private yes = [false, false]; private stage = '';
  private inbox: Promise<void> = Promise.resolve(); private outbox: Promise<void> = Promise.resolve(); private bits: string[] = []; private dead = false;
  readonly outgoing: boolean; private raw: (s: string) => void; private me: Who; private on: Hooks;
  constructor(outgoing: boolean, raw: (s: string) => void, me: Who, on: Hooks) { this.outgoing = outgoing; this.raw = raw; this.me = me; this.on = on; this.post({ a: 'hi', id: me.id, name: me.name, n: to64(this.n) }); }
  private post(m: Raw) { this.raw(JSON.stringify(m)); }
  get open() { return !!this.key && this.stage === 'open' && !this.dead; }
  receive(s: string) { this.inbox = this.inbox.then(async () => { if (this.dead) return; try { await this.take(JSON.parse(s) as Raw); } catch { this.fail('broken'); } }); return this.inbox; }
  private fail(why: 'stopped' | 'broken') { if (this.dead) return; this.dead = true; this.on.failed(this.peer, why); }

  private async take(m: Raw) {
    if (m.a === 'hi' && !this.peer) {
      if (typeof m.id !== 'string' || !/^[a-z0-9]{8,24}$/.test(m.id) || m.id === this.me.id) throw new Error('bad'); this.far = bytes(m.n, 16); this.peer = { id: m.id, name: String(m.name ?? '').slice(0, 40) || 'Device' };
      this.know = !!this.on.keyOf(this.peer.id); this.post({ a: 'know', y: this.know }); return;
    }
    if (!this.peer) throw new Error('bad');
    if (m.a === 'know' && this.they === null) { this.they = m.y === true; if (this.they && this.know) await this.begin(this.on.keyOf(this.peer.id)!); else this.on.stranger(this.peer, this.they); return; }
    // Pairing: a commitment, then one key each way, then both people say yes.
    if (m.a === 'p1' && !this.outgoing && !this.stage) { this.commit = bytes(m.c, 32); await this.keys(); this.stage = 'p2'; this.post({ a: 'p2', p: to64(this.pub!), n: to64(this.pn) }); return; }
    if (m.a === 'p2' && this.outgoing && this.stage === 'p1') { this.stage = 'code'; this.post({ a: 'p3', p: to64(this.pub!), n: to64(this.pn) }); await this.agree(bytes(m.p, 65), bytes(m.n, 16)); return; }
    if (m.a === 'p3' && !this.outgoing && this.stage === 'p2') { const p = bytes(m.p, 65), n = bytes(m.n, 16); if (!same(await hash(p, n), this.commit!)) throw new Error('bad'); this.stage = 'code'; await this.agree(p, n); return; }
    if (m.a === 'yes' && this.stage === 'code') { this.yes[1] = true; await this.settle(); return; }
    if (m.a === 'no') { this.fail('stopped'); return; }
    if (m.a === 'x' && this.key && typeof m.d === 'string') {
      const b = from64(m.d); if (!b || b.length < 29) throw new Error('bad');
      const p = JSON.parse(dec.decode(await sub().decrypt({ name: 'AES-GCM', iv: buf(b.subarray(0, 12)), additionalData: buf(enc.encode(`${this.peer.id}:${this.got++}`)) }, this.key, buf(b.subarray(12))))) as { i: number; n: number; s: string };
      if (this.stage !== 'open') { this.stage = 'open'; this.on.ready(this.peer); }
      if (p.n < 1 || p.n > MOST || p.i !== this.bits.length) throw new Error('bad'); this.bits.push(p.s); if (this.bits.length < p.n) return;
      const all = JSON.parse(this.bits.join('')) as Raw; this.bits = []; if (all.k !== 'hello') this.on.message(this.peer, all); return;
    }
    throw new Error('bad');
  }
  private async keys() { const k = await sub().generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']); this.priv = k.privateKey; this.pub = new Uint8Array(await sub().exportKey('raw', k.publicKey)); }
  /** Starts pairing. Only the side that opened the connection can. */
  async pair() { if (!this.outgoing || this.stage || !this.peer) return; this.stage = 'p1'; await this.keys(); this.post({ a: 'p1', c: to64(await hash(this.pub!, this.pn)) }); }
  private async agree(pub: Uint8Array, n: Uint8Array) {
    const k = await sub().importKey('raw', buf(pub), { name: 'ECDH', namedCurve: 'P-256' }, false, []), secret = new Uint8Array(await sub().deriveBits({ name: 'ECDH', public: k }, this.priv!, 256)), [a, b, x, y] = this.outgoing ? [this.pub!, pub, this.pn, n] : [pub, this.pub!, n, this.pn], ids = enc.encode(this.outgoing ? `${this.me.id}|${this.peer!.id}` : `${this.peer!.id}|${this.me.id}`);
    const h = await hash(a, b, x, y, ids); this.made = to64(await derive(secret, h, 'pair')); const v = new DataView((await hash(enc.encode('code'), h)).buffer).getUint32(0) % 1000000, d = String(v).padStart(6, '0'); this.on.code(this.peer!, `${d.slice(0, 3)} ${d.slice(3)}`);
  }
  /** The person says whether both screens show the same digits. */
  async confirm(ok: boolean) { if (this.stage !== 'code') return; if (!ok) { this.post({ a: 'no' }); this.fail('stopped'); return; } this.yes[0] = true; this.post({ a: 'yes' }); await this.settle(); }
  private async settle() { if (!this.yes[0] || !this.yes[1] || !this.made) return; const k = this.made; this.made = null; this.on.paired(this.peer!, k); await this.begin(k); }
  private async begin(key: string) {
    const salt = this.outgoing ? join(this.n, this.far!) : join(this.far!, this.n); this.key = await sub().importKey('raw', buf(await derive(from64(key)!, salt, 'talk')), 'AES-GCM', false, ['encrypt', 'decrypt']); this.stage = 'keyed'; this.send({ k: 'hello' });
  }
  send(m: Raw) {
    const s = JSON.stringify(m), n = Math.ceil(s.length / PART); if (n > MOST) return;
    for (let i = 0; i < n; i++) { const t = s.slice(i * PART, (i + 1) * PART); this.outbox = this.outbox.then(async () => { if (this.dead || !this.key) return; const iv = random(12), c = new Uint8Array(await sub().encrypt({ name: 'AES-GCM', iv: buf(iv), additionalData: buf(enc.encode(`${this.me.id}:${this.out++}`)) }, this.key, buf(enc.encode(JSON.stringify({ i, n, s: t }))))); this.post({ a: 'x', d: to64(join(iv, c)) }); }).catch(() => this.fail('broken')); }
  }
  end() { this.dead = true; }
}
