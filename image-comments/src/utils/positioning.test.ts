import { describe, expect, it } from "vitest";
import { choosePanelSide, getPanelWidth } from "./positioning";

describe("choosePanelSide", () => {
  // A 600px wide image centred on a 1400px wide screen
  const desktop = { imageRight: 1000, viewportWidth: 1400 };

  it("opens to the right by default", () => {
    expect(choosePanelSide({ ...desktop, pinLeft: 420 })).toBe("right");
  });

  it("opens inwards near the image's right edge, even with space beyond it", () => {
    // The panel would end at 1318px: past the image, but still on screen
    expect(choosePanelSide({ ...desktop, pinLeft: 950 })).toBe("left");
  });

  it("flips exactly when the panel would cross the image's edge", () => {
    // 40px pin + 8px gap + 320px panel = 368px
    expect(choosePanelSide({ ...desktop, pinLeft: 632 })).toBe("right");
    expect(choosePanelSide({ ...desktop, pinLeft: 633 })).toBe("left");
  });

  it("uses the screen's edge when the image extends past it", () => {
    const zoomedIn = { imageRight: 3000, viewportWidth: 1400 };
    expect(choosePanelSide({ ...zoomedIn, pinLeft: 700 })).toBe("right");
    expect(choosePanelSide({ ...zoomedIn, pinLeft: 1200 })).toBe("left");
  });

  it("crosses the image's edge when opening inwards would be cut off", () => {
    expect(
      choosePanelSide({ pinLeft: 200, imageRight: 400, viewportWidth: 700 })
    ).toBe("right");
  });

  it("opens below when neither side has room", () => {
    expect(
      choosePanelSide({ pinLeft: 180, imageRight: 359, viewportWidth: 375 })
    ).toBe("bottom");
  });

  it("keeps the panel narrower than small screens", () => {
    expect(getPanelWidth(1400)).toBe(320);
    expect(getPanelWidth(300)).toBe(280);
  });
});
