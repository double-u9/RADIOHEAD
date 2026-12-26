/** A click under the finger, like a knob that catches, on phones that can. */
export function tick() {
  if (!navigator.userActivation?.hasBeenActive) return; // browsers refuse it before the first tap
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate?.(8);
}
