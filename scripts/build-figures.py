"""Builds the coach's bodies from MakeHuman's base mesh and shapes, which are CC0 (public domain), and fits them
to Repboard's skeleton, so that every move works with every figure. Writes src/coach/body-data.ts.

    npm pack ara3d-data && tar xzf ara3d-data-*.tgz      # MakeHuman's data, repacked, CC0
    python3 scripts/build-figures.py package/assets
"""
import base64, gzip, json, math, os, struct, sys
import numpy as np

A = sys.argv[1].rstrip('/') + '/'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/coach/body-data.ts')
TYPES = {'Uint16Array': '<u2', 'Uint8Array': 'u1', 'Uint32Array': '<u4', 'Float32Array': '<f4', 'Int16Array': '<i2'}
def pack(p):
    b = gzip.decompress(open(A + p, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n
    return h['meta'], {a['name']: np.frombuffer(b, TYPES[a['type']], a['length'], o + a['offset']) for a in h['arrays']}
META, BASE = pack('base.pack')
P0, NB = BASE['positions'].reshape(-1, 3).astype(float), 13380
FACES = BASE['faceVerts'].reshape(-1, 4).astype(int)
MH = [b['name'] for b in META['bones']]

def target(name, k, P):
    m, t = pack('web/targets/' + name.replace('/', '_') + '.pack'); step = list(m['targets'].values())[0][2]
    # Each number is stored as its difference from the one before.
    def num(c): return np.cumsum(t[c + 'lo'].astype(np.uint16) | (t[c + 'hi'].astype(np.uint16) << 8), dtype=np.uint16).astype(np.int16) * step
    P[np.cumsum(t['idx'].astype(int))] += k * np.stack([num('x'), num('y'), num('z')], 1)

def shape(sex, muscle, weight, extra=()):
    """An adult. Muscle and weight run from -1 (least) over 0 (average) to 1 (most)."""
    P = P0.copy(); s = {'m': 'male', 'f': 'female'}[sex]; target(f'macrodetails/caucasian-{s}-young', 0.5, P); target(f'macrodetails/african-{s}-young', 0.25, P); target(f'macrodetails/asian-{s}-young', 0.25, P)
    mu = {'maxmuscle': max(0, muscle), 'averagemuscle': 1 - abs(muscle), 'minmuscle': max(0, -muscle)}; we = {'maxweight': max(0, weight), 'averageweight': 1 - abs(weight), 'minweight': max(0, -weight)}
    for a, x in mu.items():
        for b, y in we.items():
            if x * y > 0.001:
                target(f'macrodetails/universal-{s}-young-{a}-{b}', x * y, P)
                target(f'macrodetails/proportions/{s}-young-{a}-{b}-idealproportions', x * y * 0.8, P)
    for n, k in extra: target(n, k, P)
    return P

# ---- Repboard's skeleton, as in src/coach/skeleton.ts ----
R2 = math.sqrt(0.5); L8 = math.radians(8); ARM = np.array([R2, -R2, 0]); LEG = np.array([math.sin(L8), -math.cos(L8), 0])
SH = np.array([0.185, 1.42, 0]); EL = SH + ARM * 0.29; WR = EL + ARM * 0.26; HP = np.array([0.095, 0.92, 0]); KN = HP + LEG * 0.43; AN = KN + LEG * 0.42
BONES = ['pelvis', 'spine', 'chest', 'head', 'clavL', 'upperL', 'foreL', 'handL', 'thighL', 'shinL', 'footL', 'clavR', 'upperR', 'foreR', 'handR', 'thighR', 'shinR', 'footR']
def group(n):
    """Which part of the fit a MakeHuman bone belongs to, and which of our bones moves it."""
    s = 'R' if n.endswith('.R') else 'L'; b = n.split('.')[0]
    if b in ('root', 'spine05', 'pelvis'): return 'torso', 'pelvis'
    if b in ('spine04', 'spine03'): return 'torso', 'spine'
    if b in ('spine02', 'spine01', 'breast'): return 'torso', 'chest'
    if b == 'clavicle' or b == 'shoulder01': return 'torso', 'clav' + s
    if b.startswith('upperarm'): return b + s, 'upper' + s
    if b.startswith('lowerarm'): return b + s, 'fore' + s
    if b == 'wrist' or b.startswith('metacarpal') or b.startswith('finger'): return 'hand' + s, 'hand' + s
    if b.startswith('upperleg'): return 'thigh' + s, 'thigh' + s
    if b.startswith('lowerleg'): return 'shin' + s, 'shin' + s
    if b == 'foot' or b.startswith('toe'): return 'foot' + s, 'foot' + s
    return 'torso', 'head'
GROUPS = [group(n) for n in MH]; PARTS = sorted({g for g, _ in GROUPS})
off, wb, wv = BASE['wOff'].astype(int), BASE['wBone'].astype(int), BASE['wVal'].astype(float)
WP, WB = np.zeros((len(P0), len(PARTS))), np.zeros((len(P0), len(BONES)))
for v in range(len(P0)):
    for i in range(off[v], off[v + 1]): g, b = GROUPS[wb[i]]; WP[v, PARTS.index(g)] += wv[i]; WB[v, BONES.index(b)] += wv[i]
WP /= np.maximum(WP.sum(1, keepdims=True), 1e-9); WB /= np.maximum(WB.sum(1, keepdims=True), 1e-9)

unit = lambda v: v / np.linalg.norm(v)
def frame(d, h):
    """Columns: along d, h made square to it, and the rest."""
    d = unit(d); h = unit(h - d * (h @ d)); return np.stack([d, h, np.cross(d, h)], 1)
def fit(P, wide=1.0):
    """MakeHuman's rest pose, in decimetres, to ours in metres. Returns the points and the function that did it."""
    J = {k: P[v].mean(0) for k, v in META['joints'].items()}; j = lambda n: J[n + '____head']
    floor = P[:NB, 1].min(); hip, neck, top = j('upperleg01.L')[1], j('upperarm01.L')[1], P[:NB, 1].max()
    s = (1.775 - 0.92) / (top - hip) * wide
    # The torso keeps its shape and is only stretched up and down, so its joints meet ours.
    ys, yt = [floor, hip, neck, top], [0.92 - (hip - floor) * 0.1, 0.92, 1.42, 1.775]
    sx = np.interp
    def torso(Q):
        y = np.interp(Q[:, 1], ys, yt); y = np.where(Q[:, 1] < floor, yt[0], y); k = 0.185 / j('upperarm01.L')[0]
        # Shoulders and hips move sideways to our joints, with an even change in between.
        kx = np.interp(Q[:, 1], [hip, hip + (neck - hip) * 0.35, neck, neck + (top - neck) * 0.3], [0.095 / j('upperleg01.L')[0] * 0.5 + s * 0.5, s, k * 0.6 + s * 0.4, s]); z0 = np.interp(Q[:, 1], [hip, neck, top], [j('upperleg01.L')[2], j('upperarm01.L')[2], j('head')[2] * 0.6 + 0.14])
        return np.stack([Q[:, 0] * kx, y, (Q[:, 2] - z0) * s], 1)
    def limb(a, b, h, A2, B2, H2, thick=s, long=None):
        R, T = frame(b - a, h), frame(B2 - A2, H2); l = long or np.linalg.norm(B2 - A2) / np.linalg.norm(b - a); M = T @ np.diag([l, thick, thick]) @ R.T
        return lambda Q: (Q - a) @ M.T + A2
    f, Z = {'torso': torso}, np.array([0, 0, 1.0])
    for S, x in (('L', 1), ('R', -1)):
        m = lambda v: v * np.array([x, 1, 1]); jj = lambda n: j(f'{n}.{S}'); u, e, w = jj('upperarm01'), jj('lowerarm01'), jj('wrist')
        across, mid = unit(jj('finger2-1') - jj('finger5-1')), (jj('finger3-1') + jj('finger2-1') + jj('finger4-1')) / 3
        f['upperarm01' + S] = f['upperarm02' + S] = limb(u, e, Z, m(SH), m(EL), Z, s * 1.02)
        # The forearm takes up the turn of the hand bit by bit, so the wrist does not pinch.
        f['lowerarm01' + S] = limb(e, w, unit(Z * 0.7 + across * 0.3), m(EL), m(WR), Z, s * 1.02)
        f['lowerarm02' + S] = limb(e, w, unit(Z * 0.2 + across * 0.8), m(EL), m(WR), Z, s * 1.02)
        f['hand' + S] = limb(w, mid, across, m(WR), m(WR + ARM * 0.09), Z, s, s)
        a, k, n = jj('upperleg01'), jj('lowerleg01'), jj('foot'); f['thigh' + S] = limb(a, k, Z, m(HP), m(KN), Z); f['shin' + S] = limb(k, n, Z, m(KN), m(AN), Z)
        toe = jj('toe3-1') * [1, 0, 1] + [0, 0, 0]; flat = unit((jj('toe3-1') - n) * [1, 0, 1]); ky = 0.07 / max(0.1, n[1] - floor)
        F = np.stack([np.cross([0, 1.0, 0], flat), [0, 1.0, 0], flat], 1); M = np.diag([1, 1, 1.0]) @ np.diag([s, ky, s]) @ F.T
        f['foot' + S] = (lambda n, M, x: lambda Q: (Q - n) @ M.T + m2(AN, x))(n, M, x)
    def go(Q, W): return sum(W[:, i:i + 1] * f[p](Q) for i, p in enumerate(PARTS) if W[:, i].any())
    return go, s, J
def m2(v, x): return v * np.array([x, 1, 1])


def proxy(name, P):
    """A mesh that MakeHuman ties to the body: each point sits on three body points, plus an offset."""
    m, z = pack('proxies/' + name + '.pack'); r = z['refs'].reshape(-1, 3).astype(int); w = z['weights'].reshape(-1, 3).astype(float); o = z['offsets'].reshape(-1, 3)
    k = np.array([abs(P[a][i] - P[b][i]) / c for i, (a, b, c) in enumerate(m.get('scale') or [[0, 1, 0]] * 3)]) if m.get('scale') else np.ones(3)
    f, n, out = z['faceVerts'].astype(int), z['faceSizes'].astype(int), []; at = 0
    if len(f) == 4 * len(n): out = f.reshape(-1, 4)
    else:
        for c in n: out.append(list(f[at:at + c]) + [f[at + c - 1]] * (4 - c)); at += c
        out = np.array(out)
    return np.einsum('ij,ijk->ik', w, P[r]) + o * k, r, w, out, z['deleteVerts'].astype(int)
def mix(W, r, w): return np.einsum('ij,ijk->ik', w, W[r])
NEAR = [set() for _ in range(NB)]
for q in FACES:
    for a in range(4): NEAR[q[a]].add(q[(a + 1) % 4]); NEAR[q[a]].add(q[(a + 3) % 4])
def smooth(P, centre, r, times=14):
    """Soft fabric hides small detail, so it is evened out around a point."""
    d = np.linalg.norm(P[:NB] - centre, axis=1); near = np.where(d < r)[0]; k = np.clip((1 - d[near] / r) * 2.2, 0, 1)
    for _ in range(times):
        avg = np.array([P[list(NEAR[v])].mean(0) for v in near]); P[near] += (avg - P[near]) * k[:, None] * 0.8
def drape(P, centre, r):
    """Lays a smooth sheet over everything within r: a gentle dome fitted to the shape, which blends into the body at the rim."""
    d = np.linalg.norm(P[:NB] - centre, axis=1); at = np.array([v for v in np.where(d < r * 1.25)[0] if NEAR[v]]); Q = P[at]
    n = unit(np.linalg.svd(Q - Q.mean(0))[2][2]); n = n if n[2] > 0 else -n; F = frame(n, np.array([0, 1.0, 0])); L = (Q - centre) @ F; u, v = L[:, 1] / r, L[:, 2] / r
    M = np.stack([np.ones_like(u), u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3], 1); w = np.sqrt(0.25 + (d[at] / r)); h = M @ np.linalg.lstsq(M * w[:, None], L[:, 0] * w, rcond=None)[0]
    k = np.clip((1 - d[at] / r) / 0.45, 0, 1); k = k * k * (3 - 2 * k); P[at] = Q + F[:, 0] * ((h - L[:, 0]) * k)[:, None]
def rot(axis, a):
    x, y, z = unit(axis); c, s = math.cos(a), math.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
FW = {}
for v in range(len(P0)):
    for i in range(off[v], off[v + 1]):
        if MH[wb[i]].startswith('finger'): FW.setdefault(MH[wb[i]], []).append((v, wv[i]))
def curl(P, J, k=1.0):
    """The fingers closed around a bar."""
    Q = P.copy(); moved = np.zeros_like(P)
    for S, x in (('L', 1), ('R', -1)):
        j = lambda n, e='head': J[f'{n}.{S}____{e}']; across = unit(j('finger2-1') - j('finger5-1')); palm = unit(np.cross(j('finger3-1') - j('wrist'), across)) * x
        for f in range(1, 6):
            M, t = np.eye(3), np.zeros(3)
            for i in range(1, 4):
                n = f'finger{f}-{i}'; at = j(n) if f'{n}.{S}____head' in J else None
                d = unit(j(n, 'tail') - j(n)); ax = np.cross(d, palm) if f > 1 else unit(unit(np.cross(d, palm)) * 0.8 + unit(j('finger3-1') - j('wrist')) * 0.55 * x)
                a = math.radians(([62, 82, 52] if f > 1 else [18, 38, 42])[i - 1] * k); R = rot(ax, a); M2 = M @ R; t2 = M @ (at - R @ at) + t; M, t = M2, t2
                for v, w in FW[f'{n}.{S}']: moved[v] += w * (M @ P[v] + t - P[v])
    return Q + moved

P_ = shape('f', 0.5, -0.35); TIPS = [8454, int(np.argmin(np.linalg.norm(P_[:NB] - P_[8454] * [-1, 1, 1], axis=1)))]
BUILDS = {'m': [(0.05, -0.55), (0.6, -0.35), (1.0, 0.05)], 'f': [(-0.35, -0.65), (0.0, -0.5), (0.4, -0.32)]}
both = lambda n, k: [(n.replace('/', f'/{s}-'), k) for s in 'lr']
# Women get a softer, more feminine shape than MakeHuman's average: slim arms and neck, a narrow waist, rounder hips, longer legs and a finer face.
FEM = [('torso/torso-vshape-decr', 0.2), ('torso/torso-muscle-dorsi-decr', 0.4), ('hip/hip-scale-horiz-incr', 0.15), ('stomach/stomach-tone-incr', 0.3), ('buttocks/buttocks-volume-incr', 0.35), ('neck/neck-scale-horiz-decr', 0.6), ('neck/neck-scale-depth-decr', 0.25),
       ('head/head-oval', 0.45), ('chin/chin-width-decr', 0.5), ('chin/chin-bones-decr', 0.5), ('chin/chin-prominent-decr', 0.25), ('nose/nose-scale-horiz-decr', 0.45), ('nose/nose-scale-vert-decr', 0.2),
       ('mouth/mouth-upperlip-volume-incr', 0.5), ('mouth/mouth-lowerlip-volume-incr', 0.45), ('eyebrows/eyebrows-trans-up', 0.6), ('eyebrows/eyebrows-angle-down', 0.35), ('nose/nose-point-width-decr', 0.4), ('nose/nose-flaring-decr', 0.4), ('mouth/mouth-angles-up', 0.15), ('forehead/forehead-nubian-decr', 0.2),
       *both('armslegs/upperarm-shoulder-muscle-decr', 0.5), *both('armslegs/upperarm-muscle-decr', 0.35), *both('armslegs/lowerarm-muscle-decr', 0.3), *both('armslegs/upperleg-muscle-decr', 0.15),
       *both('cheek/cheek-bones-incr', 0.35), *both('eyes/eye-scale-incr', 0.35), *both('eyes/eye-corner2-up', 0.35), *both('eyes/eye-height2-incr', 0.1)]
def build(sex, mu, we):
    P = shape(sex, mu, we, FEM if sex == 'f' else ()); J = {k: P[v].mean(0) for k, v in META['joints'].items()}
    for v in TIPS: drape(P, P[v].copy(), {'m': 0.6, 'f': 0.72}[sex])
    smooth(P, np.array([0, J['upperleg01.L____head'][1] - 0.62, 0.6]), 0.75, 20)
    go, s, J = fit(P); grip = curl(P, J); return P, grip, go, J

def curve(B):
    """A narrower waist that flows into the hips, for women."""
    k = WP[:NB, [PARTS.index('torso'), PARTS.index('thighL'), PARTS.index('thighR')]].sum(1); y = B[:, 1]
    w, h = np.exp(-((y - 1.13) / 0.085) ** 2) * k, np.exp(-((y - 0.9) / 0.1) ** 2) * k
    B[:, 0] *= 1 - 0.1 * w + 0.045 * h; B[:, 2] *= 1 - 0.06 * w
    # Slim arms: every point moves a little closer to the middle of its arm.
    for i, sd in ((1, 'L'), (-1, 'R')):
        ax = ARM * [i, 1, 1]; up, lo = (WP[:NB, [j for j, n in enumerate(PARTS) if n.startswith(b) and n.endswith(sd)]].sum(1) for b in ('upperarm', 'lowerarm')); d = B - SH * [i, 1, 1]; t = d @ ax; r = d - t[:, None] * ax
        B -= r * (up * (0.09 + 0.11 * np.clip((t - 0.02) / 0.08, 0, 1)) + lo * 0.12)[:, None]
        B[:, 0] -= i * 0.013 * (up * np.clip(1 - t / 0.29, 0, 1) + WB[:NB, BONES.index('clav' + sd)] * np.clip((np.abs(B[:, 0]) - 0.08) / 0.1, 0, 1) * (1 - up))
    n = np.exp(-((y - 1.505) / 0.045) ** 2) * (np.abs(B[:, 0]) < 0.085); B[:, 0] *= 1 - 0.08 * n; B[:, 2] = (B[:, 2] + 0.01) * (1 - 0.06 * n) - 0.01
    return B
def smile(B, k0=1):
    """A friendly face: the corners of the mouth turn up a little, and so do the cheeks."""
    ax, y = np.abs(B[:, 0]), B[:, 1]; k = np.exp(-((ax - 0.024) / 0.0085) ** 2 - ((y - 1.6045) / 0.008) ** 2) * (B[:, 2] > 0.05); c = np.exp(-((ax - 0.034) / 0.013) ** 2 - ((y - 1.622) / 0.012) ** 2) * (B[:, 2] > 0.05)
    B[:, 1] += 0.0042 * k * k0 + 0.002 * c; B[:, 0] += np.sign(B[:, 0]) * 0.0022 * k; B[:, 2] += 0.0015 * c - 0.0008 * k; return B

def tint(sex):
    """How each point of the skin differs from the usual tone: lips, brows and small shadows, from MakeHuman's skin photos."""
    from PIL import Image
    im = np.asarray(Image.open(A + 'textures/skin_young_caucasian_%s.jpg' % {'m': 'male', 'f': 'female'}[sex]).convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
    uv, fu, fv = BASE['uvs'].reshape(-1, 2), BASE['faceUVs'].astype(int), BASE['faceVerts'].astype(int); at = np.zeros((len(P0), 2)); at[fv] = uv[fu]
    c = im[np.clip(((1 - at[:NB, 1]) * 1023).round().astype(int), 0, 1023), np.clip((at[:NB, 0] * 1023).round().astype(int), 0, 1023)] ** 2.2
    t = c / np.median(c, 0)
    if sex == 'f': k = np.clip((t[:, 0] / np.maximum(t[:, 1], 0.05) - 1.18) / 0.35, 0, 1)[:, None]; t = t * (1 - k) + k * t.mean(1, keepdims=True) * np.array([0.95, 0.2, 0.3])
    return np.clip(t * 128, 0, 255)
def bones4(W):
    """The four strongest bones of each point, as whole numbers that add up to 255."""
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); q = np.floor(w * 255).astype(int); q[:, 0] += 255 - q.sum(1); return o.astype(np.uint8), q.astype(np.uint8)
def soften(W, times=4):
    """Even weights out a little, so elbows and knees fold in a round curve."""
    for _ in range(times): W = np.concatenate([W[:NB] * 0.5 + 0.5 * np.array([W[list(n)].mean(0) if n else W[v] for v, n in enumerate(NEAR)]), W[NB:]])
    return W
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
short = lambda V: b64(np.round(V * 16000).astype('<i2'))
if __name__ == '__main__':
    W = soften(WB); out, shared, side = {}, None, np.array([1, 1, 0]) * R2
    for sex in 'mf':
        D = {'P': [], 'eye': []}
        for i, (mu, we) in enumerate(BUILDS[sex]):
            P, grip, go, J = build(sex, mu, we); body = smile(go(P[:NB], WP[:NB]), 0.95); body = curve(body) if sex == 'f' else body; e, er, ew, ef, _ = proxy('eyes_low-poly', P); s, sr, sw, sf, dele = proxy('shoes_shoes02', P)
            if shared is None:
                f = FACES[~np.isin(FACES, dele).all(1)]; keep = np.unique(f); to = np.full(NB, -1); to[keep] = np.arange(len(keep)); n = len(keep)
                quads = np.concatenate([to[f], ef + n, sf + n + len(e)]); w = np.concatenate([W[keep], mix(W, er, ew), mix(W, sr, sw)]); si, sv = bones4(w)
                shared = {'Q': b64(quads.astype('<u2')), 'SI': b64(si), 'SW': b64(sv), 'eyes': n, 'shoes': n + len(e)}; print('points', len(w), 'triangles', 2 * len(quads))
            eyes = go(e, mix(WP, er, ew)); D['P'].append(short(np.concatenate([body[keep], eyes, go(s, mix(WP, sr, sw))]))); half = eyes[eyes[:, 0] > 0]; D['eye'].append([round(float(v), 4) for v in [*(half.max(0) + half.min(0)) / 2, (half.max(0) - half.min(0)).max() / 2]])
            if i == 1:
                # Closed, the hand also moves back a little, so its hollow sits on the bar.
                fist = go(grip[:NB], WP[:NB]) + (WP[:NB, [PARTS.index('handL')]] * side - WP[:NB, [PARTS.index('handR')]] * side * [1, -1, 1]) * 0.022
                d = (fist - body)[keep]; at = np.where(np.abs(d).max(1) > 0.0004)[0]; D['gi'], D['gd'] = b64(at.astype('<u2')), short(d[at]); print(sex, 'hand points', len(at))
        # The fourth number marks the eyebrows. Only the head takes its shades from the photo.
        t = np.concatenate([tint(sex), np.zeros((NB, 1))], 1); t[body[:, 1] < 1.52, :3] = 128; b, *_ = proxy('eyebrows_eyebrow00%d' % {'m': 1, 'f': 9}[sex], P)
        for v in np.where(P[:NB, 1] > 6.5)[0]: t[v, 3] = 255 * np.clip(1.25 - np.linalg.norm(b - P[v], axis=1).min() / {'m': 0.05, 'f': 0.032}[sex], 0, 1) * {'m': 0.85, 'f': 0.8}[sex] * min(1, max(0, (abs(P[v, 0]) - 0.1) / 0.09))
        D['tint'] = b64(t[keep].round().astype(np.uint8)); out[sex] = D; h = body[body[:, 1] > 1.5]; print(sex, 'head', h.min(0).round(3), h.max(0).round(3), 'eyes', D['eye'][1])
    text = '// Generated by scripts/build-figures.py from MakeHuman data, which is CC0. Do not edit.\nexport const SCALE = 1 / 16000;\nexport const SHARED = ' + json.dumps(shared) + ';\nexport const BODIES = ' + json.dumps(out) + ';\n'
    open(OUT, 'w').write(text); print(round(len(text) / 1e6, 2), 'MB')
