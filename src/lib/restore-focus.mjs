/**
 * @param {{ preventDefault(): void }} event
 * @param {HTMLElement | null} opener
 */
export function restoreFocusToOpener(event, opener) {
  event.preventDefault();
  opener?.focus();
}
