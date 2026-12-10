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
    { type: "kalam_forward", message0: `🐢 ${label("forward")} %1`, args0: [{ type: "input_value", name: "N", check: "Number" }] },
    {
      type: "kalam_turn",
      message0: `🐢 ${label("turn")} %1 %2 °`,
      args0: [
        { type: "field_dropdown", name: "DIR", options: [[label("left"), "left"], [label("right"), "right"]] },
        { type: "input_value", name: "N", check: "Number" },
      ],
    },
    { type: "kalam_colour", message0: `🐢 ${label("colour")} %1`, args0: [{ type: "field_dropdown", name: "C", options: COLOURS.map((c) => [c, c]) }] },
    { type: "kalam_circle", message0: `🐢 ${label("circle")} %1`, args0: [{ type: "input_value", name: "N", check: "Number" }] },
    { type: "kalam_pen", message0: `🐢 ${label("pen")} %1`, args0: [{ type: "field_dropdown", name: "P", options: [[label("penUp"), "penup"], [label("penDown"), "pendown"]] }] },
  ].map((b) => ({ ...b, previousStatement: null, nextStatement: null, colour: 160, inputsInline: true }));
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

function toolbox(t: (k: string) => string) {
  return {
    kind: "categoryToolbox",
    contents: [
      {
        kind: "category",
        name: t("blocks.cat.text"),
        colour: "160",
        contents: [
          { kind: "block", type: "text_print", inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "Hello!" } } } } },
          { kind: "block", type: "text" },
          { kind: "block", type: "text_join" },
          { kind: "block", type: "text_length" },
          { kind: "block", type: "text_prompt_ext", inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "?" } } } } },
        ],
      },
      {
        kind: "category",
        name: t("blocks.cat.math"),
        colour: "230",
        contents: [
          { kind: "block", type: "math_number" },
          { kind: "block", type: "math_arithmetic", inputs: { A: num(1), B: num(1) } },
          { kind: "block", type: "math_random_int", inputs: { FROM: num(1), TO: num(10) } },
          { kind: "block", type: "math_modulo", inputs: { DIVIDEND: num(10), DIVISOR: num(3) } },
          { kind: "block", type: "math_number_property", inputs: { NUMBER_TO_CHECK: num(4) } },
        ],
      },
      {
        kind: "category",
        name: t("blocks.cat.logic"),
        colour: "210",
        contents: [
          { kind: "block", type: "controls_if" },
          { kind: "block", type: "logic_compare" },
          { kind: "block", type: "logic_operation" },
          { kind: "block", type: "logic_negate" },
          { kind: "block", type: "logic_boolean" },
        ],
      },
      {
        kind: "category",
        name: t("blocks.cat.loops"),
        colour: "120",
        contents: [
          { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: num(4) } },
          { kind: "block", type: "controls_for", inputs: { FROM: num(1), TO: num(10), BY: num(1) } },
          { kind: "block", type: "controls_whileUntil" },
          { kind: "block", type: "controls_flow_statements" },
        ],
      },
      {
        kind: "category",
        name: t("blocks.cat.turtle"),
        colour: "160",
        contents: [
          { kind: "block", type: "kalam_forward", inputs: { N: num(100) } },
          { kind: "block", type: "kalam_turn", inputs: { N: num(90) } },
          { kind: "block", type: "kalam_colour" },
          { kind: "block", type: "kalam_circle", inputs: { N: num(50) } },
          { kind: "block", type: "kalam_pen" },
        ],
      },
      {
        kind: "category",
        name: t("blocks.cat.lists"),
        colour: "260",
        contents: [
          { kind: "block", type: "lists_create_with" },
          { kind: "block", type: "lists_length" },
          { kind: "block", type: "lists_getIndex" },
          { kind: "block", type: "controls_forEach" },
        ],
      },
      { kind: "sep" },
      { kind: "category", name: t("blocks.cat.variables"), colour: "330", custom: "VARIABLE" },
      { kind: "category", name: t("blocks.cat.functions"), colour: "290", custom: "PROCEDURE" },
    ],
  };
}

/** A first program: say hello, then draw a coloured square. */
const STARTER = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: "text_print",
        x: 30,
        y: 30,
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
  const [showTurtle, setShowTurtle] = useState(false);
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
      defineTurtleBlocks((k) => t(`blocks.turtle.${k}`));
      const saved = ws.current ? Blockly.serialization.workspaces.save(ws.current) : getJSON<object | null>(KEY, null);
      ws.current?.dispose();
      const w = Blockly.inject(host.current, {
        toolbox: toolbox(t),
        media: `${import.meta.env.BASE_URL}blockly-media/`,
        sounds: false,
        rtl: RTL_LANGUAGES.has(lang),
        trashcan: true,
        zoom: { controls: true, wheel: false, startScale: 1.1 },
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
        const py = pythonGenerator.workspaceToCode(w);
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
    setShowTurtle(/\bturtle\b/.test(code));
    const result = await runner.run(code, (e) => {
      if (e.type === "status") setStatus(e.status === "compiling" ? "running" : e.status);
      else if (e.type === "stdout" || e.type === "stderr") {
        append(e.type === "stdout" ? "out" : "err", e.text);
        setWaiting(false);
      } else if (e.type === "input-request") {
        setWaiting(true);
        setStatus("waiting");
      } else if (e.type === "turtle") {
        setShowTurtle(true);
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

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Header>
        <span className="flex items-center gap-2 rounded-xl px-3 py-1 text-lg font-bold" style={{ background: "var(--surface-2)" }}>
          <LangIcon id="blocks" size={28} /> {t("blocks.title")}
        </span>
      </Header>
      <div className="flex flex-wrap gap-2 px-3 pt-3 sm:px-4">
        {running ? (
          <button className="btn btn-stop text-lg" onClick={() => runner.stop()}>
            ⏹ {t("toolbar.stop")}
          </button>
        ) : (
          <button className="btn btn-run text-lg" onClick={() => void run()} data-testid="blocks-run">
            ▶ {t("toolbar.run")}
          </button>
        )}
        <button
          className="btn"
          data-testid="blocks-to-python"
          onClick={() => {
            saveWorkspace(workspaceKey("python"), { code, exampleId: null });
            navigate("/code/python");
          }}
        >
          🐍 {t("blocks.openAsPython")}
        </button>
        <button
          className="btn"
          onClick={() => {
            if (!ws.current || !confirm(t("blocks.clearConfirm"))) return;
            ws.current.clear();
          }}
        >
          🧹 {t("blocks.clear")}
        </button>
      </div>
      <div className="flex gap-2 px-3 pt-3 lg:hidden" role="tablist">
        <button role="tab" aria-selected={tab === "blocks"} className={`btn flex-1 ${tab === "blocks" ? "btn-primary" : ""}`} onClick={() => setTab("blocks")}>
          🧱 {t("blocks.blocksTab")}
        </button>
        <button role="tab" aria-selected={tab === "run"} className={`btn flex-1 ${tab === "run" ? "btn-primary" : ""}`} onClick={() => setTab("run")}>
          📺 {t("layout.output")}
        </button>
      </div>
      <main className="grid min-h-0 flex-1 gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className={`${tab === "blocks" ? "block" : "hidden"} min-h-[60vh] overflow-hidden rounded-2xl lg:block lg:min-h-0`} style={{ border: "3px solid var(--border)" }}>
          <div ref={host} className="h-full min-h-[60vh] w-full lg:min-h-0" data-testid="blockly" />
        </div>
        <div className={`${tab === "run" ? "flex" : "hidden"} min-h-[45vh] flex-col gap-3 lg:flex lg:min-h-0`}>
          <details className="card shrink-0 p-3" open>
            <summary className="cursor-pointer font-bold">🐍 {t("blocks.pythonCode")}</summary>
            <pre dir="ltr" className="mt-2 max-h-48 overflow-auto whitespace-pre rounded-xl p-2 text-[15px]" style={{ background: "var(--editor-bg)", color: "var(--editor-fg)", fontFamily: "var(--code-font)" }} data-testid="blocks-code">
              {code || " "}
            </pre>
          </details>
          <div className="min-h-0 flex-1">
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
              <div className={showTurtle ? "mt-3" : "hidden"}>
                <TurtleCanvas ref={turtleRef} label={t("output.turtleCanvas")} />
              </div>
              {error && <ErrorCard exp={error.exp} raw={error.raw} />}
            </OutputPanel>
          </div>
        </div>
      </main>
    </div>
  );
}
