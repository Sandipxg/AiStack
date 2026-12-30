import { describe, expect, it } from "vitest";
import {
  prepareQuery,
  scoreSearchItem,
  withinOneEdit,
} from "./search-rank";

describe("prepareQuery", () => {
  it("normalizes and separates query terms", () => {
    expect(prepareQuery("  React   Button  ")).toEqual({
      raw: "react button",
      terms: ["react", "button"],
    });
  });

  it("returns empty terms for an empty query", () => {
    expect(prepareQuery("   ").terms).toEqual([]);
  });
});

describe("withinOneEdit", () => {
  it("matches words with one typo", () => {
    expect(withinOneEdit("button", "buton")).toBe(true);
  });

  it("rejects words with more than one edit", () => {
    expect(withinOneEdit("button", "bat")).toBe(false);
  });
});

describe("scoreSearchItem", () => {
  it("gives exact title matches a higher score", () => {
    const query = prepareQuery("button");

    const exact = scoreSearchItem(
      { title: "Button", body: "UI component" },
      query,
    );

    const partial = scoreSearchItem(
      { title: "Button Group", body: "UI component" },
      query,
    );

    expect(exact).toBeGreaterThan(partial);
  });

  it("rejects an item when a query term does not match", () => {
    const score = scoreSearchItem(
      { title: "Button", body: "UI component" },
      prepareQuery("button calendar"),
    );

    expect(score).toBe(-1);
  });

  it("adds a featured-item bonus", () => {
    const query = prepareQuery("button");

    const normal = scoreSearchItem(
      { title: "Button", body: "UI component" },
      query,
    );

    const featured = scoreSearchItem(
      { title: "Button", body: "UI component", featured: true },
      query,
    );

    expect(featured).toBeGreaterThan(normal);
  });
});