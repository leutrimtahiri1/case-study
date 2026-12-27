/**
 * A dedicated room, so that threads from the original Liveblocks example (which
 * are positioned in screen pixels) never end up on the image.
 */
export const ROOM_ID = "image-comments:sample-infographic";

export const IMAGE = {
  src: "/sample-infographic.svg",
  alt: "Infographic of a stock portfolio, shown as a donut chart of seven holdings",
  width: 1080,
  height: 1350,
};
