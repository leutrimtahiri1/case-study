// @vitest-environment jsdom
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCanvasTransform } from "./useCanvasTransform";

function TestCanvas() {
  const { canvasRef, imageRect, zoom } = useCanvasTransform({
    width: 100,
    height: 100,
  });

  return (
    <main ref={canvasRef}>
      <div className="stage">
        <img />
        <button className="pin" />
      </div>
      <div className="panel">
        <p />
      </div>
      <div className="zoom-controls">
        <button />
      </div>
      <output>{JSON.stringify({ imageRect, zoom })}</output>
    </main>
  );
}

let container: HTMLElement;
let root: Root;

const getView = () => container.querySelector("output")!.textContent;

/** Returns whether the canvas handled the event instead of the browser. */
function scroll(selector: string, init?: WheelEventInit) {
  const event = new WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    deltaY: 20,
    ...init,
  });
  act(() => void container.querySelector(selector)!.dispatchEvent(event));
  return event.defaultPrevented;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    }
  );
  // jsdom has no layout, so give the canvas a size
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);

  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  act(() => root.render(<TestCanvas />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(["main", ".stage img", ".pin"])("pans and zooms over %s", (target) => {
  const initialView = getView();
  expect(scroll(target)).toBe(true);
  const pannedView = getView();
  expect(pannedView).not.toBe(initialView);

  expect(scroll(target, { ctrlKey: true })).toBe(true);
  expect(getView()).not.toBe(pannedView);
});

it.each([".panel p", ".zoom-controls button"])(
  "leaves scrolling over %s to the browser",
  (target) => {
    const initialView = getView();

    expect(scroll(target)).toBe(false);
    expect(scroll(target, { ctrlKey: true })).toBe(false);
    expect(getView()).toBe(initialView);
  }
);
