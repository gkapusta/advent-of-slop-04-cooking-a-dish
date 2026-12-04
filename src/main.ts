// A Simple Kanapka. Babcia's recipe for a sandwich with yellow cheese and tomato: four steps, two minutes.
// You do every step by hand on the kitchen table, and while you do, she remembers the steps she left out.
import './style.css';
import * as art from './art';
import { BH, BW, drawBabcia, type Ctx, type Pt } from './babcia';
import { ESTIMATES, NAGS, POKED, WAITING, recipeFor, type Step } from './recipe';

const W = 900;
const H = 640;
const TAU = Math.PI * 2;

// Where things are on the table.
const BOARD: art.Rect = { x: 290, y: 200, w: 400, h: 350 };
const BOARD_AWAY = { x: 738, y: 30, s: 0.36 };
const BREAD = { cx: 490, cy: 378, w: 216, h: 236 };
const BREAD_BOX: art.Rect = { x: BREAD.cx - BREAD.w / 2, y: BREAD.cy - BREAD.h / 2, w: BREAD.w, h: BREAD.h };
const LOAF: art.Rect = { x: 36, y: 44, w: 250, h: 124 };
const BUTTER: art.Rect = { x: 372, y: 44, w: 150, h: 100 };
const CHEESE: art.Rect = { x: 724, y: 214, w: 150, h: 144 };
const TOMATO = { cx: 800, cy: 470 };
const TOMATO_BOX: art.Rect = { x: 716, y: 406, w: 170, h: 128 };
const SHAKER = { x: 96, y: 548 };
const DISHES: Record<'pickle' | 'egg' | 'kotlet', art.Rect> = {
  pickle: { x: 28, y: 196, w: 124, h: 92 },
  egg: { x: 154, y: 212, w: 112, h: 86 },
  kotlet: { x: 40, y: 306, w: 216, h: 132 },
};
// The kanapka is drawn on its own canvas, so a bite takes a piece out of every layer at once.
const SW = 440;
const SH = 460;
const SX = BREAD.cx - 220;
const SY = BREAD.cy - 240;

function must<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (el === null) throw new Error(`Missing ${selector} in index.html`);
  return el;
}
function layer(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  if (c === null) throw new Error('No 2d canvas');
  return [cv, c];
}
const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;
const inside = (p: Pt, r: art.Rect, pad = 0): boolean => p[0] >= r.x - pad && p[0] <= r.x + r.w + pad && p[1] >= r.y - pad && p[1] <= r.y + r.h + pad;

// How much of the segment from a to b lies inside the rectangle.
function crossing(a: Pt, b: Pt, r: art.Rect): number {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r.x], [dx, r.x + r.w - a[0]], [-dy, a[1] - r.y], [dy, r.y + r.h - a[1]]] as const) {
    if (p === 0) {
      if (q < 0) return 0;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  return t1 > t0 ? (t1 - t0) * Math.hypot(dx, dy) : 0;
}

// ---------------------------------------------------------------- the page

const table = must<HTMLCanvasElement>('#table');
const tc = table.getContext('2d') as Ctx;
const portrait = must<HTMLCanvasElement>('#babcia');
const pc = portrait.getContext('2d') as Ctx;
const saysEl = must<HTMLElement>('#says');
const hintEl = must<HTMLElement>('#hint');
const stepsEl = must<HTMLOListElement>('#steps');
const metaEl = must<HTMLElement>('#meta');
const barEl = must<HTMLElement>('#bar-fill');
const progressEl = must<HTMLElement>('#progress');
const summaryEl = must<HTMLElement>('#summary');
const noEl = must<HTMLElement>('#no');

const [woodLayer, woodCtx] = layer(W, H);
art.wood(woodCtx, W, H);
const [clothMask, clothMaskCtx] = layer(W, H);
const [clothLayer, clothCtx] = layer(W, H);
const clothPattern = clothCtx.createPattern(art.oilcloth(), 'repeat') as CanvasPattern;
const [sand, sandCtx] = layer(SW, SH);
const [butterMask, butterMaskCtx] = layer(SW, SH);
const [butterLayer, butterCtx] = layer(SW, SH);
const breadLocal = art.breadPath(220, 240, BREAD.w, BREAD.h);
const crumbLocal = art.breadPath(220, 240, BREAD.w - 12, BREAD.h - 12); // the bread inside its crust

// ---------------------------------------------------------------- state

interface Placed { item: art.Item; x: number; y: number; rot: number; seed: number }
interface Speck { x: number; y: number; vx: number; vy: number; born: number; life: number; color: string; size: number }

let no = 1;
let steps = recipeFor(1);
let at = -1; // -1: nothing started yet. The card still says four steps.
let progress = 0;
let stepSince = 0;
let nagged = false;
let startedAt = 0;
let resting = false; // between two kanapki
let restSince = 0;
let eaten = 0;
let best = 0; // the highest the progress bar has been for this kanapka
const counts: number[] = [];
const times: string[] = [];

const CLOTH_COLS = 15;
const CLOTH_ROWS = 11;
const clothCells = new Uint8Array(CLOTH_COLS * CLOTH_ROWS);
let clothDone = false;
let boardOut = false;
let boardT = 0;
let loafCuts = 0;
let thin = false;
let hasSlice = false;
let soft = 0;
let waitLeft = 0;
let waited = false;
let pokes = 0;
let butterCells: { x: number; y: number; hit: boolean }[] = [];
let layers: Placed[] = [];
let grains: Pt[] = [];
let halved: number | null = null;
let bites: Pt[] = [];
let dirt: Pt[] = [[-24, 8], [16, -20], [26, 18], [-6, 30], [-30, -18], [4, 4]];
let tomatoWhole = true;
let tomatoSlices = 0;
let dirty = true;
const specks: Speck[] = [];
const swipes: { a: Pt; b: Pt; born: number }[] = [];

let said = '';
let saidAt = 0;
let typed = -1;
let now = 0;
let pointer: Pt = [W / 2, H / 2];
let down: Pt | null = null;
let downAt = 0; // the step the gesture began in: a gesture never counts for the step after it
let carrying: art.Item | 'shaker' | null = null;
let lastY = 0;
let lastDir = 0;
let lastMove = 0;

const current = (): Step | null => (at >= 0 && at < steps.length && !resting ? (steps[at] as Step) : null);

function say(text: string): void {
  said = text;
  saidAt = now;
  typed = -1;
}

// ---------------------------------------------------------------- the recipe card

function renderCard(): void {
  noEl.textContent = `kanapka no. ${no}`;
  const visible = steps.map((s, i) => ({ s, i })).filter(({ s, i }) => s.planned || i <= at);
  const total = visible.length;
  const added = visible.filter(({ s }) => !s.planned).length;
  const estimate = ESTIMATES[Math.min(added, ESTIMATES.length - 1)] as string;
  if (counts[counts.length - 1] !== total) counts.push(total);
  if (times[times.length - 1] !== estimate) times.push(estimate);
  const history = (list: readonly (string | number)[]): string =>
    list.slice(-4).map((v, i, shown) => (i < shown.length - 1 ? `<s>${v}</s>` : `<b>${v}</b>`)).join(' ');
  metaEl.innerHTML = `Steps: ${history(counts)}<br />Time: ${history(times)}`;

  const done = Math.max(0, resting ? steps.length : at);
  const pct = Math.round((done / total) * 100);
  barEl.style.width = `${pct}%`;
  progressEl.textContent = pct < best ? `Progress: ${pct}% (it was ${best}%)` : `Progress: ${pct}%`;
  best = Math.max(best, pct);

  stepsEl.replaceChildren();
  // Before anything has started, the first step on the card is the one to do.
  const here = at < 0 ? (visible[0]?.i ?? 0) : at;
  let number = 0;
  let letter = 0;
  for (const { s, i } of visible) {
    if (s.planned) {
      number++;
      letter = 0;
    } else letter++;
    const li = document.createElement('li');
    li.dataset.label = s.planned ? `${number}.` : `${number}${String.fromCharCode(96 + letter)}.`;
    li.className = `${s.planned ? 'planned' : 'added'}${i < at || resting ? ' done' : ''}${i === here && !resting ? ' current' : ''}`;
    li.textContent = s.title;
    stepsEl.append(li);
  }
}

// ---------------------------------------------------------------- the kanapka

function resetButter(): void {
  butterMaskCtx.clearRect(0, 0, SW, SH);
  butterCells = [];
  for (let y = 240 - BREAD.h / 2; y <= 240 + BREAD.h / 2; y += 20) {
    for (let x = 220 - BREAD.w / 2; x <= 220 + BREAD.w / 2; x += 20) {
      if (sandCtx.isPointInPath(breadLocal, x, y)) butterCells.push({ x, y, hit: false });
    }
  }
}

function bake(): void {
  dirty = false;
  const s = sandCtx;
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, SW, SH);
  if (!hasSlice) return;
  art.breadSlice(s, 220, 240, BREAD.w, BREAD.h);
  // Butter, only where the knife has been, and only on the bread.
  butterCtx.globalCompositeOperation = 'source-over';
  butterCtx.clearRect(0, 0, SW, SH);
  butterCtx.drawImage(butterMask, 0, 0);
  butterCtx.globalCompositeOperation = 'source-in';
  butterCtx.fillStyle = '#ffd23f';
  butterCtx.fillRect(0, 0, SW, SH);
  // The knife marks go on top of the butter only. They must not replace it.
  butterCtx.globalCompositeOperation = 'source-atop';
  butterCtx.strokeStyle = 'rgba(255,246,200,0.85)';
  butterCtx.lineWidth = 3;
  for (let k = 0; k < 16; k++) {
    butterCtx.beginPath();
    butterCtx.moveTo(110 + art.hash(k) * 200, 130 + k * 14);
    butterCtx.lineTo(150 + art.hash(k, 4) * 200, 126 + k * 14);
    butterCtx.stroke();
  }
  s.save();
  s.clip(crumbLocal);
  // A darker lower edge, so the buttered part stands off the bread.
  s.shadowColor = 'rgba(160,105,0,0.6)';
  s.shadowOffsetY = 2.5;
  s.drawImage(butterLayer, 0, 0);
  s.restore();
  layers.forEach((l, k) => {
    s.save();
    s.translate(220 + l.x, 240 + l.y - (k + 1) * 3);
    s.rotate(l.rot);
    art.slice(s, l.item, l.seed);
    s.restore();
  });
  const lift = layers.length * 3;
  for (const [x, y] of grains) {
    s.fillStyle = 'rgba(60,40,20,0.35)';
    s.fillRect(x, y - lift + 1, 4, 4);
    s.fillStyle = '#fff';
    s.fillRect(x, y - lift, 3.5, 3.5);
  }
  s.globalCompositeOperation = 'destination-out';
  for (const [x, y] of bites) {
    s.beginPath();
    s.arc(x, y, 40, 0, TAU);
    for (let k = 0; k < 7; k++) {
      s.moveTo(x + Math.cos(k * 0.9) * 34 + 20, y + Math.sin(k * 0.9) * 34);
      s.arc(x + Math.cos(k * 0.9) * 34, y + Math.sin(k * 0.9) * 34, 20, 0, TAU);
    }
    s.fill();
  }
  s.globalCompositeOperation = 'source-over';
}

function crumbs(x: number, y: number, n: number, color: string): void {
  for (let i = 0; i < n; i++) {
    specks.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.7) * 260, born: now, life: 0.5 + Math.random() * 0.5, color, size: 3 + Math.random() * 4 });
  }
}

// ---------------------------------------------------------------- the steps

function enter(): void {
  const step = current();
  progress = 0;
  stepSince = now;
  nagged = false;
  if (step === null) return;
  if (step.kind === 'wait') {
    waitLeft = step.need ?? 6;
    waited = false;
    pokes = 0;
  }
  // From the second kanapka on, she has already washed and sliced the tomato.
  if (step.kind === 'drag' && step.item === 'tomato' && no > 1) {
    tomatoWhole = false;
    tomatoSlices = step.need ?? 3;
  }
  hintEl.textContent = step.hint;
  renderCard();
}

function advance(): void {
  const before = steps[at] as Step;
  at++;
  if (at >= steps.length) {
    finish();
    return;
  }
  say(`${before.done !== undefined ? `${before.done} ` : ''}${(steps[at] as Step).say}`);
  enter();
}

function begin(): void {
  at = 0;
  startedAt = now;
  say((steps[0] as Step).say);
  enter();
}

function finish(): void {
  eaten++;
  resting = true;
  restSince = now;
  hasSlice = false;
  dirty = true;
  crumbs(BREAD.cx, BREAD.cy, 30, '#e8cf9d');
  const planned = steps.filter((s) => s.planned).length;
  const sec = Math.round(now - startedAt);
  const took = `${Math.floor(sec / 60)} min ${sec % 60} s`;
  summaryEl.hidden = false;
  summaryEl.textContent = `Kanapka no. ${no}. On the card: ${planned} steps, ${times[0] ?? '2 min'}. In the kitchen: ${steps.length} steps, ${took}. Kanapki eaten: ${eaten}.`;
  hintEl.textContent = 'Tap the table for the next one. There is no other button';
  say(
    eaten === 1
      ? `Good? Good. The card said four steps. You did ${steps.length}. That is how a recipe works. You ate only one, so sit, I am making another.`
      : `That is ${eaten}. You are still thin. Sit. Another one.`,
  );
  renderCard();
}

function next(): void {
  no++;
  steps = recipeFor(no);
  resting = false;
  at = 0;
  best = 0;
  counts.length = 0;
  times.length = 0;
  layers = [];
  grains = [];
  bites = [];
  halved = null;
  thin = false;
  startedAt = now;
  resetButter();
  dirty = true;
  say(`Kanapka no. ${no}. ${(steps[0] as Step).say}`);
  enter();
}

function scrub(p: Pt): void {
  const step = current();
  if (step === null) return;
  if (step.kind === 'cloth') {
    clothMaskCtx.fillStyle = '#fff';
    clothMaskCtx.beginPath();
    clothMaskCtx.arc(p[0], p[1], 74, 0, TAU);
    clothMaskCtx.fill();
    let covered = 0;
    for (let r = 0; r < CLOTH_ROWS; r++) {
      for (let q = 0; q < CLOTH_COLS; q++) {
        const i = r * CLOTH_COLS + q;
        if (Math.hypot((q + 0.5) * (W / CLOTH_COLS) - p[0], (r + 0.5) * (H / CLOTH_ROWS) - p[1]) < 74) clothCells[i] = 1;
        covered += clothCells[i] as number;
      }
    }
    if (covered / clothCells.length > 0.84) {
      clothMaskCtx.fillRect(0, 0, W, H);
      clothDone = true;
    }
    clothCtx.globalCompositeOperation = 'source-over';
    clothCtx.clearRect(0, 0, W, H);
    clothCtx.drawImage(clothMask, 0, 0);
    clothCtx.globalCompositeOperation = 'source-in';
    clothCtx.fillStyle = clothPattern;
    clothCtx.fillRect(0, 0, W, H);
    if (clothDone) advance();
  } else if (step.kind === 'butter') {
    if (!inside(p, BREAD_BOX, 40)) return;
    const x = p[0] - SX;
    const y = p[1] - SY;
    butterMaskCtx.fillStyle = '#fff';
    butterMaskCtx.beginPath();
    butterMaskCtx.arc(x, y, 27, 0, TAU);
    butterMaskCtx.fill();
    let hit = 0;
    for (const cell of butterCells) {
      if (Math.hypot(cell.x - x, cell.y - y) < 27) cell.hit = true;
      if (cell.hit) hit++;
    }
    progress = hit / butterCells.length;
    dirty = true;
    if (progress > 0.94) {
      butterMaskCtx.fillRect(0, 0, SW, SH);
      advance();
    }
  } else if (step.kind === 'wash') {
    const before = dirt.length;
    dirt = dirt.filter(([x, y]) => Math.hypot(TOMATO.cx + x - p[0], TOMATO.cy + y - p[1]) > 24);
    if (dirt.length < before) crumbs(p[0], p[1], 6, '#8fd0f0');
    if (dirt.length === 0) advance();
  }
}

function cut(a: Pt, b: Pt): void {
  const step = current();
  if (step === null) return;
  swipes.push({ a, b, born: now });
  if (step.kind === 'slice' && crossing(a, b, LOAF) > LOAF.h * 0.55) {
    loafCuts++;
    crumbs((a[0] + b[0]) / 2, LOAF.y + LOAF.h / 2, 12, '#e8cf9d');
    if (step.thin === true) thin = true;
    else {
      hasSlice = true;
      resetButter();
      dirty = true;
    }
    advance();
  } else if (step.kind === 'chop' && crossing(a, b, { x: TOMATO.cx - 54, y: TOMATO.cy - 50, w: 108, h: 100 }) > 55) {
    progress++;
    tomatoSlices++;
    crumbs(TOMATO.cx, TOMATO.cy, 8, '#f0695a');
    if (progress >= (step.need ?? 3)) {
      tomatoWhole = false;
      advance();
    }
  } else if (step.kind === 'halve' && crossing(a, b, BREAD_BOX) > 150) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (Math.abs(b[0] - a[0]) / len < 0.4 || Math.abs(b[1] - a[1]) / len < 0.4) {
      say('Diagonally, I said. Corner to corner.');
      return;
    }
    halved = Math.atan2(b[1] - a[1], b[0] - a[0]);
    crumbs(BREAD.cx, BREAD.cy, 14, '#e8cf9d');
    advance();
  }
}

function sourceOf(item: art.Item): art.Rect {
  if (item === 'cheese') return CHEESE;
  if (item === 'tomato') return TOMATO_BOX;
  return DISHES[item];
}

function drop(item: art.Item, p: Pt): void {
  const step = current();
  if (step === null || !inside(p, BREAD_BOX, 34)) return;
  const reach = item === 'cheese' || item === 'kotlet' ? 12 : 56;
  const clampTo = (v: number): number => Math.max(-reach, Math.min(reach, v));
  layers.push({ item, x: clampTo(p[0] - BREAD.cx), y: clampTo(p[1] - BREAD.cy) + (item === 'cheese' ? 6 : 0), rot: (Math.random() - 0.5) * 0.3, seed: Math.random() * 100 });
  if (item === 'tomato') tomatoSlices--;
  dirty = true;
  progress++;
  if (progress >= (step.need ?? 1)) advance();
}

// ---------------------------------------------------------------- pointer

function toTable(ev: PointerEvent): Pt {
  const box = table.getBoundingClientRect();
  return [((ev.clientX - box.left) * W) / box.width, ((ev.clientY - box.top) * H) / box.height];
}

table.addEventListener('pointerdown', (ev) => {
  const p = toTable(ev);
  pointer = p;
  down = p;
  downAt = at;
  table.setPointerCapture(ev.pointerId);
  if (resting) {
    if (now - restSince > 1.5) next();
    return;
  }
  if (at < 0) {
    begin();
    return;
  }
  const step = current();
  if (step === null) return;
  if (step.kind === 'drag' && step.item !== undefined && inside(p, sourceOf(step.item), 26)) carrying = step.item;
  if (step.kind === 'salt' && Math.hypot(p[0] - SHAKER.x, p[1] - SHAKER.y) < 80) {
    carrying = 'shaker';
    lastY = p[1];
    lastDir = 0;
    lastMove = now;
  }
  scrub(p);
});

table.addEventListener('pointermove', (ev) => {
  const p = toTable(ev);
  const from = pointer;
  pointer = p;
  if (down === null || downAt !== at) return;
  // Rub along the whole path since the last event, so a quick stroke leaves no gaps.
  const gap = current()?.kind === 'cloth' ? 40 : 12;
  const n = Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) / gap));
  for (let k = 1; k <= n && downAt === at; k++) scrub([from[0] + ((p[0] - from[0]) * k) / n, from[1] + ((p[1] - from[1]) * k) / n]);
  if (carrying !== 'shaker') return;
  // A shake is the shaker changing direction, quickly, above the kanapka.
  const step = current();
  const dt = Math.max(0.001, now - lastMove);
  const speed = (p[1] - lastY) / dt;
  if (Math.abs(p[1] - lastY) > 3) {
    const dir = Math.sign(speed);
    if (lastDir !== 0 && dir !== lastDir && Math.abs(speed) > 180 && inside(p, BREAD_BOX, 50) && step?.kind === 'salt') {
      for (let k = 0; k < 4; k++) grains.push([p[0] - SX + (Math.random() - 0.5) * 70, p[1] - SY + 30 + (Math.random() - 0.5) * 70]);
      dirty = true;
      progress++;
      if (progress >= (step.need ?? 8)) {
        carrying = null;
        advance();
      }
    }
    lastDir = dir;
    lastY = p[1];
    lastMove = now;
  }
});

function release(ev: PointerEvent): void {
  const p = toTable(ev);
  const from = down;
  down = null;
  const held = carrying;
  carrying = null;
  const step = current();
  if (from === null || step === null || downAt !== at) return;
  const moved = Math.hypot(p[0] - from[0], p[1] - from[1]);
  if (held !== null && held !== 'shaker') drop(held, p);
  else if (step.kind === 'slice' || step.kind === 'chop' || step.kind === 'halve') {
    if (moved > 40) cut(from, p);
  } else if (moved < 30) {
    if (step.kind === 'board' && inside(p, { x: BOARD_AWAY.x, y: BOARD_AWAY.y, w: BOARD.w * BOARD_AWAY.s, h: BOARD.h * BOARD_AWAY.s }, 30)) {
      boardOut = true;
      advance();
    } else if (step.kind === 'wait' && inside(p, BUTTER, 16)) {
      say(POKED[Math.min(pokes++, POKED.length - 1)] as string);
    } else if (step.kind === 'eat' && inside(p, BREAD_BOX, 30)) {
      bites.push([p[0] - SX, p[1] - SY]);
      crumbs(p[0], p[1], 10, '#e8cf9d');
      dirty = true;
      progress++;
      if (progress >= (step.need ?? 5)) advance();
    }
  }
}
table.addEventListener('pointerup', release);
table.addEventListener('pointercancel', release);

// ---------------------------------------------------------------- drawing

function ring(c: Ctx, x: number, y: number, rx: number, ry: number): void {
  c.save();
  c.strokeStyle = `rgba(255,255,255,${0.75 + 0.25 * Math.sin(now * 5)})`;
  c.lineWidth = 4;
  c.setLineDash([12, 9]);
  c.lineDashOffset = -now * 30;
  c.beginPath();
  c.ellipse(x, y, rx + Math.sin(now * 5) * 3, ry + Math.sin(now * 5) * 3, 0, 0, TAU);
  c.stroke();
  c.restore();
}

// How many of an ingredient are still on its dish: what the rest of this kanapka needs, less the one in the hand.
function left(item: art.Item): number {
  let count = 0;
  steps.forEach((s, i) => {
    if (s.item !== item || resting) return;
    if (i > at) count += s.need ?? 1;
    else if (i === at) count += (s.need ?? 1) - progress;
  });
  return count - (carrying === item ? 1 : 0);
}

function pile(c: Ctx, item: art.Item, r: art.Rect, count: number, scale: number): void {
  const stacked = item === 'cheese' || item === 'kotlet';
  for (let k = 0; k < count; k++) {
    c.save();
    c.translate(r.x + r.w / 2 + (k - (count - 1) / 2) * (stacked ? 5 : 30), r.y + r.h / 2 - (stacked ? k * 5 : 0));
    c.scale(scale, scale);
    c.rotate((art.hash(k, item.length) - 0.5) * 0.4);
    art.slice(c, item, k * 7 + 1);
    c.restore();
  }
}

function draw(): void {
  const c = tc;
  const step = current();
  c.drawImage(woodLayer, 0, 0);
  c.drawImage(clothLayer, 0, 0);
  c.fillStyle = 'rgba(255,255,255,0.07)';
  c.fillRect(0, 0, W, H);

  art.loaf(c, LOAF, loafCuts);
  art.butterDish(c, BUTTER, soft);
  pile(c, 'cheese', CHEESE, 3, 0.78);
  if (tomatoWhole) art.tomato(c, TOMATO.cx, TOMATO.cy, dirt, dirt.length === 0);
  const slices = tomatoSlices - (carrying === 'tomato' ? 1 : 0);
  if (slices > 0) pile(c, 'tomato', tomatoWhole ? { x: TOMATO_BOX.x - 20, y: TOMATO_BOX.y + 70, w: TOMATO_BOX.w, h: 80 } : TOMATO_BOX, slices, 0.72);
  for (const item of ['pickle', 'egg', 'kotlet'] as const) {
    if (!steps.some((s) => s.item === item)) continue;
    art.dish(c, DISHES[item]);
    pile(c, item, DISHES[item], left(item), item === 'kotlet' ? 0.8 : 0.7);
  }
  if (thin) {
    c.save();
    c.translate(222, 540);
    c.rotate(-0.5);
    c.scale(0.5, 0.5);
    art.breadSlice(c, 0, 0, BREAD.w, BREAD.h);
    c.restore();
  }
  if (carrying !== 'shaker') art.shaker(c, SHAKER.x, SHAKER.y, 0);

  // The board slides in from where it hangs.
  boardT = Math.min(1, Math.max(0, boardT + (boardOut ? 0.07 : -0.07)));
  const e = boardT * boardT * (3 - 2 * boardT);
  c.save();
  c.translate(BOARD_AWAY.x + (BOARD.x - BOARD_AWAY.x) * e, BOARD_AWAY.y + (BOARD.y - BOARD_AWAY.y) * e);
  const bs = BOARD_AWAY.s + (1 - BOARD_AWAY.s) * e;
  c.scale(bs, bs);
  art.board(c, { x: 0, y: 0, w: BOARD.w, h: BOARD.h });
  c.restore();

  if (dirty) bake();
  if (halved === null) c.drawImage(sand, SX, SY);
  else {
    const nx = -Math.sin(halved);
    const ny = Math.cos(halved);
    const dx = Math.cos(halved) * 700;
    const dy = Math.sin(halved) * 700;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(nx * side * 8, ny * side * 8);
      c.beginPath();
      c.moveTo(BREAD.cx - dx, BREAD.cy - dy);
      c.lineTo(BREAD.cx + dx, BREAD.cy + dy);
      c.lineTo(BREAD.cx + dx + nx * side * 700, BREAD.cy + dy + ny * side * 700);
      c.lineTo(BREAD.cx - dx + nx * side * 700, BREAD.cy - dy + ny * side * 700);
      c.closePath();
      c.clip();
      c.drawImage(sand, SX, SY);
      c.restore();
    }
  }

  // What to touch next.
  const cutting = step !== null && (step.kind === 'slice' || step.kind === 'chop' || step.kind === 'halve');
  if (at < 0) ring(c, LOAF.x + LOAF.w / 2, LOAF.y + LOAF.h / 2, LOAF.w / 2 + 12, LOAF.h / 2 + 12);
  else if (step !== null) {
    if (step.kind === 'board') ring(c, BOARD_AWAY.x + 72, BOARD_AWAY.y + 63, 86, 76);
    if (step.kind === 'slice') ring(c, LOAF.x + LOAF.w / 2, LOAF.y + LOAF.h / 2, LOAF.w / 2 + 12, LOAF.h / 2 + 12);
    if (step.kind === 'wash' || step.kind === 'chop') ring(c, TOMATO.cx, TOMATO.cy, 68, 64);
    if (step.kind === 'butter' || step.kind === 'halve' || (step.kind === 'drag' && carrying !== null)) ring(c, BREAD.cx, BREAD.cy, BREAD.w / 2 + 16, BREAD.h / 2 + 16);
    if (step.kind === 'drag' && carrying === null && step.item !== undefined) {
      const r = sourceOf(step.item);
      ring(c, r.x + r.w / 2, r.y + r.h / 2, r.w / 2 + 10, r.h / 2 + 10);
    }
    if (step.kind === 'salt' && carrying === 'shaker') ring(c, BREAD.cx, BREAD.cy, BREAD.w / 2 + 16, BREAD.h / 2 + 16);
    if (step.kind === 'salt' && carrying !== 'shaker') ring(c, SHAKER.x, SHAKER.y, 48, 70);
    if (step.kind === 'wait') {
      c.strokeStyle = '#fff';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(BUTTER.x + BUTTER.w / 2, BUTTER.y + BUTTER.h / 2, 74, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - waitLeft / (step.need ?? 6)));
      c.stroke();
    }
  }

  for (let i = swipes.length - 1; i >= 0; i--) {
    const s = swipes[i] as (typeof swipes)[number];
    const age = (now - s.born) / 0.3;
    if (age > 1) swipes.splice(i, 1);
    else {
      c.strokeStyle = `rgba(255,255,255,${1 - age})`;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(s.a[0], s.a[1]);
      c.lineTo(s.b[0], s.b[1]);
      c.stroke();
    }
  }
  for (let i = specks.length - 1; i >= 0; i--) {
    const s = specks[i] as Speck;
    const age = now - s.born;
    if (age > s.life) specks.splice(i, 1);
    else {
      c.fillStyle = s.color;
      c.globalAlpha = 1 - age / s.life;
      c.fillRect(s.x + s.vx * age, s.y + s.vy * age + 300 * age * age, s.size, s.size);
      c.globalAlpha = 1;
    }
  }

  // In the hand.
  if (cutting && down !== null && downAt === at) {
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 3;
    c.setLineDash([10, 8]);
    c.beginPath();
    c.moveTo(down[0], down[1]);
    c.lineTo(pointer[0], pointer[1]);
    c.stroke();
    c.setLineDash([]);
    art.knife(c, pointer[0], pointer[1], Math.atan2(pointer[1] - down[1], pointer[0] - down[0]) + Math.PI);
  } else if (step?.kind === 'butter' && down !== null) art.knife(c, pointer[0], pointer[1], 0.5);
  else art.knife(c, 586, 168, 0);
  if (carrying === 'shaker') art.shaker(c, pointer[0], pointer[1] - 40, Math.PI + Math.sin(now * 30) * 0.08);
  else if (carrying !== null) {
    c.save();
    c.translate(pointer[0], pointer[1]);
    c.scale(1.04, 1.04);
    art.slice(c, carrying, 3);
    c.restore();
  }
}

function frame(ms: number): void {
  const t = ms / 1000;
  const dt = Math.min(0.1, t - now);
  now = t;
  const step = current();
  if (step !== null) {
    if (step.kind === 'wait') {
      waitLeft -= dt;
      soft = Math.min(1, 1 - waitLeft / (step.need ?? 6));
      if (!waited && waitLeft < (step.need ?? 6) - 2.5) {
        waited = true;
        say(WAITING);
      }
      if (waitLeft <= 0) {
        soft = 1;
        advance();
      }
    }
    // One reminder for a step that drags on.
    const slow = step.kind === 'butter' ? progress > 0.6 && now - stepSince > 9 : now - stepSince > 16;
    if (!nagged && slow && step.kind !== 'wait' && now - saidAt > 4) {
      nagged = true;
      say(step.nag ?? any(NAGS));
    }
  }

  draw();

  const letters = Math.min(said.length, Math.floor((now - saidAt) * 42));
  if (letters !== typed) {
    typed = letters;
    saysEl.textContent = said.slice(0, letters);
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(portrait.clientWidth * dpr);
  if (portrait.width !== pw) {
    portrait.width = pw;
    portrait.height = Math.round((pw * BH) / BW);
  }
  pc.setTransform(portrait.width / BW, 0, 0, portrait.height / BH, 0, 0);
  drawBabcia(pc, { t: now, knitting: letters >= said.length, talking: letters < said.length, yarn: '#d7263d', look: null });
  requestAnimationFrame(frame);
}

table.width = W * 2;
table.height = H * 2;
tc.scale(2, 2);
resetButter();
say('A kanapka. Yellow cheese, tomato. Four steps, two minutes, it is all on the card. Even you can do it. Go on, take the bread.');
hintEl.textContent = 'Tap the bread to start';
renderCard();
requestAnimationFrame(frame);
