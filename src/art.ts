// Everything on the kitchen table, drawn from above. Flat colours and a dark outline, like a children's book.
import type { Ctx } from './babcia';

const TAU = Math.PI * 2;
const INK = 'rgba(43,33,24,0.55)';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// A repeatable random number, so crumbs and holes stay where they are from frame to frame.
export const hash = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export type Item = 'cheese' | 'tomato' | 'pickle' | 'egg' | 'kotlet';

export function wood(c: Ctx, w: number, h: number): void {
  c.fillStyle = '#a8703f';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 80) {
    c.fillStyle = hash(y) < 0.5 ? 'rgba(60,30,10,0.10)' : 'rgba(255,220,170,0.08)';
    c.fillRect(0, y, w, 80);
    c.fillStyle = 'rgba(50,24,8,0.45)';
    c.fillRect(0, y, w, 2);
    c.strokeStyle = 'rgba(60,30,10,0.18)';
    c.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) {
      const yy = y + 14 + k * 17 + hash(y, k) * 8;
      c.beginPath();
      c.moveTo(0, yy);
      c.bezierCurveTo(w * 0.3, yy + hash(k, y) * 14 - 7, w * 0.7, yy - hash(k + 3, y) * 14 + 7, w, yy);
      c.stroke();
    }
  }
}

// The oilcloth: red check, small blue flowers. Every Polish kitchen has had one.
export function oilcloth(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = 90;
  cv.height = 90;
  const c = cv.getContext('2d');
  if (c === null) throw new Error('No 2d canvas');
  c.fillStyle = '#fbf3df';
  c.fillRect(0, 0, 90, 90);
  c.fillStyle = 'rgba(200,30,40,0.38)';
  c.fillRect(0, 0, 45, 90);
  c.fillRect(0, 0, 90, 45);
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = 2;
  c.strokeRect(0, 0, 45, 45);
  for (const [x, y] of [[67, 67], [22, 22]] as const) {
    c.fillStyle = x > 45 ? '#3d6fb5' : '#fbf3df';
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      c.arc(x + Math.cos((k * TAU) / 5) * 6, y + Math.sin((k * TAU) / 5) * 6, 4.5, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#f2b705';
    c.beginPath();
    c.arc(x, y, 3.5, 0, TAU);
    c.fill();
  }
  return cv;
}

export function board(c: Ctx, r: Rect): void {
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.roundRect(r.x + 5, r.y + 9, r.w, r.h, 26);
  c.fill();
  c.fillStyle = '#e4bd7e';
  c.strokeStyle = '#9c6b34';
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(r.x, r.y, r.w, r.h, 26);
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(120,80,30,0.25)';
  c.lineWidth = 1.5;
  for (let k = 0; k < 9; k++) {
    const y = r.y + 22 + (k * (r.h - 44)) / 8;
    c.beginPath();
    c.moveTo(r.x + 14, y);
    c.bezierCurveTo(r.x + r.w * 0.3, y + hash(k) * 12 - 6, r.x + r.w * 0.7, y - hash(k, 2) * 12 + 6, r.x + r.w - 14, y);
    c.stroke();
  }
  c.fillStyle = '#7a5226';
  c.beginPath();
  c.arc(r.x + r.w - 26, r.y + 26, 9, 0, TAU);
  c.fill();
}

export function loaf(c: Ctx, r: Rect, cuts: number): void {
  const w = Math.max(90, r.w - (cuts % 9) * 16);
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.ellipse(r.x + w / 2 + 4, r.y + r.h / 2 + 9, w / 2, r.h / 2, 0, 0, TAU);
  c.fill();
  c.save();
  c.beginPath();
  c.rect(r.x - 10, r.y - 10, w - 6, r.h + 30);
  c.clip();
  c.fillStyle = '#b0692d';
  c.strokeStyle = '#7a431a';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(255,236,200,0.75)';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    c.moveTo(r.x + 40 + k * 44, r.y + 26);
    c.lineTo(r.x + 66 + k * 44, r.y + r.h - 28);
    c.stroke();
  }
  c.restore();
  // The cut end.
  c.fillStyle = '#f4e2bd';
  c.strokeStyle = '#7a431a';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(r.x + w - 8, r.y + r.h / 2, 13, r.h / 2 - 9, 0, 0, TAU);
  c.fill();
  c.stroke();
}

// The outline of a slice of bread, w by h, centred on (cx, cy).
export function breadPath(cx: number, cy: number, w: number, h: number): Path2D {
  const l = cx - w / 2;
  const r = cx + w / 2;
  const t = cy - h / 2;
  const b = cy + h / 2;
  const p = new Path2D();
  p.moveTo(l + 20, b);
  p.lineTo(r - 20, b);
  p.quadraticCurveTo(r, b, r, b - 20);
  p.lineTo(r - 8, cy - 26);
  p.bezierCurveTo(r + 26, cy - 62, r - 4, t - 8, cx, t);
  p.bezierCurveTo(l + 4, t - 8, l - 26, cy - 62, l + 8, cy - 26);
  p.lineTo(l, b - 20);
  p.quadraticCurveTo(l, b, l + 20, b);
  p.closePath();
  return p;
}

export function breadSlice(c: Ctx, cx: number, cy: number, w: number, h: number): void {
  const path = breadPath(cx, cy, w, h);
  c.save();
  c.translate(0, 6);
  c.fillStyle = '#8a4f1f';
  c.fill(path);
  c.restore();
  c.fillStyle = '#f4e2bd';
  c.fill(path);
  c.save();
  c.clip(path);
  c.fillStyle = 'rgba(196,160,104,0.55)';
  for (let k = 0; k < 46; k++) {
    c.beginPath();
    c.ellipse(cx + (hash(k) - 0.5) * w, cy + (hash(k, 5) - 0.5) * h, 2 + hash(k, 9) * 5, 1.5 + hash(k, 3) * 3, hash(k, 7) * 3, 0, TAU);
    c.fill();
  }
  c.restore();
  c.strokeStyle = '#b0692d';
  c.lineWidth = 9;
  c.lineJoin = 'round';
  c.stroke(path);
}

export function butterDish(c: Ctx, r: Rect, soft: number): void {
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.roundRect(r.x + 4, r.y + 8, r.w, r.h, 18);
  c.fill();
  c.fillStyle = '#fdfdfb';
  c.strokeStyle = '#9fb3c8';
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(r.x, r.y, r.w, r.h, 18);
  c.fill();
  c.stroke();
  // Hard butter is pale and square. Soft butter slumps and shines.
  const sag = soft * 7;
  c.fillStyle = soft > 0.9 ? '#ffd95a' : '#f6e9a8';
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.roundRect(r.x + 26 - sag, r.y + 22 + sag * 0.4, r.w - 52 + sag * 2, r.h - 44, 6 + sag * 1.6);
  c.fill();
  c.stroke();
  if (soft < 0.9) {
    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      const x = r.x + 40 + k * 17;
      const y = r.y + 34 + hash(k) * 26;
      c.beginPath();
      c.moveTo(x - 5, y);
      c.lineTo(x + 5, y);
      c.moveTo(x, y - 5);
      c.lineTo(x, y + 5);
      c.stroke();
    }
  } else {
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.beginPath();
    c.ellipse(r.x + r.w / 2 - 14, r.y + 36, 18, 5, -0.2, 0, TAU);
    c.fill();
  }
}

export function knife(c: Ctx, x: number, y: number, angle: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = '#dfe5ec';
  c.strokeStyle = '#7d8794';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(104, -11);
  c.lineTo(112, 9);
  c.lineTo(0, 9);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#6b3e1d';
  c.strokeStyle = '#3d2210';
  c.beginPath();
  c.roundRect(-76, -9, 78, 20, 8);
  c.fill();
  c.stroke();
  c.restore();
}

// One slice of something, centred on the origin. The caller moves and turns the canvas.
export function slice(c: Ctx, item: Item, seed: number): void {
  c.lineJoin = 'round';
  c.lineWidth = 2.5;
  c.strokeStyle = INK;
  const side = (draw: () => void, dark: string, top: string): void => {
    c.save();
    c.translate(0, 5);
    c.fillStyle = dark;
    draw();
    c.fill();
    c.restore();
    c.fillStyle = top;
    draw();
    c.fill();
    c.stroke();
  };
  switch (item) {
    case 'cheese': {
      side(() => {
        c.beginPath();
        c.roundRect(-88, -84, 176, 168, 10);
      }, '#c98a12', '#ffc93c');
      c.fillStyle = '#e39f1c';
      for (let k = 0; k < 7; k++) {
        c.beginPath();
        c.arc((hash(seed, k) - 0.5) * 140, (hash(k, seed) - 0.5) * 132, 6 + hash(seed + k) * 12, 0, TAU);
        c.fill();
      }
      break;
    }
    case 'tomato': {
      side(() => {
        c.beginPath();
        c.arc(0, 0, 46, 0, TAU);
      }, '#8f1d16', '#e23b2e');
      c.fillStyle = '#f0695a';
      c.beginPath();
      c.arc(0, 0, 36, 0, TAU);
      c.fill();
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5 + seed;
        c.fillStyle = '#c92a1f';
        c.beginPath();
        c.ellipse(Math.cos(a) * 20, Math.sin(a) * 20, 12, 8, a, 0, TAU);
        c.fill();
        c.fillStyle = '#ffe9a3';
        for (const d of [-5, 0, 5]) {
          c.beginPath();
          c.arc(Math.cos(a) * 20 + Math.cos(a + 1.57) * d, Math.sin(a) * 20 + Math.sin(a + 1.57) * d, 2, 0, TAU);
          c.fill();
        }
      }
      break;
    }
    case 'pickle': {
      side(() => {
        c.beginPath();
        c.arc(0, 0, 30, 0, TAU);
      }, '#3c5a1c', '#6f9a34');
      c.fillStyle = '#a9c96a';
      c.beginPath();
      c.arc(0, 0, 21, 0, TAU);
      c.fill();
      c.fillStyle = '#e8f0c0';
      for (let k = 0; k < 6; k++) {
        c.beginPath();
        c.ellipse(Math.cos(k * 1.05 + seed) * 10, Math.sin(k * 1.05 + seed) * 10, 4, 2, k * 1.05 + seed, 0, TAU);
        c.fill();
      }
      break;
    }
    case 'egg': {
      side(() => {
        c.beginPath();
        c.ellipse(0, 0, 42, 34, 0, 0, TAU);
      }, '#c9c4b4', '#fffdf5');
      c.fillStyle = '#f2b705';
      c.beginPath();
      c.arc(3, 0, 17, 0, TAU);
      c.fill();
      c.stroke();
      break;
    }
    case 'kotlet': {
      side(() => {
        c.beginPath();
        for (let k = 0; k <= 16; k++) {
          const a = (k * TAU) / 16;
          const r = 1 + (hash(seed, k % 16) - 0.5) * 0.22;
          c.lineTo(Math.cos(a) * 98 * r, Math.sin(a) * 76 * r);
        }
        c.closePath();
      }, '#7a4a14', '#c98a2e');
      for (let k = 0; k < 60; k++) {
        c.fillStyle = hash(k, seed) < 0.5 ? 'rgba(120,70,20,0.5)' : 'rgba(245,205,130,0.6)';
        c.beginPath();
        c.arc((hash(k, 1) - 0.5) * 160, (hash(k, 2) - 0.5) * 120, 2 + hash(k, 3) * 3, 0, TAU);
        c.fill();
      }
      break;
    }
  }
}

export function tomato(c: Ctx, cx: number, cy: number, dirt: readonly (readonly [number, number])[], clean: boolean): void {
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath();
  c.ellipse(cx + 4, cy + 10, 52, 48, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#e23b2e';
  c.strokeStyle = '#8f1d16';
  c.lineWidth = 3.5;
  c.beginPath();
  c.ellipse(cx, cy, 54, 50, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = `rgba(255,255,255,${clean ? 0.7 : 0.25})`;
  c.beginPath();
  c.ellipse(cx - 20, cy - 22, 14, 8, -0.6, 0, TAU);
  c.fill();
  c.fillStyle = '#2f7d32';
  c.strokeStyle = '#1b4d1e';
  c.lineWidth = 2;
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k * TAU) / 10;
    const r = k % 2 === 0 ? 20 : 7;
    c.lineTo(cx + 4 + Math.cos(a) * r, cy - 8 + Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = 'rgba(94,62,28,0.85)';
  for (const [x, y] of dirt) {
    c.beginPath();
    c.ellipse(cx + x, cy + y, 9, 6, x, 0, TAU);
    c.fill();
  }
}

export function shaker(c: Ctx, x: number, y: number, tilt: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.fillStyle = 'rgba(0,0,0,0.18)';
  c.beginPath();
  c.roundRect(-24, -34, 56, 96, 14);
  c.fill();
  c.fillStyle = 'rgba(214,236,246,0.9)';
  c.strokeStyle = '#6f93a8';
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(-28, -40, 56, 92, 14);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(-22, -4, 44, 50, 9);
  c.fill();
  c.fillStyle = '#b8c0c8';
  c.strokeStyle = '#6c757d';
  c.beginPath();
  c.roundRect(-30, -58, 60, 24, 8);
  c.fill();
  c.stroke();
  c.fillStyle = '#3a3f4a';
  for (const [hx, hy] of [[-12, -50], [0, -46], [12, -50], [-6, -42], [6, -42]] as const) {
    c.beginPath();
    c.arc(hx, hy, 2, 0, TAU);
    c.fill();
  }
  c.restore();
}

export function dish(c: Ctx, r: Rect): void {
  c.fillStyle = 'rgba(0,0,0,0.2)';
  c.beginPath();
  c.ellipse(r.x + r.w / 2 + 4, r.y + r.h / 2 + 8, r.w / 2, r.h / 2, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#fdfdfb';
  c.strokeStyle = '#9fb3c8';
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, TAU);
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(61,111,181,0.5)';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2 - 9, r.h / 2 - 9, 0, 0, TAU);
  c.stroke();
}
