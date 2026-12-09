import { describe, expect, it } from "vitest";
import { embedHtml, packCode, packCodeNow, unpackCode } from "./shareLink";

describe("share links", () => {
  it("round-trips code, including Telugu, Urdu and emoji", async () => {
    const code = 'print("నమస్తే — سلام 👋")\nfor i in range(3):\n    print(i)\n';
    const packed = await packCode(code);
    expect(packed.startsWith("z.")).toBe(true);
    expect(packed).toMatch(/^z\.[A-Za-z0-9_-]+$/);
    expect(await unpackCode(packed)).toBe(code);
  });
  it("compresses long code", async () => {
    const code = 'print("hello")\n'.repeat(200);
    expect((await packCode(code)).length).toBeLessThan(code.length / 5);
  });
  it("rejects broken links", async () => {
    expect(await unpackCode("z.%%%")).toBeNull();
    expect(await unpackCode("x.abc")).toBeNull();
    expect(await unpackCode("z.AAAA")).toBeNull();
  });
});

describe("embed", () => {
  it("packCodeNow makes links unpackCode reads", async () => {
    const code = 'print("నమస్తే")\nconsole.log(`${a}`)\n';
    expect(await unpackCode(packCodeNow(code))).toBe(code);
  });
  it("embedHtml escapes the title and quotes in the address", () => {
    const html = embedHtml('https://x/embed.html#lang=c&code=u."x', 'C <b>"program"</b> & more');
    expect(html).toContain('src="https://x/embed.html#lang=c&code=u.%22x"');
    expect(html).toContain('title="C &lt;b&gt;&quot;program&quot;&lt;/b&gt; &amp; more"');
    expect(html.startsWith("<iframe ")).toBe(true);
  });
});
