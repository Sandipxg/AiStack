import { describe, expect, it } from "vitest";
import { installedName } from "./install-name";

describe("installedName", () => {
  it("adds aistack prefix to standard UI names", () => {
    expect(installedName("button")).toBe("aistack-button");
  });

  it("keeps custom names unchanged", () => {
    expect(installedName("ai-chat-widget")).toBe("ai-chat-widget");
  });

  it("does not change names that are not in the base list", () => {
    expect(installedName("custom-component")).toBe("custom-component");
  });
});