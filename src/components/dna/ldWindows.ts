import { lerp, smooth } from './hooks';

// One step of the encoder animation ("Reading the genome"): d2d's LD-aware windows, from a
// different trained model than the rest of the animation. Real values from d2d's WiDiv run with
// LD-aware window boundaries (widiv_ldcuts.json, read from the run's window_gates_epoch_*.csv):
// every window's SNP count, where its cut moved from the even cut, and its gate's open
// probability at each saved epoch. The run saved per-model gates only, not per-plant values.
export interface LdCuts {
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

export interface LdRow {
  chr: number;
  snps: number;
  // per window: SNP range within the chromosome, for the even cuts and the LD-aware ones
  wins: { even: [number, number]; ld: [number, number]; p: number[] }[];
}

export function ldRows(d: LdCuts): LdRow[] {
  const out: LdRow[] = [];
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

const GOLD = [241, 184, 45];
const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const cssRgb = (el: Element, name: string, dflt: number[]) => {
  const v = getComputedStyle(el).getPropertyValue(name).trim().split(/\s+/).map(Number);
  return v.length === 3 && v.every((n) => !Number.isNaN(n)) ? v : dflt;
};

// t: 0..1 through the step. It fades in over the encoder drawing, the cuts slide from even to
// LD-aware positions, the gates train from epoch 25 to 500, and from 0.86 it fades back out.
// The drawing area is the encoder's own (x0, width, top, bottom); textBottom, where the step
// text really ends (measured, since it wraps differently at every width), pushes it lower.
export function drawLd(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  d: LdCuts,
  rs: LdRow[],
  area: { x0: number; fullW: number; top: number; bottom: number },
  overlays = true,
  textBottom = 0,
) {
  const vis = smooth(t, 0, 0.12) * (1 - smooth(t, 0.86, 1));
  if (vis <= 0) return;
  const FG = cssRgb(ctx.canvas, '--fg-rgb', [241, 230, 204]);
  const BG = cssRgb(ctx.canvas, '--bg-rgb', [20, 18, 15]);
  const mono = getComputedStyle(ctx.canvas).getPropertyValue('--f-mono') || 'monospace';
  // a curtain over the plant's windows
  ctx.globalAlpha = vis;
  ctx.fillStyle = rgba(BG, 1);
  ctx.fillRect(0, 0, w, h);

  const { x0, fullW, bottom } = area;
  const top = Math.max(area.top, textBottom + 22);
  const labelW = 46;
  const barW = fullW - labelW;
  const maxSnps = Math.max(...rs.map((r) => r.snps));
  const counterH = overlays ? 26 : 0;
  const pitch = Math.min(30, (bottom - top - counterH) / rs.length);
  const rowH = pitch * 0.62;

  const move = smooth(t, 0.12, 0.42);
  const train = smooth(t, 0.45, 0.8);
  const ep = train * (d.epochs.length - 1);
  const e0 = Math.floor(ep);
  const e1 = Math.min(d.epochs.length - 1, e0 + 1);
  const ef = ep - e0;

  ctx.font = `12px ${mono}`;
  rs.forEach((r, ri) => {
    const y = top + ri * pitch;
    const sx = (s: number) => x0 + labelW + (s / maxSnps) * barW;
    ctx.globalAlpha = vis * 0.8;
    ctx.fillStyle = rgba(FG, 1);
    ctx.textAlign = 'left';
    ctx.fillText(`chr ${r.chr}`, x0, y + rowH * 0.8);
    r.wins.forEach((win, i) => {
      const a = lerp(win.even[0], win.ld[0], move);
      const b = lerp(win.even[1], win.ld[1], move);
      const x = sx(a);
      ctx.globalAlpha = vis;
      if (train > 0) {
        const prob = lerp(win.p[e0], win.p[e1], ef);
        ctx.fillStyle = rgba(GOLD, lerp(i % 2 ? 0.5 : 0.75, 0.1 + 0.85 * prob, Math.min(1, train * 4)));
      } else {
        ctx.fillStyle = rgba(FG, i % 2 ? 0.28 : 0.5);
      }
      ctx.fillRect(x, y, Math.max(1, sx(b) - x - 1), rowH);
    });
  });
  if (overlays) {
    // under the rows, left-aligned: never near the step text or off the right edge
    const y = top + rs.length * pitch + 14;
    ctx.globalAlpha = vis * 0.9;
    ctx.fillStyle = rgba(FG, 1);
    ctx.textAlign = 'left';
    ctx.font = `600 13px ${mono}`;
    const label =
      train > 0
        ? `epoch ${Math.round(lerp(d.epochs[e0], d.epochs[e1], ef))} · ${Math.round(lerp(d.open[e0], d.open[e1], ef))} of ${d.n_windows} windows open`
        : `WiDiv · ${d.n_windows} windows · ${move > 0.5 ? `${d.size_min}–${d.size_max}` : 'about 200'} SNPs each`;
    ctx.fillText(label, x0, y, fullW);
  }
  ctx.globalAlpha = 1;
}
