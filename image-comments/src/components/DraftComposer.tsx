import type { CommentBody, ThreadData } from "@liveblocks/client";
import { createCommentId } from "@liveblocks/core";
import { useRoom } from "@liveblocks/react";
import { Composer, ComposerSubmitComment } from "@liveblocks/react-ui";
import { FormEvent, useState } from "react";
import type { Point } from "../utils/coordinates";
import { submitComment } from "../utils/submitComment";

type Draft = {
  commentId: string;
  /** How many times it has been sent, including the current attempt. */
  attempts: number;
  status: "editing" | "sending" | "failed";
  body?: CommentBody;
};

type Props = {
  threadId: string;
  /** Where the thread is, or should be created. */
  anchor: Point;
  /** The thread to reply to. Omitted when creating a new one. */
  thread?: ThreadData;
  placeholder: string;
  autoFocus?: boolean;
  onSaved: (thread: ThreadData) => void;
};

const createDraft = (): Draft => ({
  commentId: createCommentId(),
  attempts: 0,
  status: "editing",
});

/** A Liveblocks composer that keeps what was written until it has been saved. */
export function DraftComposer({
  threadId,
  anchor,
  thread,
  placeholder,
  autoFocus,
  onSaved,
}: Props) {
  const room = useRoom();
  const [draft, setDraft] = useState(createDraft);

  const handleSubmit = async (
    { body }: ComposerSubmitComment,
    event: FormEvent<HTMLFormElement>
  ) => {
    // Replaces the default behavior, which would discard the text on failure
    event.preventDefault();

    const { commentId } = draft;
    const attempts = draft.attempts + 1;
    setDraft({ commentId, attempts, status: "sending", body });

    try {
      const savedThread = await submitComment(
        room,
        { threadId, commentId, body, anchor, thread },
        attempts > 1
      );
      onSaved(savedThread);
      setDraft(createDraft());
    } catch (error) {
      console.error("Could not save the comment", error);
      setDraft({ commentId, attempts, status: "failed", body });
    }
  };

  return (
    <div
      className="draft"
      data-sending={draft.status === "sending" || undefined}
    >
      {draft.status === "failed" && (
        <p className="draft-error" role="alert">
          Your comment wasn’t saved. Check your connection, then send it again.
        </p>
      )}
      <Composer
        // The composer clears itself on submit, and its text can only be set when
        // mounting. A new key for each attempt brings the latest text back.
        key={`${draft.commentId}-${draft.attempts}`}
        defaultValue={draft.body}
        onComposerSubmit={handleSubmit}
        disabled={draft.status === "sending"}
        // Until it has been focused, the composer treats restored text as empty,
        // so it couldn't be sent again
        autoFocus={autoFocus || draft.attempts > 0}
        showAttachments={false}
        overrides={{ COMPOSER_PLACEHOLDER: placeholder }}
      />
    </div>
  );
}
