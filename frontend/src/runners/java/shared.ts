// Pure helpers shared by the Java workers and runner (unit-tested in java.test.ts).
//
// The student's program is compiled together with two tiny helper classes:
//  - KalamX: System.exit(n) is rewritten to KalamX.exit(n) (same length, so error columns
//    stay right), which ends the program cleanly (TeaVM has no System.exit).
//  - KalamSc: a java.util.Scanner that reads one line at a time. TeaVM's own Scanner keeps
//    reading until the input ends, so prompts would never show before the student types.
//    "Scanner" is renamed to KalamSc (same length) when the program imports java.util.
//  - KalamRun: the real entry point. It calls the student's main() and prints any uncaught
//    exception's stack trace after a marker line, so the runner can explain it.

export const EXCEPTION_MARKER = "\u0001KALAM_EXCEPTION";
export const EXIT_MARKER = "\u0001KALAM_EXIT ";

export const EXIT_SOURCE = `public final class KalamX extends RuntimeException {
  public final int code;
  KalamX(int code) { super("exit"); this.code = code; }
  public static void exit(int code) { throw new KalamX(code); }
}
`;

export const SCANNER_SOURCE = `import java.util.InputMismatchException;
import java.util.NoSuchElementException;

/** Line-at-a-time java.util.Scanner for Kalam: reads only when it needs more, like the JDK on a terminal. */
public final class KalamSc implements java.io.Closeable, java.util.Iterator<String> {
  private final java.io.InputStream in;
  private String buf = "";
  private int pos = 0;
  private boolean eof = false;

  public KalamSc(java.io.InputStream in) { this.in = in; }
  public KalamSc(String text) { this.in = null; this.buf = text; this.eof = true; }

  private boolean fill() {
    if (eof) return false;
    java.io.ByteArrayOutputStream line = new java.io.ByteArrayOutputStream();
    try {
      for (;;) {
        int c = in.read();
        if (c < 0) { eof = true; break; }
        line.write(c);
        if (c == 10) break;
      }
    } catch (java.io.IOException e) { eof = true; }
    if (line.size() == 0) return false;
    buf = buf.substring(pos) + new String(line.toByteArray(), java.nio.charset.StandardCharsets.UTF_8);
    pos = 0;
    return true;
  }

  private String peek() {
    for (;;) {
      while (pos < buf.length() && Character.isWhitespace(buf.charAt(pos))) pos++;
      if (pos < buf.length()) break;
      if (!fill()) return null;
    }
    int end = pos;
    while (end < buf.length() && !Character.isWhitespace(buf.charAt(end))) end++;
    return buf.substring(pos, end);
  }

  private String token() {
    String t = peek();
    if (t == null) throw new NoSuchElementException();
    return t;
  }

  private static InputMismatchException mismatch(String t) {
    return new InputMismatchException("For input string: \\"" + t + "\\"");
  }

  public boolean hasNext() { return peek() != null; }
  public String next() { String t = token(); pos += t.length(); return t; }

  public boolean hasNextLine() { return pos < buf.length() || fill(); }
  public String nextLine() {
    if (pos >= buf.length() && !fill()) throw new NoSuchElementException("No line found");
    int nl = buf.indexOf('\\n', pos);
    String line;
    if (nl < 0) { line = buf.substring(pos); pos = buf.length(); }
    else { line = buf.substring(pos, nl); pos = nl + 1; }
    if (line.endsWith("\\r")) line = line.substring(0, line.length() - 1);
    return line;
  }

  public int nextInt() { String t = token(); try { int v = Integer.parseInt(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public long nextLong() { String t = token(); try { long v = Long.parseLong(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public short nextShort() { String t = token(); try { short v = Short.parseShort(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public byte nextByte() { String t = token(); try { byte v = Byte.parseByte(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public double nextDouble() { String t = token(); try { double v = Double.parseDouble(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public float nextFloat() { String t = token(); try { float v = Float.parseFloat(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public boolean nextBoolean() {
    String t = token();
    if (!t.equalsIgnoreCase("true") && !t.equalsIgnoreCase("false")) throw mismatch(t);
    pos += t.length();
    return t.equalsIgnoreCase("true");
  }
  public java.math.BigInteger nextBigInteger() { String t = token(); try { java.math.BigInteger v = new java.math.BigInteger(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }
  public java.math.BigDecimal nextBigDecimal() { String t = token(); try { java.math.BigDecimal v = new java.math.BigDecimal(t); pos += t.length(); return v; } catch (NumberFormatException e) { throw mismatch(t); } }

  public boolean hasNextInt() { String t = peek(); if (t == null) return false; try { Integer.parseInt(t); return true; } catch (NumberFormatException e) { return false; } }
  public boolean hasNextLong() { String t = peek(); if (t == null) return false; try { Long.parseLong(t); return true; } catch (NumberFormatException e) { return false; } }
  public boolean hasNextDouble() { String t = peek(); if (t == null) return false; try { Double.parseDouble(t); return true; } catch (NumberFormatException e) { return false; } }
  public boolean hasNextBoolean() { String t = peek(); return t != null && (t.equalsIgnoreCase("true") || t.equalsIgnoreCase("false")); }

  public void close() { }
}
`;

// No string + value concatenation next to the \u0001 markers: javac's concat recipes use
// \u0001 as a placeholder, and TeaVM then mis-compiles the program.
export function runnerSource(mainClass: string): string {
  return `public final class KalamRun {
  public static void main(String[] args) {
    try { ${mainClass}.main(args); }
    catch (KalamX e) { System.out.flush(); if (e.code != 0) { System.err.print("${EXIT_MARKER.replace("\u0001", "\\u0001")}"); System.err.print(e.code); System.err.print('\\n'); } }
    catch (Throwable t) { System.out.flush(); System.err.print("${EXCEPTION_MARKER.replace("\u0001", "\\u0001")}\\n"); t.printStackTrace(); }
  }
}
`;
}

/** Blank out comments and string/char literals (same length), so regexes only see code. */
export function codeOnly(src: string): string {
  return src.replace(/"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

/**
 * The file name javac needs (a public class must live in <Name>.java) and the source with
 * System.exit and Scanner replaced by Kalam's helpers. Every replacement has the same
 * length, so error lines and columns stay where they were.
 */
export function prepareSource(code: string): { fileName: string; source: string; publicClass: string | null } {
  const clean = codeOnly(code);
  const pub = /\bpublic\s+(?:(?:final|abstract|static|sealed|strictfp)\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(clean)?.[1] ?? null;
  // Only swap Scanner when java.util's would be used, so a missing import is still an error.
  const usesScanner =
    /\bimport\s+java\s*\.\s*util\s*\.\s*(?:Scanner|\*)\s*;/.test(clean) || /\bjava\s*\.\s*util\s*\.\s*Scanner\b/.test(clean);
  const ownScanner = /\b(?:class|interface|enum|record)\s+Scanner\b/.test(clean);
  const swap = usesScanner && !ownScanner;
  let source = "";
  let last = 0;
  const re = /\bSystem\s*\.\s*exit\s*\(|\bimport\s+java\s*\.\s*util\s*\.\s*Scanner\s*;|\bjava\s*\.\s*util\s*\.\s*Scanner\b|(?<![\w$.])Scanner\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    const t = m[0];
    let rep: string;
    if (t.startsWith("System")) rep = "KalamX.exit(";
    else if (!swap) continue;
    else if (t.startsWith("import")) rep = code.slice(m.index, m.index + t.length).replace(/[^\n]/g, " ");
    else rep = "KalamSc";
    source += code.slice(last, m.index) + rep.padEnd(t.length);
    last = m.index + t.length;
  }
  source += code.slice(last);
  return { fileName: `${pub ?? "Main"}.java`, source, publicClass: pub };
}

/** Kalam helper names back to what the student wrote, for messages they will read. */
export function unmangle(text: string): string {
  return text.replace(/\bKalamSc\b/g, "Scanner").replace(/\bKalamX\.exit\b/g, "System.exit");
}

/** Which class to start: the public one if it has main(), else the first with main(). */
export function pickMainClass(found: string[], publicClass: string | null): string | null {
  const candidates = found.filter((c) => !/^Kalam(Run|X|Sc)$/.test(c));
  if (publicClass) {
    const p = candidates.find((c) => c === publicClass || c.endsWith("." + publicClass));
    if (p) return p;
  }
  return candidates[0] ?? null;
}

export interface JavaDiag {
  severity: string;
  fileName: string | null;
  line: number;
  column: number;
  message: string;
}

/** javac diagnostics in the familiar "File.java:3:5: error: message" format. */
export function formatDiagnostics(diags: JavaDiag[]): string {
  return diags
    .map((d) => `${d.fileName ?? "Main.java"}${d.line > 0 ? `:${d.line}` : ""}${d.column > 0 ? `:${d.column}` : ""}: ${d.severity === "error" ? "error" : "warning"}: ${unmangle(d.message)}`)
    .join("\n");
}

export interface JavaException {
  /** Simple class name, e.g. "ArithmeticException". */
  type: string;
  message: string;
  line?: number;
}

/** Parse what Throwable.printStackTrace() printed after the marker. */
export function parseStackTrace(trace: string, userClasses: string[]): JavaException {
  const lines = trace.split("\n").map((l) => l.trim()).filter(Boolean);
  const head = lines[0] ?? "";
  const hm = /^([\w$.]+)(?::\s?(.*))?$/.exec(head);
  const full = hm?.[1] ?? "Exception";
  const type = full.split(".").pop() ?? full;
  let line: number | undefined;
  for (const l of lines.slice(1)) {
    const fm = /^at\s+([\w$.]+)\.[\w$<>]+\(([\w$]+)\.java:(\d+)\)/.exec(l);
    if (!fm) continue;
    const cls = fm[1].split("$")[0].split(".").pop() ?? "";
    if (cls === "KalamRun") break;
    if (userClasses.includes(cls)) {
      line = +fm[3];
      break;
    }
  }
  return { type, message: hm?.[2] ?? "", line };
}

/** WebAssembly traps that stand for Java exceptions TeaVM doesn't throw itself. */
export function trapToException(message: string, name = ""): { type: string; message: string } {
  if (name === "RangeError" || /call stack|too much recursion/i.test(message)) return { type: "StackOverflowError", message: "" };
  if (/null/i.test(message)) return { type: "NullPointerException", message: "" };
  if (/out of bounds|index/i.test(message)) return { type: "ArrayIndexOutOfBoundsException", message: "" };
  if (/divide by zero|division by zero/i.test(message)) return { type: "ArithmeticException", message: "/ by zero" };
  if (/memory/i.test(message)) return { type: "OutOfMemoryError", message: "" };
  return { type: "InternalError", message };
}

/** Class names the student declared (to find their lines in a stack trace). */
export function declaredClasses(code: string): string[] {
  const out: string[] = [];
  const re = /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/g;
  let m: RegExpExecArray | null;
  const clean = codeOnly(code);
  while ((m = re.exec(clean))) out.push(m[1]);
  return out;
}
