import { PointerEvent, useRef, useState } from "react";
import { IMAGE } from "../config";
import type { Point } from "../utils/coordinates";

// Hands are never perfectly still, so small movements still count as clicks
const DRAG_THRESHOLD_PX = 4;

type Gesture = {
  pointerId: number;
  start: Point;
  last: Point;
  isDragging: boolean;
};

type Props = {
  onDrag: (deltaX: number, deltaY: number) => void;
  /** Called with the click's screen position and the image's displayed bounds. */
  onClick: (screenPoint: Point, imageRect: DOMRect) => void;
};

/** The image itself, which can be clicked or dragged. */
export function CanvasImage({ onDrag, onClick }: Props) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    "loading"
  );
  const [attempt, setAttempt] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  // A ref, because tracking the pointer doesn't need to render anything
  const gestureRef = useRef<Gesture | null>(null);

  const handlePointerDown = (event: PointerEvent<HTMLImageElement>) => {
    // Ignore right clicks and additional fingers
    if (event.button !== 0 || !event.isPrimary) return;

    // Keep receiving events when the pointer leaves the image or the window
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    gestureRef.current = {
      pointerId: event.pointerId,
      start: point,
      last: point,
      isDragging: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLImageElement>) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== event.pointerId) return;

    if (!gesture.isDragging) {
      const distance = Math.hypot(
        event.clientX - gesture.start.x,
        event.clientY - gesture.start.y
      );
      if (distance < DRAG_THRESHOLD_PX) return;

      gesture.isDragging = true;
      setIsDragging(true);
    }

    onDrag(event.clientX - gesture.last.x, event.clientY - gesture.last.y);
    gesture.last = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: PointerEvent<HTMLImageElement>) => {
    const gesture = gestureRef.current;
    if (gesture?.pointerId !== event.pointerId) return;

    endGesture();
    if (!gesture.isDragging) {
      onClick(gesture.start, event.currentTarget.getBoundingClientRect());
    }
  };

  // Also called when the browser cancels the gesture, which is never a click
  const endGesture = () => {
    gestureRef.current = null;
    setIsDragging(false);
  };

  if (status === "error") {
    return (
      <div className="image-message" role="alert">
        <p>The image couldn’t be loaded.</p>
        <button
          className="button"
          onClick={() => {
            setStatus("loading");
            setAttempt(attempt + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      {status === "loading" && (
        <div className="image-message" role="status">
          Loading image…
        </div>
      )}
      <img
        className="canvas-image"
        // A new URL makes the browser request the image again after an error
        src={attempt > 0 ? `${IMAGE.src}?attempt=${attempt}` : IMAGE.src}
        alt={IMAGE.alt}
        draggable={false}
        data-loaded={status === "loaded" || undefined}
        data-dragging={isDragging || undefined}
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={endGesture}
      />
    </>
  );
}
