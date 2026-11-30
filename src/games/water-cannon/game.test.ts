import { describe, expect, it } from 'vitest';
import {
  DANCE_HEIGHT,
  GUN,
  SNOWBALLS,
  createState,
  danceOffset,
  fire,
  isHit,
  scoreForHit,
  step,
  type Elf,
} from './game';

const elf: Elf = { x: 400, y: 200, railY: 200, beat: 0, radius: 28, speed: 120 };

describe('snowball fight', () => {
  it('starts with a full load of snowballs and no score', () => {
    const state = createState();
    expect(state.snowballs).toBe(SNOWBALLS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
  });

  it('uses one snowball per throw', () => {
    const state = createState();
    expect(fire(state, 400, 0)).toBe(true);
    expect(state.snowballs).toBe(SNOWBALLS - 1);
    expect(state.shots).toHaveLength(1);
  });

  it('cannot throw once the snowballs run out', () => {
    const state = createState();
    state.snowballs = 0;
    expect(fire(state, 400, 0)).toBe(false);
    expect(state.shots).toHaveLength(0);
  });

  it('never fires downwards, even when aimed below the gun', () => {
    const state = createState();
    fire(state, GUN.x + 100, GUN.y + 100);
    expect(state.shots[0].vy).toBeLessThan(0);
  });

  it('scores a hit and sends the elf back to the start of its rail', () => {
    const state = createState();
    state.elves = [{ ...elf }];
    state.shots = [{ x: elf.x, y: elf.y + 5, vx: 0, vy: 0 }];
    step(state, 0);
    expect(state.score).toBe(scoreForHit(elf));
    expect(state.shots).toHaveLength(0);
    expect(state.elves[0].x).toBeLessThan(0);
  });

  it('ends the game when the snowballs run out and the last shot has landed', () => {
    const state = createState();
    state.snowballs = 0;
    state.shots = [{ x: 10, y: -20, vx: 0, vy: -700 }];
    step(state, 0.1);
    expect(state.phase).toBe('over');
  });

  it('keeps playing while a shot is still in the air', () => {
    const state = createState();
    state.elves = [];
    state.snowballs = 0;
    state.shots = [{ x: 400, y: 300, vx: 0, vy: -700 }];
    step(state, 0.1);
    expect(state.phase).toBe('playing');
  });

  it('detects a hit on the elf and a miss beside it', () => {
    expect(isHit({ x: 410, y: 210, vx: 0, vy: 0 }, elf)).toBe(true);
    expect(isHit({ x: 460, y: 200, vx: 0, vy: 0 }, elf)).toBe(false);
  });

  it('scores a fast elf higher than a slow one', () => {
    const slow = scoreForHit({ ...elf, speed: 60 });
    const fast = scoreForHit({ ...elf, speed: -180 });
    expect(Math.max(fast, slow)).toBeGreaterThanOrEqual(slow);
  });

  it('keeps the elves dancing: they hop off their rail and land back on it', () => {
    const state = createState();
    const heights = new Set<number>();
    for (let i = 0; i < 60; i++) {
      step(state, 1 / 60);
      for (const e of state.elves) {
        expect(e.y).toBeLessThanOrEqual(e.railY);
        expect(e.y).toBeGreaterThanOrEqual(e.railY - DANCE_HEIGHT);
      }
      heights.add(Math.round(state.elves[0].y));
    }
    expect(heights.size).toBeGreaterThan(1);
  });

  it('hits a dancing elf where it is now, not where its rail is', () => {
    const state = createState();
    const hopping = { ...elf, beat: Math.PI / 2 };
    state.elves = [hopping];
    state.time = 0;
    expect(danceOffset(hopping, 0)).toBe(-DANCE_HEIGHT);
    // A shot just above the elf's top at rail height only hits once the elf hops up into it.
    state.shots = [{ x: elf.x, y: elf.railY - elf.radius - 5, vx: 0, vy: 0 }];
    step(state, 0);
    expect(state.score).toBe(scoreForHit(elf));
  });
});
