// cropClip returns the screenshot clip for one component: its own box grown by `margin` pixels on every side, so the
// backdrop edge around it is in the capture, and cut to the viewport. Playwright takes page coordinates, which for a
// viewport capture (not full page) are the viewport's. The helper has no Playwright import, so `node --test` can run it.
export type ClipBox = { x: number; y: number; width: number; height: number };

export function cropClip(box: ClipBox, margin: number, viewport: { width: number; height: number }): ClipBox {
  const left = Math.max(0, box.x - margin);
  const top = Math.max(0, box.y - margin);
  const right = Math.min(viewport.width, box.x + box.width + margin);
  const bottom = Math.min(viewport.height, box.y + box.height + margin);
  return { x: left, y: top, width: right - left, height: bottom - top };
}
