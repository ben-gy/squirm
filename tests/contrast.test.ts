/**
 * contrast.test.ts — MANDATORY (principle #22). "Screenshot it and look" cannot see
 * an invisible game piece. Every critter is drawn ON the cream card surface, so each
 * critter colour is held to the WCAG 2.1 §1.4.11 graphic floor of 3:1 against the
 * card; the meaning colours (danger ring, actor/target highlights, peek) are held to
 * 3:1 against the dark surfaces they sit on; and text to the 4.5:1 body floor. Pure,
 * instant, no canvas — critters are DOM SVG, so the constants ARE what is painted (the
 * in-browser probe confirmed chip bg == #f4ebe0 and grub fill == #2c7a2f).
 *
 * Colour is a SUPPLEMENTARY cue — each critter also has a unique silhouette — but
 * every role still has to be visible, so it is pinned here.
 */

import { describe, expect, it } from 'vitest';
import { CRITTER_COLOR, SURFACE, MEANING, contrast } from '../src/critters';

const MIN = 3;
const MIN_TEXT = 4.5;

describe('the contrast helper is right', () => {
  it('matches known WCAG values', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 1);
    expect(contrast('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
  it('is symmetric', () => {
    expect(contrast(CRITTER_COLOR.grub, SURFACE.card)).toBeCloseTo(
      contrast(SURFACE.card, CRITTER_COLOR.grub),
      6,
    );
  });
});

describe('every critter is visible on the cream card it is drawn on', () => {
  for (const [name, col] of Object.entries(CRITTER_COLOR)) {
    it(`${name} (${col}) on the card`, () => {
      const r = contrast(col, SURFACE.card);
      expect(r, `${col} on ${SURFACE.card} = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(MIN);
    });
  }
});

describe('the meaning colours read on the dark surfaces they sit on', () => {
  // Each highlight/ring is drawn on the felt board and the panels, never on a card.
  const on: Array<[keyof typeof MEANING, Array<keyof typeof SURFACE>]> = [
    ['good', ['panel', 'felt']],
    ['bad', ['panel', 'felt']],
    ['accent', ['panel', 'felt']],
    ['violet', ['panel', 'felt']],
    ['peek', ['panel', 'felt']],
  ];
  for (const [role, surfs] of on) {
    for (const s of surfs) {
      it(`${role} on ${s}`, () => {
        const r = contrast(MEANING[role], SURFACE[s]);
        expect(r, `${MEANING[role]} on ${SURFACE[s]} = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(MIN);
      });
    }
  }
});

describe('text reads on its surface', () => {
  it('ink on the felt and panels', () => {
    expect(contrast(SURFACE.ink, SURFACE.felt)).toBeGreaterThanOrEqual(MIN_TEXT);
    expect(contrast(SURFACE.ink, SURFACE.panel)).toBeGreaterThanOrEqual(MIN_TEXT);
  });
  it('the dark card ink on the cream card (chip counts, claim labels)', () => {
    expect(contrast(SURFACE.inkCard, SURFACE.card)).toBeGreaterThanOrEqual(MIN_TEXT);
  });
});
