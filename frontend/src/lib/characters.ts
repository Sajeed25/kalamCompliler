/**
 * Kalam's own stage characters and backdrops for block coding, drawn with the
 * canvas API (no image files). Coordinates are stage units with y pointing up
 * and the character's centre at (0, 0); at size 100% a character is about 70 units tall.
 */

export const CHARACTER_SHAPES = [
  "robo",
  "robo-wave",
  "robo-jump",
  "dino",
  "dino-step",
  "fish",
  "fish-swim",
  "butterfly",
  "butterfly-flap",
  "rocket",
  "rocket-fly",
  "ball",
] as const;
export const BACKDROPS = ["plain", "grid", "sky", "space", "grass", "ocean", "city"] as const;

export const isCharacter = (shape: string) => (CHARACTER_SHAPES as readonly string[]).includes(shape);

/** Rockets and balls turn with their heading; living characters stay upright and face left or right. */
export const turnsWithHeading = (shape: string) => shape.startsWith("rocket") || shape === "ball";

/** How much bigger than the drawing units a character appears at size 100%. */
export const CHARACTER_SCALE = 1.6;
/** Distance from the centre to the top of a character at size 100%, used to place speech bubbles. */
export const CHARACTER_TOP = 40 * CHARACTER_SCALE;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paint(ctx: CanvasRenderingContext2D, fill: string, stroke = "rgba(0,0,0,0.25)", w = 1.5) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = w;
  ctx.stroke();
}

function robo(ctx: CanvasRenderingContext2D, pose: "stand" | "wave" | "jump") {
  const wave = pose === "wave";
  const jump = pose === "jump";
  ctx.lineCap = "round";
  if (jump) {
    // a little hop: shadow below, body lifted
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.ellipse(0, -40, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, 6);
  }
  // legs
  rr(ctx, -11, -36, 8, 14, 3);
  paint(ctx, "#1565C0");
  rr(ctx, 3, -36, 8, 14, 3);
  paint(ctx, "#1565C0");
  // arms
  ctx.strokeStyle = "#0D47A1";
  ctx.lineWidth = 5;
  ctx.beginPath();
  const leftHand: [number, number] = jump ? [-24, 12] : [-22, -18];
  const rightHand: [number, number] = wave || jump ? [24, 12] : [22, -18];
  ctx.moveTo(-14, -6);
  ctx.lineTo(...leftHand);
  ctx.moveTo(14, -6);
  ctx.lineTo(...rightHand);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(leftHand[0], leftHand[1] + (jump ? 2 : -1), 4, 0, Math.PI * 2);
  ctx.moveTo(rightHand[0] + 4, rightHand[1]);
  ctx.arc(rightHand[0], rightHand[1] + (wave || jump ? 2 : -1), 4, 0, Math.PI * 2);
  paint(ctx, "#FFCA28", "#F57F17", 1);
  // body
  rr(ctx, -15, -24, 30, 24, 6);
  paint(ctx, "#1E88E5", "#0D47A1");
  ctx.beginPath();
  ctx.arc(0, -12, 4.5, 0, Math.PI * 2);
  paint(ctx, "#FFCA28", "#F57F17", 1);
  // antenna
  ctx.strokeStyle = "#0D47A1";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.lineTo(0, 36);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 38, 4, 0, Math.PI * 2);
  paint(ctx, "#FF7043", "#BF360C", 1);
  // head
  rr(ctx, -19, 2, 38, 27, 9);
  paint(ctx, "#29B6F6", "#0277BD");
  rr(ctx, -14, 7, 28, 17, 6);
  paint(ctx, "#E1F5FE", "#81D4FA", 1);
  // eyes look the way Robo faces (+x)
  ctx.fillStyle = "#0D47A1";
  ctx.strokeStyle = "#0D47A1";
  ctx.lineWidth = 1.8;
  if (jump) {
    // happy closed eyes ^ ^ and a big smile
    ctx.beginPath();
    ctx.moveTo(-7, 16);
    ctx.lineTo(-4, 19);
    ctx.lineTo(-1, 16);
    ctx.moveTo(5, 16);
    ctx.lineTo(8, 19);
    ctx.lineTo(11, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, 12, 4.5, Math.PI, 0, true);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-4, 17, 2.8, 0, Math.PI * 2);
    ctx.arc(8, 17, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, 13, 4, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // cheeks
  ctx.fillStyle = "rgba(255,112,67,0.45)";
  ctx.beginPath();
  ctx.arc(-10, 11, 2.2, 0, Math.PI * 2);
  ctx.arc(13, 11, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function dino(ctx: CanvasRenderingContext2D, step: boolean) {
  const green = "#66BB6A";
  const dark = "#2E7D32";
  // tail
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(-34, -8, -38, 4);
  ctx.quadraticCurveTo(-28, -2, -12, 6);
  ctx.closePath();
  paint(ctx, green, dark);
  // legs
  const legs = step ? [-12, 4] : [-8, 0];
  for (const [i, x] of legs.entries()) {
    rr(ctx, x, -30 + (step && i === 0 ? 3 : 0), 9, 16, 4);
    paint(ctx, "#4CAF50", dark);
  }
  // body
  ctx.beginPath();
  ctx.ellipse(-2, -6, 18, 15, 0, 0, Math.PI * 2);
  paint(ctx, green, dark);
  ctx.beginPath();
  ctx.ellipse(2, -10, 9, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#C8E6C9";
  ctx.fill();
  // back plates
  ctx.fillStyle = "#FFB74D";
  for (const [x, y] of [
    [-14, 8],
    [-6, 11],
    [2, 10],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 3);
    ctx.lineTo(x, y + 6);
    ctx.lineTo(x + 4, y - 3);
    ctx.closePath();
    ctx.fill();
  }
  // neck and head
  rr(ctx, 6, 2, 12, 16, 5);
  paint(ctx, green, dark);
  rr(ctx, 4, 12, 28, 18, 9);
  paint(ctx, green, dark);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(22, 23, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1B5E20";
  ctx.beginPath();
  ctx.arc(23.5, 23, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(24, 17, 5, 0.2, Math.PI * 0.8);
  ctx.stroke();
  // little arm
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.lineTo(17, step ? -2 : -10);
  ctx.stroke();
}

function fish(ctx: CanvasRenderingContext2D, swim: boolean) {
  const tail = swim ? 8 : -2;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-34, 14 + tail);
  ctx.lineTo(-30, 0);
  ctx.lineTo(-34, -14 + tail);
  ctx.closePath();
  paint(ctx, "#FFA726", "#E65100");
  ctx.beginPath();
  ctx.moveTo(-2, 14);
  ctx.quadraticCurveTo(4, 26, 12, 14);
  ctx.closePath();
  paint(ctx, "#FFB74D", "#E65100");
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 16, 0, 0, Math.PI * 2);
  paint(ctx, "#FF9800", "#E65100");
  // stripes
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 4;
  for (const x of [-8, 4]) {
    ctx.beginPath();
    ctx.moveTo(x, 14);
    ctx.quadraticCurveTo(x + 4, 0, x, -14);
    ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(14, 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#212121";
  ctx.beginPath();
  ctx.arc(15.5, 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#BF360C";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(20, -5, 3, Math.PI * 0.6, Math.PI * 1.4, true);
  ctx.stroke();
  if (swim) {
    ctx.strokeStyle = "rgba(129,212,250,0.9)";
    ctx.lineWidth = 1.5;
    for (const [x, y, r] of [
      [30, 12, 3],
      [36, 20, 2],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function butterfly(ctx: CanvasRenderingContext2D, flap: boolean) {
  const k = flap ? 0.45 : 1;
  const wing = (sx: number, top: boolean, fill: string) => {
    ctx.save();
    ctx.scale(sx * k, 1);
    ctx.beginPath();
    if (top) ctx.ellipse(14, 10, 16, 13, -0.5, 0, Math.PI * 2);
    else ctx.ellipse(11, -10, 11, 9, 0.5, 0, Math.PI * 2);
    paint(ctx, fill, "#6A1B9A", 1.5 / k);
    ctx.beginPath();
    ctx.arc(top ? 16 : 11, top ? 11 : -10, top ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#FFF59D";
    ctx.fill();
    ctx.restore();
  };
  wing(1, true, "#BA68C8");
  wing(-1, true, "#F06292");
  wing(1, false, "#F06292");
  wing(-1, false, "#BA68C8");
  rr(ctx, -3.5, -18, 7, 34, 3.5);
  paint(ctx, "#4A148C", "#311B92");
  ctx.strokeStyle = "#4A148C";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-1, 16);
  ctx.quadraticCurveTo(-6, 26, -10, 28);
  ctx.moveTo(1, 16);
  ctx.quadraticCurveTo(6, 26, 10, 28);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(1.5, 12, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function rocket(ctx: CanvasRenderingContext2D, flying: boolean) {
  if (flying) {
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.quadraticCurveTo(-46, 0, -22, -8);
    paint(ctx, "#FFA726", "#EF6C00", 1);
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(-36, 0, -22, -4);
    paint(ctx, "#FFEE58", "#FBC02D", 1);
  }
  // fins
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.lineTo(-24, 22);
  ctx.lineTo(-22, 8);
  ctx.closePath();
  paint(ctx, "#E53935", "#B71C1C");
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(-24, -22);
  ctx.lineTo(-22, -8);
  ctx.closePath();
  paint(ctx, "#E53935", "#B71C1C");
  // body and nose
  ctx.beginPath();
  ctx.moveTo(-22, 11);
  ctx.lineTo(14, 11);
  ctx.quadraticCurveTo(30, 8, 34, 0);
  ctx.quadraticCurveTo(30, -8, 14, -11);
  ctx.lineTo(-22, -11);
  ctx.closePath();
  paint(ctx, "#ECEFF1", "#607D8B");
  ctx.beginPath();
  ctx.moveTo(18, 10);
  ctx.quadraticCurveTo(30, 8, 34, 0);
  ctx.quadraticCurveTo(30, -8, 18, -10);
  ctx.closePath();
  paint(ctx, "#E53935", "#B71C1C", 1);
  ctx.beginPath();
  ctx.arc(2, 0, 6, 0, Math.PI * 2);
  paint(ctx, "#4FC3F7", "#0277BD", 2);
}

function ball(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  paint(ctx, "#FF7043", "#BF360C", 2);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -30, 26, Math.PI * 0.3, Math.PI * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 30, 26, Math.PI * 1.3, Math.PI * 1.7);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.arc(-7, 8, 4, 0, Math.PI * 2);
  ctx.fill();
}

/** Draws a character at the origin, facing +x. */
export function drawCharacter(ctx: CanvasRenderingContext2D, shape: string) {
  ctx.save();
  if (shape.startsWith("robo")) robo(ctx, shape === "robo-wave" ? "wave" : shape === "robo-jump" ? "jump" : "stand");
  else if (shape.startsWith("dino")) dino(ctx, shape === "dino-step");
  else if (shape.startsWith("fish")) fish(ctx, shape === "fish-swim");
  else if (shape.startsWith("butterfly")) butterfly(ctx, shape === "butterfly-flap");
  else if (shape === "rocket" || shape === "rocket-fly") rocket(ctx, shape === "rocket-fly");
  else ball(ctx);
  ctx.restore();
}

/**
 * A speech or thought bubble whose tail points at (x, y). Draws in a
 * y-down frame, so call it with the canvas already flipped back to normal text direction.
 */
export function drawBubble(ctx: CanvasRenderingContext2D, text: string, kind: "say" | "think", x: number, y: number, half: number) {
  ctx.save();
  ctx.font = "600 22px 'Helvetica Neue', Helvetica, Arial, sans-serif";
  const maxW = 240;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 5);
  const w = Math.min(maxW, Math.max(...shown.map((l) => ctx.measureText(l).width))) + 24;
  const h = shown.length * 27 + 18;
  // Keep the bubble on the stage.
  let left = x - 10;
  if (left + w > half - 4) left = half - 4 - w;
  if (left < -half + 4) left = -half + 4;
  let top = y - 14 - h;
  if (top < -half + 4) top = -half + 4;
  rr(ctx, left, top, w, h, 14);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = "#a6b4c8";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (kind === "say") {
    ctx.beginPath();
    ctx.moveTo(Math.min(Math.max(x + 6, left + 14), left + w - 20), top + h - 1);
    ctx.lineTo(x, y - 2);
    ctx.lineTo(Math.min(Math.max(x + 20, left + 28), left + w - 6), top + h - 1);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(Math.min(Math.max(x + 7, left + 15), left + w - 19), top + h - 3, 12, 4);
  } else {
    for (const [dx, dy, r] of [
      [8, 6, 5],
      [3, -3, 3],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x + dx, top + h + dy + (y - top - h) * 0.4, r, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#575E75";
  ctx.textBaseline = "top";
  shown.forEach((l, i) => ctx.fillText(l, left + 12, top + 10 + i * 27));
  ctx.restore();
}

/** Paints a backdrop over the whole canvas (normal pixel coordinates). */
export function drawBackdrop(ctx: CanvasRenderingContext2D, name: string, px: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, px, px);
  const k = px / 600; // pixels per stage unit
  if (name === "grid") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, px, px);
    for (let v = -300; v <= 300; v += 50) {
      const p = (v + 300) * k;
      ctx.strokeStyle = v === 0 ? "#90a4ae" : v % 100 === 0 ? "#dfe6ee" : "#f0f3f7";
      ctx.lineWidth = (v === 0 ? 2 : 1) * k;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, px);
      ctx.moveTo(0, p);
      ctx.lineTo(px, p);
      ctx.stroke();
    }
    ctx.fillStyle = "#78909c";
    ctx.font = `${11 * k}px sans-serif`;
    for (let v = -200; v <= 200; v += 100) {
      if (!v) continue;
      ctx.fillText(String(v), (v + 300) * k + 3 * k, 300 * k + 13 * k);
      ctx.fillText(String(v), 300 * k + 4 * k, (300 - v) * k - 3 * k);
    }
    ctx.fillText("x", px - 12 * k, 300 * k - 5 * k);
    ctx.fillText("y", 300 * k + 5 * k, 12 * k);
  } else if (name === "sky" || name === "grass") {
    const g = ctx.createLinearGradient(0, 0, 0, px);
    g.addColorStop(0, "#64B5F6");
    g.addColorStop(1, "#E3F2FD");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
    const cloud = (cx: number, cy: number, s: number) => {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      for (const [dx, dy, r] of [
        [0, 0, 22],
        [24, -8, 26],
        [50, 0, 20],
        [25, 8, 20],
      ])
        ctx.arc((cx + dx * s) * k, (cy + dy * s) * k, r * s * k, 0, Math.PI * 2);
      ctx.fill();
    };
    cloud(80, 90, 1);
    cloud(400, 60, 0.8);
    if (name === "grass") {
      ctx.fillStyle = "#66BB6A";
      ctx.fillRect(0, 440 * k, px, px);
      ctx.fillStyle = "#43A047";
      ctx.fillRect(0, 440 * k, px, 8 * k);
      ctx.fillStyle = "#FFEB3B";
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc((30 + i * 67) * k, (480 + ((i * 37) % 80)) * k, 4 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "#FFD54F";
      ctx.beginPath();
      ctx.arc(530 * k, 80 * k, 34 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === "ocean") {
    const g = ctx.createLinearGradient(0, 0, 0, px);
    g.addColorStop(0, "#4FC3F7");
    g.addColorStop(1, "#01579B");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
    // light rays
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (const x of [80, 260, 430]) {
      ctx.beginPath();
      ctx.moveTo(x * k, 0);
      ctx.lineTo((x + 60) * k, 0);
      ctx.lineTo((x - 40) * k, px);
      ctx.lineTo((x - 110) * k, px);
      ctx.closePath();
      ctx.fill();
    }
    // sand and seaweed
    ctx.fillStyle = "#FFE082";
    ctx.beginPath();
    ctx.moveTo(0, 540 * k);
    ctx.quadraticCurveTo(150 * k, 515 * k, 300 * k, 540 * k);
    ctx.quadraticCurveTo(450 * k, 565 * k, px, 530 * k);
    ctx.lineTo(px, px);
    ctx.lineTo(0, px);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2E7D32";
    ctx.lineWidth = 7 * k;
    ctx.lineCap = "round";
    for (const x of [60, 90, 470, 505, 540]) {
      ctx.beginPath();
      ctx.moveTo(x * k, 560 * k);
      ctx.bezierCurveTo((x - 20) * k, 500 * k, (x + 20) * k, 470 * k, (x - 5) * k, (420 + (x % 50)) * k);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 2 * k;
    for (const [x, y, r] of [
      [150, 400, 6],
      [160, 360, 4],
      [145, 330, 3],
      [380, 250, 5],
      [390, 215, 3],
    ]) {
      ctx.beginPath();
      ctx.arc(x * k, y * k, r * k, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (name === "city") {
    const g = ctx.createLinearGradient(0, 0, 0, px);
    g.addColorStop(0, "#1A237E");
    g.addColorStop(1, "#7E57C2");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = "#FFF9C4";
    ctx.beginPath();
    ctx.arc(480 * k, 90 * k, 34 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1A237E";
    ctx.beginPath();
    ctx.arc(466 * k, 80 * k, 30 * k, 0, Math.PI * 2);
    ctx.fill();
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 30; i++) {
      ctx.beginPath();
      ctx.arc(rnd() * px, rnd() * 260 * k, 1.2 * k, 0, Math.PI * 2);
      ctx.fill();
    }
    const blocks: [number, number, number, string][] = [
      [0, 70, 330, "#283593"],
      [70, 90, 260, "#303F9F"],
      [160, 60, 380, "#1E2A78"],
      [220, 100, 300, "#3949AB"],
      [320, 70, 400, "#283593"],
      [390, 90, 280, "#303F9F"],
      [480, 120, 350, "#1E2A78"],
    ];
    for (const [x, w, top, c] of blocks) {
      ctx.fillStyle = c;
      ctx.fillRect(x * k, top * k, w * k, px - top * k);
      ctx.fillStyle = "#FFE082";
      for (let wy = top + 16; wy < 580; wy += 28)
        for (let wx = x + 10; wx < x + w - 14; wx += 20) if (rnd() > 0.45) ctx.fillRect(wx * k, wy * k, 9 * k, 12 * k);
    }
  } else if (name === "space") {
    const g = ctx.createRadialGradient(px * 0.3, px * 0.3, 0, px * 0.5, px * 0.5, px * 0.75);
    g.addColorStop(0, "#283593");
    g.addColorStop(1, "#0b1030");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.4 + rnd() * 0.6;
      ctx.beginPath();
      ctx.arc(rnd() * px, rnd() * px, (0.6 + rnd() * 1.6) * k, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#FFB74D";
    ctx.beginPath();
    ctx.arc(480 * k, 470 * k, 46 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,224,178,0.8)";
    ctx.lineWidth = 5 * k;
    ctx.beginPath();
    ctx.ellipse(480 * k, 470 * k, 74 * k, 16 * k, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
