import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const CASTS = 8;
export const DUCK_COUNT = 10;
/** The values printed on the ducks' bases. Repeats make the small ones common. */
export const DUCK_VALUES = [5, 5, 5, 10, 10, 10, 25, 50] as const;
/** Radians per second round the stream. */
export const STREAM_SPEED = 0.5;
/** Seconds the hook takes to go down, and the same again to come back up. */
export const HOOK_TIME = 0.35;
export const CATCH_RADIUS = 24;
export const STREAM = { x: WIDTH / 2, y: 280, rx: 300, ry: 140 } as const;
/** Where the line hangs from: the rod's tip, just under the awning. */
const ROD_Y = 40;

export interface Duck {
  /** Where the duck is round the stream, in radians. */
  angle: number;
  /** The number on the duck's base, hidden until it is caught. */
  value: number;
}

export interface Hook {
  /** Where the cast aims. */
  x: number;
  y: number;
  /** 0 is up at the rod, 1 is down at the aim point. */
  depth: number;
  motion: 'ready' | 'lowering' | 'raising';
  /** The duck on the hook while it comes back up. */
  caught: Duck | null;
}

export interface Reveal {
  x: number;
  y: number;
  value: number;
  age: number;
}

export interface HookADuckState {
  ducks: Duck[];
  hook: Hook;
  reveals: Reveal[];
  casts: number;
  score: number;
  phase: 'playing' | 'over';
  random: () => number;
}

function randomValue(random: () => number): number {
  return DUCK_VALUES[Math.floor(random() * DUCK_VALUES.length) % DUCK_VALUES.length];
}

export function createState(random: () => number = Math.random): HookADuckState {
  const ducks = Array.from({ length: DUCK_COUNT }, (_, i) => ({
    angle: (i / DUCK_COUNT) * Math.PI * 2,
    value: randomValue(random),
  }));
  return {
    ducks,
    hook: { x: STREAM.x, y: STREAM.y, depth: 0, motion: 'ready', caught: null },
    reveals: [],
    casts: CASTS,
    score: 0,
    phase: 'playing',
    random,
  };
}

export function duckPosition(duck: Duck): { x: number; y: number } {
  return {
    x: STREAM.x + STREAM.rx * Math.cos(duck.angle),
    y: STREAM.y + STREAM.ry * Math.sin(duck.angle),
  };
}

/** Where the hook is now, between the rod and the aim point. */
export function hookPosition(hook: Hook): { x: number; y: number } {
  return { x: hook.x, y: ROD_Y + (hook.y - ROD_Y) * hook.depth };
}

/** The duck nearest the point, if one is close enough to hook. */
export function duckAt(ducks: readonly Duck[], x: number, y: number): Duck | undefined {
  let nearest: Duck | undefined;
  let nearestDistance = CATCH_RADIUS;
  for (const duck of ducks) {
    const pos = duckPosition(duck);
    const distance = Math.hypot(pos.x - x, pos.y - y);
    if (distance <= nearestDistance) {
      nearest = duck;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/** Lowers the hook towards the aim point. Returns false if nothing was cast. */
export function cast(state: HookADuckState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.casts === 0 || state.hook.motion !== 'ready') {
    return false;
  }
  state.hook = { x, y: Math.max(y, ROD_Y), depth: 0, motion: 'lowering', caught: null };
  state.casts -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: HookADuckState, dt: number): void {
  for (const duck of state.ducks) {
    duck.angle = (duck.angle + STREAM_SPEED * dt) % (Math.PI * 2);
  }

  const { hook } = state;
  if (hook.motion === 'lowering') {
    hook.depth = Math.min(hook.depth + dt / HOOK_TIME, 1);
    if (hook.depth === 1) {
      const duck = duckAt(state.ducks, hook.x, hook.y);
      if (duck) {
        state.ducks = state.ducks.filter((d) => d !== duck);
        hook.caught = duck;
        state.score += duck.value;
        state.reveals.push({ x: hook.x, y: hook.y, value: duck.value, age: 0 });
      }
      hook.motion = 'raising';
    }
  } else if (hook.motion === 'raising') {
    hook.depth = Math.max(hook.depth - dt / HOOK_TIME, 0);
    if (hook.depth === 0) {
      if (hook.caught) {
        // The stall keeper drops the duck back in at the far side, with a new number.
        state.ducks.push({ angle: (Math.PI * 3) / 2, value: randomValue(state.random) });
        hook.caught = null;
      }
      hook.motion = 'ready';
    }
  }

  for (const reveal of state.reveals) reveal.age += dt;
  state.reveals = state.reveals.filter((r) => r.age < 1);

  if (state.casts === 0 && hook.motion === 'ready') state.phase = 'over';
}

function drawDuck(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { colors } = theme;
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.ellipse(x, y, 18, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 10, y - 12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 14);
  ctx.lineTo(x + 26, y - 11);
  ctx.lineTo(x + 18, y - 8);
  ctx.fill();
  ctx.fillStyle = colors.background;
  ctx.beginPath();
  ctx.arc(x + 12, y - 14, 2, 0, Math.PI * 2);
  ctx.fill();
}

function draw(ctx: CanvasRenderingContext2D, state: HookADuckState, aim: { x: number; y: number }) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // The stream: a wooden trough with water running round it.
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 76;
  ctx.beginPath();
  ctx.ellipse(STREAM.x, STREAM.y, STREAM.rx, STREAM.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = colors.water;
  ctx.lineWidth = 60;
  ctx.stroke();

  // Further ducks first, so nearer ones float in front.
  const ducks = state.ducks.map((duck) => duckPosition(duck)).sort((a, b) => a.y - b.y);
  for (const pos of ducks) drawDuck(ctx, pos.x, pos.y);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, ROD_Y);
  }

  // The line and hook, hanging from the rod.
  const { hook } = state;
  const hookX = hook.motion === 'ready' ? aim.x : hook.x;
  const hookY = hook.motion === 'ready' ? ROD_Y + 20 : hookPosition(hook).y;
  ctx.strokeStyle = colors.text;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hookX, ROD_Y);
  ctx.lineTo(hookX, hookY);
  ctx.stroke();
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hookX - 6, hookY, 6, 0, Math.PI);
  ctx.stroke();
  if (hook.caught) drawDuck(ctx, hookX, hookY + 22);

  if (hook.motion === 'ready' && state.phase === 'playing') {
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
  ctx.fillText(`Casts ${state.casts}/${CASTS}`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of casts! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const hookADuck: CarnivalGame = {
  id: 'hook-a-duck',
  name: 'Hook a Duck',
  description: 'Hook the rubber ducks as they float by. The number under each duck is its score.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: STREAM.x, y: STREAM.y + STREAM.ry };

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
        cast(state, aim.x, aim.y);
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
        recordScore(hookADuck.id, state.score);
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

export default hookADuck;
