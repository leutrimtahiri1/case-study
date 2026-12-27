import type { CommentBody, ThreadData } from "@liveblocks/client";
import type { useRoom } from "@liveblocks/react";
import type { Point } from "./coordinates";

// Only the methods used here, which makes this easy to test with a fake room
type CommentsRoom = Pick<
  NonNullable<ReturnType<typeof useRoom>>,
  "getThread" | "createThread" | "createComment" | "editComment"
>;

export type CommentDraft = {
  threadId: string;
  commentId: string;
  body: CommentBody;
  /** Where the thread is, or should be created. */
  anchor: Point;
  /** The thread to reply to. Omitted when creating a new one. */
  thread?: ThreadData;
};

/**
 * Creates a thread or a reply, and returns the updated thread. Only rejects if
 * the comment may not have been saved: the result comes from the response itself,
 * as loading it separately could fail even though saving worked.
 *
 * `useCreateThread` and `useCreateComment` can't be awaited and generate new IDs
 * on every call, so retrying with them could post the same comment twice.
 * Here, the IDs belong to the draft and stay the same across retries.
 */
export async function submitComment(
  room: CommentsRoom,
  draft: CommentDraft,
  isRetry: boolean
): Promise<ThreadData> {
  const { threadId, commentId, body, anchor, thread } = draft;

  if (isRetry) {
    // The failed attempt may have been saved even though its response was lost
    const { thread: savedThread } = await room.getThread(threadId);
    if (savedThread?.comments.some(({ id }) => id === commentId)) {
      return updateSavedComment(room, savedThread, draft);
    }
  }

  if (!thread) {
    return room.createThread({ threadId, commentId, body, metadata: anchor });
  }

  const reply = await room.createComment({ threadId, commentId, body });
  return {
    ...thread,
    updatedAt: reply.createdAt,
    comments: [...thread.comments, reply],
  };
}

/** Applies the draft's text to its saved comment, if it changed since. */
async function updateSavedComment(
  room: CommentsRoom,
  thread: ThreadData,
  { threadId, commentId, body }: CommentDraft
): Promise<ThreadData> {
  const saved = thread.comments.find(({ id }) => id === commentId);
  if (JSON.stringify(saved?.body) === JSON.stringify(body)) return thread;

  const edited = await room.editComment({ threadId, commentId, body });
  return {
    ...thread,
    updatedAt: edited.editedAt ?? thread.updatedAt,
    comments: thread.comments.map((comment) =>
      comment.id === commentId ? edited : comment
    ),
  };
}
