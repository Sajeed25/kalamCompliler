import { useEffect, useRef, type RefObject } from "react";
import { EditorState, Compartment, StateEffect, StateField, type Extension } from "@codemirror/state";
import {
  EditorView,
  Decoration,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  type DecorationSet,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import {
  bracketMatching,
  indentOnInput,
  syntaxHighlighting,
  HighlightStyle,
  indentUnit,
} from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { search, searchKeymap, highlightSelectionMatches, openSearchPanel } from "@codemirror/search";
import { python } from "@codemirror/lang-python";
import { cpp } from "@codemirror/lang-cpp";
import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { tags as t } from "@lezer/highlight";
import type { LangId } from "../languages";

// Colours come from CSS variables so light/dark themes switch without rebuilding the editor.
const kidHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword], color: "var(--syn-keyword)", fontWeight: "600" },
  { tag: [t.string, t.special(t.string), t.character], color: "var(--syn-string)" },
  { tag: [t.number, t.bool, t.null], color: "var(--syn-number)" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--syn-comment)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "var(--syn-function)" },
  { tag: [t.typeName, t.className, t.standard(t.typeName)], color: "var(--syn-type)" },
  { tag: [t.processingInstruction, t.meta], color: "var(--syn-meta)" },
  { tag: [t.operator, t.punctuation, t.bracket], color: "var(--syn-punct)" },
]);

const editorTheme = EditorView.theme({
  "&": { height: "100%", fontSize: "var(--code-font-size)", backgroundColor: "var(--editor-bg)", color: "var(--editor-fg)" },
  ".cm-scroller": { fontFamily: "var(--code-font)", lineHeight: "1.55" },
  ".cm-content": { caretColor: "var(--editor-caret)", padding: "10px 0" },
  ".cm-cursor": { borderLeftColor: "var(--editor-caret)", borderLeftWidth: "3px" },
  ".cm-gutters": { backgroundColor: "var(--editor-gutter-bg)", color: "var(--editor-gutter-fg)", border: "none" },
  ".cm-activeLine": { backgroundColor: "var(--editor-active-line)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--editor-active-line)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "var(--editor-selection) !important" },
  ".cm-matchingBracket": { backgroundColor: "var(--editor-bracket)", outline: "1px solid var(--editor-caret)" },
  ".cm-step-line": { backgroundColor: "var(--editor-step-line)", boxShadow: "inset 4px 0 0 var(--brand-sky)" },
  ".cm-searchMatch": { backgroundColor: "var(--editor-match)", outline: "1px solid var(--warn)" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "var(--editor-selection)" },
  ".cm-selectionMatch": { backgroundColor: "var(--editor-match)" },
  ".cm-error-line": { backgroundColor: "var(--editor-error-line)", boxShadow: "inset 4px 0 0 var(--danger)" },
});

// ---- line highlights: the error line, and the line being shown in "watch it run" ----
function lineHighlight(className: string) {
  const set = StateEffect.define<number | null>();
  const field = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(deco, tr) {
      if (tr.docChanged) deco = Decoration.none;
      for (const e of tr.effects) {
        if (e.is(set)) {
          if (e.value == null || e.value < 1 || e.value > tr.state.doc.lines) deco = Decoration.none;
          else {
            const line = tr.state.doc.line(e.value);
            deco = Decoration.set([Decoration.line({ class: className }).range(line.from)]);
          }
        }
      }
      return deco;
    },
    provide: (f) => EditorView.decorations.from(f),
  });
  return { set, field };
}
const errorHL = lineHighlight("cm-error-line");
const setErrorLine = errorHL.set;
const errorLineField = errorHL.field;
const stepHL = lineHighlight("cm-step-line");

function langExtension(lang: LangId): Extension {
  return [lang === "python" ? python() : lang === "java" ? java() : lang === "javascript" ? javascript() : cpp(), indentUnit.of("    ")];
}

/** What the workspace can ask the editor to do (toolbar buttons). */
export interface CodeEditorApi {
  openSearch(): void;
  focus(): void;
}

interface Props {
  value: string;
  lang: LangId;
  onChange: (code: string) => void;
  onRun?: () => void;
  errorLine?: number | null;
  readOnly?: boolean;
  ariaLabel: string;
  /** Exam mode: stop pasting and dropping text into the editor. */
  blockPaste?: boolean;
  /** "Watch it run": the line to highlight. */
  stepLine?: number | null;
  /** Cursor moved: 1-based line and column (for the status bar). */
  onCursor?: (line: number, col: number) => void;
  apiRef?: RefObject<CodeEditorApi | null>;
}

export default function CodeEditor({ value, lang, onChange, onRun, errorLine, readOnly, ariaLabel, blockPaste, stepLine, onCursor, apiRef }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const langComp = useRef(new Compartment());
  const roComp = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  onChangeRef.current = onChange;
  onRunRef.current = onRun;
  const onCursorRef = useRef(onCursor);
  onCursorRef.current = onCursor;

  useEffect(() => {
    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        history(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        highlightSelectionMatches(),
        search({ top: true }),
        syntaxHighlighting(kidHighlight),
        errorLineField,
        stepHL.field,
        EditorState.tabSize.of(4),
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              onRunRef.current?.();
              return true;
            },
          },
          ...closeBracketsKeymap,
          ...searchKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          indentWithTab,
        ]),
        langComp.current.of(langExtension(lang)),
        roComp.current.of(EditorState.readOnly.of(!!readOnly)),
        editorTheme,
        EditorView.lineWrapping,
        ...(blockPaste ? [EditorView.domEventHandlers({ paste: () => true, drop: () => true })] : []),
        EditorView.contentAttributes.of({
          "aria-label": ariaLabel,
          autocapitalize: "off",
          autocorrect: "off",
          spellcheck: "false",
        }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) onChangeRef.current(u.state.doc.toString());
          if (u.docChanged || u.selectionSet) {
            const head = u.state.selection.main.head;
            const line = u.state.doc.lineAt(head);
            onCursorRef.current?.(line.number, head - line.from + 1);
          }
        }),
      ],
    });
    view.current = new EditorView({ state, parent: host.current! });
    if (apiRef) {
      apiRef.current = {
        openSearch: () => {
          const v = view.current;
          if (v) {
            v.focus();
            openSearchPanel(v);
          }
        },
        focus: () => view.current?.focus(),
      };
    }
    return () => {
      if (apiRef) apiRef.current = null;
      view.current?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // External value changes (Open file, Reset example) replace the document.
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: langComp.current.reconfigure(langExtension(lang)) });
  }, [lang]);

  useEffect(() => {
    view.current?.dispatch({ effects: roComp.current.reconfigure(EditorState.readOnly.of(!!readOnly)) });
  }, [readOnly]);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const effects: StateEffect<unknown>[] = [setErrorLine.of(errorLine ?? null)];
    if (errorLine && errorLine >= 1 && errorLine <= v.state.doc.lines) {
      effects.push(EditorView.scrollIntoView(v.state.doc.line(errorLine).from, { y: "center" }));
    }
    v.dispatch({ effects });
  }, [errorLine]);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const effects: StateEffect<unknown>[] = [stepHL.set.of(stepLine ?? null)];
    if (stepLine && stepLine >= 1 && stepLine <= v.state.doc.lines) {
      effects.push(EditorView.scrollIntoView(v.state.doc.line(stepLine).from, { y: "nearest" }));
    }
    v.dispatch({ effects });
  }, [stepLine]);

  return <div ref={host} dir="ltr" className="h-full min-h-0 overflow-hidden" data-testid="code-editor" />;
}
