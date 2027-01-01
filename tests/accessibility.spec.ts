import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Existing contrast findings in #35 and #62. Cap each page separately so
// extra occurrences fail even if they reuse one of the known colors.
const pages = [
  { path: "/", light: 14, dark: 11 },
  { path: "/login", light: 2, dark: 2 },
  { path: "/home", light: 37, dark: 30 },
  { path: "/prompts", light: 89, dark: 88 },
  { path: "/prompts/build-component-from-description", light: 31, dark: 29 },
];
const knownColors = {
  light: ["#6e6e71", "#a8a29e", "#2f6bff", "#6894ff"],
  dark: ["#71717a", "#5371c6", "#6e6e71"],
};

for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme });
    for (const entry of pages) {
      const { path } = entry;
      test(path, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.ok()).toBe(true);
        await expect(page.getByRole("main")).toBeVisible();
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await expect(page.locator("html")).toHaveClass(theme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);

        // The Next development toolbar is not part of the deployed site.
        const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
        const failures = [];
        let known = 0;
        for (const violation of violations) {
          if (violation.impact !== "serious" && violation.impact !== "critical") continue;
          for (const node of violation.nodes) {
            const color = node.any.find(check => check.id === "color-contrast")?.data?.fgColor;
            if (violation.id === "color-contrast" && knownColors[theme].includes(color)) {
              known++;
              continue;
            }
            failures.push({ rule: violation.id, target: node.target, reason: node.failureSummary });
          }
        }
        expect(failures).toEqual([]);
        expect(known, "Existing contrast findings").toBeLessThanOrEqual(entry[theme]);
      });
    }
  });
}

test("search opens, moves between results and closes from the keyboard", async ({ page }) => {
  await page.goto("/home");
  await expect(page.locator("main h1")).toHaveText(/Good |Working late/);
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search" });
  await expect(dialog.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("button");
  const options = dialog.getByRole("option");
  await expect(options.first()).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("mobile menu opens and closes with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/home");
  await expect(page.locator("main h1")).toHaveText(/Good |Working late/);
  const open = page.getByRole("button", { name: "Open menu" });
  await open.press("Enter");
  const menu = page.getByRole("navigation", { name: "Mobile" });
  await expect(menu).toBeVisible();
  await page.getByRole("button", { name: "Close menu", exact: true }).press("Space");
  await expect(menu).toBeHidden();
});
