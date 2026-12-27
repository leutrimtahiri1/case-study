export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Rect = { left: number; top: number; width: number; height: number };

/**
 * The user's local view of the image. It is never sent to Liveblocks.
 * `zoom` is relative to the fitted size (1 = fit to screen) and `pan` is how far
 * the image's centre is from the viewport's centre, in pixels.
 */
export type View = { zoom: number; pan: Point };

export const FITTED_VIEW: View = { zoom: 1, pan: { x: 0, y: 0 } };
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 5;

// How much of the image must stay on screen, so it can always be dragged back
const MIN_VISIBLE_PX = 80;

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Screen position -> position within the image, from 0 to 1 on each axis. */
export function toImagePoint(screenPoint: Point, imageRect: Rect): Point {
  return {
    x: clamp((screenPoint.x - imageRect.left) / imageRect.width, 0, 1),
    y: clamp((screenPoint.y - imageRect.top) / imageRect.height, 0, 1),
  };
}

/** Position within the image, from 0 to 1 on each axis -> screen position. */
export function toScreenPoint(imagePoint: Point, imageRect: Rect): Point {
  return {
    x: imageRect.left + imagePoint.x * imageRect.width,
    y: imageRect.top + imagePoint.y * imageRect.height,
  };
}

/** Guards against threads whose metadata is missing or in another format. */
export function isImagePoint(value: Partial<Point>): value is Point {
  return [value.x, value.y].every(
    (coordinate) =>
      typeof coordinate === "number" && coordinate >= 0 && coordinate <= 1
  );
}

/** The largest size with the image's proportions that fits in the viewport. */
export function getFittedSize(image: Size, viewport: Size): Size {
  // Leave more room around the image on larger screens
  const margin = clamp(
    Math.min(viewport.width, viewport.height) * 0.05,
    16,
    48
  );
  const scale = Math.min(
    (viewport.width - 2 * margin) / image.width,
    (viewport.height - 2 * margin) / image.height
  );

  return { width: image.width * scale, height: image.height * scale };
}

/** Where the image is displayed, relative to the viewport's top left corner. */
export function getImageRect(image: Size, viewport: Size, view: View): Rect {
  const fitted = getFittedSize(image, viewport);
  const width = fitted.width * view.zoom;
  const height = fitted.height * view.zoom;

  return {
    left: viewport.width / 2 + view.pan.x - width / 2,
    top: viewport.height / 2 + view.pan.y - height / 2,
    width,
    height,
  };
}

/** Limits panning so that part of the image always stays on screen. */
export function clampPan(view: View, image: Size, viewport: Size): View {
  const { width, height } = getImageRect(image, viewport, view);
  const maxX = (viewport.width + width) / 2 - Math.min(MIN_VISIBLE_PX, width);
  const maxY =
    (viewport.height + height) / 2 - Math.min(MIN_VISIBLE_PX, height);

  return {
    zoom: view.zoom,
    pan: {
      x: clamp(view.pan.x, -maxX, maxX),
      y: clamp(view.pan.y, -maxY, maxY),
    },
  };
}

/**
 * Zooms while keeping whatever is under `focalPoint` in place. Like `pan`, the
 * focal point is relative to the viewport's centre, so (0, 0) zooms around it.
 *
 * The vector from the focal point to the image's centre grows by the same ratio
 * as the image does, which gives us the new centre.
 */
export function zoomAround(
  view: View,
  nextZoom: number,
  focalPoint: Point
): View {
  const zoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
  const ratio = zoom / view.zoom;

  return {
    zoom,
    pan: {
      x: focalPoint.x + (view.pan.x - focalPoint.x) * ratio,
      y: focalPoint.y + (view.pan.y - focalPoint.y) * ratio,
    },
  };
}
