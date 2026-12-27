import type { ThreadData } from "@liveblocks/client";
import { CommentPin } from "@liveblocks/react-ui";
import { memo, Ref } from "react";
import type { Point } from "../utils/coordinates";
import { PIN_SIZE } from "../utils/positioning";

type Props = {
  /** Where the pin's top left corner points to, from 0 to 1 on each axis. */
  anchor: Point;
  thread?: ThreadData;
  isActive: boolean;
  onOpen?: (threadId: string) => void;
  ref?: Ref<HTMLButtonElement>;
};

/**
 * A pin on the image. Being positioned in percentages of the image, it follows
 * its anchor by itself: it's memoized, so panning and zooming don't render it.
 */
export const ThreadPin = memo(function ThreadPin({
  anchor,
  thread,
  isActive,
  onOpen,
  ref,
}: Props) {
  return (
    <CommentPin
      ref={ref}
      className="pin"
      corner="top-left"
      size={PIN_SIZE}
      userId={thread?.comments[0]?.userId}
      style={{ left: `${anchor.x * 100}%`, top: `${anchor.y * 100}%` }}
      data-active={isActive || undefined}
      aria-label={thread ? "Open comment thread" : "New comment"}
      aria-expanded={isActive}
      onClick={() => thread && onOpen?.(thread.id)}
    />
  );
});
