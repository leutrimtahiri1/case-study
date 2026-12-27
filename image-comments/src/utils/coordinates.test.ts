import { describe, expect, it } from "vitest";
import {
  clampPan,
  FITTED_VIEW,
  getFittedSize,
  getImageRect,
  isImagePoint,
  MAX_ZOOM,
  MIN_ZOOM,
  toImagePoint,
  toScreenPoint,
  zoomAround,
} from "./coordinates";

const image = { width: 1080, height: 1350 };
const viewport = { width: 1280, height: 800 };

describe("coordinate conversion", () => {
  it("converts a click into a position relative to the image", () => {
    const rect = { left: 100, top: 50, width: 400, height: 500 };
    expect(toImagePoint({ x: 300, y: 175 }, rect)).toEqual({ x: 0.5, y: 0.25 });
  });

  it.each([
    ["fitted", FITTED_VIEW],
    ["zoomed in", { zoom: 3, pan: { x: 0, y: 0 } }],
    ["zoomed out and panned", { zoom: 0.5, pan: { x: -220, y: 90 } }],
    ["zoomed in and panned", { zoom: 4.2, pan: { x: 310, y: -475 } }],
  ])("maps a point back to where it was clicked when %s", (_, view) => {
    const rect = getImageRect(image, viewport, view);
    const click = { x: rect.left + 37, y: rect.top + 81 };
    const result = toScreenPoint(toImagePoint(click, rect), rect);

    expect(result.x).toBeCloseTo(click.x);
    expect(result.y).toBeCloseTo(click.y);
  });

  it("rejects missing, non-numeric and pixel-based metadata", () => {
    expect(isImagePoint({ x: 0, y: 1 })).toBe(true);
    expect(isImagePoint({ x: 412, y: 230 })).toBe(false);
    expect(isImagePoint({ x: 0.5 })).toBe(false);
    expect(isImagePoint({ x: NaN, y: 0.5 })).toBe(false);
  });
});

describe("fitting and panning", () => {
  it.each([
    viewport,
    { width: 375, height: 812 },
    { width: 2560, height: 600 },
  ])("fits and centres the image in $width x $height", (viewport) => {
    const size = getFittedSize(image, viewport);
    const rect = getImageRect(image, viewport, FITTED_VIEW);

    expect(size.width).toBeLessThan(viewport.width);
    expect(size.height).toBeLessThan(viewport.height);
    expect(size.width / size.height).toBeCloseTo(image.width / image.height);
    expect(rect.left + rect.width / 2).toBeCloseTo(viewport.width / 2);
    expect(rect.top + rect.height / 2).toBeCloseTo(viewport.height / 2);
  });

  it("keeps part of the image on screen", () => {
    const view = clampPan(
      { zoom: 1, pan: { x: 99999, y: -99999 } },
      image,
      viewport
    );
    const rect = getImageRect(image, viewport, view);

    expect(rect.left).toBeCloseTo(viewport.width - 80);
    expect(rect.top + rect.height).toBeCloseTo(80);
  });
});

describe("zooming", () => {
  it.each([
    ["the viewport's centre", { x: 0, y: 0 }],
    ["the cursor", { x: 130, y: -75 }],
  ])("keeps the image point under %s in place", (_, focalPoint) => {
    const before = { zoom: 1.5, pan: { x: 40, y: -60 } };
    const after = zoomAround(before, 3, focalPoint);
    const screenPoint = {
      x: viewport.width / 2 + focalPoint.x,
      y: viewport.height / 2 + focalPoint.y,
    };
    const pointBefore = toImagePoint(
      screenPoint,
      getImageRect(image, viewport, before)
    );
    const pointAfter = toImagePoint(
      screenPoint,
      getImageRect(image, viewport, after)
    );

    expect(pointAfter.x).toBeCloseTo(pointBefore.x);
    expect(pointAfter.y).toBeCloseTo(pointBefore.y);
  });

  it("stays within the zoom limits", () => {
    const centre = { x: 0, y: 0 };
    expect(zoomAround(FITTED_VIEW, 100, centre).zoom).toBe(MAX_ZOOM);
    expect(zoomAround(FITTED_VIEW, 0.01, centre).zoom).toBe(MIN_ZOOM);
  });
});
