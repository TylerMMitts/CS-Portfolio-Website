import { useEffect, useRef, useState } from 'react';
import { currentScene, gotoStep, jumpScene, SceneState, stepScene } from './useStepScroll';

// The story's chapters, for the menu; n matches the number in each chapter's kicker
const CHAPTERS: { id: string; n: string; label: string }[] = [
  { id: 'd2d-top', n: '00', label: 'DNA to Display' },
  { id: 'd2d-why', n: '01', label: 'Why it matters' },
  { id: 'd2d-encoder', n: '02', label: 'Reading the genome' },
  { id: 'd2d-see', n: '03', label: 'Learning to see' },
  { id: 'd2d-arch', n: '04', label: 'How the pieces fit' },
  { id: 'd2d-denoise', n: '05', label: 'Denoising, step by step' },
  { id: 'd2d-accuracy', n: '06', label: 'Does it actually work?' },
  { id: 'd2d-maps', n: '07', label: 'Where the DNA shows up' },
  { id: 'd2d-mouse', n: '08', label: 'Not just maize' },
  { id: 'd2d-software', n: '09', label: 'The software' },
  { id: 'd2d-close', n: '10', label: "That's the story" },
];

// Wayfinding for the story: a chapter menu, and step controls that appear while the page is
// inside one of the pinned, step-by-step animations.

// Call `cb` at most once a frame while the page scrolls or resizes
function useOnScroll(cb: () => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    let raf = 0;
    const req = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          ref.current();
        });
    };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    req();
    return () => {
      window.removeEventListener('scroll', req);
      window.removeEventListener('resize', req);
      cancelAnimationFrame(raf);
    };
  }, []);
}

const jumpTo = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' as ScrollBehavior });
};

export function ChapterMenu() {
  const chapters = CHAPTERS;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useOnScroll(() => {
    const y = window.innerHeight * 0.4;
    let a = 0;
    chapters.forEach((c, i) => {
      const el = document.getElementById(c.id);
      if (el && el.getBoundingClientRect().top <= y) a = i;
    });
    setActive(a);
  });
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [open]);
  return (
    <div ref={box} className="chapter-menu">
      <button className="stamp" aria-expanded={open} aria-controls="d2d-chapters" onClick={() => setOpen((o) => !o)}>
        <span className="cm-count">
          {chapters[active].n}/{chapters[chapters.length - 1].n}
        </span>
        <span className="cm-label">{chapters[active].label}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden style={{ transform: open ? 'rotate(180deg)' : undefined }}>
          <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <nav id="d2d-chapters" aria-label="Chapters">
          <ol>
            {chapters.map((c, i) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  aria-current={i === active ? 'true' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(false);
                    jumpTo(c.id);
                  }}
                >
                  <span className="mono">{c.n}</span> {c.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </div>
  );
}

// Shown while inside a step-by-step animation: how far through it you are, and buttons to
// step, skip to the end, or replay. Each dot is a step: click one to go straight to it.
// After a few idle seconds mid-animation, it nudges.
export function SceneControls() {
  const [s, setS] = useState<SceneState | null>(null);
  const [idle, setIdle] = useState(false);
  const timer = useRef(0);
  const key = useRef('');
  const update = () => {
    const next = currentScene();
    const k = next ? `${next.step}/${next.count}/${next.busy}` : '';
    if (k === key.current) return;
    key.current = k;
    setS(next);
    setIdle(false);
    window.clearTimeout(timer.current);
    if (next && next.step < next.count) timer.current = window.setTimeout(() => setIdle(true), 3500);
  };
  useOnScroll(update);
  // scenes register after this mounts and can change size as their data loads; re-check now and then
  useEffect(() => {
    const id = window.setInterval(update, 600);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const done = !!s && s.step >= s.count;
  return (
    <div className={`scene-ctl${s ? ' on' : ''}${idle ? ' idle' : ''}`} role="group" aria-label="Animation controls" aria-hidden={!s}>
      <button className="sc-btn" onClick={() => stepScene(-1)} disabled={!s || s.step === 0} aria-label="Previous step" tabIndex={s ? 0 : -1}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <path d="M3 10l5-5 5 5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {/* one dot per stop, the start included, so dot n is the scene's "Step n" */}
      <span className="sc-dots" role="group" aria-label={s ? `Step ${s.step + 1} of ${s.count + 1}` : undefined}>
        {Array.from({ length: s ? s.count + 1 : 0 }, (_, i) => (
          <button
            key={i}
            className={i < (s?.step ?? 0) ? 'done' : i === s?.step ? 'current' : undefined}
            onClick={() => gotoStep(i)}
            aria-label={`Go to step ${i + 1}`}
            aria-current={i === s?.step ? 'step' : undefined}
            tabIndex={s ? 0 : -1}
          >
            <i />
          </button>
        ))}
      </span>
      <button className="sc-btn sc-next" onClick={() => stepScene(1)} disabled={!s} tabIndex={s ? 0 : -1}>
        <span className="sc-hint">{done ? 'Continue' : s && s.step === 0 ? 'Scroll to play' : 'Next'}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button className="sc-skip" onClick={() => jumpScene(done ? 'start' : 'end')} disabled={!s} tabIndex={s ? 0 : -1}>
        {done ? 'replay' : 'skip'}
      </button>
    </div>
  );
}
