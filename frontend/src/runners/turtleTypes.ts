/** Drawing operations emitted by the Python `turtle` shim (turtle.py). */
export type TurtleOp =
  | { o: "line"; t: number; a: [number, number, number, number]; c: string; w: number; d?: number }
  | { o: "move"; t: number; a: [number, number]; d?: number }
  | { o: "turn"; t: number; h: number }
  | { o: "fill"; t: number; p: [number, number][]; c: string; s: TurtleLine[] }
  | { o: "dot"; t: number; a: [number, number]; r: number; c: string }
  | { o: "text"; t: number; a: [number, number]; x: string; c: string; f: number; al: string }
  | { o: "stamp"; t: number }
  | { o: "bg"; c: string }
  | { o: "clear"; t: number }
  | { o: "speed"; t: number; v: number }
  | { o: "vis"; t: number; v: boolean }
  | { o: "look"; t: number; pc: string; fc: string; sh: string }
  // Kalam extras for block-coding characters:
  | { o: "say"; t: number; x: string; k: "say" | "think" }
  | { o: "size"; t: number; v: number }
  | { o: "scene"; c: string }
  | { o: "fx"; t: number; c: number; g: number }
  | { o: "note"; n: number; d: number }
  | { o: "sfx"; x: string }
  | { o: "party" };

export type TurtleLine = Extract<TurtleOp, { o: "line" }>;
