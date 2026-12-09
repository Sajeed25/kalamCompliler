import { beforeEach, describe, expect, it } from "vitest";
import { MAX_PROJECTS, createProject, currentProject, deleteProject, listProjects, projectKey, renameProject, setCurrentProject } from "./projects";

beforeEach(() => {
  const data = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

describe("saved projects", () => {
  it("creates, renames and deletes per language", () => {
    const p = createProject("python", "  My   game  ", "print(1)")!;
    expect(p.name).toBe("My game");
    expect(listProjects("python")).toHaveLength(1);
    expect(listProjects("c")).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem(projectKey(p.id))!).code).toBe("print(1)");
    expect(renameProject("python", p.id, "   ")).toBe(false);
    renameProject("python", p.id, "Snake");
    expect(listProjects("python")[0].name).toBe("Snake");
    setCurrentProject("python", p.id);
    expect(currentProject("python")).toBe(p.id);
    deleteProject("python", p.id);
    expect(currentProject("python")).toBeNull();
    expect(localStorage.getItem(projectKey(p.id))).toBeNull();
  });
  it("refuses empty names and stops at the limit", () => {
    expect(createProject("c", "", "x")).toBeNull();
    for (let i = 0; i < MAX_PROJECTS; i++) expect(createProject("c", `p${i}`, "x")).not.toBeNull();
    expect(createProject("c", "one more", "x")).toBeNull();
  });
  it("ignores a current id that no longer exists", () => {
    setCurrentProject("java", "gone");
    expect(currentProject("java")).toBeNull();
  });
});
