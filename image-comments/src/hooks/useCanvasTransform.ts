import { useEffect, useState } from "react";
import {
  clampPan,
  FITTED_VIEW,
  getImageRect,
  Size,
  View,
  zoomAround,
} from "../utils/coordinates";

const ZOOM_STEP = 1.25;
const WHEEL_ZOOM_SPEED = 0.01;

/** Tracks how the current user is viewing the image: its zoom and position. */
export function useCanvasTransform(image: Size) {
  const [canvas, setCanvas] = useState<HTMLElement | null>(null);
  const [viewport, setViewport] = useState<Size | null>(null);
  const [view, setView] = useState<View>(FITTED_VIEW);
  // Button zooms are animated, but dragging and scrolling must follow the pointer
  const [isAnimated, setIsAnimated] = useState(false);

  useEffect(() => {
    if (!canvas) return;

    const observer = new ResizeObserver(() => {
      setIsAnimated(false);
      setViewport({ width: canvas.clientWidth, height: canvas.clientHeight });
    });
    observer.observe(canvas);

    return () => observer.disconnect();
  }, [canvas]);

  useEffect(() => {
    if (!canvas) return;

    const handleWheel = (event: WheelEvent) => {
      // Let comment panels and controls scroll by themselves
      const target = event.target as Element;
      if (target !== canvas && !target.closest(".stage")) return;

      event.preventDefault();
      setIsAnimated(false);

      // Browsers report trackpad pinches as wheel events with `ctrlKey` set
      if (event.ctrlKey || event.metaKey) {
        const bounds = canvas.getBoundingClientRect();
        const cursor = {
          x: event.clientX - bounds.left - bounds.width / 2,
          y: event.clientY - bounds.top - bounds.height / 2,
        };
        const factor = Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED);
        setView((view) => zoomAround(view, view.zoom * factor, cursor));
      } else {
        const { deltaX, deltaY } = event;
        setView(({ zoom, pan }) => ({
          zoom,
          pan: { x: pan.x - deltaX, y: pan.y - deltaY },
        }));
      }
    };

    // React's `onWheel` is passive, so it can't stop the browser's own zoom
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [canvas]);

  // Adjusting state while rendering keeps an out-of-bounds view off the screen:
  // https://react.dev/reference/react/useState#storing-information-from-previous-renders
  if (viewport) {
    const clamped = clampPan(view, image, viewport);
    if (clamped.pan.x !== view.pan.x || clamped.pan.y !== view.pan.y) {
      setView(clamped);
    }
  }

  const zoomBy = (factor: number) => {
    setIsAnimated(true);
    setView((view) => zoomAround(view, view.zoom * factor, { x: 0, y: 0 }));
  };

  return {
    canvasRef: setCanvas,
    viewport,
    imageRect: viewport && getImageRect(image, viewport, view),
    zoom: view.zoom,
    isAnimated,
    panBy: (deltaX: number, deltaY: number) => {
      setIsAnimated(false);
      setView(({ zoom, pan }) => ({
        zoom,
        pan: { x: pan.x + deltaX, y: pan.y + deltaY },
      }));
    },
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    resetView: () => {
      setIsAnimated(true);
      setView(FITTED_VIEW);
    },
  };
}
