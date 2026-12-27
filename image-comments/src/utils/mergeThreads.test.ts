import type { ThreadData } from "@liveblocks/client";
import { describe, expect, it } from "vitest";
import { mergeThreads } from "./mergeThreads";

const thread = (id: string, minute: number) =>
  ({ id, updatedAt: new Date(2026, 0, 1, 0, minute) }) as ThreadData;

describe("mergeThreads", () => {
  it("shows every saved thread until its live version arrives", () => {
    const live = [thread("a", 0)];
    const saved = [thread("b", 1), thread("c", 2)];

    expect(mergeThreads(live, saved)).toEqual({
      threads: [...live, ...saved],
      pending: saved,
    });
  });

  it("prefers a saved thread with a newer reply, without duplicating it", () => {
    const saved = [thread("a", 5)];

    expect(mergeThreads([thread("a", 0)], saved).threads).toEqual(saved);
  });

  it("drops saved threads once the live version has caught up", () => {
    const live = [thread("a", 5)];

    expect(mergeThreads(live, [thread("a", 5)])).toEqual({
      threads: live,
      pending: [],
    });
  });
});
