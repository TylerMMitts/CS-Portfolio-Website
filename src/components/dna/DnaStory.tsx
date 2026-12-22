import { forwardRef, useEffect, useRef, useState } from 'react';
import './dna.css';
import { ASSET, frameUrls } from './hooks';
import { ScrubCanvas } from './ScrubCanvas';
import { Ripple } from './Ripple';
import { EncoderChapter } from './EncoderChapter';
import { LdWindowsChapter } from './LdWindowsChapter';
import { DenoiseSlider } from './DenoiseSlider';
import { ArchitectureChapter } from './ArchitectureChapter';
import { AnswerKeyChapter } from './AccuracyChapter';
import { GeneHeatmaps } from './GeneHeatmaps';
import { MouseChapter } from './MouseChapter';
import { SoftwareChapter } from './SoftwareChapter';
import { MusicToggle } from './MusicToggle';
import { useFonts, usePageShell } from './shell';
import { ChapterMenu, ProgressBar, SceneControls } from './StoryNav';
import { stepScene } from './useStepScroll';
import { chaptersFor, hasChapter, Kicker, StoryVariant, VariantContext } from './variant';

// Credit line for the background track, shown in the footer once a track is added.
// Fill in when a licensed track (CC0 / royalty-free / CC-BY) has been chosen.
const MUSIC_CREDIT = '';

const PAGE_BG = '#14120F';

const DENOISE = frameUrls('denoise');

export function DnaStory({ onBack, variant = 'base' }: { onBack: () => void; variant?: StoryVariant }) {
  const has = (id: string) => hasChapter(variant, id);
  const mouseNo = chaptersFor(variant).find((c) => c.id === 'd2d-mouse')?.n;
  useFonts();
  usePageShell(PAGE_BG);
  const titleRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <VariantContext.Provider value={variant}>
    <div className="d2d">
      {/* shared filters: a light roughen for poster headings */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
        <filter id="d2d-rough" x="-2%" y="-5%" width="104%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="d2d-grain" aria-hidden />
      <ProgressBar />

      <div className="topbar">
        <div className="topbar-left">
          <a
            href="/"
            className="stamp"
            aria-label="Back to portfolio"
            onClick={(e) => {
              e.preventDefault();
              onBack();
            }}
          >
            ←<span className="hide-s"> Portfolio</span>
          </a>
          <ChapterMenu />
        </div>
        <MusicToggle />
      </div>
      <SceneControls />

      <main>
        {/* 0 · Cold open */}
        <section id="d2d-top" aria-labelledby="d2d-title" style={{ position: 'relative' }}>
          <ScrubCanvas
            frames={DENOISE}
            load
            heightVh={220}
            startCover
            cutout={`${ASSET}denoise/cutout_bg.png`}
            endFraction={0.66}
            endOffset={-0.08}
            label="Random noise gradually denoising into a maize root cross-section generated from DNA"
            backdrop={<ColdBackdrop ref={backdropRef} />}
            // one swipe plays the whole denoise, from the title to the finished root
            stops={[0, 1]}
            stepMs={2000}
            onProgress={(p) => {
              // abstract shapes come up while the root's background is cut away (steps 33 to 44)
              const el = backdropRef.current;
              if (el) {
                const k = Math.max(0, Math.min(1, (p - 0.45) / 0.24));
                el.style.opacity = String(k * k * (3 - 2 * k));
                el.style.setProperty('--k', String(k));
              }
              if (titleRef.current) {
                titleRef.current.style.opacity = String(Math.max(0, 1 - p / 0.3));
                titleRef.current.style.transform = `translateY(${-p * 80}px)`;
              }
              if (endRef.current) {
                const k = Math.max(0, Math.min(1, (p - 0.78) / 0.18));
                endRef.current.style.opacity = String(k);
                endRef.current.style.transform = `translateY(${(1 - k) * 24}px)`;
              }
            }}
          >
            <div
              ref={titleRef}
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '0 18px',
                textAlign: 'center',
                background: 'radial-gradient(ellipse at center, rgb(var(--bg-rgb) / .6), transparent 72%)',
              }}
            >
              <h1 id="d2d-title" style={{ margin: 0, textShadow: '0 4px 30px rgb(var(--bg-rgb) / .7)' }}>
                DNA to
                <br />
                Display
              </h1>
              <p className="pull" style={{ fontSize: 'clamp(1.25rem, 4.2vw, 1.9rem)', margin: '14px auto 0', maxWidth: '30ch', textShadow: '0 2px 18px rgb(var(--bg-rgb))' }}>
                Give an AI nothing but an organism's DNA. Can it draw a plant or animal it has never seen?
              </p>
              <button
                className="scroll-cue"
                onClick={() => {
                  // with reduced motion there is no step scene to play: go on to the next chapter
                  if (!stepScene(1)) document.getElementById('d2d-why')?.scrollIntoView();
                }}
              >
                Scroll to watch
                <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
                  <path d="M4 8l7 7 7-7" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div
              ref={endRef}
              className="pin-bottom-pad"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                padding: '48px 18px max(28px, 5vh)',
                textAlign: 'center',
                opacity: 0,
                background: 'linear-gradient(transparent, rgb(var(--bg-rgb) / .9) 38%)',
              }}
            >
              <p className="poster-font" style={{ fontSize: 'clamp(1.6rem, 5.6vw, 3rem)', lineHeight: 1.05, margin: '0 0 10px', filter: 'var(--head-filter)' }}>
                This root was never photographed.
              </p>
              <p className="pull" style={{ fontSize: 'clamp(1.1rem, 3.4vw, 1.45rem)', margin: '0 auto', maxWidth: '40ch', lineHeight: 1.35 }}>
                A maize root cross-section, drawn by an AI from nothing but the plant's DNA. The model never saw this plant during
                training.
              </p>
            </div>
          </ScrubCanvas>
        </section>

        {/* 1 · Why it matters */}
        <Ripple className="ch field-gold" id="d2d-why" ariaLabelledby="d2d-why-h">
          <div className="wrap">
            <Kicker id="d2d-why">Why it matters</Kicker>
            <h2 id="d2d-why-h">
              An image, <span className="underline-stroke">not just a number</span>
            </h2>
            <div className="two-col" style={{ alignItems: 'start' }}>
              <div>
                <p>
                  Imaging is slow and costly, so most plants and animals are never imaged. Genomic prediction fills the gap
                  with one number per trait, and only for traits you decided to measure in advance.
                </p>
                <p>
                  <b>The idea:</b> predict the whole image instead. Then any trait can be measured on it later, including traits
                  nobody planned for, and editing the DNA shows where each gene acts.
                </p>
                <p>
                  <b>Any images paired with genotypes:</b> this story follows maize root cross-sections, where cutting and
                  photographing thousands of roots by hand is the bottleneck. Chapter {mouseNo} runs the same code on mouse X-rays.
                </p>
              </div>
              <div style={{ display: 'grid', gap: 30 }}>
                <ComparisonRow label="Genomic prediction">
                  <div
                    className="mono"
                    style={{ border: '2px solid var(--ink)', padding: '14px 16px', fontSize: 18, fontWeight: 500, transform: 'rotate(calc(var(--tilt) * -1deg))', whiteSpace: 'nowrap', borderRadius: 4 }}
                  >
                    stele = 0.95 mm
                  </div>
                  <span className="scrawl ink">
                    one number, planned ahead
                  </span>
                </ComparisonRow>
                <ComparisonRow label="DNA to Display" nowrap>
                  <img
                    src={`${ASSET}denoise/step_50.webp`}
                    alt="A root cross-section generated from the plant's DNA"
                    loading="lazy"
                    style={{ width: THUMB, height: THUMB, objectFit: 'cover', boxShadow: '0 0 0 2px var(--ink)', borderRadius: 4, flexShrink: 0 }}
                  />
                  <Arrow />
                  <figure style={{ margin: 0, flexShrink: 0, position: 'relative' }}>
                    <img
                      src={`${ASSET}pipeline/gen_root_measured.webp`}
                      alt="The same generated root, segmented: root, stele and 14 vessels outlined so they can be measured"
                      loading="lazy"
                      style={{ width: THUMB, height: THUMB, objectFit: 'cover', boxShadow: '0 0 0 2px var(--ink)', borderRadius: 4 }}
                    />
                    <figcaption className="scrawl ink" style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, whiteSpace: 'nowrap' }}>
                      measure anything
                    </figcaption>
                  </figure>
                </ComparisonRow>
              </div>
            </div>
          </div>
        </Ripple>

        {variant === 'short' && <HowItWorks />}

        {/* 2 · Reading the genome */}
        {has('d2d-encoder') && <EncoderChapter />}
        {has('d2d-ldwin') && <LdWindowsChapter />}

        {/* 3 · Learning to see */}
        {has('d2d-see') && (
        <Ripple className="ch field-blue" id="d2d-see" ariaLabelledby="d2d-see-h">
          <div className="wrap">
            <Kicker id="d2d-see">Learning to see</Kicker>
            <h2 id="d2d-see-h">Compress the picture first</h2>
            <p style={{ maxWidth: 620 }}>
              Before it generates anything, the model learns a compressed code for the images, 48× smaller than the image
              itself. Generating in that code is fast enough to run on a laptop.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 'clamp(16px, 4vw, 40px)', marginTop: 36, alignItems: 'start' }}>
              {[
                { src: 'real_root.png', cap: 'real image', note: '3 × 256 × 256', rot: -2 },
                { src: 'wavelets.png', cap: 'wavelet bands', note: 'fixed transform', rot: 1.5 },
                { src: 'latent.png', cap: 'compressed code', note: '4 × 32 × 32 · 48× smaller', rot: -1, pix: true },
                { src: 'recon_root.png', cap: 'rebuilt image', note: 'decoded back', rot: 2 },
              ].map((s, i, arr) => (
                <figure key={s.src} className="tilt" style={{ margin: 0, position: 'relative', ['--r' as string]: `${s.rot}deg` }}>
                  <div className="plate">
                    <img src={`${ASSET}pipeline/${s.src}`} alt={s.cap} loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', imageRendering: s.pix ? 'pixelated' : 'auto' }} />
                  </div>
                  <figcaption style={{ marginTop: 10 }}>
                    <span className="poster-font" style={{ fontSize: 19 }}>{s.cap}</span>
                    <br />
                    <span className="mono" style={{ opacity: 0.8 }}>
                      {s.note}
                    </span>
                  </figcaption>
                  {i < arr.length - 1 && (
                    <span aria-hidden style={{ position: 'absolute', right: -24, top: '38%', fontSize: '1.8rem', opacity: 0.8, color: 'var(--gold)' }}>
                      →
                    </span>
                  )}
                </figure>
              ))}
            </div>
            <span className="scrawl" style={{ marginTop: 34 }}>
              the encoder compresses it, the decoder rebuilds it
            </span>
          </div>
        </Ripple>
        )}

        {/* 4 · How the models fit together */}
        {has('d2d-arch') && <ArchitectureChapter intro={variant === 'merged' ? <CompressIntro /> : undefined} />}

        {/* 5 · Denoising slider */}
        {has('d2d-denoise') && <DenoiseSlider />}

        {/* 5 · Known-answer test on the synthetic (RIL) population, with the gene dial */}
        <AnswerKeyChapter />

        {/* 6 · Where each gene shows up: heat maps on generated RIL roots */}
        {has('d2d-maps') && <GeneHeatmaps />}

        {/* 7 · Mouse */}
        <Ripple>
          <MouseChapter />
        </Ripple>

        {/* 8 · The software: d2d sets up any dataset */}
        {has('d2d-software') && <SoftwareChapter />}

        {/* 11 · Limits */}
        <section className="ch" id="d2d-limits" aria-labelledby="d2d-limits-h">
          <div className="wrap">
            <Kicker id="d2d-limits">Limits</Kicker>
            <h2 id="d2d-limits-h">What it can't do yet</h2>
            <div className="limits">
              {LIMITS.map((l) => (
                <div key={l.title} className="limit">
                  <h3>{l.title}</h3>
                  <p>{l.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 11 · Close */}
        <section className="ch field-gold" id="d2d-close" aria-labelledby="d2d-close-h">
          <div className="wrap narrow">
            <Kicker id="d2d-close">Conclusion</Kicker>
            <h2 id="d2d-close-h" className="visually-hidden">
              Summary and credits
            </h2>
            <p className="pull" style={{ fontSize: 'clamp(1.8rem, 5.5vw, 3rem)', maxWidth: '24ch' }}>
              From DNA alone, it draws images of plants and animals it never saw, and editing the DNA shows where genes act.
            </p>
            <ul className="close-points">
              <li>It trails GBLUP on simple traits but wins where genes interact (0.89 vs 0.51).</li>
              <li>Swapping a gene shows which tissue it changes: 12 of 14 designed genes point to the right one.</li>
              <li>Any trait can be measured on the image later, including ones nobody planned for.</li>
            </ul>
            <div style={{ marginTop: 40 }}>
              <p style={{ fontSize: 20, marginBottom: 6 }}>
                <b>Tyler Mitts</b>¹ · Jagdeep Sidhu¹ · Erik Amezquita¹ · Mo Akbar² · Ruairidh Sawers³
              </p>
              <p className="mono" style={{ margin: 0 }}>¹University of Missouri, Columbia, MO</p>
              <p className="mono" style={{ margin: 0 }}>²Levity Turtle LLC</p>
              <p className="mono">³Penn State University, University Park, PA</p>
              <p style={{ marginTop: 20 }}>
                <b>Acknowledgments:</b> Sergio Perez-Limon (Penn State / NC State), Alejandra Rougon
                (UNAM)
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
              {variant === 'short' && (
                <a className="stamp" href="/dna-story-preview">
                  Read the full story →
                </a>
              )}
              <a className="stamp" href={`${ASSET}reference/poster.png`} target="_blank" rel="noopener noreferrer">
                See the poster ↗
              </a>
              <a className="stamp" href="mailto:tmitts0206@gmail.com">
                Email Tyler
              </a>
              <a className="stamp" href="https://www.linkedin.com/in/tyler-mitts-a67658375/" target="_blank" rel="noopener noreferrer">
                LinkedIn ↗
              </a>
              <a
                className="stamp"
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onBack();
                }}
              >
                More of my work
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer style={{ padding: '28px 20px 40px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <img src={`${ASSET}brand/mu_mark_reversed.png`} alt="University of Missouri" loading="lazy" style={{ height: 52, width: 'auto' }} />
        <span className="mono" style={{ opacity: 0.6 }}>
          tylermitts.com/dna-to-display{MUSIC_CREDIT ? ` · music: ${MUSIC_CREDIT}` : ''}
        </span>
      </footer>
    </div>
    </VariantContext.Provider>
  );
}

const LIMITS = [
  {
    title: "DNA isn't the whole story",
    body: 'A root also depends on soil, water, nutrients and how it was grown, which the model never sees. Two plants with the same DNA can look different, and that part of the variation cannot be predicted from DNA by any model.',
  },
  {
    title: 'Real plants are the hard test',
    body: 'On real MexMAGIC roots, accuracy for unseen plants is not above chance yet (27 held-out genotypes). That is why the accuracy test uses a simulated population whose genes we designed.',
  },
  {
    title: 'Simple traits favour the standard method',
    body: 'GBLUP is still ahead on five of the six simulated traits, and on the 495 sealed test lines the mean r is 0.81 against 0.85 for GBLUP. The model pulls ahead where genes interact.',
  },
  {
    title: 'Maps show what the model learned',
    body: 'The gene-swap maps show what the model is sensitive to. On real plants that is a lead to test, not proven biology.',
  },
];

// thumbnails shrink on phones so the DNA to Display row (3 images, 2 arrows) fits on one line
const THUMB = 'clamp(64px, 19vw, 96px)';

// Short version only: the "how" chapters in one screen, with a link to the full story.
function HowItWorks() {
  const steps = [
    { src: `${ASSET}denoise/step_00.webp`, cap: 'random noise', alt: 'Random noise, where every drawing starts' },
    { src: `${ASSET}denoise/step_50.webp`, cap: 'drawn from DNA', alt: 'A root cross-section generated from the plant\'s DNA' },
    { src: `${ASSET}pipeline/gen_root_measured.webp`, cap: 'measured', alt: 'The same generated root with root, stele and vessels outlined' },
  ];
  return (
    <section className="ch field-blue" id="d2d-how" aria-labelledby="d2d-how-h">
      <div className="wrap narrow">
        <Kicker id="d2d-how">How it works</Kicker>
        <h2 id="d2d-how-h">From DNA to a picture you can measure</h2>
        <p>
          The genome is turned into a short list of numbers the image model can read. Drawing starts from random noise;
          fifty times over, a model trained on real roots and their DNA cleans it up, steered by the genome at every step.
          A fourth model then outlines the root, the stele and every vessel, so traits are measured on the drawing the same
          way as on a photograph.
        </p>
        <div className="how-row">
          {steps.map((s, i) => (
            <figure key={s.cap} style={{ margin: 0, display: 'contents' }}>
              {i > 0 && (
                <span style={{ gridRow: 1, gridColumn: 2 * i }}>
                  <Arrow />
                </span>
              )}
              <img src={s.src} alt={s.alt} loading="lazy" style={{ gridRow: 1, gridColumn: 2 * i + 1, width: '100%', aspectRatio: '1', objectFit: 'cover', boxShadow: '0 0 0 2px var(--ink)', borderRadius: 4, display: 'block' }} />
              <figcaption className="mono" style={{ gridRow: 2, gridColumn: 2 * i + 1 }}>{s.cap}</figcaption>
            </figure>
          ))}
        </div>
        <p style={{ marginTop: 28 }}>
          <a className="stamp" href="/dna-story-preview">
            Every step, animated, in the full story →
          </a>
        </p>
      </div>
    </section>
  );
}

// Merged version only: "Learning to see" as part of the architecture chapter's intro.
function CompressIntro() {
  const steps = [
    { src: 'real_root.png', cap: 'real image' },
    { src: 'latent.png', cap: 'compressed code', pix: true },
    { src: 'recon_root.png', cap: 'rebuilt image' },
  ];
  return (
    <>
      <p>
        First, the model learns a compressed code for the images, 48× smaller than the image itself. It generates in that
        code, which is fast enough to run on a laptop, and a decoder turns the result back into a picture.
      </p>
      <div className="how-row" style={{ marginTop: 18, ['--how-w' as string]: '112px' }}>
        {steps.map((s, i) => (
          <figure key={s.src} style={{ margin: 0, display: 'contents' }}>
            {i > 0 && (
              <span style={{ gridRow: 1, gridColumn: 2 * i }}>
                <Arrow />
              </span>
            )}
            <img src={`${ASSET}pipeline/${s.src}`} alt={s.cap} loading="lazy" style={{ gridRow: 1, gridColumn: 2 * i + 1, width: '100%', aspectRatio: '1', objectFit: 'cover', boxShadow: '0 0 0 2px var(--ink)', borderRadius: 4, display: 'block', imageRendering: s.pix ? 'pixelated' : 'auto' }} />
            <figcaption className="mono" style={{ gridRow: 2, gridColumn: 2 * i + 1 }}>{s.cap}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

function ComparisonRow({ label, nowrap, children }: { label: string; nowrap?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <div className="mono" style={{ fontWeight: 500, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.08em' }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(6px, 2vw, 12px)', flexWrap: nowrap ? 'nowrap' : 'wrap', marginBottom: nowrap ? 30 : 0 }}>
        <img
          src={`${ASSET}pipeline/genotype.png`}
          alt="The plant's genotype"
          loading="lazy"
          style={{ width: THUMB, height: `calc(${THUMB} * 0.77)`, objectFit: 'cover', boxShadow: '0 0 0 2px var(--ink)', borderRadius: 4, flexShrink: 0, alignSelf: 'center' }}
        />
        <Arrow />
        {children}
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 40 18" aria-hidden style={{ flexShrink: 0, width: 'clamp(26px, 8vw, 40px)', height: 'auto', alignSelf: 'center' }}>
      <path d="M2 10 C 12 7, 22 12, 34 9" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M27 3 L 36 9 L 28 15" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// One gold zig-zag behind the cut-out root: left, right, left, right, left, from the top of
// the root to the bottom, with uneven reach and spacing so it isn't symmetrical. It draws itself
// in from top to bottom as the root forms (driven by --k from the scroll position). The corners
// always sit just past the screen edges, on phones and wide screens alike, so the points are
// never seen.
const ZIG = [
  [4, 4],
  [96, 22],
  [2, 50],
  [94, 74],
  [6, 96],
];
const ColdBackdrop = forwardRef<HTMLDivElement>(function ColdBackdrop(_, ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const { w, h } = size;
  if (!w) return <div ref={ref} className="cold-backdrop" aria-hidden />;
  // the root's box, as laid out by the cold open (see .cold-backdrop in dna.css)
  const S = w / h >= 10 / 13 ? 0.66 * Math.min(w, h) : Math.min(0.92 * w, 0.56 * h);
  const W = S * 1.75;
  const top = h / 2 - 0.08 * h - W / 2;
  const left = w / 2 - W / 2;
  const at = (v: number, o: number) => o + ((v + 20) / 140) * W;
  const sw = (6 / 140) * W;
  const ys = ZIG.map(([, y]) => at(y, top));
  // Reach at least as far as on a phone, and far enough that the inside of each bend (which
  // sits further in the sharper the bend, i.e. the wider the screen) is off-screen too.
  let xl = Math.min(at(4, left), -0.04 * w);
  let xr = Math.max(at(96, left), 1.04 * w);
  for (let it = 0; it < 6; it++) {
    const xs = ZIG.map(([x]) => xl + ((x - 2) / 94) * (xr - xl));
    let needL = 0;
    let needR = 0;
    for (let j = 1; j < ZIG.length - 1; j++) {
      const a1 = Math.atan2(Math.abs(ys[j] - ys[j - 1]), Math.abs(xs[j] - xs[j - 1]));
      const a2 = Math.atan2(Math.abs(ys[j + 1] - ys[j]), Math.abs(xs[j + 1] - xs[j]));
      const inner = xs[j] < w / 2 ? xs[j] + sw / 2 / Math.sin((a1 + a2) / 2) : xs[j] - sw / 2 / Math.sin((a1 + a2) / 2);
      if (xs[j] < w / 2) needL = Math.max(needL, inner + 0.01 * w);
      else needR = Math.max(needR, w * 1.01 - inner);
    }
    if (needL <= 0.5 && needR <= 0.5) break;
    xl -= Math.max(0, needL);
    xr += Math.max(0, needR);
  }
  const pts = ZIG.map(([x], i) => `${xl + ((x - 2) / 94) * (xr - xl)},${ys[i]}`).join(' ');
  return (
    <div ref={ref} className="cold-backdrop" aria-hidden>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="none">
        <polyline
          className="cb-zig"
          points={pts}
          pathLength={1}
          fill="none"
          stroke="#F1B82D"
          strokeWidth={sw}
          strokeLinejoin="miter"
          strokeLinecap="square"
          strokeMiterlimit={12}
        />
      </svg>
    </div>
  );
});
