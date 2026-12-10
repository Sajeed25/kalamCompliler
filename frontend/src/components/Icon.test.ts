import { describe, expect, it } from "vitest";
import { createElement as h, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Icon, { ICON_NAMES } from "./Icon";

describe("3D icons", () => {
  it("every icon draws, with gradients that are its own", () => {
    for (const name of ICON_NAMES) {
      const svg = renderToStaticMarkup(
        h(Fragment, null, h(Icon, { name }), h(Icon, { name })),
      );
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(ids.length, name).toBeGreaterThan(2);
      expect(new Set(ids).size, `${name}: ids must not clash between two copies`).toBe(ids.length);
      for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids, name).toContain(m[1]);
    }
  });
  it("is hidden from screen readers unless it has a label", () => {
    expect(renderToStaticMarkup(h(Icon, { name: "medal" }))).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(h(Icon, { name: "medal", label: "Badges" }))).toContain('aria-label="Badges"');
  });
});
