import { describe, expect, it } from 'vitest';
import {
  LASSO_TIME,
  REINDEER_COUNT,
  REINDEER_VALUES,
  THROWS,
  TRACK,
  TRACK_SPEED,
  createState,
  reindeerAt,
  reindeerPosition,
  step,
  throwLasso,
  type Reindeer,
} from './game';

/** A state with one reindeer standing still at the front of the track. */
function stateWithReindeer(value: number) {
  const state = createState(() => 0);
  const deer: Reindeer = { angle: Math.PI / 2, value };
  state.reindeer = [deer];
  return { state, deer };
}

/** Steps until the lasso is back up. */
function finishThrow(state: ReturnType<typeof createState>) {
  for (let i = 0; i < 100 && state.lasso.motion !== 'ready'; i++) step(state, LASSO_TIME / 4);
}

describe('rope a reindeer', () => {
  it('starts with every throw left, no score and a herd of reindeer', () => {
    const state = createState();
    expect(state.throws).toBe(THROWS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.reindeer).toHaveLength(REINDEER_COUNT);
    for (const deer of state.reindeer) expect(REINDEER_VALUES).toContain(deer.value);
  });

  it('runs the reindeer round the track in a loop', () => {
    const state = createState();
    const deer = state.reindeer[0];
    deer.angle = 0;
    step(state, 1);
    expect(deer.angle).toBeCloseTo(TRACK_SPEED);
    step(state, (Math.PI * 2) / TRACK_SPEED);
    expect(deer.angle).toBeCloseTo(TRACK_SPEED);
    expect(deer.angle).toBeLessThan(Math.PI * 2);
  });

  it('uses one throw each time the lasso drops', () => {
    const state = createState();
    expect(throwLasso(state, 400, 400)).toBe(true);
    expect(state.throws).toBe(THROWS - 1);
    expect(state.lasso.motion).toBe('dropping');
  });

  it('cannot throw again while the lasso is still out', () => {
    const state = createState();
    throwLasso(state, 400, 400);
    expect(throwLasso(state, 400, 400)).toBe(false);
    expect(state.throws).toBe(THROWS - 1);
  });

  it('scores the number on the tag of the reindeer it ropes', () => {
    const { state, deer } = stateWithReindeer(25);
    // Aim where the reindeer will be once the lasso is down.
    const later = { ...deer, angle: deer.angle + TRACK_SPEED * LASSO_TIME };
    const aim = reindeerPosition(later);
    throwLasso(state, aim.x, aim.y);
    step(state, LASSO_TIME);
    expect(state.score).toBe(25);
    expect(state.lasso.caught?.value).toBe(25);
    expect(state.reindeer).toHaveLength(0);
  });

  it('puts a roped reindeer back on the track once the lasso is up', () => {
    const { state, deer } = stateWithReindeer(10);
    const aim = reindeerPosition({ ...deer, angle: deer.angle + TRACK_SPEED * LASSO_TIME });
    throwLasso(state, aim.x, aim.y);
    finishThrow(state);
    expect(state.lasso.caught).toBeNull();
    expect(state.reindeer).toHaveLength(1);
  });

  it('scores nothing when the lasso misses', () => {
    const { state } = stateWithReindeer(50);
    throwLasso(state, TRACK.x, TRACK.y);
    finishThrow(state);
    expect(state.score).toBe(0);
    expect(state.reindeer).toHaveLength(1);
  });

  it('ends the round once the last throw is back up', () => {
    const state = createState();
    state.throws = 1;
    throwLasso(state, TRACK.x, TRACK.y);
    step(state, LASSO_TIME / 2);
    expect(state.phase).toBe('playing');
    finishThrow(state);
    expect(state.phase).toBe('over');
    expect(throwLasso(state, TRACK.x, TRACK.y)).toBe(false);
  });

  it('only ropes a reindeer close to the lasso', () => {
    const deer: Reindeer = { angle: 0, value: 5 };
    const pos = reindeerPosition(deer);
    expect(reindeerAt([deer], pos.x + 10, pos.y)).toBe(deer);
    expect(reindeerAt([deer], pos.x + 60, pos.y)).toBeUndefined();
  });
});
