import type { ThreadData } from "@liveblocks/client";
import { useEffect, useState } from "react";
import { useThreads } from "@liveblocks/react";
import { isImagePoint } from "../utils/coordinates";
import { mergeThreads } from "../utils/mergeThreads";

/** Loads every thread that can be placed on the image. */
export function useImageThreads() {
  const {
    threads: allThreads = [],
    isLoading,
    error,
    hasFetchedAll,
    isFetchingMore,
    fetchMore,
    fetchMoreError,
  } = useThreads();
  // Live updates can take a few seconds to arrive, so the current user's own
  // comments are shown from the server's response until they do
  const [savedThreads, setSavedThreads] = useState<ThreadData[]>([]);

  // Threads are paginated, but every pin should be visible on the image
  useEffect(() => {
    if (hasFetchedAll === false && !isFetchingMore && !fetchMoreError) {
      fetchMore();
    }
  }, [hasFetchedAll, isFetchingMore, fetchMore, fetchMoreError]);

  const liveThreads = allThreads.filter(({ metadata }) =>
    isImagePoint(metadata)
  );
  const invalidCount = allThreads.length - liveThreads.length;

  useEffect(() => {
    if (invalidCount > 0) {
      console.warn(
        `Skipped ${invalidCount} thread(s) with an invalid position.`
      );
    }
  }, [invalidCount]);

  const { threads, pending } = mergeThreads(liveThreads, savedThreads);
  if (pending.length !== savedThreads.length) {
    // Forget the ones that caught up, so they can't outlive being deleted
    setSavedThreads(pending);
  }

  const forgetSavedThread = (threadId: string) =>
    setSavedThreads((saved) => saved.filter(({ id }) => id !== threadId));

  return {
    threads,
    /** Whether Liveblocks has the latest version of a thread. */
    isSynced: (threadId: string) => !pending.some(({ id }) => id === threadId),
    isLoading,
    error: error ?? fetchMoreError,
    showSavedThread: (thread: ThreadData) => {
      forgetSavedThread(thread.id);
      setSavedThreads((saved) => [...saved, thread]);
    },
    forgetSavedThread,
  };
}
