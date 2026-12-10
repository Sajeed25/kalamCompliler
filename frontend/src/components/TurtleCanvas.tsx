import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { TurtleOp } from "../runners/turtleTypes";
import { playNote, playSfx } from "../lib/stageSound";
import { CHARACTER_SCALE, CHARACTER_TOP, drawBackdrop, drawBubble, drawCharacter, isCharacter, turnsWithHeading } from "../lib/characters";

/** World coordinates go from -WORLD/2 to +WORLD/2 on both axes, (0,0) in the middle, y up. */
const WORLD = 600;

export interface TurtleCanvasHandle {
  push(ops: TurtleOp[]): void;
  reset(): void;
  /** Skip the animation and draw everything that is queued right now. */
  finishNow(): void;
}

interface Sprite {
  x: number;
  y: number;
  h: number;
  visible: boolean;
  speed: number;
  pc: string;
  fc: string;
  shape: string;
  size: number;
  say: string;
  sayKind: "say" | "think";
  colourFx: number;
  ghost: number;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  spin: number;
  c: string;
  life: number;
}
const CONFETTI_COLOURS = ["#4C97FF", "#FFBF00", "#FF6680", "#59C059", "#9966FF", "#FF8C1A", "#0FBD8C"];

type MoveOp = Extract<TurtleOp, { o: "move" }> & { from?: [number, number] };

/** Pixels moved per animation frame for turtle speed 1..10 (0 = instant). */
function pxPerFrame(speed: number): number {
  if (speed === 0) return Infinity;
  return [0, 2, 3, 4, 6, 8, 11, 15, 22, 34, 60][Math.max(1, Math.min(10, speed))];
}

interface Props {
  label: string;
  /** Block coding: show this character on the stage before and while programs run. */
  character?: string;
}

const TurtleCanvas = forwardRef<TurtleCanvasHandle, Props>(function TurtleCanvas({ label, character }, ref) {
  const bgRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<HTMLCanvasElement>(null);
  const [mouse, setMouse] = useState<[number, number] | null>(null);
  const spriteRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    queue: [] as TurtleOp[],
    progress: 0, // pixels already drawn of the first queued line/move
    sprites: new Map<number, Sprite>(),
    bg: "white",
    raf: 0,
    confetti: [] as Confetti[],
    // Each turtle's own strokes so turtle.clear() only clears its drawings.
    strokes: new Map<number, ((ctx: CanvasRenderingContext2D) => void)[]>(),
  });

  const sprite = (id: number): Sprite => {
    const s = state.current.sprites;
    let sp = s.get(id);
    if (!sp) {
      sp = { x: 0, y: 0, h: 0, visible: true, speed: 3, pc: "black", fc: "black", shape: "classic", size: 100, say: "", sayKind: "say", colourFx: 0, ghost: 0 };
      s.set(id, sp);
    }
    return sp;
  };

  const ctx2d = (c: HTMLCanvasElement | null) => {
    const ctx = c?.getContext("2d");
    if (!ctx || !c) return null;
    const scale = c.width / WORLD;
    ctx.setTransform(scale, 0, 0, -scale, c.width / 2, c.height / 2); // y up, origin centre
    return ctx;
  };

  const record = (t: number, fn: (ctx: CanvasRenderingContext2D) => void) => {
    const st = state.current;
    if (!st.strokes.has(t)) st.strokes.set(t, []);
    st.strokes.get(t)!.push(fn);
    const ctx = ctx2d(drawRef.current);
    if (ctx) fn(ctx);
  };

  const redrawAll = () => {
    const c = drawRef.current;
    const ctx = ctx2d(c);
    if (!ctx || !c) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    for (const list of state.current.strokes.values()) for (const fn of list) fn(ctx);
  };

  const strokeLine = (x1: number, y1: number, x2: number, y2: number, color: string, w: number) => (ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  const drawSprites = () => {
    const c = spriteRef.current;
    const ctx = ctx2d(c);
    if (!ctx || !c) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.restore();
    for (const sp of state.current.sprites.values()) if (sp.visible) drawShape(ctx, sp);
    for (const p of state.current.confetti) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.globalAlpha = Math.min(1, p.life / 30);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    }
    for (const sp of state.current.sprites.values()) {
      if (!sp.visible || !sp.say) continue;
      const top = isCharacter(sp.shape) ? (CHARACTER_TOP * sp.size) / 100 : 12;
      ctx.save();
      ctx.scale(1, -1);
      drawBubble(ctx, sp.say, sp.sayKind, sp.x, -(sp.y + top), WORLD / 2);
      ctx.restore();
    }
  };

  const drawShape = (ctx: CanvasRenderingContext2D, sp: Sprite) => {
    ctx.save();
    ctx.translate(sp.x, sp.y);
    if (isCharacter(sp.shape)) {
      ctx.scale((sp.size / 100) * CHARACTER_SCALE, (sp.size / 100) * CHARACTER_SCALE);
      if (sp.ghost) ctx.globalAlpha = Math.max(0, 1 - sp.ghost / 100);
      if (sp.colourFx) ctx.filter = `hue-rotate(${(sp.colourFx * 1.8) % 360}deg)`;
      if (turnsWithHeading(sp.shape)) ctx.rotate((sp.h * Math.PI) / 180);
      else if (Math.cos((sp.h * Math.PI) / 180) < -0.01) ctx.scale(-1, 1); // face left
      drawCharacter(ctx, sp.shape);
      ctx.restore();
      return;
    }
    ctx.rotate((sp.h * Math.PI) / 180);
    ctx.fillStyle = sp.fc;
    ctx.strokeStyle = sp.pc;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (sp.shape === "circle") ctx.arc(0, 0, 8, 0, Math.PI * 2);
    else if (sp.shape === "square") ctx.rect(-8, -8, 16, 16);
    else if (sp.shape === "turtle") {
      ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
      ctx.moveTo(14, 0);
      ctx.arc(12, 0, 3.5, 0, Math.PI * 2);
    } else {
      // "classic" / "arrow" / "triangle"
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, 7);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, -7);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  /** Apply one op instantly (non-moving ops, or the end of a move). */
  const applyOp = (op: TurtleOp) => {
    const st = state.current;
    switch (op.o) {
      case "line": {
        const [x1, y1, x2, y2] = op.a;
        record(op.t, strokeLine(x1, y1, x2, y2, op.c, op.w));
        Object.assign(sprite(op.t), { x: x2, y: y2 });
        break;
      }
      case "move":
        Object.assign(sprite(op.t), { x: op.a[0], y: op.a[1] });
        break;
      case "turn":
        sprite(op.t).h = op.h;
        break;
      case "fill":
        record(op.t, (ctx) => {
          ctx.fillStyle = op.c;
          ctx.beginPath();
          op.p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.fill();
          for (const l of op.s) strokeLine(l.a[0], l.a[1], l.a[2], l.a[3], l.c, l.w)(ctx);
        });
        break;
      case "dot":
        record(op.t, (ctx) => {
          ctx.fillStyle = op.c;
          ctx.beginPath();
          ctx.arc(op.a[0], op.a[1], op.r / 2, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      case "text":
        record(op.t, (ctx) => {
          ctx.save();
          ctx.scale(1, -1);
          ctx.fillStyle = op.c;
          ctx.font = `${Math.max(6, op.f * 1.35)}px sans-serif`;
          ctx.textAlign = op.al === "center" ? "center" : op.al === "right" ? "right" : "left";
          ctx.fillText(op.x, op.a[0], -op.a[1]);
          ctx.restore();
        });
        break;
      case "stamp": {
        const sp = { ...sprite(op.t) };
        record(op.t, (ctx) => drawShape(ctx, sp));
        break;
      }
      case "bg":
        st.bg = op.c;
        if (drawRef.current?.parentElement) drawRef.current.parentElement.style.background = op.c;
        break;
      case "clear":
        st.strokes.delete(op.t);
        redrawAll();
        break;
      case "speed":
        sprite(op.t).speed = op.v;
        break;
      case "vis":
        sprite(op.t).visible = op.v;
        break;
      case "look":
        Object.assign(sprite(op.t), { pc: op.pc, fc: op.fc, shape: op.sh });
        break;
      case "say":
        Object.assign(sprite(op.t), { say: op.x, sayKind: op.k });
        break;
      case "size":
        sprite(op.t).size = op.v;
        break;
      case "fx":
        Object.assign(sprite(op.t), { colourFx: op.c, ghost: op.g });
        break;
      case "note":
        playNote(op.n, op.d);
        break;
      case "sfx":
        playSfx(op.x);
        break;
      case "party":
        for (let i = 0; i < 120; i++) {
          const a = Math.random() * Math.PI - Math.PI;
          st.confetti.push({
            x: (Math.random() - 0.5) * 120,
            y: -WORLD / 2 + 10,
            vx: Math.cos(a) * 3 + (Math.random() - 0.5) * 4,
            vy: 9 + Math.random() * 8,
            r: 4 + Math.random() * 4,
            spin: Math.random() * 6,
            c: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
            life: 120 + Math.random() * 60,
          });
        }
        break;
      case "scene": {
        const c = bgRef.current;
        const ctx = c?.getContext("2d");
        if (c && ctx) drawBackdrop(ctx, op.c, c.width);
        break;
      }
    }
  };

  const tick = () => {
    const st = state.current;
    st.raf = 0;
    let guard = 0;
    // Budget per frame comes from the first moving turtle's speed.
    let budget = -1;
    while (st.queue.length && guard++ < 5000) {
      const op = st.queue[0];
      if (op.o === "line" || op.o === "move") {
        const sp = sprite(op.t);
        if (op.o === "move" && !(op as MoveOp).from) (op as MoveOp).from = [sp.x, sp.y];
        const [x1, y1] = op.o === "line" ? [op.a[0], op.a[1]] : (op as MoveOp).from!;
        const [x2, y2] = op.o === "line" ? [op.a[2], op.a[3]] : op.a;
        const len = Math.hypot(x2 - x1, y2 - y1);
        // A glide ("d" = milliseconds) moves at its own pace; other moves follow the turtle's speed.
        if (budget < 0) budget = op.d !== undefined ? (op.d > 0 ? Math.max(len / ((op.d / 1000) * 60), 0.01) : Infinity) : pxPerFrame(sp.speed);
        const remaining = len - st.progress;
        if (remaining > budget) {
          // Draw part of the line this frame.
          const f0 = st.progress / len;
          const f1 = (st.progress + budget) / len;
          if (op.o === "line") {
            const px = (f: number) => x1 + (x2 - x1) * f;
            const py = (f: number) => y1 + (y2 - y1) * f;
            const ctx = ctx2d(drawRef.current);
            if (ctx) strokeLine(px(f0), py(f0), px(f1), py(f1), op.c, op.w)(ctx);
            Object.assign(sp, { x: px(f1), y: py(f1) });
          } else {
            Object.assign(sp, { x: x1 + (x2 - x1) * f1, y: y1 + (y2 - y1) * f1 });
          }
          st.progress += budget;
          break;
        }
        budget -= remaining;
        st.progress = 0;
        st.queue.shift();
        if (op.o === "line") {
          // Partial strokes are already on the canvas; record the full line for redraws.
          const fn = strokeLine(x1, y1, x2, y2, op.c, op.w);
          if (!st.strokes.has(op.t)) st.strokes.set(op.t, []);
          st.strokes.get(op.t)!.push(fn);
          const ctx = ctx2d(drawRef.current);
          if (ctx) fn(ctx);
          Object.assign(sp, { x: x2, y: y2 });
        } else applyOp(op);
        if (budget <= 0) break;
      } else {
        st.queue.shift();
        applyOp(op);
      }
    }
    if (st.confetti.length) {
      for (const p of st.confetti) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy -= 0.3;
        p.vx *= 0.99;
        p.spin += 0.2;
        p.life -= 1;
      }
      st.confetti = st.confetti.filter((p) => p.life > 0 && p.y > -WORLD / 2 - 20);
    }
    drawSprites();
    if (st.queue.length || st.confetti.length) st.raf = requestAnimationFrame(tick);
  };

  const schedule = () => {
    if (!state.current.raf) state.current.raf = requestAnimationFrame(tick);
  };

  useImperativeHandle(ref, () => ({
    push(ops) {
      state.current.queue.push(...ops);
      schedule();
    },
    reset() {
      const st = state.current;
      cancelAnimationFrame(st.raf);
      st.raf = 0;
      st.queue = [];
      st.progress = 0;
      st.confetti = [];
      st.sprites.clear();
      st.strokes.clear();
      st.bg = "white";
      if (drawRef.current?.parentElement) drawRef.current.parentElement.style.background = "white";
      const bg = bgRef.current;
      if (bg) bg.getContext("2d")?.clearRect(0, 0, bg.width, bg.height);
      if (character) sprite(1).shape = character;
      redrawAll();
      drawSprites();
    },
    finishNow() {
      const st = state.current;
      cancelAnimationFrame(st.raf);
      st.raf = 0;
      st.progress = 0;
      const q = st.queue;
      st.queue = [];
      for (const op of q) if (op.o !== "note" && op.o !== "sfx") applyOp(op); // don't play every sound at once
      drawSprites();
      if (st.confetti.length) schedule();
    },
  }));

  useEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [bgRef.current, drawRef.current, spriteRef.current]) if (c) c.width = c.height = Math.round(WORLD * dpr);
    if (character && !state.current.sprites.size) {
      sprite(1).shape = character;
      drawSprites();
    }
    const st = state.current;
    return () => cancelAnimationFrame(st.raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-white"
      onMouseMove={
        character
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setMouse([Math.round(((e.clientX - r.left) / r.width - 0.5) * WORLD), Math.round((0.5 - (e.clientY - r.top) / r.height) * WORLD)]);
            }
          : undefined
      }
      onMouseLeave={character ? () => setMouse(null) : undefined}
    >
      <canvas ref={bgRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <canvas ref={drawRef} role="img" aria-label={label} className="absolute inset-0 h-full w-full" />
      <canvas ref={spriteRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      {character && mouse && (
        <span className="pointer-events-none absolute bottom-1 right-2 rounded bg-white/80 px-1.5 text-xs font-bold" style={{ color: "#575E75" }} data-testid="stage-xy" dir="ltr">
          x: {mouse[0]} &nbsp; y: {mouse[1]}
        </span>
      )}
    </div>
  );
});

export default TurtleCanvas;
