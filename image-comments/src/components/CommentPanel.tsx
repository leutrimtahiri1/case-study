import {
  autoUpdate,
  flip,
  limitShift,
  offset,
  shift,
  size,
  useFloating,
} from "@floating-ui/react-dom";
import { ReactNode, Ref } from "react";
import { PANEL_GAP, PanelSide, VIEWPORT_MARGIN } from "../utils/positioning";

// The distance to keep from each edge of the screen
const padding = {
  top: VIEWPORT_MARGIN,
  right: VIEWPORT_MARGIN,
  bottom: 72, // Leaves the zoom controls uncovered
  left: VIEWPORT_MARGIN,
};

type Props = {
  pin: HTMLElement;
  side: PanelSide;
  width: number;
  label: string;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
};

/**
 * A floating card attached to a pin. We decide which side it's on (see
 * `choosePanelSide`), then Floating UI keeps it next to the pin, and moves it up
 * or down to stay on screen.
 */
export function CommentPanel({
  pin,
  side,
  width,
  label,
  children,
  ref,
}: Props) {
  const { refs, floatingStyles } = useFloating({
    placement: `${side}-start`,
    strategy: "fixed",
    elements: { reference: pin },
    // Follow the pin on every frame, including during zoom transitions
    whileElementsMounted: (reference, floating, update) =>
      autoUpdate(reference, floating, update, { animationFrame: true }),
    middleware: [
      offset(PANEL_GAP),
      side === "bottom" && flip({ padding }),
      shift({ padding, limiter: limitShift() }),
      // Long threads scroll instead of overflowing the screen
      size({
        padding,
        apply({ availableHeight, elements }) {
          elements.floating.style.maxHeight = `${Math.max(availableHeight, 160)}px`;
        },
      }),
    ],
  });

  return (
    <div
      ref={refs.setFloating}
      className="panel"
      role="dialog"
      aria-label={label}
      data-side={side}
      style={{ ...floatingStyles, width }}
    >
      <div ref={ref} className="panel-content">
        {children}
      </div>
    </div>
  );
}
