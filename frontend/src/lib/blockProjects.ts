/**
 * Ready-made block projects that learners can open and remix ("Project ideas").
 * Each is a normal Blockly workspace (JSON), built from short lists of blocks.
 */

/** Builds a stack of blocks from a list (each block's "next" is the following one). */
export function chain(blocks: object[]): object {
  return blocks.reduceRight<object | null>((next, b) => (next ? { ...b, next: { block: next } } : b), null)!;
}
export const N = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
export const T = (v: string) => ({ shadow: { type: "text", fields: { TEXT: v } } });
const RANDOM = (from: number, to: number) => ({
  shadow: { type: "math_number", fields: { NUM: from } },
  block: { type: "math_random_int", inputs: { FROM: N(from), TO: N(to) } },
});

const stack = (blocks: object[]) => ({ blocks: { languageVersion: 0, blocks: [{ x: 40, y: 40, ...chain([{ type: "kalam_start" }, ...blocks]) }] } });
const forever = (blocks: object[]) => ({ type: "kalam_forever", inputs: { DO: { block: chain(blocks) } } });
const repeat = (n: number, blocks: object[]) => ({ type: "controls_repeat_ext", inputs: { TIMES: N(n), DO: { block: chain(blocks) } } });

const backdrop = (b: string) => ({ type: "kalam_backdrop", fields: { B: b } });
const costume = (c: string) => ({ type: "kalam_costume", fields: { C: c } });
const say = (text: string, secs: number) => ({ type: "kalam_say_for", inputs: { T: T(text), S: N(secs) } });
const think = (text: string, secs: number) => ({ type: "kalam_think_for", inputs: { T: T(text), S: N(secs) } });
const move = (n: number) => ({ type: "kalam_forward", inputs: { N: N(n) } });
const turn = (dir: "left" | "right", n: number | object) => ({ type: "kalam_turn", fields: { DIR: dir }, inputs: { N: typeof n === "number" ? N(n) : n } });
const next = { type: "kalam_next_costume" };
const bounce = { type: "kalam_bounce" };
const wait = (s: number) => ({ type: "kalam_wait", inputs: { S: N(s) } });
const sound = (name: string) => ({ type: "kalam_play_sound", fields: { S: name } });
const startSound = (name: string) => ({ type: "kalam_start_sound", fields: { S: name } });
const goTo = (x: number, y: number) => ({ type: "kalam_goto", inputs: { X: N(x), Y: N(y) } });

export interface BlockProject {
  id: string;
  emoji: string;
  colour: string;
  workspace: object;
}

export const BLOCK_PROJECTS: BlockProject[] = [
  {
    id: "dance",
    emoji: "🕺",
    colour: "#9966FF",
    workspace: stack([
      backdrop("city"),
      costume("robo"),
      say("Let's have a dance party!", 2),
      repeat(12, [
        next,
        { type: "kalam_play_note", inputs: { N: RANDOM(60, 72), B: N(0.5) } },
        { type: "kalam_change_effect", fields: { E: "colour" }, inputs: { N: N(25) } },
      ]),
      { type: "kalam_clear_effects" },
      costume("robo-jump"),
      { type: "kalam_celebrate" },
      sound("win"),
      say("Thank you!", 2),
    ]),
  },
  {
    id: "rocket",
    emoji: "🚀",
    colour: "#3949AB",
    workspace: stack([
      backdrop("space"),
      costume("rocket"),
      goTo(-200, -200),
      { type: "kalam_point", fields: { H: "90" } },
      think("3... 2... 1...", 2),
      costume("rocket-fly"),
      startSound("laser"),
      { type: "kalam_glide", inputs: { S: N(2), X: N(0), Y: N(150) } },
      turn("right", 40),
      forever([move(10), bounce, next]),
    ]),
  },
  {
    id: "sea",
    emoji: "🐠",
    colour: "#0288D1",
    workspace: stack([
      backdrop("ocean"),
      costume("fish"),
      { type: "kalam_set_size", inputs: { N: N(120) } },
      say("Blub blub! Watch me swim.", 2),
      turn("right", 20),
      forever([move(6), bounce, next, wait(0.1)]),
    ]),
  },
  {
    id: "flower",
    emoji: "🌸",
    colour: "#0FBD8C",
    workspace: stack([
      backdrop("plain"),
      say("I'll draw a rainbow flower!", 2),
      { type: "kalam_pen_size", inputs: { N: N(4) } },
      { type: "kalam_pen", fields: { P: "pendown" } },
      repeat(12, [{ type: "kalam_rainbow" }, { type: "kalam_circle", inputs: { N: N(70) } }, turn("right", 30)]),
      { type: "kalam_pen", fields: { P: "penup" } },
      { type: "kalam_hide" },
      sound("magic"),
      { type: "kalam_celebrate" },
    ]),
  },
  {
    id: "dino",
    emoji: "🦖",
    colour: "#43A047",
    workspace: stack([
      backdrop("grass"),
      costume("dino"),
      goTo(-220, -150),
      say("Rawr! Off to explore!", 2),
      repeat(20, [move(20), next, wait(0.1)]),
      sound("boing"),
      { type: "kalam_change_size", inputs: { N: N(50) } },
      think("Where should I go next?", 2),
    ]),
  },
  {
    id: "butterfly",
    emoji: "🦋",
    colour: "#EC407A",
    workspace: stack([
      backdrop("sky"),
      costume("butterfly"),
      { type: "kalam_set_effect", fields: { E: "ghost" }, inputs: { N: N(100) } },
      repeat(20, [{ type: "kalam_change_effect", fields: { E: "ghost" }, inputs: { N: N(-5) } }, wait(0.05)]),
      say("Hello, flowers!", 2),
      forever([move(5), turn("right", RANDOM(-15, 15)), bounce, next]),
    ]),
  },
];
