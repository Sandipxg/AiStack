import { describe, expect, it } from "vitest";
import { shareText, shareUrl } from "./share";

describe("shareText", () => {
  it("creates branded sharing text", () => {
    const result = shareText("AI Button", "A useful UI component");

    expect(result).toContain("AI Button: A useful UI component");
    expect(result).toContain("Found on AiStack");
  });
});

describe("shareUrl", () => {
  it("adds the correct UTM tracking parameters", () => {
    const result = new URL(shareUrl("/components/button", "twitter"));

    expect(result.pathname).toBe("/components/button");
    expect(result.searchParams.get("utm_source")).toBe("twitter");
    expect(result.searchParams.get("utm_medium")).toBe("share");
    expect(result.searchParams.get("utm_campaign")).toBe("aistack");
  });
});
