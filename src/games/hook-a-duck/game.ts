import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const THROWS = 8;
export const REINDEER_COUNT = 10;
/** The values on the reindeer's tags. Repeats make the small ones common. */
export const REINDEER_VALUES = [5, 5, 5, 10, 10, 10, 25, 50] as const;
/** Radians per second round the track. */
export const TRACK_SPEED = 0.5;
/** Seconds the lasso takes to drop, and the same again to come back up. */
export const LASSO_TIME = 0.35;
export const CATCH_RADIUS = 24;
export const TRACK = { x: WIDTH / 2, y: 280, rx: 300, ry: 140 } as const;
/** Where the rope hangs from: the beam just under the awning. */
const BEAM_Y = 40;

export interface Reindeer {
  /** Where the reindeer is round the track, in radians. */
  angle: number;
  /** The number on the reindeer's tag, hidden until it is roped. */
  value: number;
}

export interface Lasso {
  /** Where the throw aims. */
  x: number;
  y: number;
  /** 0 is up at the beam, 1 is down at the aim point. */
  depth: number;
  motion: 'ready' | 'dropping' | 'pulling';
  /** The reindeer in the loop while it comes back up. */
  caught: Reindeer | null;
}

export interface Reveal {
  x: number;
  y: number;
  value: number;
  age: number;
}

export interface RopeAReindeerState {
  reindeer: Reindeer[];
  lasso: Lasso;
  reveals: Reveal[];
  throws: number;
  score: number;
  phase: 'playing' | 'over';
  random: () => number;
}

function randomValue(random: () => number): number {
  return REINDEER_VALUES[Math.floor(random() * REINDEER_VALUES.length) % REINDEER_VALUES.length];
}

export function createState(random: () => number = Math.random): RopeAReindeerState {
  const reindeer = Array.from({ length: REINDEER_COUNT }, (_, i) => ({
    angle: (i / REINDEER_COUNT) * Math.PI * 2,
    value: randomValue(random),
  }));
  return {
    reindeer,
    lasso: { x: TRACK.x, y: TRACK.y, depth: 0, motion: 'ready', caught: null },
    reveals: [],
    throws: THROWS,
    score: 0,
    phase: 'playing',
    random,
  };
}

export function reindeerPosition(deer: Reindeer): { x: number; y: number } {
  return {
    x: TRACK.x + TRACK.rx * Math.cos(deer.angle),
    y: TRACK.y + TRACK.ry * Math.sin(deer.angle),
  };
}

/** Where the lasso's loop is now, between the beam and the aim point. */
export function lassoPosition(lasso: Lasso): { x: number; y: number } {
  return { x: lasso.x, y: BEAM_Y + (lasso.y - BEAM_Y) * lasso.depth };
}

/** The reindeer nearest the point, if one is close enough to rope. */
export function reindeerAt(
  reindeer: readonly Reindeer[],
  x: number,
  y: number,
): Reindeer | undefined {
  let nearest: Reindeer | undefined;
  let nearestDistance = CATCH_RADIUS;
  for (const deer of reindeer) {
    const pos = reindeerPosition(deer);
    const distance = Math.hypot(pos.x - x, pos.y - y);
    if (distance <= nearestDistance) {
      nearest = deer;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/** Drops the lasso towards the aim point. Returns false if nothing was thrown. */
export function throwLasso(state: RopeAReindeerState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.throws === 0 || state.lasso.motion !== 'ready') {
    return false;
  }
  state.lasso = { x, y: Math.max(y, BEAM_Y), depth: 0, motion: 'dropping', caught: null };
  state.throws -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: RopeAReindeerState, dt: number): void {
  for (const deer of state.reindeer) {
    deer.angle = (deer.angle + TRACK_SPEED * dt) % (Math.PI * 2);
  }

  const { lasso } = state;
  if (lasso.motion === 'dropping') {
    lasso.depth = Math.min(lasso.depth + dt / LASSO_TIME, 1);
    if (lasso.depth === 1) {
      const deer = reindeerAt(state.reindeer, lasso.x, lasso.y);
      if (deer) {
        state.reindeer = state.reindeer.filter((d) => d !== deer);
        lasso.caught = deer;
        state.score += deer.value;
        state.reveals.push({ x: lasso.x, y: lasso.y, value: deer.value, age: 0 });
      }
      lasso.motion = 'pulling';
    }
  } else if (lasso.motion === 'pulling') {
    lasso.depth = Math.max(lasso.depth - dt / LASSO_TIME, 0);
    if (lasso.depth === 0) {
      if (lasso.caught) {
        // The stall keeper lets the reindeer back on at the far side, with a new tag.
        state.reindeer.push({ angle: (Math.PI * 3) / 2, value: randomValue(state.random) });
        lasso.caught = null;
      }
      lasso.motion = 'ready';
    }
  }

  for (const reveal of state.reveals) reveal.age += dt;
  state.reveals = state.reveals.filter((r) => r.age < 1);

  if (state.throws === 0 && lasso.motion === 'ready') state.phase = 'over';
}

function drawReindeer(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { colors } = theme;
  // Legs, then body, neck and head.
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const legX of [-12, -5, 6, 13]) {
    ctx.moveTo(x + legX, y + 4);
    ctx.lineTo(x + legX, y + 18);
  }
  ctx.stroke();
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(x, y, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 17, y - 14, 9, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 4);
  ctx.lineTo(x + 15, y - 12);
  ctx.stroke();
  // Antlers.
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 14, y - 20);
  ctx.lineTo(x + 8, y - 32);
  ctx.moveTo(x + 11, y - 26);
  ctx.lineTo(x + 4, y - 28);
  ctx.moveTo(x + 18, y - 20);
  ctx.lineTo(x + 22, y - 33);
  ctx.moveTo(x + 20, y - 27);
  ctx.lineTo(x + 27, y - 29);
  ctx.stroke();
  // Eye and red nose.
  ctx.fillStyle = colors.background;
  ctx.beginPath();
  ctx.arc(x + 18, y - 16, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.danger;
  ctx.beginPath();
  ctx.arc(x + 26, y - 13, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function draw(
  ctx: CanvasRenderingContext2D,
  state: RopeAReindeerState,
  aim: { x: number; y: number },
) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // The track: a snowy path inside a wooden fence.
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 76;
  ctx.beginPath();
  ctx.ellipse(TRACK.x, TRACK.y, TRACK.rx, TRACK.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = colors.text;
  ctx.lineWidth = 60;
  ctx.stroke();

  // Further reindeer first, so nearer ones run in front.
  const herd = state.reindeer.map((deer) => reindeerPosition(deer)).sort((a, b) => a.y - b.y);
  for (const pos of herd) drawReindeer(ctx, pos.x, pos.y);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, BEAM_Y);
  }

  // The rope and its loop, hanging from the beam.
  const { lasso } = state;
  const loopX = lasso.motion === 'ready' ? aim.x : lasso.x;
  const loopY = lasso.motion === 'ready' ? BEAM_Y + 20 : lassoPosition(lasso).y;
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(loopX, BEAM_Y);
  ctx.lineTo(loopX, loopY - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(loopX, loopY, 16, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (lasso.caught) drawReindeer(ctx, loopX, loopY + 22);

  if (lasso.motion === 'ready' && state.phase === 'playing') {
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, CATCH_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.font = canvasFont('title', 'bold');
  for (const reveal of state.reveals) {
    ctx.globalAlpha = 1 - reveal.age;
    ctx.fillStyle = colors.accent;
    ctx.fillText(`+${reveal.value}`, reveal.x, reveal.y - 40 - reveal.age * 40);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Throws ${state.throws}/${THROWS}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of throws! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const ropeAReindeer: CarnivalGame = {
  // The id stays the same so saved scores and #/play/hook-a-duck keep working.
  id: 'hook-a-duck',
  name: 'Rope a Reindeer',
  description: 'Lasso the reindeer as they run by. The number on each tag is its score.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: TRACK.x, y: TRACK.y + TRACK.ry };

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
        throwLasso(state, aim.x, aim.y);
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
        recordScore(ropeAReindeer.id, state.score);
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

export default ropeAReindeer;
