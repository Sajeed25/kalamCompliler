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

const KEY = "kalam:blocks";
const BLOCKLY_MSG: Record<string, () => Promise<{ [k: string]: unknown }>> = {
  te: () => import("blockly/msg/te"),
  hi: () => import("blockly/msg/hi"),
  ur: () => import("blockly/msg/ur"),
  kn: () => import("blockly/msg/kn"),
  ta: () => import("blockly/msg/ta"),
};

const COLOURS = ["red", "orange", "gold", "green", "skyblue", "blue", "purple", "pink", "black", "brown"];

let defined = false;
/** Turtle drawing blocks (our own), generating Python's turtle commands. */
function defineTurtleBlocks(label: (k: string) => string) {
  const json = [
    { type: "kalam_forward", message0: `${label("forward")} %1`, args0: [{ type: "input_value", name: "N", check: "Number" }] },
    {
      type: "kalam_turn",
      message0: `${label("turn")} %1 %2 °`,
      args0: [
        { type: "field_dropdown", name: "DIR", options: [[label("left"), "left"], [label("right"), "right"]] },
        { type: "input_value", name: "N", check: "Number" },
      ],
    },
    { type: "kalam_colour", message0: `${label("colour")} %1`, args0: [{ type: "field_dropdown", name: "C", options: COLOURS.map((c) => [c, c]) }] },
    { type: "kalam_circle", message0: `${label("circle")} %1`, args0: [{ type: "input_value", name: "N", check: "Number" }] },
    { type: "kalam_pen", message0: `${label("pen")} %1`, args0: [{ type: "field_dropdown", name: "P", options: [[label("penUp"), "penup"], [label("penDown"), "pendown"]] }] },
  ].map((b) => ({ ...b, previousStatement: null, nextStatement: null, style: b.type === "kalam_colour" || b.type === "kalam_pen" ? "pen_blocks" : "motion_blocks", inputsInline: true }));
  // Labels change with the UI language: re-define each time.
  for (const b of json) delete (Blockly.Blocks as Record<string, unknown>)[b.type];
  Blockly.common.defineBlocksWithJsonArray(json);
  if (defined) return;
  defined = true;
  pythonGenerator.INDENT = "    "; // same 4 spaces as the Python editor
  const setup = (gen: typeof pythonGenerator) => {
    (gen as unknown as { definitions_: Record<string, string> }).definitions_["import_turtle"] = "import turtle\nt = turtle.Turtle()";
  };
  pythonGenerator.forBlock["kalam_forward"] = (block, gen) => {
    setup(gen as typeof pythonGenerator);
    return `t.forward(${gen.valueToCode(block, "N", Order.NONE) || "0"})\n`;
  };
  pythonGenerator.forBlock["kalam_turn"] = (block, gen) => {
    setup(gen as typeof pythonGenerator);
    return `t.${block.getFieldValue("DIR")}(${gen.valueToCode(block, "N", Order.NONE) || "0"})\n`;
  };
  pythonGenerator.forBlock["kalam_colour"] = (block, gen) => {
    setup(gen as typeof pythonGenerator);
    return `t.color(${JSON.stringify(block.getFieldValue("C"))})\n`;
  };
  pythonGenerator.forBlock["kalam_circle"] = (block, gen) => {
    setup(gen as typeof pythonGenerator);
    return `t.circle(${gen.valueToCode(block, "N", Order.NONE) || "0"})\n`;
  };
  pythonGenerator.forBlock["kalam_pen"] = (block, gen) => {
    setup(gen as typeof pythonGenerator);
    return `t.${block.getFieldValue("P")}()\n`;
  };
}

const num = (n: number) => ({ shadow: { type: "math_number", fields: { NUM: n } } });

const cat = (name: string, family: Family, contents: object[]) => ({ kind: "category", name, categorystyle: `${family}_category`, contents });

/** Scratch's order: Events, Motion, Pen, Looks, Control, Operators, Variables, Lists, My Blocks. */
function toolbox(t: (k: string) => string) {
  return {
    kind: "categoryToolbox",
    contents: [
      cat(t("blocks.cat.events"), "events", [{ kind: "block", type: "kalam_start" }]),
      cat(t("blocks.cat.motion"), "motion", [
        { kind: "block", type: "kalam_forward", inputs: { N: num(100) } },
        { kind: "block", type: "kalam_turn", inputs: { N: num(90) } },
        { kind: "block", type: "kalam_circle", inputs: { N: num(50) } },
      ]),
      cat(t("blocks.cat.pen"), "pen", [
        { kind: "block", type: "kalam_colour" },
        { kind: "block", type: "kalam_pen" },
      ]),
      cat(t("blocks.cat.looks"), "looks", [
        { kind: "block", type: "text_print", inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "Hello!" } } } } },
        { kind: "block", type: "text_prompt_ext", inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "?" } } } } },
        { kind: "block", type: "text" },
        { kind: "block", type: "text_join" },
        { kind: "block", type: "text_length" },
      ]),
      cat(t("blocks.cat.control"), "control", [
        { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: num(10) } },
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

/** A first program: say hello, then draw a coloured square. */
const STARTER = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: "kalam_start",
        x: 40,
        y: 40,
        next: {
          block: {
        type: "text_print",
        inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "Hello from blocks!" } } } },
        next: {
          block: {
            type: "kalam_colour",
            fields: { C: "skyblue" },
            next: {
              block: {
                type: "controls_repeat_ext",
                inputs: {
                  TIMES: { shadow: { type: "math_number", fields: { NUM: 4 } } },
                  DO: {
                    block: {
                      type: "kalam_forward",
                      inputs: { N: { shadow: { type: "math_number", fields: { NUM: 100 } } } },
                      next: { block: { type: "kalam_turn", fields: { DIR: "right" }, inputs: { N: { shadow: { type: "math_number", fields: { NUM: 90 } } } } } },
                    },
                  },
                },
              },
            },
          },
        },
          },
        },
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
          <div className="scratch-stage" data-testid="blocks-stage">
            <TurtleCanvas ref={turtleRef} label={t("output.turtleCanvas")} />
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
    </div>
  );
}
