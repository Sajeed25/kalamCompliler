import * as Blockly from "blockly/core";
import { pythonGenerator } from "blockly/python";

/**
 * A Scratch 3–style look for Blockly: the same block families and colours children know from
 * Scratch (Motion blue, Looks purple, Events yellow, Control orange, Operators green, Variables
 * orange, My Blocks pink, Pen teal), Blockly's "zelos" renderer (round Scratch-like shapes),
 * a category menu of coloured dots, and a "when ▶ clicked" start block.
 * Colours are plain facts; no Scratch code, artwork or names are used.
 */
export const SCRATCH = {
  motion: ["#4C97FF", "#4280D7", "#3373CC"],
  looks: ["#9966FF", "#855CD6", "#774DCB"],
  events: ["#FFBF00", "#E6AC00", "#CC9900"],
  control: ["#FFAB19", "#EC9C13", "#CF8B17"],
  operators: ["#59C059", "#46B946", "#389438"],
  variables: ["#FF8C1A", "#FF8000", "#DB6E00"],
  lists: ["#FF661A", "#FF5500", "#E64D00"],
  myblocks: ["#FF6680", "#FF4D6A", "#FF3355"],
  pen: ["#0FBD8C", "#0DA57A", "#0B8E69"],
  sound: ["#CF63CF", "#C94FC9", "#BD42BD"],
} as const;
export type Family = keyof typeof SCRATCH;

const style = (f: Family) => ({ colourPrimary: SCRATCH[f][0], colourSecondary: SCRATCH[f][1], colourTertiary: SCRATCH[f][2] });

let ready = false;

/** Register the theme, the dot-style categories and the start block (once). */
export function setupScratchLook(): Blockly.Theme {
  const theme = Blockly.Theme.defineTheme("kalam-scratch", {
    name: "kalam-scratch",
    base: Blockly.Themes.Classic,
    blockStyles: {
      motion_blocks: style("motion"),
      pen_blocks: style("pen"),
      event_blocks: { ...style("events"), hat: "cap" },
      text_blocks: style("looks"),
      control_blocks: style("control"),
      loop_blocks: style("control"),
      logic_blocks: style("operators"),
      math_blocks: style("operators"),
      variable_blocks: style("variables"),
      variable_dynamic_blocks: style("variables"),
      list_blocks: style("lists"),
      procedure_blocks: style("myblocks"),
      colour_blocks: style("pen"),
      sound_blocks: style("sound"),
    },
    categoryStyles: Object.fromEntries(Object.keys(SCRATCH).map((f) => [`${f}_category`, { colour: SCRATCH[f as Family][0] }])),
    componentStyles: {
      workspaceBackgroundColour: "#F9F9F9",
      toolboxBackgroundColour: "#FFFFFF",
      toolboxForegroundColour: "#575E75",
      flyoutBackgroundColour: "#F2F4F8",
      flyoutForegroundColour: "#575E75",
      flyoutOpacity: 1,
      scrollbarColour: "#CECDCE",
      scrollbarOpacity: 0.8,
      insertionMarkerColour: "#000000",
      insertionMarkerOpacity: 0.2,
      cursorColour: "#4C97FF",
    },
    fontStyle: { family: '"Helvetica Neue", Helvetica, Arial, sans-serif', weight: "500", size: 12 },
    startHats: true,
  });
  if (ready) return theme;
  ready = true;

  // Categories as Scratch-style coloured dots instead of a coloured stripe.
  class DotCategory extends Blockly.ToolboxCategory {
    protected override addColourBorder_(colour: string) {
      this.rowDiv_?.style.setProperty("--cat", colour);
    }
  }
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName, DotCategory, true);

  // if / if-else are "Control" in Scratch (Blockly files them under logic).
  for (const type of ["controls_if", "controls_ifelse"]) {
    const def = Blockly.Blocks[type] as { init: () => void } | undefined;
    if (!def) continue;
    const init = def.init;
    def.init = function (this: Blockly.Block) {
      init.call(this);
      this.setStyle("control_blocks");
    };
  }
  return theme;
}

/** A small green flag, drawn here, for the start block. */
export const FLAG_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 3v19" stroke="#2E7D32" stroke-width="2.4" stroke-linecap="round"/><path d="M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0z" fill="#4CBF56" stroke="#2E7D32" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  );

/** "when ▶ clicked": scripts under it run when the learner presses Run. */
export function defineStartBlock(label: string) {
  delete (Blockly.Blocks as Record<string, unknown>)["kalam_start"];
  const [before, after] = label.split("%1");
  Blockly.common.defineBlocksWithJsonArray([
    {
      type: "kalam_start",
      message0: `${before.trim()} %1 ${(after ?? "").trim()}`.trim(),
      args0: [{ type: "field_image", src: FLAG_SVG, width: 24, height: 24, alt: "▶" }],
      nextStatement: null,
      style: "event_blocks",
    },
  ]);
  pythonGenerator.forBlock["kalam_start"] = () => "";
}

/**
 * The Python for a workspace. With a start block, only scripts under a start block (and the
 * learner's own functions) run, like Scratch; without one every script runs (older programs).
 */
export function workspaceToPython(ws: Blockly.Workspace): string {
  const tops = ws.getTopBlocks(true);
  if (!tops.some((b) => b.type === "kalam_start")) return pythonGenerator.workspaceToCode(ws);
  pythonGenerator.init(ws);
  const parts: string[] = [];
  for (const b of tops) {
    if (b.type !== "kalam_start" && !b.type.startsWith("procedures_def")) continue;
    let c = pythonGenerator.blockToCode(b);
    if (Array.isArray(c)) c = c[0];
    if (c) parts.push(c);
  }
  const code = pythonGenerator.finish(parts.join("\n"));
  return code.replace(/^\s*\n/, "").replace(/\n{3,}/g, "\n\n");
}
