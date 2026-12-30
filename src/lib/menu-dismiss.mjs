/**
 * Dismiss a menu on an outside mouse press or Escape.
 * Only Escape restores focus, so an outside click keeps its normal focus behavior.
 * @param {Document} doc
 * @param {HTMLElement | null} container
 * @param {HTMLButtonElement | null} trigger
 * @param {() => void} close
 */
export function listenForMenuDismiss(doc, container, trigger, close) {
  let active = true;
  const cleanup = () => {
    active = false;
    doc.removeEventListener("mousedown", onMouseDown);
    doc.removeEventListener("keydown", onKeyDown);
  };
  const dismiss = () => {
    if (!active) return false;
    cleanup();
    close();
    return true;
  };
  const onMouseDown = (/** @type {MouseEvent} */ event) => {
    if (container && event.target instanceof Node && !container.contains(event.target)) {
      dismiss();
    }
  };
  const onKeyDown = (/** @type {KeyboardEvent} */ event) => {
    if (!active || event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    if (dismiss()) trigger?.focus();
  };

  doc.addEventListener("mousedown", onMouseDown);
  doc.addEventListener("keydown", onKeyDown);
  return cleanup;
}
