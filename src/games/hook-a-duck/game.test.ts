import { describe, expect, it } from 'vitest';
import {
  CASTS,
  DUCK_COUNT,
  DUCK_VALUES,
  HOOK_TIME,
  STREAM,
  STREAM_SPEED,
  cast,
  createState,
  duckAt,
  duckPosition,
  step,
  type Duck,
} from './game';

/** A state with one duck sitting still at the front of the stream. */
function stateWithDuck(value: number) {
  const state = createState(() => 0);
  const duck: Duck = { angle: Math.PI / 2, value };
  state.ducks = [duck];
  return { state, duck };
}

/** Steps until the hook is back up. */
function finishCast(state: ReturnType<typeof createState>) {
  for (let i = 0; i < 100 && state.hook.motion !== 'ready'; i++) step(state, HOOK_TIME / 4);
}

describe('hook a duck', () => {
  it('starts with every cast left, no score and a stream of ducks', () => {
    const state = createState();
    expect(state.casts).toBe(CASTS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.ducks).toHaveLength(DUCK_COUNT);
    for (const duck of state.ducks) expect(DUCK_VALUES).toContain(duck.value);
  });

  it('floats the ducks round the stream in a loop', () => {
    const state = createState();
    const duck = state.ducks[0];
    duck.angle = 0;
    step(state, 1);
    expect(duck.angle).toBeCloseTo(STREAM_SPEED);
    step(state, (Math.PI * 2) / STREAM_SPEED);
    expect(duck.angle).toBeCloseTo(STREAM_SPEED);
    expect(duck.angle).toBeLessThan(Math.PI * 2);
  });

  it('uses one cast each time the hook goes down', () => {
    const state = createState();
    expect(cast(state, 400, 400)).toBe(true);
    expect(state.casts).toBe(CASTS - 1);
    expect(state.hook.motion).toBe('lowering');
  });

  it('cannot cast again while the hook is still out', () => {
    const state = createState();
    cast(state, 400, 400);
    expect(cast(state, 400, 400)).toBe(false);
    expect(state.casts).toBe(CASTS - 1);
  });

  it('scores the number on the base of the duck it hooks', () => {
    const { state, duck } = stateWithDuck(25);
    // Aim where the duck will be once the hook is down.
    const later = { ...duck, angle: duck.angle + STREAM_SPEED * HOOK_TIME };
    const aim = duckPosition(later);
    cast(state, aim.x, aim.y);
    step(state, HOOK_TIME);
    expect(state.score).toBe(25);
    expect(state.hook.caught?.value).toBe(25);
    expect(state.ducks).toHaveLength(0);
  });

  it('puts a hooked duck back in the stream once the hook is up', () => {
    const { state, duck } = stateWithDuck(10);
    const aim = duckPosition({ ...duck, angle: duck.angle + STREAM_SPEED * HOOK_TIME });
    cast(state, aim.x, aim.y);
    finishCast(state);
    expect(state.hook.caught).toBeNull();
    expect(state.ducks).toHaveLength(1);
  });

  it('scores nothing when the hook misses', () => {
    const { state } = stateWithDuck(50);
    cast(state, STREAM.x, STREAM.y);
    finishCast(state);
    expect(state.score).toBe(0);
    expect(state.ducks).toHaveLength(1);
  });

  it('ends the round once the last cast is back up', () => {
    const state = createState();
    state.casts = 1;
    cast(state, STREAM.x, STREAM.y);
    step(state, HOOK_TIME / 2);
    expect(state.phase).toBe('playing');
    finishCast(state);
    expect(state.phase).toBe('over');
    expect(cast(state, STREAM.x, STREAM.y)).toBe(false);
  });

  it('only hooks a duck close to the hook', () => {
    const duck: Duck = { angle: 0, value: 5 };
    const pos = duckPosition(duck);
    expect(duckAt([duck], pos.x + 10, pos.y)).toBe(duck);
    expect(duckAt([duck], pos.x + 60, pos.y)).toBeUndefined();
  });
});
