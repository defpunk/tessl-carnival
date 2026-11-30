import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const SNOWBALLS = 15;
export const SHOT_SPEED = 700;
export const GUN = { x: WIDTH / 2, y: HEIGHT - 30 } as const;
/** How far an elf bobs above and below its rail while it dances, in pixels. */
export const DANCE_HEIGHT = 12;
/** Dance steps per second, in radians. */
export const DANCE_SPEED = 8;
const RAILS = [
  { y: 110, speed: 180, radius: 22 },
  { y: 200, speed: -120, radius: 28 },
  { y: 290, speed: 60, radius: 34 },
];
const ELVES_PER_RAIL = 3;

export interface Elf {
  x: number;
  y: number;
  /** Where the elf's feet land between hops. */
  railY: number;
  /** Where the elf is in its dance, so the elves on a rail don't hop in step. */
  beat: number;
  radius: number;
  /** Pixels per second; negative moves left. */
  speed: number;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Puff {
  x: number;
  y: number;
  age: number;
}

export interface SnowballFightState {
  elves: Elf[];
  shots: Shot[];
  puffs: Puff[];
  snowballs: number;
  /** Seconds since the round started, which keeps the elves dancing. */
  time: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): SnowballFightState {
  const spacing = WIDTH / ELVES_PER_RAIL;
  const elves = RAILS.flatMap((rail) =>
    Array.from({ length: ELVES_PER_RAIL }, (_, i) => ({
      x: spacing * i + spacing / 2,
      y: rail.y,
      railY: rail.y,
      beat: i * ((Math.PI * 2) / ELVES_PER_RAIL),
      radius: rail.radius,
      speed: rail.speed,
    })),
  );
  return {
    elves,
    shots: [],
    puffs: [],
    snowballs: SNOWBALLS,
    time: 0,
    score: 0,
    phase: 'playing',
  };
}

/** How far above its rail an elf is at `time`: it hops up and back down. */
export function danceOffset(elf: Elf, time: number): number {
  return -Math.abs(Math.sin(time * DANCE_SPEED + elf.beat)) * DANCE_HEIGHT;
}

/** Faster elves are worth more: 10 points per 60 px/s, rounded up. */
export function scoreForHit(elf: Elf): number {
  return 10 * Math.ceil(Math.abs(elf.speed) / 60);
}

export function isHit(shot: Shot, elf: Elf): boolean {
  return Math.hypot(shot.x - elf.x, shot.y - elf.y) <= elf.radius;
}

/** Throws one snowball towards the aim point. Returns false if nothing was thrown. */
export function fire(state: SnowballFightState, aimX: number, aimY: number): boolean {
  if (state.phase !== 'playing' || state.snowballs === 0) return false;
  const dx = aimX - GUN.x;
  const dy = Math.min(aimY - GUN.y, -1);
  const length = Math.hypot(dx, dy);
  state.shots.push({
    x: GUN.x,
    y: GUN.y,
    vx: (dx / length) * SHOT_SPEED,
    vy: (dy / length) * SHOT_SPEED,
  });
  state.snowballs -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: SnowballFightState, dt: number): void {
  state.time += dt;
  for (const elf of state.elves) {
    elf.x += elf.speed * dt;
    if (elf.x > WIDTH + elf.radius) elf.x = -elf.radius;
    if (elf.x < -elf.radius) elf.x = WIDTH + elf.radius;
    elf.y = elf.railY + danceOffset(elf, state.time);
  }

  const remaining: Shot[] = [];
  for (const shot of state.shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    const elf = state.elves.find((e) => isHit(shot, e));
    if (elf) {
      state.score += scoreForHit(elf);
      state.puffs.push({ x: elf.x, y: elf.y, age: 0 });
      // Send the snowed-on elf back to the start of its rail.
      elf.x = elf.speed > 0 ? -elf.radius : WIDTH + elf.radius;
    } else if (shot.y > -10 && shot.x > -10 && shot.x < WIDTH + 10) {
      remaining.push(shot);
    }
  }
  state.shots = remaining;

  for (const puff of state.puffs) puff.age += dt;
  state.puffs = state.puffs.filter((p) => p.age < 0.4);

  if (state.snowballs === 0 && state.shots.length === 0) state.phase = 'over';
}

function drawElf(ctx: CanvasRenderingContext2D, elf: Elf, time: number) {
  const { colors } = theme;
  const r = elf.radius;
  const { x, y } = elf;
  // Arms and legs swing with the dance.
  const swing = Math.sin(time * DANCE_SPEED + elf.beat);

  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = Math.max(3, r * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.15, y + r * 0.5);
  ctx.lineTo(x - r * 0.3 - swing * r * 0.15, y + r * 0.9);
  ctx.moveTo(x + r * 0.15, y + r * 0.5);
  ctx.lineTo(x + r * 0.3 - swing * r * 0.15, y + r * 0.9);
  ctx.stroke();

  ctx.strokeStyle = colors.stripeB;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.25, y - r * 0.05);
  ctx.lineTo(x - r * 0.75, y - r * 0.35 + swing * r * 0.4);
  ctx.moveTo(x + r * 0.25, y - r * 0.05);
  ctx.lineTo(x + r * 0.75, y - r * 0.35 - swing * r * 0.4);
  ctx.stroke();

  // Tunic and belt.
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.2);
  ctx.lineTo(x + r * 0.5, y + r * 0.55);
  ctx.lineTo(x - r * 0.5, y + r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.accent;
  ctx.fillRect(x - r * 0.32, y + r * 0.2, r * 0.64, r * 0.1);

  // Head.
  ctx.fillStyle = colors.stripeB;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.4, r * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // Pointy hat that flops with the dance, and its bobble.
  const tipX = x + swing * r * 0.25;
  const tipY = y - r * 1.15;
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.32, y - r * 0.5);
  ctx.lineTo(x + r * 0.32, y - r * 0.5);
  ctx.lineTo(tipX, tipY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(tipX, tipY, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function draw(
  ctx: CanvasRenderingContext2D,
  state: SnowballFightState,
  aim: { x: number; y: number },
) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  // Snow on the ground under each rail.
  for (const rail of RAILS) {
    ctx.fillStyle = colors.wood;
    ctx.fillRect(0, rail.y + rail.radius + 4, WIDTH, 6);
    ctx.fillStyle = colors.stripeB;
    ctx.fillRect(0, rail.y + rail.radius + 1, WIDTH, 3);
  }

  for (const elf of state.elves) drawElf(ctx, elf, state.time);

  ctx.fillStyle = colors.stripeB;
  for (const shot of state.shots) {
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // A burst of snow where a snowball lands.
  ctx.fillStyle = colors.stripeB;
  for (const puff of state.puffs) {
    ctx.globalAlpha = 1 - puff.age / 0.4;
    const spread = 8 + puff.age * 80;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(puff.x + Math.cos(a) * spread, puff.y + Math.sin(a) * spread, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Snowball gun, pointing at the aim, with a snowball ready in the hopper.
  const angle = Math.atan2(Math.min(aim.y - GUN.y, -1), aim.x - GUN.x);
  ctx.save();
  ctx.translate(GUN.x, GUN.y);
  ctx.rotate(angle);
  ctx.fillStyle = colors.water;
  ctx.fillRect(0, -7, 48, 14);
  ctx.fillStyle = colors.muted;
  ctx.fillRect(42, -9, 8, 18);
  ctx.restore();
  ctx.fillStyle = colors.surface;
  ctx.beginPath();
  ctx.arc(GUN.x, GUN.y, 20, 0, Math.PI * 2);
  ctx.fill();
  if (state.snowballs > 0) {
    ctx.fillStyle = colors.stripeB;
    ctx.beginPath();
    ctx.arc(GUN.x, GUN.y, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Snowballs ${state.snowballs}/${SNOWBALLS}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of snowballs! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const snowballFight: CarnivalGame = {
  // The id stays 'water-cannon' so play links and saved scores keep working.
  id: 'water-cannon',
  name: 'Snowball Fight',
  description: 'Snowball the dancing elves before you run out. Faster elves score more.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: WIDTH / 2, y: 0 };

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
        fire(state, aim.x, aim.y);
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
        recordScore(snowballFight.id, state.score);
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

export default snowballFight;
