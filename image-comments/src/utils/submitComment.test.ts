import type { CommentData, ThreadData } from "@liveblocks/client";
import { describe, expect, it, vi } from "vitest";
import { submitComment } from "./submitComment";

const createBody = (text: string) => ({
  version: 1 as const,
  content: [{ type: "paragraph" as const, children: [{ text }] }],
});

const comment = { threadId: "th_1", commentId: "cm_1", body: createBody("Hi") };
const savedComment = {
  id: "cm_1",
  body: comment.body,
  createdAt: new Date(2),
} as CommentData;

// Only has the fields that `submitComment` uses
function createThread(...comments: { id: string; body?: unknown }[]) {
  return { id: "th_1", updatedAt: new Date(1), comments } as ThreadData;
}

const other = { id: "cm_0" };
const newThread = { ...comment, anchor: { x: 0.25, y: 0.75 } };
const reply = { ...newThread, thread: createThread(other) };

function createFakeRoom(savedThread?: ThreadData) {
  return {
    getThread: vi.fn().mockResolvedValue({ thread: savedThread }),
    createThread: vi.fn(),
    createComment: vi.fn(),
    editComment: vi.fn(),
  };
}

const networkError = new TypeError("Failed to fetch");

describe("submitComment", () => {
  it("returns the created thread without requesting it again", async () => {
    const room = createFakeRoom();
    const created = createThread(savedComment);
    room.createThread.mockResolvedValue(created);
    room.getThread.mockRejectedValue(networkError);

    expect(await submitComment(room, newThread, false)).toBe(created);
    expect(room.createThread).toHaveBeenCalledExactlyOnceWith({
      ...comment,
      metadata: newThread.anchor,
    });
    expect(room.getThread).not.toHaveBeenCalled();
  });

  it("adds the created reply to its thread without requesting it again", async () => {
    const room = createFakeRoom();
    room.createComment.mockResolvedValue(savedComment);
    room.getThread.mockRejectedValue(networkError);

    const thread = await submitComment(room, reply, false);

    expect(thread.comments).toEqual([other, savedComment]);
    expect(thread.updatedAt).toEqual(savedComment.createdAt);
    expect(room.createComment).toHaveBeenCalledExactlyOnceWith(comment);
    expect(room.createThread).not.toHaveBeenCalled();
    expect(room.getThread).not.toHaveBeenCalled();
  });

  it("rejects when saving fails, so the draft can be kept", async () => {
    const room = createFakeRoom();
    room.createThread.mockRejectedValue(networkError);
    room.createComment.mockRejectedValue(networkError);

    await expect(submitComment(room, newThread, false)).rejects.toThrow();
    await expect(submitComment(room, reply, false)).rejects.toThrow();
  });
});

describe("submitComment, when retrying", () => {
  it("creates the comment if the failed attempt was not saved", async () => {
    const room = createFakeRoom(createThread(other));
    room.createComment.mockResolvedValue(savedComment);
    await submitComment(room, reply, true);

    expect(room.createComment).toHaveBeenCalledExactlyOnceWith(comment);
  });

  it("does nothing if the same text was already saved", async () => {
    const saved = createThread(savedComment);
    const room = createFakeRoom(saved);

    expect(await submitComment(room, newThread, true)).toBe(saved);
    expect(room.createThread).not.toHaveBeenCalled();
    expect(room.editComment).not.toHaveBeenCalled();
  });

  it("updates the saved comment if its text was changed since", async () => {
    const room = createFakeRoom(createThread(other, savedComment));
    const changed = { ...reply, body: createBody("Hi again") };
    const edited = {
      id: "cm_1",
      body: changed.body,
      editedAt: new Date(2),
    } as CommentData;
    room.editComment.mockResolvedValue(edited);

    const thread = await submitComment(room, changed, true);

    expect(room.editComment).toHaveBeenCalledExactlyOnceWith({
      ...comment,
      body: changed.body,
    });
    expect(room.createComment).not.toHaveBeenCalled();
    expect(thread.comments).toEqual([other, edited]);
    expect(thread.updatedAt).toEqual(edited.editedAt);
  });

  it("does not create anything if it can't check what was saved", async () => {
    const room = createFakeRoom();
    room.getThread.mockRejectedValue(networkError);

    await expect(submitComment(room, reply, true)).rejects.toThrow();
    expect(room.createComment).not.toHaveBeenCalled();
  });
});
