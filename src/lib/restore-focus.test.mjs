import assert from "node:assert/strict";
import test from "node:test";
import { restoreFocusToOpener } from "./restore-focus.mjs";

test("prevents default close autofocus and restores the opener", () => {
  let prevented = false;
  let focused = false;

  restoreFocusToOpener(
    { preventDefault: () => { prevented = true; } },
    { focus: () => { focused = true; } },
  );

  assert.equal(prevented, true);
  assert.equal(focused, true);
});

test("prevents default close autofocus when no opener is available", () => {
  let prevented = false;

  restoreFocusToOpener({ preventDefault: () => { prevented = true; } }, null);

  assert.equal(prevented, true);
});
