import { useEditComment, useErrorListener, useStatus } from "@liveblocks/react";
import { useState } from "react";

type FailedAction = { message: string; retry?: () => void };

type Props = { isLoading: boolean; hasLoadingError: boolean };

/** Tells users when comments are unavailable, and what they can do about it. */
export function StatusBanner({ isLoading, hasLoadingError }: Props) {
  const status = useStatus();
  const editComment = useEditComment();
  const [failedAction, setFailedAction] = useState<FailedAction | null>(null);

  // Liveblocks has already reverted these changes when it reports them. New
  // comments and replies are handled by `DraftComposer` instead.
  useErrorListener(({ context }) => {
    switch (context.type) {
      case "EDIT_COMMENT_ERROR": {
        const { threadId, commentId, body } = context;
        setFailedAction({
          message: "Your edit wasn’t saved.",
          retry: () => editComment({ threadId, commentId, body }),
        });
        break;
      }
      case "DELETE_COMMENT_ERROR":
        setFailedAction({ message: "The comment couldn’t be deleted." });
        break;
      case "ADD_REACTION_ERROR":
      case "REMOVE_REACTION_ERROR":
        setFailedAction({ message: "Your reaction wasn’t saved." });
        break;
    }
  });

  if (hasLoadingError || status === "disconnected") {
    return (
      <div className="banner" role="alert">
        Comments are unavailable right now.
        <button className="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }

  if (failedAction) {
    const { message, retry } = failedAction;
    return (
      <div className="banner" role="alert">
        {message}
        {retry && (
          <button
            className="button"
            onClick={() => {
              setFailedAction(null);
              retry();
            }}
          >
            Try again
          </button>
        )}
        <button
          className="button button-secondary"
          onClick={() => setFailedAction(null)}
        >
          Dismiss
        </button>
      </div>
    );
  }

  if (status === "reconnecting") {
    return (
      <div className="banner" role="status">
        Connection lost. Reconnecting…
      </div>
    );
  }

  return isLoading ? (
    <div className="banner" role="status">
      Loading comments…
    </div>
  ) : null;
}
