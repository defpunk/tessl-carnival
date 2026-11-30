import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const ROUND_TIME = 30;
export const POINTS_PER_WHACK = 10;
export const COLUMNS = 3;
export const ROWS = 3;
export const HOLE_RADIUS = 46;
/** Seconds a gnome stays up, at the start of the round and at its end. */
export const UP_TIME = { start: 1.4, end: 0.6 } as const;
/** Seconds between pop-ups, at the start of the round and at its end. */
export const POP_INTERVAL = { start: 1.0, end: 0.35 } as const;
const BONK_TIME = 0.3;

export interface Hole {
  x: number;
  y: number;
  /** Seconds left before the gnome drops back down; 0 when the hole is empty. */
  up: number;
  /** Seconds left on the bonk effect after a whack; 0 when there is none. */
  bonk: number;
}

export interface WhackAMoleState {
  holes: Hole[];
  score: number;
  elapsed: number;
  /** Seconds until the next gnome pops up. */
  nextPop: number;
  phase: 'playing' | 'over';
  random: () => number;
}

function holeGrid(): Hole[] {
  const top = 150;
  const spacingX = WIDTH / COLUMNS;
  const spacingY = 120;
  return Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    x: spacingX * (i % COLUMNS) + spacingX / 2,
    y: top + spacingY * Math.floor(i / COLUMNS),
    up: 0,
    bonk: 0,
  }));
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * Math.min(Math.max(t, 0), 1);
}

/** How long a gnome stays up when it pops at `elapsed` seconds into the round. */
export function upTime(elapsed: number): number {
  return lerp(UP_TIME.start, UP_TIME.end, elapsed / ROUND_TIME);
}

/** The wait before the next pop-up, `elapsed` seconds into the round. */
export function popInterval(elapsed: number): number {
  return lerp(POP_INTERVAL.start, POP_INTERVAL.end, elapsed / ROUND_TIME);
}

export function createState(random: () => number = Math.random): WhackAMoleState {
  return {
    holes: holeGrid(),
    score: 0,
    elapsed: 0,
    nextPop: 0.5,
    phase: 'playing',
    random,
  };
}

export function timeLeft(state: WhackAMoleState): number {
  return Math.max(ROUND_TIME - state.elapsed, 0);
}

/** Pops a gnome up from a random empty hole. Returns false if every hole is busy. */
export function popUp(state: WhackAMoleState): boolean {
  const empty = state.holes.filter((hole) => hole.up === 0);
  if (empty.length === 0) return false;
  const hole = empty[Math.floor(state.random() * empty.length) % empty.length];
  hole.up = upTime(state.elapsed);
  hole.bonk = 0;
  return true;
}

export function holeAt(holes: readonly Hole[], x: number, y: number): Hole | undefined {
  return holes.find((hole) => Math.hypot(x - hole.x, y - hole.y) <= HOLE_RADIUS);
}

/** Whacks at a point. Scores and returns true if a gnome was up there. */
export function whack(state: WhackAMoleState, x: number, y: number): boolean {
  if (state.phase !== 'playing') return false;
  const hole = holeAt(state.holes, x, y);
  if (!hole || hole.up === 0) return false;
  state.score += POINTS_PER_WHACK;
  hole.up = 0;
  hole.bonk = BONK_TIME;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: WhackAMoleState, dt: number): void {
  if (state.phase !== 'playing') return;

  state.elapsed += dt;
  for (const hole of state.holes) {
    hole.up = Math.max(hole.up - dt, 0);
    hole.bonk = Math.max(hole.bonk - dt, 0);
  }

  if (state.elapsed >= ROUND_TIME) {
    state.elapsed = ROUND_TIME;
    for (const hole of state.holes) hole.up = 0;
    state.phase = 'over';
    return;
  }

  state.nextPop -= dt;
  while (state.nextPop <= 0) {
    popUp(state);
    state.nextPop += popInterval(state.elapsed);
  }
}

function drawGnome(ctx: CanvasRenderingContext2D, hole: Hole) {
  const { colors } = theme;
  const x = hole.x;
  const y = hole.y - 18;

  // Beard and face.
  ctx.fillStyle = colors.stripeB;
  ctx.beginPath();
  ctx.arc(x, y + 6, 22, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = colors.muted;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fill();

  // Pointy hat.
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 6);
  ctx.lineTo(x + 22, y - 6);
  ctx.lineTo(x, y - 56);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.background;
  ctx.beginPath();
  ctx.arc(x - 6, y, 2.5, 0, Math.PI * 2);
  ctx.arc(x + 6, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, state: WhackAMoleState) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  for (const hole of state.holes) {
    if (hole.up > 0) drawGnome(ctx, hole);

    // The hole's rim sits in front of the gnome's feet.
    ctx.fillStyle = colors.wood;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y + 10, HOLE_RADIUS, HOLE_RADIUS / 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y + 10, HOLE_RADIUS - 8, HOLE_RADIUS / 3 - 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hole.bonk > 0) {
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      ctx.globalAlpha = hole.bonk / BONK_TIME;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y - 18, 20 + (BONK_TIME - hole.bonk) * 100, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Time ${Math.ceil(timeLeft(state))}s`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Time's up! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const whackAMole: CarnivalGame = {
  id: 'whack-a-mole',
  name: 'Whack-a-Gnome',
  description: 'Whack the gnomes as they pop up. They get faster as the clock runs down.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const onDown = (event: PointerEvent) => {
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      whack(
        state,
        ((event.clientX - rect.left) / rect.width) * WIDTH,
        ((event.clientY - rect.top) / rect.height) * HEIGHT,
      );
    };
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't skip the round.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(whackAMole.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default whackAMole;
