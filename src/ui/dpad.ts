// Arrow-key focus for TV remotes: moves to the nearest control in the pressed direction.
const SEL = 'button:not([disabled]),input,select,a[href],summary,[tabindex="0"]';
export function startDpad() {
  document.documentElement.classList.add('tv');
  addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
    const at = document.activeElement as HTMLElement | null; if (at?.matches('input[type=range]') && d[0]) return;
    if (at?.matches('input[type=number],input[type=search]') && d[0]) return;
    const veil = document.querySelector('.veil'), all = [...(veil ?? document).querySelectorAll<HTMLElement>(SEL)].filter((x) => x.offsetParent !== null || x.getClientRects().length);
    if (!at || at === document.body || (veil && !veil.contains(at))) { (all.find((x) => x.hasAttribute('data-first')) ?? all[0])?.focus(); e.preventDefault(); return; }
    const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | null = null, score = Infinity;
    for (const x of all) {
      if (x === at) continue; const b = x.getBoundingClientRect(); if (!b.width) continue;
      // Distance along the pressed direction from edge to edge, with sideways drift costing more.
      const main = d[0] ? (d[0] > 0 ? b.left - a.right : a.left - b.right) : d[1] > 0 ? b.top - a.bottom : a.top - b.bottom; if (main < -6) continue;
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2, overlap = d[0] ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)), drift = d[0] ? Math.abs(cy - ay) : Math.abs(cx - ax);
      const s = Math.max(0, main) + overlap * 3 + drift * 0.25; if (s < score) { score = s; best = x; }
    }
    if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }); } else if (d[1] < 0) scrollTo({ top: 0, behavior: 'smooth' });
    e.preventDefault();
  });
}
