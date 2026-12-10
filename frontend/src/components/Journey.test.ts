import { describe, expect, it } from "vitest";
import { journeySteps } from "./Journey";
import type { Progress } from "../lib/progress";

const base: Progress = { stars: {}, badges: {}, counters: { runs: 0, fixes: 0 }, done: {} };

describe("first steps", () => {
  it("starts with nothing done and points at Python", () => {
    const steps = journeySteps(base, false);
    expect(steps.map((s) => s.done)).toEqual([false, false, false, false, false, false]);
    expect(steps[0].href).toBe("#/code/python");
  });
  it("follows the learner's chosen language and their progress", () => {
    const steps = journeySteps(
      { ...base, badges: { first_run: "x", bug_fixer: "x" }, done: { "robot/1": 1, "challenge/py-add": 1 }, profile: { goal: "java" } },
      true,
    );
    expect(steps.filter((s) => s.done).map((s) => s.id)).toEqual(["run", "keep", "fix", "robot", "challenge"]);
    expect(steps[0].href).toBe("#/code/java");
  });
  it("sends Blocks starters to Python for typed steps", () => {
    expect(journeySteps({ ...base, profile: { goal: "blocks" } }, false)[0].href).toBe("#/code/python");
  });
});
