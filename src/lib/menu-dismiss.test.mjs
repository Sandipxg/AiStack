import assert from "node:assert/strict";
import test from "node:test";
import { listenForMenuDismiss } from "./menu-dismiss.mjs";

function fixture() {
  const handlers = new Map();
  const doc = {
    addEventListener: (name, handler) => handlers.set(name, handler),
    removeEventListener: (name, handler) => {
      if (handlers.get(name) === handler) handlers.delete(name);
    },
  };
  const inside = {};
  const container = { contains: (node) => node === inside };
  let closed = 0;
  let focused = 0;
  const cleanup = listenForMenuDismiss(doc, container, { focus: () => focused++ }, () => closed++);
  return { handlers, inside, cleanup, closed: () => closed, focused: () => focused };
}

test("Escape closes the menu and returns focus to its trigger", () => {
  const f = fixture();
  let prevented = false;
  f.handlers.get("keydown")({ key: "Escape", defaultPrevented: false, preventDefault: () => { prevented = true; } });
  assert.equal(f.closed(), 1);
  assert.equal(f.focused(), 1);
  assert.equal(prevented, true);
  f.cleanup();
  assert.equal(f.handlers.size, 0);
});

test("outside clicks close without stealing focus; inside clicks do nothing", () => {
  const previous = globalThis.Node;
  globalThis.Node = class Node {};
  try {
    const f = fixture();
    // The container recognizes the same node instance as an inside click.
    // Use a separate fixture container for the DOM-like nodes.
    f.cleanup();
    const inside = new Node();
    const outside = new Node();
    const handlers = new Map();
    const doc = {
      addEventListener: (name, handler) => handlers.set(name, handler),
      removeEventListener: (name) => handlers.delete(name),
    };
    let closed = 0;
    let focused = 0;
    const cleanup = listenForMenuDismiss(doc, { contains: (node) => node === inside }, { focus: () => focused++ }, () => closed++);
    handlers.get("mousedown")({ target: inside });
    assert.equal(closed, 0);
    handlers.get("mousedown")({ target: outside });
    assert.equal(closed, 1);
    assert.equal(focused, 0);
    cleanup();
    assert.equal(handlers.size, 0);
  } finally {
    if (previous === undefined) delete globalThis.Node;
    else globalThis.Node = previous;
  }
});

test("other keys and already handled Escape leave the menu open", () => {
  const f = fixture();
  f.handlers.get("keydown")({ key: "Enter", defaultPrevented: false });
  f.handlers.get("keydown")({ key: "Escape", defaultPrevented: true });
  assert.equal(f.closed(), 0);
  assert.equal(f.focused(), 0);
  f.cleanup();
});

test("a dismissed or unmounted menu cannot steal focus on a later Escape", () => {
  const f = fixture();
  const onKeyDown = f.handlers.get("keydown");
  const escape = { key: "Escape", defaultPrevented: false, preventDefault() {} };
  onKeyDown(escape);
  onKeyDown(escape);
  assert.equal(f.closed(), 1);
  assert.equal(f.focused(), 1);
  assert.equal(f.handlers.size, 0);

  const unmounted = fixture();
  const staleHandler = unmounted.handlers.get("keydown");
  unmounted.cleanup();
  staleHandler(escape);
  assert.equal(unmounted.closed(), 0);
  assert.equal(unmounted.focused(), 0);
});
