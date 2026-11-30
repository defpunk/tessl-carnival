import { describe, expect, it } from 'vitest';
import {
  FLIGHT_TIME,
  RINGS,
  ROWS,
  WOBBLE,
  createState,
  ringsNeck,
  step,
  toss,
  wobble,
} from './game';

/** Lets every ring in the air land. */
function land(state: ReturnType<typeof createState>) {
  step(state, FLIGHT_TIME);
}

describe('ring toss', () => {
  it('starts with every ring, no score and a grid of snowmen', () => {
    const state = createState();
    expect(state.ringsLeft).toBe(RINGS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.snowmen).toHaveLength(ROWS.length * 4);
  });

  it('uses one ring per toss', () => {
    const state = createState();
    expect(toss(state, 400, 200)).toBe(true);
    expect(state.ringsLeft).toBe(RINGS - 1);
    expect(state.rings).toHaveLength(1);
  });

  it('cannot toss once the rings run out', () => {
    const state = createState();
    state.ringsLeft = 0;
    expect(toss(state, 400, 200)).toBe(false);
    expect(state.rings).toHaveLength(0);
  });

  it('scores a ring that lands on a neck once it lands, not before', () => {
    const state = createState();
    const front = state.snowmen.find((s) => s.y === ROWS[2].y)!;
    toss(state, front.x, front.y);
    step(state, FLIGHT_TIME / 2);
    expect(state.score).toBe(0);
    step(state, FLIGHT_TIME / 2);
    expect(state.score).toBe(ROWS[2].points);
    expect(front.rings).toBe(1);
  });

  it('scores more for snowmen further back', () => {
    const scores = ROWS.map((row) => {
      const state = createState();
      const snowman = state.snowmen.find((s) => s.y === row.y)!;
      toss(state, snowman.x, snowman.y);
      land(state);
      return state.score;
    });
    expect(scores).toEqual([30, 20, 10]);
  });

  it('scores nothing for a ring that misses every neck', () => {
    const state = createState();
    toss(state, 0, 450);
    land(state);
    expect(state.score).toBe(0);
    expect(state.rings).toHaveLength(0);
  });

  it('drifts the ring sideways with the wobble', () => {
    const state = createState();
    const snowman = state.snowmen[0];
    step(state, 0.6);
    const drift = wobble(state.time);
    expect(Math.abs(drift)).toBeGreaterThan(0);
    expect(Math.abs(drift)).toBeLessThanOrEqual(WOBBLE);
    toss(state, snowman.x, snowman.y);
    expect(state.rings[0].toX).toBeCloseTo(snowman.x + drift);
  });

  it('catches a neck only within reach, smaller for snowmen further back', () => {
    const state = createState();
    const back = state.snowmen.find((s) => s.y === ROWS[0].y)!;
    const front = state.snowmen.find((s) => s.y === ROWS[2].y)!;
    expect(ringsNeck(front, front.x + 15, front.y)).toBe(true);
    expect(ringsNeck(back, back.x + 15, back.y)).toBe(false);
  });

  it('ends the round once the last ring lands', () => {
    const state = createState();
    for (let i = 0; i < RINGS; i++) toss(state, 400, 200);
    expect(state.ringsLeft).toBe(0);
    step(state, FLIGHT_TIME / 2);
    expect(state.phase).toBe('playing');
    step(state, FLIGHT_TIME / 2);
    expect(state.phase).toBe('over');
    expect(toss(state, 400, 200)).toBe(false);
  });
});
