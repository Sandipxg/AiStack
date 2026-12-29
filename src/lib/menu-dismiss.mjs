/**
 * Dismiss a menu on an outside mouse press or Escape.
 * Only Escape restores focus, so an outside click keeps its normal focus behavior.
 * @param {Document} doc
 * @param {HTMLElement | null} container
 * @param {HTMLButtonElement | null} trigger
 * @param {() => void} close
 */
export function listenForMenuDismiss(doc, container, trigger, close) {
  const onMouseDown = (/** @type {MouseEvent} */ event) => {
    if (container && event.target instanceof Node && !container.contains(event.target)) {
      close();
    }
  };
  const onKeyDown = (/** @type {KeyboardEvent} */ event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    close();
    trigger?.focus();
  };

  doc.addEventListener("mousedown", onMouseDown);
  doc.addEventListener("keydown", onKeyDown);
  return () => {
    doc.removeEventListener("mousedown", onMouseDown);
    doc.removeEventListener("keydown", onKeyDown);
  };
}
