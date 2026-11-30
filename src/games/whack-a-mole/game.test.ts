import { describe, expect, it } from 'vitest';
import {
  COLUMNS,
  POINTS_PER_WHACK,
  POP_INTERVAL,
  ROUND_TIME,
  ROWS,
  UP_TIME,
  createState,
  popInterval,
  popUp,
  step,
  timeLeft,
  upTime,
  whack,
} from './game';

describe('whack a gnome', () => {
  it('starts with a full clock, no score and every hole empty', () => {
    const state = createState();
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(timeLeft(state)).toBe(ROUND_TIME);
    expect(state.holes).toHaveLength(COLUMNS * ROWS);
    for (const hole of state.holes) expect(hole.up).toBe(0);
  });

  it('pops a gnome up from an empty hole', () => {
    const state = createState(() => 0);
    expect(popUp(state)).toBe(true);
    expect(state.holes[0].up).toBe(UP_TIME.start);
  });

  it('scores a whack on a gnome that is up, and knocks it down', () => {
    const state = createState(() => 0);
    popUp(state);
    const hole = state.holes[0];
    expect(whack(state, hole.x, hole.y)).toBe(true);
    expect(state.score).toBe(POINTS_PER_WHACK);
    expect(hole.up).toBe(0);
    expect(whack(state, hole.x, hole.y)).toBe(false);
    expect(state.score).toBe(POINTS_PER_WHACK);
  });

  it('scores nothing for a whack on an empty hole or between holes', () => {
    const state = createState(() => 0);
    popUp(state);
    const empty = state.holes[1];
    expect(whack(state, empty.x, empty.y)).toBe(false);
    expect(whack(state, 0, 0)).toBe(false);
    expect(state.score).toBe(0);
  });

  it('drops a gnome back down when its time is up', () => {
    const state = createState(() => 0);
    state.nextPop = ROUND_TIME;
    popUp(state);
    step(state, UP_TIME.start + 0.01);
    expect(state.holes[0].up).toBe(0);
    expect(whack(state, state.holes[0].x, state.holes[0].y)).toBe(false);
  });

  it('pops gnomes up on its own as time passes', () => {
    const state = createState();
    for (let i = 0; i < 40; i++) step(state, 0.05);
    expect(state.holes.some((hole) => hole.up > 0)).toBe(true);
  });

  it('speeds up as the round goes on', () => {
    expect(upTime(0)).toBe(UP_TIME.start);
    expect(upTime(ROUND_TIME)).toBe(UP_TIME.end);
    expect(upTime(ROUND_TIME / 2)).toBeLessThan(upTime(0));
    expect(popInterval(0)).toBe(POP_INTERVAL.start);
    expect(popInterval(ROUND_TIME)).toBe(POP_INTERVAL.end);
    expect(popInterval(ROUND_TIME / 2)).toBeLessThan(popInterval(0));
  });

  it('ends the round when the clock runs out', () => {
    const state = createState();
    step(state, ROUND_TIME - 0.1);
    expect(state.phase).toBe('playing');
    step(state, 0.2);
    expect(state.phase).toBe('over');
    expect(timeLeft(state)).toBe(0);
    for (const hole of state.holes) expect(hole.up).toBe(0);
  });

  it('ignores whacks once the round is over', () => {
    const state = createState(() => 0);
    step(state, ROUND_TIME);
    const hole = state.holes[0];
    hole.up = 1;
    expect(whack(state, hole.x, hole.y)).toBe(false);
    expect(state.score).toBe(0);
  });
});
