import { useEffect, useRef } from 'react';
import { ASSET, lerp, smooth, useJson, useNear, useReducedMotion, useScrollProgress } from './hooks';
import { useStepScroll } from './useStepScroll';
import { Kicker } from './variant';

// LD story version only. Real values from d2d's WiDiv model trained with LD-aware window
// boundaries (widiv_ldcuts.json, read from the run's window_gates_epoch_*.csv files): every
// window's SNP count, how far its end cut moved from the even cut, and its gate's open
// probability at each saved epoch. Not per-line values: the run saved per-model gates only.
interface LdCuts {
  n_snps: number;
  n_windows: number;
  size_min: number;
  size_max: number;
  cuts_moved: number;
  cuts: number;
  shift_abs_median: number;
  epochs: number[];
  open: number[];
  windows: { chr: number; n: number; shift: number; p: number[]; o: string }[];
}

interface Row {
  chr: number;
  snps: number;
  // per window: SNP index range in the even layout and the LD-aware one, within the chromosome
  wins: { even: [number, number]; ld: [number, number]; p: number[] }[];
}

function rows(d: LdCuts): Row[] {
  const out: Row[] = [];
  d.windows.forEach((w) => {
    let r = out[out.length - 1];
    if (!r || r.chr !== w.chr) out.push((r = { chr: w.chr, snps: 0, wins: [] }));
    r.wins.push({ even: [0, 0], ld: [r.snps, r.snps + w.n], p: w.p });
    r.snps += w.n;
  });
  out.forEach((r) => {
    const k = r.wins.length;
    r.wins.forEach((w, i) => (w.even = [Math.round((i * r.snps) / k), Math.round(((i + 1) * r.snps) / k)]));
  });
  return out;
}

const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const GOLD = hexRgb('#F1B82D');
const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// p: 0 even windows; to 0.3 the cuts move to weak-LD points; 0.36 to 1 training runs from
// epoch 25 to 500 and the gates shut on windows the model doesn't use
function draw(ctx: CanvasRenderingContext2D, w: number, h: number, p: number, d: LdCuts, rs: Row[], overlays = true) {
  ctx.clearRect(0, 0, w, h);
  const cs = getComputedStyle(ctx.canvas);
  const fgv = cs.getPropertyValue('--fg-rgb').trim().split(/\s+/).map(Number);
  const FG = fgv.length === 3 && fgv.every((n) => !Number.isNaN(n)) ? fgv : [241, 230, 204];
  const mono = cs.getPropertyValue('--f-mono') || 'monospace';
  ctx.font = `12px ${mono}`;
  const mx = Math.max(16, w * 0.05, overlays && w > 720 ? 84 : 0);
  const fullW = Math.min(w - mx * 2, 1000);
  const x0 = (w - fullW) / 2;
  // phones: the step text runs to five lines here
  const top = overlays ? Math.min(h * 0.45, Math.max(w <= 720 ? 330 : 240, h * 0.31)) : 12;
  const bottom = overlays ? h - Math.max(80, h * 0.11) - (w <= 720 ? 70 : 0) : h - 12;
  const labelW = 46;
  const barW = fullW - labelW;
  const maxSnps = Math.max(...rs.map((r) => r.snps));
  const pitch = Math.min(34, (bottom - top) / rs.length);
  const rowH = pitch * 0.62;

  const move = smooth(p, 0.04, 0.28);
  const train = smooth(p, 0.36, 0.98);
  const ep = train * (d.epochs.length - 1);
  const e0 = Math.floor(ep);
  const e1 = Math.min(d.epochs.length - 1, e0 + 1);
  const ef = ep - e0;

  rs.forEach((r, ri) => {
    const y = top + ri * pitch;
    const sx = (s: number) => x0 + labelW + (s / maxSnps) * barW;
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = rgba(FG, 1);
    ctx.textAlign = 'left';
    ctx.fillText(`chr ${r.chr}`, x0, y + rowH * 0.75);
    r.wins.forEach((win, i) => {
      const a = lerp(win.even[0], win.ld[0], move);
      const b = lerp(win.even[1], win.ld[1], move);
      const x = sx(a);
      const ww = Math.max(1, sx(b) - x - 1);
      ctx.globalAlpha = 1;
      if (train > 0) {
        const prob = lerp(win.p[e0], win.p[e1], ef);
        ctx.fillStyle = rgba(GOLD, lerp(i % 2 ? 0.5 : 0.75, 0.08 + 0.87 * prob, Math.min(1, train * 4)));
      } else {
        ctx.fillStyle = rgba(FG, i % 2 ? 0.28 : 0.5);
      }
      ctx.fillRect(x, y, ww, rowH);
      // where the cut moved from: a faint even tick, while the cuts are moving
      if (i > 0 && move > 0 && move < 1 && train === 0) {
        ctx.fillStyle = rgba(FG, 0.6 * Math.sin(move * Math.PI));
        ctx.fillRect(sx(win.even[0]) - 0.5, y - 4, 1, 4);
      }
    });
  });
  if (overlays && train > 0) {
    const open = Math.round(lerp(d.open[e0], d.open[e1], ef));
    const epoch = Math.round(lerp(d.epochs[e0], d.epochs[e1], ef));
    ctx.globalAlpha = Math.min(1, train * 4);
    ctx.fillStyle = rgba(FG, 1);
    ctx.font = `600 13px ${mono}`;
    // above the rows on wide screens; under them on phones, clear of the step text
    if (w > 720) {
      ctx.textAlign = 'right';
      ctx.fillText(`epoch ${epoch} · ${open} of ${d.n_windows} open`, x0 + fullW, top - 12);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(`epoch ${epoch} · ${open} of ${d.n_windows} open`, x0, top + rs.length * pitch + 12);
    }
  }
  ctx.globalAlpha = 1;
}

const STOPS = [0, 0.32, 1];

function stages(d: LdCuts) {
  return [
    {
      at: 0,
      title: `${d.n_windows} windows of about 200 SNPs`,
      body: `A diverse maize panel (WiDiv): ${d.n_snps.toLocaleString('en-US')} SNPs on 10 chromosomes, first cut into even windows like the ones above. One row per chromosome.`,
    },
    {
      at: 0.08,
      title: 'Cuts move to weak-LD points',
      body: `${d.cuts_moved} of ${d.cuts} cuts move, by a median of ${d.shift_abs_median} SNPs, to where neighbouring SNPs are least linked, so fewer windows split a run of SNPs inherited together. Windows now hold ${d.size_min} to ${d.size_max} SNPs.`,
    },
    {
      at: 0.36,
      title: 'Training decides which windows matter',
      body: `The real gates of a model trained on these windows, epoch by epoch. Bright windows are open; dim ones the model shut because they didn't help it draw. ${d.open[d.open.length - 1]} of ${d.n_windows} stay open.`,
    },
  ];
}

export function LdWindowsChapter() {
  const outerRef = useRef<HTMLElement>(null);
  const near = useNear(outerRef);
  const reduced = useReducedMotion();
  const d = useJson<LdCuts>(`${ASSET}encoder/widiv_ldcuts.json`, near);
  return (
    <section ref={outerRef} id="d2d-ldwin" aria-labelledby="d2d-ldwin-h">
      <div className="ch" style={{ paddingBottom: '4vh' }}>
        <div className="wrap narrow">
          <Kicker id="d2d-ldwin">LD-aware windows</Kicker>
          <h2 id="d2d-ldwin-h">Windows that follow the DNA</h2>
          <p>
            SNPs close together are often inherited together (linkage, or LD). Instead of cutting every 200 SNPs, d2d can
            move each cut to the nearby point where linkage is weakest. In a diverse panel true LD blocks are mostly a
            single SNP, so the number of windows stays the same and only the cuts move. These are the real values from a
            model trained this way.
          </p>
        </div>
      </div>
      {d ? reduced ? <Stills d={d} /> : <Scroll d={d} /> : <div style={{ height: '100vh' }} />}
    </section>
  );
}

function Legend() {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: '6px 16px' }} aria-label="Colours">
      <li className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, fontSize: 14 }}>
        <span aria-hidden style={{ width: 22, height: 12, background: 'rgb(var(--fg-rgb) / .5)', display: 'inline-block', borderRadius: 2 }} />
        one window
      </li>
      <li className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, fontSize: 14 }}>
        <span aria-hidden style={{ width: 22, height: 12, background: '#F1B82D', display: 'inline-block', borderRadius: 2 }} />
        gate open
      </li>
      <li className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, fontSize: 14 }}>
        <span aria-hidden style={{ width: 22, height: 12, background: 'rgba(241,184,45,.12)', display: 'inline-block', borderRadius: 2 }} />
        gate shut
      </li>
    </ul>
  );
}

function Scroll({ d }: { d: LdCuts }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rsRef = useRef<Row[]>(rows(d));
  const st = stages(d);

  useStepScroll(trackRef, STOPS, 6400);
  useScrollProgress(trackRef, (p) => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, w, h, p, d, rsRef.current);
    const active = st.reduce((acc, s, i) => (p >= s.at ? i : acc), 0);
    stageRefs.current.forEach((el, i) => {
      if (el) el.style.opacity = i === active ? '1' : '0';
    });
  });

  return (
    <div ref={trackRef} className="pin-track" style={{ height: '280vh' }}>
      <div className="pin">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Animation: the ${d.n_windows} windows of a diverse maize panel, one row per chromosome. The even cuts move to weak-linkage points, then training runs from epoch ${d.epochs[0]} to ${d.epochs[d.epochs.length - 1]} and the gates shut on windows the model doesn't use, leaving ${d.open[d.open.length - 1]} open.`}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
        <div style={{ position: 'absolute', left: 20, right: 20, top: 'max(70px, 7vh)', maxWidth: 560, marginInline: 'auto' }}>
          {st.map((s, i) => (
            <div key={s.title} ref={(el) => (stageRefs.current[i] = el)} style={{ position: 'absolute', inset: 0, opacity: i === 0 ? 1 : 0, transition: 'opacity 0.35s' }}>
              <span className="mono" style={{ color: 'var(--accent)' }}>
                Step {i + 1} of {st.length}
              </span>
              <h3 style={{ margin: '4px 0 6px' }}>{s.title}</h3>
              <p style={{ margin: 0, maxWidth: 460 }}>{s.body}</p>
            </div>
          ))}
        </div>
        <div className="pin-bottom" style={{ position: 'absolute', left: 20, right: 20, bottom: 'max(24px, 5vh)', maxWidth: 1000, marginInline: 'auto' }}>
          <Legend />
        </div>
      </div>
    </div>
  );
}

// Reduced motion: the moved cuts, then the gates after training
function Stills({ d }: { d: LdCuts }) {
  const refs = useRef<(HTMLCanvasElement | null)[]>([]);
  const st = stages(d).slice(1);
  const ps = [0.3, 1];
  useEffect(() => {
    const rs = rows(d);
    refs.current.forEach((c, i) => {
      if (!c) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      const ctx = c.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx, c.clientWidth, c.clientHeight, ps[i], d, rs, false);
    });
  }, [d]);
  return (
    <div className="ch" style={{ paddingTop: 0, paddingBottom: 0 }}>
      <div className="wrap" style={{ display: 'grid', gap: 24 }}>
        {st.map((s, i) => (
          <figure key={s.title} style={{ margin: 0 }} className="card">
            <canvas ref={(el) => (refs.current[i] = el)} role="img" aria-label={`${s.title}: ${s.body}`} style={{ width: '100%', height: 300, display: 'block' }} />
            <figcaption>
              <span className="mono" style={{ color: 'var(--accent)' }}>{s.title}</span>
              <p style={{ margin: '4px 0 0' }}>{s.body}</p>
            </figcaption>
          </figure>
        ))}
        <Legend />
      </div>
    </div>
  );
}
