import type { ThreadData } from "@liveblocks/client";

/**
 * Combines live threads with ones that were just saved, preferring whichever is
 * newer. `pending` has the saved threads that the live ones don't include yet.
 */
export function mergeThreads(live: ThreadData[], saved: ThreadData[]) {
  const pending = saved.filter((savedThread) => {
    const liveThread = live.find(({ id }) => id === savedThread.id);
    return !liveThread || savedThread.updatedAt > liveThread.updatedAt;
  });
  const pendingIds = new Set(pending.map(({ id }) => id));

  return {
    threads: [...live.filter(({ id }) => !pendingIds.has(id)), ...pending],
    pending,
  };
}
