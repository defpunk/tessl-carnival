import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const RINGS = 8;
/** Seconds a ring spends in the air. */
export const FLIGHT_TIME = 0.6;
/** How far, in pixels, a ring can drift left or right of the aim. */
export const WOBBLE = 18;
/** How fast the drift swings, in radians per second. */
const WOBBLE_SPEED = 2.6;
export const THROWER = { x: WIDTH / 2, y: HEIGHT - 30 } as const;
const COLUMNS = 4;
/** Rows of snowmen, back first. Further back is smaller and worth more. */
export const ROWS = [
  { y: 130, size: 0.7, points: 30 },
  { y: 210, size: 0.85, points: 20 },
  { y: 300, size: 1, points: 10 },
] as const;
/** How close to a full-size snowman's neck a ring must land to catch it. */
const NECK_REACH = 16;

export interface Snowman {
  x: number;
  /** Where the neck is: between the head and the body. */
  y: number;
  size: number;
  points: number;
  rings: number;
}

export interface Ring {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  age: number;
}

export interface RingTossState {
  snowmen: Snowman[];
  rings: Ring[];
  ringsLeft: number;
  score: number;
  /** Seconds since the round started, which drives the wobble. */
  time: number;
  phase: 'playing' | 'over';
}

export function createState(): RingTossState {
  const spacing = WIDTH / COLUMNS;
  const snowmen = ROWS.flatMap((row) =>
    Array.from({ length: COLUMNS }, (_, i) => ({
      x: spacing * i + spacing / 2,
      y: row.y,
      size: row.size,
      points: row.points,
      rings: 0,
    })),
  );
  return { snowmen, rings: [], ringsLeft: RINGS, score: 0, time: 0, phase: 'playing' };
}

/** How far the next ring drifts sideways from the aim at this moment. */
export function wobble(time: number): number {
  return WOBBLE * Math.sin(time * WOBBLE_SPEED);
}

/** True when a ring landing at (x, y) goes over the snowman's neck. */
export function ringsNeck(snowman: Snowman, x: number, y: number): boolean {
  return Math.hypot(x - snowman.x, y - snowman.y) <= NECK_REACH * snowman.size;
}

/** Throws one ring towards the aim point. Returns false if nothing was thrown. */
export function toss(state: RingTossState, aimX: number, aimY: number): boolean {
  if (state.phase !== 'playing' || state.ringsLeft === 0) return false;
  state.rings.push({
    fromX: THROWER.x,
    fromY: THROWER.y,
    toX: aimX + wobble(state.time),
    toY: Math.min(aimY, THROWER.y - 1),
    age: 0,
  });
  state.ringsLeft -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: RingTossState, dt: number): void {
  state.time += dt;

  const flying: Ring[] = [];
  for (const ring of state.rings) {
    ring.age += dt;
    if (ring.age < FLIGHT_TIME) {
      flying.push(ring);
      continue;
    }
    const caught = state.snowmen.find((s) => ringsNeck(s, ring.toX, ring.toY));
    if (caught) {
      caught.rings += 1;
      state.score += caught.points;
    }
  }
  state.rings = flying;

  if (state.ringsLeft === 0 && state.rings.length === 0) state.phase = 'over';
}

function drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, 18 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function draw(ctx: CanvasRenderingContext2D, state: RingTossState, aim: { x: number; y: number }) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  for (const row of ROWS) {
    ctx.fillStyle = colors.wood;
    ctx.fillRect(0, row.y + 34 * row.size, WIDTH, 6);
  }

  ctx.lineWidth = 4;
  for (const snowman of state.snowmen) {
    const s = snowman.size;
    ctx.fillStyle = colors.stripeB;
    ctx.beginPath();
    ctx.arc(snowman.x, snowman.y + 18 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(snowman.x, snowman.y - 12 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.background;
    ctx.beginPath();
    ctx.arc(snowman.x - 4 * s, snowman.y - 14 * s, 2 * s, 0, Math.PI * 2);
    ctx.arc(snowman.x + 4 * s, snowman.y - 14 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.accent;
    ctx.fillRect(snowman.x, snowman.y - 11 * s, 8 * s, 3 * s);

    ctx.strokeStyle = colors.accent;
    for (let i = 0; i < snowman.rings; i++) {
      drawRing(ctx, snowman.x, snowman.y + 2 * s + i * 4 * s, s * 0.8);
    }
  }

  ctx.strokeStyle = colors.accent;
  for (const ring of state.rings) {
    const t = ring.age / FLIGHT_TIME;
    const x = ring.fromX + (ring.toX - ring.fromX) * t;
    const lift = Math.sin(Math.PI * t) * 80;
    const y = ring.fromY + (ring.toY - ring.fromY) * t - lift;
    drawRing(ctx, x, y, 1 - 0.3 * t);
  }

  // Where the next ring would land, drifting with the wobble.
  if (state.phase === 'playing' && state.ringsLeft > 0) {
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 2;
    drawRing(ctx, aim.x + wobble(state.time), Math.min(aim.y, THROWER.y - 1), 0.6);
  }

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Rings ${state.ringsLeft}/${RINGS}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of rings! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const ringToss: CarnivalGame = {
  id: 'ring-toss',
  name: 'Ring Toss',
  description: 'Land rings on the snowmen before you run out. Snowmen further back score more.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: WIDTH / 2, y: ROWS[1].y };

    const toCanvas = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
      };
    };
    const onMove = (event: PointerEvent) => Object.assign(aim, toCanvas(event));
    const onDown = (event: PointerEvent) => {
      Object.assign(aim, toCanvas(event));
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
      } else {
        toss(state, aim.x, aim.y);
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(ringToss.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state, aim);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default ringToss;
