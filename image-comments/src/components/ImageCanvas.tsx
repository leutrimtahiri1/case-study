import { createThreadId } from "@liveblocks/core";
import { useStatus } from "@liveblocks/react";
import { Thread } from "@liveblocks/react-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { IMAGE } from "../config";
import { useCanvasTransform } from "../hooks/useCanvasTransform";
import { useImageThreads } from "../hooks/useImageThreads";
import { Point, toImagePoint, toScreenPoint } from "../utils/coordinates";
import { choosePanelSide, getPanelWidth } from "../utils/positioning";
import { CanvasImage } from "./CanvasImage";
import { CommentPanel } from "./CommentPanel";
import { DraftComposer } from "./DraftComposer";
import { StatusBanner } from "./StatusBanner";
import { ThreadPin } from "./ThreadPin";
import { ZoomControls } from "./ZoomControls";

/**
 * The thread whose panel is open. New threads get their ID before they exist, so
 * once saved, the composer is replaced by the thread that has the same ID.
 */
type ActiveThread = { id: string; newAnchor?: Point };

export function ImageCanvas() {
  const {
    canvasRef,
    viewport,
    imageRect,
    zoom,
    isAnimated,
    panBy,
    zoomIn,
    zoomOut,
    resetView,
  } = useCanvasTransform(IMAGE);
  const {
    threads,
    isSynced,
    isLoading,
    error,
    showSavedThread,
    forgetSavedThread,
  } = useImageThreads();
  const isConnected = useStatus() === "connected";

  const [active, setActive] = useState<ActiveThread | null>(null);
  const [activePin, setActivePin] = useState<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const thread = threads.find(({ id }) => id === active?.id);
  const anchor = thread?.metadata ?? active?.newAnchor;
  // A failed comment can turn out to be saved, and appear while its text is being
  // changed. Keep the composer until it has been sent, so that nothing is lost.
  const isComposing = !thread || Boolean(active?.newAnchor);

  /** Closes the panel, unless that would discard text that wasn't sent. */
  const closePanel = useCallback(() => {
    // Composers only enable their submit button when there is something to send
    const unsent = panelRef.current?.querySelector(
      ".lb-composer:has([type=submit]:enabled), [data-sending]"
    );
    if (unsent) {
      unsent.querySelector<HTMLElement>("[contenteditable=true]")?.focus();
      return false;
    }
    setActive(null);
    return true;
  }, []);

  /** Closes the panel and discards its text, unless it's still being saved. */
  const discardPanel = useCallback(() => {
    // Closing now would hide the error if saving fails
    if (!panelRef.current?.querySelector("[data-sending]")) setActive(null);
  }, []);

  const openThread = useCallback(
    (id: string) => {
      if (closePanel()) setActive({ id });
    },
    [closePanel]
  );

  const handleImageClick = (screenPoint: Point, displayedRect: DOMRect) => {
    // The first click outside of a panel only closes it
    if (anchor) {
      closePanel();
      return;
    }
    setActive({
      id: createThreadId(),
      newAnchor: toImagePoint(screenPoint, displayedRect),
    });
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Menus inside of the panel handle Escape first, and prevent its default
      if (event.key === "Escape" && !event.defaultPrevented) discardPanel();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [discardPanel]);

  return (
    <main
      ref={canvasRef}
      className="canvas"
      onClick={(event) => {
        if (event.target === event.currentTarget) closePanel();
      }}
    >
      {imageRect && (
        <div
          className="stage"
          data-animated={isAnimated || undefined}
          style={{
            // Resized rather than scaled, so that pins keep the same size
            width: imageRect.width,
            height: imageRect.height,
            transform: `translate(${imageRect.left}px, ${imageRect.top}px)`,
          }}
        >
          <CanvasImage onDrag={panBy} onClick={handleImageClick} />
          {threads.map((thread) => (
            <ThreadPin
              key={thread.id}
              ref={thread.id === active?.id ? setActivePin : undefined}
              anchor={thread.metadata}
              thread={thread}
              isActive={thread.id === active?.id}
              onOpen={openThread}
            />
          ))}
          {active?.newAnchor && !thread && (
            <ThreadPin ref={setActivePin} anchor={active.newAnchor} isActive />
          )}
        </div>
      )}

      {active && anchor && activePin && viewport && imageRect && (
        <CommentPanel
          ref={panelRef}
          pin={activePin}
          label={isComposing ? "New comment" : "Comment thread"}
          width={getPanelWidth(viewport.width)}
          side={choosePanelSide({
            pinLeft: toScreenPoint(anchor, imageRect).x,
            imageRight: imageRect.left + imageRect.width,
            viewportWidth: viewport.width,
          })}
        >
          {!isComposing ? (
            <>
              <Thread
                thread={thread}
                showComposer={false}
                showResolveAction={false}
                showAttachments={false}
                showSubscription={false}
                onThreadDelete={({ id }) => {
                  forgetSavedThread(id);
                  setActive(null);
                }}
                // Edits are lost when offline, and Liveblocks ignores them until
                // it has received the comment, so don't offer them before that
                showActions={
                  isConnected && isSynced(thread.id) ? "hover" : false
                }
              />
              <DraftComposer
                key={`reply-${thread.id}`}
                threadId={thread.id}
                anchor={anchor}
                thread={thread}
                placeholder="Reply…"
                onSaved={showSavedThread}
              />
            </>
          ) : (
            <div className="new-comment">
              <DraftComposer
                key={`new-${active.id}`}
                threadId={active.id}
                anchor={anchor}
                placeholder="Add a comment…"
                autoFocus
                onSaved={(savedThread) => {
                  showSavedThread(savedThread);
                  setActive({ id: savedThread.id });
                }}
              />
              <button className="panel-cancel" onClick={discardPanel}>
                Cancel
              </button>
            </div>
          )}
        </CommentPanel>
      )}

      <StatusBanner isLoading={isLoading} hasLoadingError={Boolean(error)} />
      <ZoomControls
        zoom={zoom}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetView}
      />
    </main>
  );
}
