import type { LangId } from "../languages";
import data from "./cheatsheets.json";

/**
 * One-page cheatsheets: the same ten topics for every language, so students can compare.
 * Section titles are translated (cheatsheet.sections.* in the locale files); code stays in
 * English like real code. Snippets live in cheatsheets.json so backslashes and ${...} stay
 * literal. src/learn/cheatsheets.test.ts runs every snippet with the real compilers.
 */
export const SECTIONS = ["print", "variables", "input", "maths", "if", "loops", "lists", "strings", "functions", "comments"] as const;
export type SectionId = (typeof SECTIONS)[number];

export interface Snippet {
  /** What the cheatsheet shows. */
  code: string;
  /** `code` is a whole program (otherwise it is the inside of main()). */
  full?: boolean;
  /** Sample answers, for tests. */
  input?: string;
}

export const CHEATSHEETS = data as Record<LangId, Record<SectionId, Snippet>>;

const indent = (code: string, spaces: number) =>
  code
    .split("\n")
    .map((l) => (l ? " ".repeat(spaces) + l : l))
    .join("\n");

/** The snippet as a program that runs ("Try it"). */
export function runnable(lang: LangId, s: Snippet): string {
  if (s.full || lang === "python" || lang === "javascript") return s.code + "\n";
  if (lang === "c") return `#include <stdio.h>\n#include <string.h>\n\nint main() {\n${indent(s.code, 4)}\n    return 0;\n}\n`;
  if (lang === "cpp") return `#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\nint main() {\n${indent(s.code, 4)}\n    return 0;\n}\n`;
  return `import java.util.ArrayList;\nimport java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n${indent(s.code, 8)}\n    }\n}\n`;
}
