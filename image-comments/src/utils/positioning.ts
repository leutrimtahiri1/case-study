export type PanelSide = "right" | "left" | "bottom";

export const PIN_SIZE = 40;
export const PANEL_GAP = 8; // Between the pin and its panel
export const VIEWPORT_MARGIN = 10; // Between the panel and the screen's edges
const MAX_PANEL_WIDTH = 320;

/** The panel is always narrower than the screen, even on small phones. */
export function getPanelWidth(viewportWidth: number) {
  return Math.min(MAX_PANEL_WIDTH, viewportWidth - 2 * VIEWPORT_MARGIN);
}

/**
 * Chooses which side of its pin a comment panel opens on.
 *
 * The panel opens to the right unless it would cross the image's right edge, in
 * which case it opens inwards. When the image is zoomed past the screen's edge,
 * the screen's edge is the limit instead.
 */
export function choosePanelSide({
  pinLeft,
  imageRight,
  viewportWidth,
}: {
  pinLeft: number;
  imageRight: number;
  viewportWidth: number;
}): PanelSide {
  const panelWidth = getPanelWidth(viewportWidth);
  const screenRight = viewportWidth - VIEWPORT_MARGIN;

  // Where the panel's outer edge would be on each side
  const rightEdge = pinLeft + PIN_SIZE + PANEL_GAP + panelWidth;
  const leftEdge = pinLeft - PANEL_GAP - panelWidth;

  if (rightEdge <= Math.min(imageRight, screenRight)) return "right";
  if (leftEdge >= VIEWPORT_MARGIN) return "left";

  // Opening inwards would be cut off, so crossing the image's edge is better
  if (rightEdge <= screenRight) return "right";

  // Neither side has room (e.g. on phones)
  return "bottom";
}
