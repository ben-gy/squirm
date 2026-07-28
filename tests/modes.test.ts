/**
 * modes.test.ts — the three modes are a real spread (principle #14), and an id off
 * the wire is validated before it reaches the deal (a prototype key must not leak
 * through as a Mode of undefined fields — the MODES[id]||DEFAULT trap).
 */

import { describe, expect, it } from 'vitest';
import { MODES, MODE_IDS, DEFAULT_MODE, modeOf } from '../src/modes';

describe('modeOf validates untrusted ids', () => {
  it('resolves the three real modes', () => {
    for (const id of MODE_IDS) expect(modeOf(id).id).toBe(id);
  });
  it('falls back for unknown or non-string ids, never returns undefined fields', () => {
    for (const bad of ['nope', '', undefined, null, 42, {}, 'constructor', '__proto__', 'toString']) {
      const m = modeOf(bad as unknown);
      expect(m.id).toBe(DEFAULT_MODE);
      expect(m.rules.types.length).toBeGreaterThan(0);
      expect(typeof m.rules.threshold).toBe('number');
    }
  });
});

describe('the modes actually play differently', () => {
  it('Snap removes peek; Parlour and Swarm keep it', () => {
    expect(MODES.snap.rules.peek).toBe(false);
    expect(MODES.parlour.rules.peek).toBe(true);
    expect(MODES.swarm.rules.peek).toBe(true);
  });
  it('Swarm is the low-threshold knife fight', () => {
    expect(MODES.swarm.rules.threshold).toBe(3);
    expect(MODES.parlour.rules.threshold).toBe(4);
    expect(MODES.snap.rules.threshold).toBe(4);
  });
  it('type counts differ (6 / 5 / 4)', () => {
    expect(MODES.parlour.rules.types.length).toBe(6);
    expect(MODES.snap.rules.types.length).toBe(5);
    expect(MODES.swarm.rules.types.length).toBe(4);
  });
  it('every mode has a sane per-decision timer and a non-negative peek budget', () => {
    for (const id of MODE_IDS) {
      expect(MODES[id].rules.decisionMs).toBeGreaterThan(5000);
      expect(MODES[id].rules.peekBudget).toBeGreaterThanOrEqual(0);
      expect(MODES[id].rules.copiesBase).toBeGreaterThan(0);
      expect(MODES[id].rules.copiesPerPlayer).toBeGreaterThan(0);
    }
  });
});
