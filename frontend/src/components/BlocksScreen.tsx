import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as Blockly from "blockly/core";
import "blockly/blocks";
import { pythonGenerator, Order } from "blockly/python";
import * as En from "blockly/msg/en";
import Header from "./Header";
import OutputPanel, { type RunStatus, type Segment } from "./OutputPanel";
import TurtleCanvas, { type TurtleCanvasHandle } from "./TurtleCanvas";
import ErrorCard from "./ErrorCard";
import { getRunner } from "../runners";
import { explainError, type Explanation } from "../explainer/explain";
import { getJSON, setJSON } from "../lib/storage";
import { saveWorkspace, workspaceKey } from "./EditorScreen";
import { navigate } from "../lib/router";
import { LangIcon } from "./Icon";
import { RTL_LANGUAGES } from "../i18n";
import { setupScratchLook, defineStartBlock, workspaceToPython, FLAG_SVG, type Family } from "../lib/blocklyScratch";
import Icon from "./Icon";
import { BACKDROPS, CHARACTER_SHAPES } from "../lib/characters";
import { SOUND_NAMES } from "../lib/stageSound";
import { BLOCK_PROJECTS, chain, N, T } from "../lib/blockProjects";

const KEY = "kalam:blocks";
const BLOCKLY_MSG: Record<string, () => Promise<{ [k: string]: unknown }>> = {
  te: () => import("blockly/msg/te"),
  hi: () => import("blockly/msg/hi"),
  ur: () => import("blockly/msg/ur"),
  kn: () => import("blockly/msg/kn"),
  ta: () => import("blockly/msg/ta"),
};

const COLOURS = ["red", "orange", "gold", "green", "skyblue", "blue", "purple", "pink", "black", "brown"];

const COSTUMES = CHARACTER_SHAPES as readonly string[];
const BACKDROP_NAMES = BACKDROPS as readonly string[];

type L = (k: string) => string;
const S = (name: string, check?: string) => ({ type: "input_value", name, ...(check ? { check } : {}) });

/**
 * Our own blocks for the stage character (Robo) and the pen, generating Python's
 * turtle commands plus a few Kalam extras (say, glide, costumes, backdrops).
 */
function blockJson(label: L) {
  const stmt = (type: string, message0: string, args0: object[], style: string) => ({
    type,
    message0,
    args0,
    previousStatement: null,
    nextStatement: null,
    style,
    inputsInline: true,
  });
  const drop = (name: string, opts: [string, string][]) => ({ type: "field_dropdown", name, options: opts });
  return [
    // Motion
    stmt("kalam_forward", `${label("forward")} %1`, [S("N", "Number")], "motion_blocks"),
    stmt("kalam_turn", `${label("turn")} %1 %2 °`, [drop("DIR", [[label("left"), "left"], [label("right"), "right"]]), S("N", "Number")], "motion_blocks"),
    stmt("kalam_goto", label("goTo"), [S("X", "Number"), S("Y", "Number")], "motion_blocks"),
    stmt("kalam_glide", label("glide"), [S("S", "Number"), S("X", "Number"), S("Y", "Number")], "motion_blocks"),
    stmt(
      "kalam_point",
      label("point"),
      [drop("H", [[label("dirRight"), "0"], [label("dirUp"), "90"], [label("dirLeft"), "180"], [label("dirDown"), "270"]])],
      "motion_blocks",
    ),
    stmt("kalam_change_xy", label("changeBy"), [drop("AXIS", [["x", "x"], ["y", "y"]]), S("N", "Number")], "motion_blocks"),
    stmt("kalam_bounce", label("bounce"), [], "motion_blocks"),
    stmt("kalam_random_pos", label("randomPos"), [], "motion_blocks"),
    stmt("kalam_circle", `${label("circle")} %1`, [S("N", "Number")], "motion_blocks"),
    {
      type: "kalam_position",
      message0: "%1",
      args0: [drop("P", [[label("xPos"), "xcor"], [label("yPos"), "ycor"], [label("direction"), "heading"]])],
      output: "Number",
      style: "motion_blocks",
    },
    // Looks
    stmt("kalam_say_for", label("sayFor"), [S("T"), S("S", "Number")], "text_blocks"),
    stmt("kalam_say", label("say"), [S("T")], "text_blocks"),
    stmt("kalam_think_for", label("thinkFor"), [S("T"), S("S", "Number")], "text_blocks"),
    stmt("kalam_think", label("think"), [S("T")], "text_blocks"),
    stmt("kalam_costume", label("costume"), [drop("C", COSTUMES.map((c) => [label(`costumes.${c}`), c] as [string, string]))], "text_blocks"),
    stmt("kalam_next_costume", label("nextCostume"), [], "text_blocks"),
    stmt("kalam_change_size", label("changeSize"), [S("N", "Number")], "text_blocks"),
    stmt("kalam_set_size", label("setSize"), [S("N", "Number")], "text_blocks"),
    stmt("kalam_show", label("show"), [], "text_blocks"),
    stmt("kalam_hide", label("hide"), [], "text_blocks"),
    stmt("kalam_set_effect", label("setEffect"), [drop("E", [[label("fxColour"), "colour"], [label("fxGhost"), "ghost"]]), S("N", "Number")], "text_blocks"),
    stmt("kalam_change_effect", label("changeEffect"), [drop("E", [[label("fxColour"), "colour"], [label("fxGhost"), "ghost"]]), S("N", "Number")], "text_blocks"),
    stmt("kalam_clear_effects", label("clearEffects"), [], "text_blocks"),
    stmt("kalam_celebrate", label("celebrate"), [], "text_blocks"),
    // Sound
    stmt("kalam_play_sound", label("playSound"), [drop("S", SOUND_NAMES.map((n) => [label(`sounds.${n}`), n] as [string, string]))], "sound_blocks"),
    stmt("kalam_start_sound", label("startSound"), [drop("S", SOUND_NAMES.map((n) => [label(`sounds.${n}`), n] as [string, string]))], "sound_blocks"),
    stmt("kalam_play_note", label("playNote"), [S("N", "Number"), S("B", "Number")], "sound_blocks"),
    stmt("kalam_backdrop", label("backdrop"), [drop("B", BACKDROP_NAMES.map((b) => [label(`backdrops.${b}`), b] as [string, string]))], "text_blocks"),
    // Control
    stmt("kalam_wait", label("wait"), [S("S", "Number")], "control_blocks"),
    {
      type: "kalam_forever",
      message0: `${label("forever")} %1 %2`,
      args0: [{ type: "input_dummy" }, { type: "input_statement", name: "DO" }],
      previousStatement: null,
      style: "control_blocks",
    },
    // Pen
    stmt("kalam_pen", `${label("pen")} %1`, [drop("P", [[label("penDown"), "pendown"], [label("penUp"), "penup"]])], "pen_blocks"),
    stmt("kalam_colour", `${label("colour")} %1`, [drop("C", COLOURS.map((c) => [c, c] as [string, string]))], "pen_blocks"),
    stmt("kalam_pen_size", label("penSize"), [S("N", "Number")], "pen_blocks"),
    stmt("kalam_rainbow", label("rainbow"), [], "pen_blocks"),
    stmt("kalam_stamp", label("stamp"), [], "pen_blocks"),
    stmt("kalam_erase", label("eraseAll"), [], "pen_blocks"),
  ];
}

let defined = false;
function defineTurtleBlocks(label: L) {
  const json = blockJson(label);
  // Labels change with the UI language: re-define each time.
  for (const b of json) delete (Blockly.Blocks as Record<string, unknown>)[b.type];
  Blockly.common.defineBlocksWithJsonArray(json);
  if (defined) return;
  defined = true;
  pythonGenerator.INDENT = "    "; // same 4 spaces as the Python editor
  type G = typeof pythonGenerator;
  const defs = (gen: G) => (gen as unknown as { definitions_: Record<string, string> }).definitions_;
  const useTime = (gen: G) => (defs(gen)["import_time"] = "import time");
  const useRobo = (gen: G) => {
    defs(gen)["import_turtle"] = "import turtle";
    defs(gen)["robo"] = 't = turtle.Turtle(shape="robo")';
  };
  const v = (block: Blockly.Block, gen: G, name: string, dflt = "0") => gen.valueToCode(block, name, Order.NONE) || dflt;
  const f = pythonGenerator.forBlock;
  const robo = (make: (b: Blockly.Block, g: G) => string) => (block: Blockly.Block, gen: unknown) => {
    useRobo(gen as G);
    return make(block, gen as G) + "\n";
  };
  f["kalam_forward"] = robo((b, g) => `t.forward(${v(b, g, "N")})`);
  f["kalam_turn"] = robo((b, g) => `t.${b.getFieldValue("DIR")}(${v(b, g, "N")})`);
  f["kalam_goto"] = robo((b, g) => `t.goto(${v(b, g, "X")}, ${v(b, g, "Y")})`);
  f["kalam_glide"] = robo((b, g) => `t.glide(${v(b, g, "S", "1")}, ${v(b, g, "X")}, ${v(b, g, "Y")})`);
  f["kalam_point"] = robo((b) => `t.setheading(${b.getFieldValue("H")})`);
  f["kalam_change_xy"] = robo((b, g) => {
    const a = b.getFieldValue("AXIS");
    return `t.set${a}(t.${a}cor() + ${v(b, g, "N")})`;
  });
  f["kalam_bounce"] = robo(() => "t.bounce()");
  f["kalam_random_pos"] = robo(() => "t.random_position()");
  f["kalam_set_effect"] = robo((b, g) => `t.set_effect(${JSON.stringify(b.getFieldValue("E"))}, ${v(b, g, "N")})`);
  f["kalam_change_effect"] = robo((b, g) => `t.change_effect(${JSON.stringify(b.getFieldValue("E"))}, ${v(b, g, "N")})`);
  f["kalam_clear_effects"] = robo(() => "t.clear_effects()");
  f["kalam_celebrate"] = robo(() => "turtle.celebrate()");
  f["kalam_play_sound"] = robo((b) => `t.play_sound(${JSON.stringify(b.getFieldValue("S"))})`);
  f["kalam_start_sound"] = robo((b) => `t.start_sound(${JSON.stringify(b.getFieldValue("S"))})`);
  f["kalam_play_note"] = robo((b, g) => `t.play_note(${v(b, g, "N", "60")}, ${v(b, g, "B", "0.5")})`);
  f["kalam_rainbow"] = robo(() => "t.rainbow()");
  f["kalam_circle"] = robo((b, g) => `t.circle(${v(b, g, "N")})`);
  f["kalam_position"] = (block, gen) => {
    useRobo(gen as G);
    return [`t.${block.getFieldValue("P")}()`, Order.FUNCTION_CALL];
  };
  f["kalam_say_for"] = robo((b, g) => `t.say(${v(b, g, "T", "''")}, ${v(b, g, "S", "2")})`);
  f["kalam_say"] = robo((b, g) => `t.say(${v(b, g, "T", "''")})`);
  f["kalam_think_for"] = robo((b, g) => `t.think(${v(b, g, "T", "''")}, ${v(b, g, "S", "2")})`);
  f["kalam_think"] = robo((b, g) => `t.think(${v(b, g, "T", "''")})`);
  f["kalam_costume"] = robo((b) => `t.shape(${JSON.stringify(b.getFieldValue("C"))})`);
  f["kalam_next_costume"] = robo(() => "t.next_costume()");
  f["kalam_change_size"] = robo((b, g) => `t.change_size(${v(b, g, "N")})`);
  f["kalam_set_size"] = robo((b, g) => `t.set_size(${v(b, g, "N", "100")})`);
  f["kalam_show"] = robo(() => "t.showturtle()");
  f["kalam_hide"] = robo(() => "t.hideturtle()");
  f["kalam_backdrop"] = robo((b) => `turtle.backdrop(${JSON.stringify(b.getFieldValue("B"))})`);
  f["kalam_wait"] = (block, gen) => {
    useTime(gen as G);
    return `time.sleep(${v(block, gen as G, "S", "1")})\n`;
  };
  f["kalam_forever"] = (block, gen) => {
    useTime(gen as G);
    const body = gen.statementToCode(block, "DO");
    // Like Scratch, a forever loop pauses for one screen frame each time round.
    return `while True:\n${body}${gen.INDENT}time.sleep(1 / 30)\n`;
  };
  f["kalam_pen"] = robo((b) => `t.${b.getFieldValue("P")}()`);
  f["kalam_colour"] = robo((b) => `t.color(${JSON.stringify(b.getFieldValue("C"))})`);
  f["kalam_pen_size"] = robo((b, g) => `t.pensize(${v(b, g, "N", "3")})`);
  f["kalam_stamp"] = robo(() => "t.stamp()");
  f["kalam_erase"] = robo(() => "t.clear()");
}

const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
const text = (v: string) => ({ shadow: { type: "text", fields: { TEXT: v } } });

const cat = (name: string, family: Family, contents: object[]) => ({ kind: "category", name, categorystyle: `${family}_category`, contents });

/** Scratch's order: Events, Motion, Looks, Pen, Control, Operators, Variables, Lists, My Blocks. */
function toolbox(t: (k: string) => string) {
  return {
    kind: "categoryToolbox",
    contents: [
      cat(t("blocks.cat.events"), "events", [{ kind: "block", type: "kalam_start" }]),
      cat(t("blocks.cat.motion"), "motion", [
        { kind: "block", type: "kalam_forward", inputs: { N: num(10) } },
        { kind: "block", type: "kalam_turn", inputs: { N: num(15) } },
        { kind: "block", type: "kalam_goto", inputs: { X: num(0), Y: num(0) } },
        { kind: "block", type: "kalam_glide", inputs: { S: num(1), X: num(100), Y: num(100) } },
        { kind: "block", type: "kalam_point" },
        { kind: "block", type: "kalam_change_xy", inputs: { N: num(10) } },
        { kind: "block", type: "kalam_bounce" },
        { kind: "block", type: "kalam_random_pos" },
        { kind: "block", type: "kalam_circle", inputs: { N: num(50) } },
        { kind: "block", type: "kalam_position" },
      ]),
      cat(t("blocks.cat.looks"), "looks", [
        { kind: "block", type: "kalam_say_for", inputs: { T: text(t("blocks.turtle.hello")), S: num(2) } },
        { kind: "block", type: "kalam_say", inputs: { T: text(t("blocks.turtle.hello")) } },
        { kind: "block", type: "kalam_think_for", inputs: { T: text(t("blocks.turtle.hmm")), S: num(2) } },
        { kind: "block", type: "kalam_think", inputs: { T: text(t("blocks.turtle.hmm")) } },
        { kind: "block", type: "kalam_costume" },
        { kind: "block", type: "kalam_next_costume" },
        { kind: "block", type: "kalam_change_size", inputs: { N: num(10) } },
        { kind: "block", type: "kalam_set_size", inputs: { N: num(100) } },
        { kind: "block", type: "kalam_show" },
        { kind: "block", type: "kalam_hide" },
        { kind: "block", type: "kalam_backdrop" },
        { kind: "block", type: "kalam_set_effect", inputs: { N: num(50) } },
        { kind: "block", type: "kalam_change_effect", inputs: { N: num(25) } },
        { kind: "block", type: "kalam_clear_effects" },
        { kind: "block", type: "kalam_celebrate" },
        { kind: "block", type: "text_print", inputs: { TEXT: text("Hello!") } },
        { kind: "block", type: "text_prompt_ext", inputs: { TEXT: text("?") } },
        { kind: "block", type: "text" },
        { kind: "block", type: "text_join" },
        { kind: "block", type: "text_length" },
      ]),
      cat(t("blocks.cat.sound"), "sound", [
        { kind: "block", type: "kalam_play_sound" },
        { kind: "block", type: "kalam_start_sound" },
        { kind: "block", type: "kalam_play_note", inputs: { N: num(60), B: num(0.5) } },
      ]),
      cat(t("blocks.cat.pen"), "pen", [
        { kind: "block", type: "kalam_erase" },
        { kind: "block", type: "kalam_stamp" },
        { kind: "block", type: "kalam_pen" },
        { kind: "block", type: "kalam_colour" },
        { kind: "block", type: "kalam_rainbow" },
        { kind: "block", type: "kalam_pen_size", inputs: { N: num(3) } },
      ]),
      cat(t("blocks.cat.control"), "control", [
        { kind: "block", type: "kalam_wait", inputs: { S: num(1) } },
        { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: num(10) } },
        { kind: "block", type: "kalam_forever" },
        { kind: "block", type: "controls_if" },
        { kind: "block", type: "controls_if", extraState: { hasElse: true } },
        { kind: "block", type: "controls_whileUntil" },
        { kind: "block", type: "controls_for", inputs: { FROM: num(1), TO: num(10), BY: num(1) } },
        { kind: "block", type: "controls_forEach" },
        { kind: "block", type: "controls_flow_statements" },
      ]),
      cat(t("blocks.cat.operators"), "operators", [
        { kind: "block", type: "math_arithmetic", inputs: { A: num(1), B: num(1) } },
        { kind: "block", type: "math_random_int", inputs: { FROM: num(1), TO: num(10) } },
        { kind: "block", type: "logic_compare" },
        { kind: "block", type: "logic_operation" },
        { kind: "block", type: "logic_negate" },
        { kind: "block", type: "logic_boolean" },
        { kind: "block", type: "math_modulo", inputs: { DIVIDEND: num(10), DIVISOR: num(3) } },
        { kind: "block", type: "math_number_property", inputs: { NUMBER_TO_CHECK: num(4) } },
        { kind: "block", type: "math_number" },
      ]),
      { kind: "category", name: t("blocks.cat.variables"), categorystyle: "variables_category", custom: "VARIABLE" },
      cat(t("blocks.cat.lists"), "lists", [
        { kind: "block", type: "lists_create_with" },
        { kind: "block", type: "lists_length" },
        { kind: "block", type: "lists_getIndex" },
      ]),
      { kind: "category", name: t("blocks.cat.functions"), categorystyle: "myblocks_category", custom: "PROCEDURE" },
    ],
  };
}

/** A first program: Robo says hello, draws a square and waves. */
const STARTER = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        x: 40,
        y: 40,
        ...chain([
          { type: "kalam_start" },
          { type: "kalam_backdrop", fields: { B: "grid" } },
          { type: "kalam_say_for", inputs: { T: T("Hi! I'm Robo. Let's draw a square!"), S: N(2) } },
          { type: "text_print", inputs: { TEXT: T("Hello from blocks!") } },
          { type: "kalam_colour", fields: { C: "skyblue" } },
          { type: "kalam_pen", fields: { P: "pendown" } },
          {
            type: "controls_repeat_ext",
            inputs: {
              TIMES: N(4),
              DO: { block: chain([{ type: "kalam_forward", inputs: { N: N(100) } }, { type: "kalam_turn", fields: { DIR: "right" }, inputs: { N: N(90) } }]) },
            },
          },
          { type: "kalam_costume", fields: { C: "robo-wave" } },
          { type: "kalam_say_for", inputs: { T: T("Ta-da!"), S: N(2) } },
        ]),
      },
    ],
  },
};

export default function BlocksScreen() {
  const { t, i18n } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const ws = useRef<Blockly.WorkspaceSvg | null>(null);
  const turtleRef = useRef<TurtleCanvasHandle>(null);
  const [code, setCode] = useState("");
  const [segments, setSegments] = useState<Segment[]>([]);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState<{ exp: Explanation; raw: string } | null>(null);
  const [tab, setTab] = useState<"blocks" | "run">("blocks");
  const [ideasOpen, setIdeasOpen] = useState(false);
  const runner = getRunner("python");

  // (Re)build the workspace when the UI language changes, keeping the blocks.
  useEffect(() => {
    let disposed = false;
    const lang = i18n.language;
    void (async () => {
      const msg = BLOCKLY_MSG[lang] ? await BLOCKLY_MSG[lang]().catch(() => En) : En;
      if (disposed || !host.current) return;
      Blockly.setLocale({ ...(En as unknown as Record<string, string>), ...(msg as unknown as Record<string, string>) });
      const theme = setupScratchLook();
      defineTurtleBlocks((k) => t(`blocks.turtle.${k}`));
      defineStartBlock(t("blocks.whenFlag"));
      const saved = ws.current ? Blockly.serialization.workspaces.save(ws.current) : getJSON<object | null>(KEY, null);
      ws.current?.dispose();
      const w = Blockly.inject(host.current, {
        toolbox: toolbox(t),
        media: `${import.meta.env.BASE_URL}blockly-media/`,
        sounds: false,
        rtl: RTL_LANGUAGES.has(lang),
        trashcan: true,
        theme,
        zoom: { controls: true, wheel: false, startScale: 0.9 },
        renderer: "zelos",
        move: { scrollbars: true, drag: true, wheel: true },
      });
      ws.current = w;
      try {
        Blockly.serialization.workspaces.load((saved as object) ?? STARTER, w);
      } catch {
        Blockly.serialization.workspaces.load(STARTER, w);
      }
      const update = () => {
        const py = workspaceToPython(w);
        setCode(py);
        setJSON(KEY, Blockly.serialization.workspaces.save(w));
      };
      w.addChangeListener((e) => {
        if (!e.isUiEvent) update();
      });
      update();
    })();
    return () => {
      disposed = true;
    };
  }, [i18n.language, t]);

  useEffect(
    () => () => {
      ws.current?.dispose();
      ws.current = null;
      runner.stop();
    },
    [runner],
  );

  // Blockly needs to know when its box changes size (e.g. switching tabs on phones).
  useEffect(() => {
    if (tab === "blocks" && ws.current) requestAnimationFrame(() => ws.current && Blockly.svgResize(ws.current));
  }, [tab]);

  const append = useCallback((k: Segment["k"], text: string) => {
    setSegments((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.k === k) return [...prev.slice(0, -1), { k, t: last.t + text }];
      return [...prev, { k, t: text }];
    });
  }, []);

  const run = async () => {
    if (status === "running" || status === "waiting" || status === "loading") return;
    setTab("run");
    setSegments([]);
    setError(null);
    turtleRef.current?.reset();
    const result = await runner.run(code, (e) => {
      if (e.type === "status") setStatus(e.status === "compiling" ? "running" : e.status);
      else if (e.type === "stdout" || e.type === "stderr") {
        append(e.type === "stdout" ? "out" : "err", e.text);
        setWaiting(false);
      } else if (e.type === "input-request") {
        setWaiting(true);
        setStatus("waiting");
      } else if (e.type === "turtle") {
        turtleRef.current?.push(e.ops);
      }
    });
    setWaiting(false);
    if (result.ok) setStatus("done");
    else if (result.stopped) setStatus("stopped");
    else if (result.error) {
      setStatus("error");
      setError({ exp: explainError("python", result.error, code), raw: result.error.raw || result.error.message });
    }
  };

  const running = status === "running" || status === "waiting" || status === "loading";

  const flagButtons = (
    <div className="flex items-center gap-2">
      <button
        className={`scratch-go ${running ? "is-on" : ""}`}
        onClick={() => void run()}
        title={t("toolbar.run")}
        aria-label={t("toolbar.run")}
        data-testid="blocks-run"
      >
        <img src={FLAG_SVG} alt="" width={30} height={30} />
      </button>
      <button className="scratch-stop" onClick={() => runner.stop()} disabled={!running} title={t("toolbar.stop")} aria-label={t("toolbar.stop")} data-testid="blocks-stop">
        <span aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="kalam-blocks flex h-full min-h-0 flex-col">
      <Header>
        <span className="flex items-center gap-2 rounded-xl px-3 py-1 text-lg font-bold" style={{ background: "var(--surface-2)" }}>
          <LangIcon id="blocks" size={28} /> {t("blocks.title")}
        </span>
      </Header>
      <div className="scratch-menubar flex flex-wrap items-center gap-2 px-3 py-2 sm:px-4">
        <button className="scratch-menu-btn scratch-ideas-btn" data-testid="blocks-ideas" onClick={() => setIdeasOpen(true)}>
          <Icon name="rocket" size={22} /> {t("blocks.ideas.button")}
        </button>
        <button
          className="scratch-menu-btn"
          data-testid="blocks-to-python"
          onClick={() => {
            saveWorkspace(workspaceKey("python"), { code, exampleId: null });
            navigate("/code/python");
          }}
        >
          <LangIcon id="python" size={22} /> {t("blocks.openAsPython")}
        </button>
        <button
          className="scratch-menu-btn"
          onClick={() => {
            if (!ws.current || !confirm(t("blocks.clearConfirm"))) return;
            ws.current.clear();
          }}
        >
          <Icon name="sparkle" size={22} /> {t("blocks.clear")}
        </button>
        <span className="flex-1" />
        {flagButtons}
      </div>
      <div className="flex gap-2 px-3 pt-2 lg:hidden" role="tablist">
        <button role="tab" aria-selected={tab === "blocks"} className={`btn flex-1 ${tab === "blocks" ? "btn-primary" : ""}`} onClick={() => setTab("blocks")}>
          <LangIcon id="blocks" size={22} /> {t("blocks.blocksTab")}
        </button>
        <button role="tab" aria-selected={tab === "run"} className={`btn flex-1 ${tab === "run" ? "btn-primary" : ""}`} onClick={() => setTab("run")}>
          <Icon name="play" size={22} /> {t("blocks.stage")}
        </button>
      </div>
      <main className="grid min-h-0 flex-1 gap-3 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)]">
        <div className={`${tab === "blocks" ? "block" : "hidden"} scratch-workspace min-h-[60vh] overflow-hidden lg:block lg:min-h-0`}>
          <div ref={host} className="h-full min-h-[60vh] w-full lg:min-h-0" data-testid="blockly" />
        </div>
        <div className={`${tab === "run" ? "flex" : "hidden"} min-h-[45vh] flex-col gap-3 overflow-auto lg:flex lg:min-h-0`}>
          <div className="hidden items-center justify-end lg:flex">
            <span className="text-sm font-bold" style={{ color: "#575E75" }}>
              {t("blocks.stage")}
            </span>
          </div>
          <div className="scratch-stage shrink-0" data-testid="blocks-stage">
            <TurtleCanvas ref={turtleRef} label={t("output.turtleCanvas")} character="robo" />
          </div>
          <div className="min-h-[180px] flex-1">
            <OutputPanel
              segments={segments}
              status={status}
              waitingForInput={waiting}
              inputAlwaysOpen={false}
              onSubmitInput={(line) => {
                append("in", line + "\n");
                setWaiting(false);
                setStatus("running");
                runner.sendInput(line);
              }}
              longRunning={false}
              onStop={() => runner.stop()}
              simple
            >
              {error && <ErrorCard exp={error.exp} raw={error.raw} />}
            </OutputPanel>
          </div>
          <details className="card shrink-0 p-3">
            <summary className="flex cursor-pointer items-center gap-2 font-bold">
              <LangIcon id="python" size={22} /> {t("blocks.pythonCode")}
            </summary>
            <pre dir="ltr" className="mt-2 max-h-48 overflow-auto whitespace-pre rounded-xl p-2 text-[15px]" style={{ background: "var(--editor-bg)", color: "var(--editor-fg)", fontFamily: "var(--code-font)" }} data-testid="blocks-code">
              {code || " "}
            </pre>
          </details>
        </div>
      </main>
      {ideasOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" role="dialog" aria-modal="true" aria-labelledby="ideas-title" onClick={() => setIdeasOpen(false)}>
          <div className="card max-h-[90vh] w-full max-w-3xl overflow-auto p-5" onClick={(e) => e.stopPropagation()} data-testid="ideas-dialog">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 id="ideas-title" className="text-2xl font-bold">
                {t("blocks.ideas.title")}
              </h2>
              <button className="btn" onClick={() => setIdeasOpen(false)} aria-label={t("blocks.ideas.close")}>
                ✕
              </button>
            </div>
            <p className="mb-4 text-[var(--muted)]">{t("blocks.ideas.subtitle")}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {BLOCK_PROJECTS.map((p) => (
                <button
                  key={p.id}
                  className="idea-card"
                  style={{ "--idea": p.colour } as React.CSSProperties}
                  data-testid={`idea-${p.id}`}
                  onClick={() => {
                    const w = ws.current;
                    if (!w) return;
                    if (w.getAllBlocks(false).length > 1 && !confirm(t("blocks.ideas.replace"))) return;
                    w.clear();
                    Blockly.serialization.workspaces.load(p.workspace, w);
                    setIdeasOpen(false);
                    setTab("blocks");
                  }}
                >
                  <span className="idea-emoji" aria-hidden="true">
                    {p.emoji}
                  </span>
                  <span className="idea-name">{t(`blocks.ideas.${p.id}.name`)}</span>
                  <span className="idea-text">{t(`blocks.ideas.${p.id}.text`)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
