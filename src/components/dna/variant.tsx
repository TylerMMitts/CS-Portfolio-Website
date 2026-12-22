import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';

// Versions of the story to compare side by side, one route each (see App.tsx):
//   base    /dna-story-preview         the full story
//   merged  /dna-story-preview-merged  "Learning to see" folded into the architecture chapter, no denoise slider
//   short   /dna-story-preview-short   a short version for poster visitors, with a link to the full one
//   ld      /dna-story-preview-ld      the full story, plus a chapter on d2d's LD-aware windows (real WiDiv run values)
export type StoryVariant = 'base' | 'merged' | 'short' | 'ld';

export const VariantContext = createContext<StoryVariant>('base');
export const useVariant = () => useContext(VariantContext);

const ALL: { id: string; label: string }[] = [
  { id: 'd2d-top', label: 'Drawn from DNA' },
  { id: 'd2d-why', label: 'Why an image' },
  { id: 'd2d-how', label: 'How it works' },
  { id: 'd2d-encoder', label: 'Reading the genome' },
  { id: 'd2d-ldwin', label: 'LD-aware windows' },
  { id: 'd2d-see', label: 'Learning to see' },
  { id: 'd2d-arch', label: 'How the pieces fit' },
  { id: 'd2d-denoise', label: 'Your turn to drive' },
  { id: 'd2d-accuracy', label: 'Does it work?' },
  { id: 'd2d-change', label: 'Change one gene' },
  { id: 'd2d-maps', label: 'Where genes act' },
  { id: 'd2d-mouse', label: 'Not just maize' },
  { id: 'd2d-software', label: 'The software' },
  { id: 'd2d-limits', label: "What it can't do yet" },
  { id: 'd2d-close', label: 'Conclusion' },
];

// chapters each version leaves out
const SKIP: Record<StoryVariant, string[]> = {
  base: ['d2d-how', 'd2d-ldwin'],
  ld: ['d2d-how'],
  merged: ['d2d-how', 'd2d-ldwin', 'd2d-see', 'd2d-denoise'],
  short: ['d2d-ldwin', 'd2d-encoder', 'd2d-see', 'd2d-arch', 'd2d-denoise', 'd2d-maps', 'd2d-software'],
};

export function chaptersFor(v: StoryVariant) {
  return ALL.filter((c) => !SKIP[v].includes(c.id)).map((c, i) => ({ ...c, n: String(i).padStart(2, '0') }));
}

export const hasChapter = (v: StoryVariant, id: string) => !SKIP[v].includes(id);

export function useChapters() {
  return chaptersFor(useVariant());
}

// the chapter number shown in a kicker, e.g. "02"
export function useChapterNo(id: string) {
  return useChapters().find((c) => c.id === id)?.n ?? '';
}

// a chapter's kicker, numbered for this version of the story: "02 · Reading the genome"
export function Kicker({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span className="kicker">
      {useChapterNo(id)} · {children}
    </span>
  );
}
