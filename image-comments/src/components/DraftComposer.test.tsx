// @vitest-environment jsdom
import type { ThreadData } from "@liveblocks/client";
import { act, FormEvent, useState } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { submitComment } from "../utils/submitComment";
import { DraftComposer } from "./DraftComposer";

vi.mock("@liveblocks/react", () => ({ useRoom: () => ({}) }));
vi.mock("../utils/submitComment", () => ({ submitComment: vi.fn() }));

// Like the real composer, this only reads its default value when mounting, and
// clears itself on submit. A plain string stands in for the comment's body.
vi.mock("@liveblocks/react-ui", () => ({
  Composer: ({
    defaultValue = "",
    autoFocus = false,
    onComposerSubmit,
  }: {
    defaultValue?: string;
    autoFocus?: boolean;
    onComposerSubmit: (
      comment: { body: string },
      event: FormEvent<HTMLFormElement>
    ) => void;
  }) => {
    const [text, setText] = useState(defaultValue);
    return (
      <form
        onSubmit={(event) => {
          onComposerSubmit({ body: text }, event);
          setText("");
        }}
      >
        <button type="button" onClick={() => setText(`${text}+`)} />
        <output data-autofocus={autoFocus}>{text}</output>
      </form>
    );
  },
}));

const submit = vi.mocked(submitComment);
let container: HTMLElement;
let root: Root;

const getText = () => container.querySelector("output")?.textContent;
const type = () => act(() => container.querySelector("button")!.click());
const send = () =>
  act(async () => container.querySelector("form")!.requestSubmit());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  submit.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  ["a new comment", undefined],
  ["a reply", { id: "th_1" } as ThreadData],
])(
  "keeps the latest text of %s through repeated failures",
  async (_, thread) => {
    const onSaved = vi.fn();
    const anchor = { x: 0.5, y: 0.5 };
    const props = {
      threadId: "th_1",
      anchor,
      thread,
      placeholder: "",
      onSaved,
    };
    act(() => root.render(<DraftComposer {...props} />));
    submit.mockRejectedValue(new TypeError("Failed to fetch"));

    for (const expected of ["+", "++", "+++"]) {
      await type();
      await send();
      expect(getText()).toBe(expected);
      expect(container.querySelector("[role=alert]")).not.toBeNull();
      // The real composer can't be submitted before it has been focused
      expect(container.querySelector("[data-autofocus=true]")).not.toBeNull();
    }

    // Sending the same text again without changing it
    await send();
    expect(getText()).toBe("+++");

    submit.mockResolvedValue({ id: "th_1" } as ThreadData);
    await send();
    expect(getText()).toBe("");
    expect(container.querySelector("[role=alert]")).toBeNull();

    expect(onSaved).toHaveBeenCalledOnce();

    const drafts = submit.mock.calls.map(([, draft]) => draft);
    expect(drafts.map(({ body }) => body as unknown as string)).toEqual([
      "+",
      "++",
      "+++",
      "+++",
      "+++",
    ]);
    // Every attempt used the same IDs, and all but the first were retries
    expect(new Set(drafts.map(({ threadId }) => threadId)).size).toBe(1);
    expect(new Set(drafts.map(({ commentId }) => commentId)).size).toBe(1);
    expect(submit.mock.calls.map(([, , isRetry]) => isRetry)).toEqual([
      false,
      true,
      true,
      true,
      true,
    ]);
  }
);
