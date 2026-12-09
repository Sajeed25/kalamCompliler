import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHEATSHEETS, SECTIONS, runnable } from "./cheatsheets";
import { LANG_IDS, type LangId } from "../languages";
import en from "../i18n/locales/en.json";
import te from "../i18n/locales/te.json";
import hi from "../i18n/locales/hi.json";
import ur from "../i18n/locales/ur.json";
import kn from "../i18n/locales/kn.json";
import ta from "../i18n/locales/ta.json";
import mr from "../i18n/locales/mr.json";

const ok = (cmd: string, arg = "--version") => spawnSync(cmd, [arg]).status === 0;
const TOOLS: Record<LangId, boolean> = { python: ok("python3"), c: ok("gcc"), cpp: ok("g++"), java: ok("java", "-version"), javascript: ok("node") };
const dir = mkdtempSync(join(tmpdir(), "kalam-cheat-"));

/** Runs a program with the real tool and returns [exit code, stdout + stderr]. */
function run(lang: LangId, code: string, input: string, name: string): [number | null, string] {
  const d = mkdtempSync(join(dir, `${name}-`));
  const opts = { input: input + "\n", encoding: "utf8" as const, timeout: 20_000 };
  const r = (cmd: string, args: string[]) => {
    const x = spawnSync(cmd, args, opts);
    return [x.status, x.stdout + x.stderr] as [number | null, string];
  };
  if (lang === "python") return r("python3", ["-I", "-c", code]);
  if (lang === "javascript") {
    const prelude = `const __l = ${JSON.stringify(input.split("\n"))};\nglobalThis.prompt = (q) => { if (q) process.stdout.write(String(q) + " "); return __l.length ? __l.shift() : null; };\n`;
    return r("node", ["-e", prelude + code]);
  }
  if (lang === "java") {
    writeFileSync(join(d, "Main.java"), code);
    return r("java", [join(d, "Main.java")]);
  }
  const src = join(d, `main.${lang}`);
  writeFileSync(src, code);
  const c = spawnSync(lang === "c" ? "gcc" : "g++", ["-Wall", "-Werror", src, "-o", join(d, "main")], { encoding: "utf8" });
  if (c.status !== 0) return [c.status, c.stderr];
  return r(join(d, "main"), []);
}

describe("cheatsheets", () => {
  it("cover the same topics for every language", () => {
    for (const lang of LANG_IDS) expect(Object.keys(CHEATSHEETS[lang]).sort(), lang).toEqual([...SECTIONS].sort());
  });
  it("have section titles in every UI language", () => {
    for (const [code, loc] of Object.entries({ en, te, hi, ur, kn, ta, mr })) {
      for (const id of SECTIONS) expect(loc.cheatsheet.sections[id], `${code} ${id}`).toBeTruthy();
    }
  });
  it("fit on a page: short snippets", () => {
    for (const lang of LANG_IDS) for (const id of SECTIONS) expect(CHEATSHEETS[lang][id].code.split("\n").length, `${lang} ${id}`).toBeLessThanOrEqual(13);
  });
  for (const lang of LANG_IDS) {
    for (const id of SECTIONS) {
      it.skipIf(!TOOLS[lang])(`${lang} ${id} runs`, () => {
        const s = CHEATSHEETS[lang][id];
        const [status, out] = run(lang, runnable(lang, s), s.input ?? "", `${lang}-${id}`);
        expect(status, out).toBe(0);
        if (id !== "comments" || lang !== "python") expect(out.trim().length, `${lang} ${id} prints something`).toBeGreaterThan(0);
        if (s.input) expect(out).toContain("Asha");
      });
    }
  }
});
