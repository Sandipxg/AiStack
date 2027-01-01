import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Resource } from "./types";
import type { Catalog } from "./catalog";
vi.mock("./catalog", () => ({
  getCatalog: vi.fn(),
}));

import { getCatalog } from "./catalog";
import { search } from "./index";

const button: Resource = {
  kind: "components",
  slug: "button",
  title: "Button",
  summary: "A reusable button component",
  category: "actions",
  tags: ["button", "ui"],
  source: "aistack",
  added: "2026-01-01",
  install: "install button",
  styling: "tailwind",
};

const calendar: Resource = {
  kind: "components",
  slug: "calendar",
  title: "Calendar",
  summary: "A date picker component",
  category: "forms",
  tags: ["date", "calendar"],
  source: "aistack",
  added: "2026-01-02",
  install: "install calendar",
  styling: "tailwind",
};

const prompt: Resource = {
  kind: "prompts",
  slug: "button-prompt",
  title: "Button Design Prompt",
  summary: "Create a button design",
  category: "design",
  tags: ["button", "design"],
  source: "aistack",
  added: "2026-01-03",
  prompt: "Create a button",
  variables: [],
  worksWith: [],
};

const resources = [button, calendar, prompt];

const catalog = {
  all: resources,
  byKind: {
    components: [button, calendar],
    prompts: [prompt],
    agents: [],
    rules: [],
  },
  get: vi.fn(),
} as unknown as Catalog;

describe("search", () => {
  beforeEach(() => {
    vi.mocked(getCatalog).mockResolvedValue(catalog);
  });

  it("returns matching resources", async () => {
    const results = await search("button");

    expect(results.length).toBeGreaterThan(0);
    expect(results).toContain(button);
  });

  it("returns empty results for an empty query", async () => {
    const results = await search("   ");

    expect(results).toEqual([]);
  });

  it("filters results by resource kind", async () => {
    const results = await search("button", "components");

    expect(results.every((r) => r.kind === "components")).toBe(true);
  });

  it("respects the result limit", async () => {
    const results = await search("button", undefined, 1);

    expect(results).toHaveLength(1);
  });

  it("returns results ranked by relevance", async () => {
    const results = await search("button");

    expect(results[0]).toBe(button);
  });

  it("returns no results for an unmatched query", async () => {
    const results = await search("unrelatedxyz");

    expect(results).toEqual([]);
  });
});