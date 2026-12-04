// Babcia in her armchair, as on day 2. She knits while she supervises.
export type Ctx = CanvasRenderingContext2D;
export type Pt = readonly [number, number];
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

// amt below 0 goes towards black, above 0 towards white. Hex in, hex out, so a shade can be shaded again.
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number): number => clamp(Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt), 0, 255);
  const rgb = (ch((n >> 16) & 255) << 16) | (ch((n >> 8) & 255) << 8) | ch(n & 255);
  return `#${rgb.toString(16).padStart(6, '0')}`;
}


export interface Sitting {
  t: number;
  knitting: boolean;
  talking: boolean;
  yarn: string;
  look: Pt | null; // where the pointer is, in her canvas
}

export const BW = 300;
export const BH = 250;
const SKIN = '#f2c7a5';
const WOOL = '#6d5aa8';

function blob(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

export function drawBabcia(c: Ctx, s: Sitting): void {
  const { t } = s;
  c.clearRect(0, 0, BW, BH);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Armchair, with a doily.
  blob(c, 62, 30, 176, 196, 44, '#7b2d3a');
  c.fillStyle = '#fffdf5';
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.arc(150 + i * 15, 52 - Math.abs(i) * 2, 9, 0, Math.PI);
    c.fill();
  }
  c.fillRect(97, 34, 106, 18);
  blob(c, 38, 130, 54, 100, 22, '#8f3a48');
  blob(c, 208, 130, 54, 100, 22, '#8f3a48');

  // Yarn, and the strand up to her hands.
  c.strokeStyle = s.yarn;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(262, 198);
  c.quadraticCurveTo(230, 150, 170, 184);
  c.stroke();
  c.save();
  c.translate(264, 216);
  c.rotate(s.knitting ? t * 3 : 0);
  c.fillStyle = s.yarn;
  c.beginPath();
  c.arc(0, 0, 21, 0, TAU);
  c.fill();
  c.strokeStyle = shade(s.yarn, -0.3);
  c.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.ellipse(0, 0, 20, 5 + i * 3.5, i * 0.7, 0, TAU);
    c.stroke();
  }
  c.restore();

  // Cardigan.
  c.fillStyle = WOOL;
  c.beginPath();
  c.moveTo(102, 132);
  c.quadraticCurveTo(150, 108, 198, 132);
  c.lineTo(216, 226);
  c.lineTo(84, 226);
  c.closePath();
  c.fill();
  c.fillStyle = '#fffdf5';
  c.beginPath();
  c.moveTo(134, 120);
  c.lineTo(150, 140);
  c.lineTo(166, 120);
  c.closePath();
  c.fill();
  c.fillStyle = '#f2b705';
  for (const y of [156, 176, 196]) {
    c.beginPath();
    c.arc(150, y + 22, 3.5, 0, TAU);
    c.fill();
  }

  // Head, under a dotted headscarf.
  c.fillStyle = SKIN;
  c.beginPath();
  c.arc(150, 84, 38, 0, TAU);
  c.fill();
  c.fillStyle = '#d7d9e0';
  c.beginPath();
  c.arc(150, 80, 37, Math.PI * 1.08, Math.PI * 1.92);
  c.quadraticCurveTo(150, 44, 116, 71);
  c.fill();
  const scarf = (): void => {
    c.beginPath();
    c.moveTo(108, 100);
    c.bezierCurveTo(98, 26, 202, 26, 192, 100);
    c.bezierCurveTo(186, 52, 114, 52, 108, 100);
    c.closePath();
  };
  c.fillStyle = '#c8102e';
  scarf();
  c.fill();
  c.save();
  scarf();
  c.clip();
  c.fillStyle = '#fffdf5';
  for (let i = 0; i < 40; i++) {
    c.beginPath();
    c.arc(100 + ((i * 37) % 100), 30 + ((i * 53) % 70), 2.4, 0, TAU);
    c.fill();
  }
  c.restore();
  c.strokeStyle = '#c8102e';
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(110, 98);
  c.quadraticCurveTo(118, 122, 146, 124);
  c.moveTo(190, 98);
  c.quadraticCurveTo(182, 122, 154, 124);
  c.stroke();
  c.fillStyle = '#c8102e';
  c.beginPath();
  c.moveTo(150, 124);
  c.lineTo(136, 138);
  c.lineTo(148, 134);
  c.lineTo(150, 124);
  c.lineTo(164, 138);
  c.lineTo(152, 134);
  c.fill();

  // Face.
  c.fillStyle = 'rgba(230,90,110,0.35)';
  c.beginPath();
  c.arc(126, 100, 7, 0, TAU);
  c.arc(174, 100, 7, 0, TAU);
  c.fill();
  let ex = 0;
  let ey = 0;
  if (s.look !== null) {
    const dx = s.look[0] - 150;
    const dy = s.look[1] - 86;
    const dist = Math.hypot(dx, dy) || 1;
    ex = (dx / dist) * 3.5;
    ey = (dy / dist) * 3;
  }
  if (s.knitting) {
    ex = 0;
    ey = 4;
  }
  const blink = (t + 1.3) % 3.8 < 0.13;
  c.fillStyle = '#2b2118';
  c.strokeStyle = '#2b2118';
  c.lineWidth = 2;
  for (const x of [135, 165]) {
    c.beginPath();
    if (blink) {
      c.moveTo(x - 4, 87);
      c.lineTo(x + 4, 87);
      c.stroke();
    } else {
      c.arc(x + ex, 87 + ey, 3, 0, TAU);
      c.fill();
    }
  }
  c.strokeStyle = '#6b4a2b';
  c.lineWidth = 2.5;
  c.fillStyle = 'rgba(255,255,255,0.28)';
  for (const x of [135, 165]) {
    c.beginPath();
    c.arc(x, 87, 12.5, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(147.5, 86);
  c.lineTo(152.5, 86);
  c.stroke();
  c.strokeStyle = '#c98f6b';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(150, 97, 4, 0.2, Math.PI - 0.2);
  c.stroke();
  if (s.talking) {
    c.fillStyle = '#8a2b3a';
    c.beginPath();
    c.ellipse(150, 110, 6, 1.5 + 4 * Math.abs(Math.sin(t * 13)), 0, 0, TAU);
    c.fill();
  } else {
    c.strokeStyle = '#8a2b3a';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(150, 103, 10, Math.PI * 0.2, Math.PI * 0.8);
    c.stroke();
  }

  // Arms, the work in progress, and two needles.
  const bob = s.knitting ? Math.sin(t * 16) * 2.5 : 0;
  c.strokeStyle = shade('#6d5aa8', -0.15);
  c.lineWidth = 22;
  c.beginPath();
  c.moveTo(106, 142);
  c.quadraticCurveTo(92, 180, 130, 184 + bob);
  c.moveTo(194, 142);
  c.quadraticCurveTo(208, 180, 170, 184 - bob);
  c.stroke();
  c.fillStyle = s.yarn;
  c.fillRect(133, 182, 34, 34);
  c.strokeStyle = shade(s.yarn, -0.3);
  c.lineWidth = 1.2;
  for (let y = 188; y < 216; y += 6) {
    c.beginPath();
    for (let x = 133; x <= 167; x += 4.25) c.lineTo(x, y + (((x - 133) / 4.25) % 2 === 0 ? 0 : 3));
    c.stroke();
  }
  c.fillStyle = SKIN;
  c.beginPath();
  c.arc(132, 184 + bob, 10, 0, TAU);
  c.arc(168, 184 - bob, 10, 0, TAU);
  c.fill();
  for (const dir of [-1, 1]) {
    const hx = 150 - dir * 20;
    const hy = 188 + dir * bob;
    const a = -Math.PI / 2 + dir * (0.95 + (s.knitting ? Math.sin(t * 16 + dir) * 0.12 : 0));
    c.strokeStyle = '#d8b377';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(hx - Math.cos(a) * 8, hy - Math.sin(a) * 8);
    c.lineTo(hx + Math.cos(a) * 62, hy + Math.sin(a) * 62);
    c.stroke();
    c.fillStyle = '#b3261e';
    c.beginPath();
    c.arc(hx + Math.cos(a) * 62, hy + Math.sin(a) * 62, 4.5, 0, TAU);
    c.fill();
  }
}
