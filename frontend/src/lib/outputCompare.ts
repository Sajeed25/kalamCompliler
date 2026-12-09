/** Same rules as the server: ignore \r, spaces at line ends and blank lines at the end. */
export function normalizeOutput(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines.join("\n");
}

export function outputMatches(actual: string, expected: string, mode: "exact" | "contains"): boolean {
  const a = normalizeOutput(actual);
  const e = normalizeOutput(expected);
  return mode === "contains" ? a.includes(e) : a === e;
}
