"use client";

import { RoomProvider } from "@liveblocks/react";
import { ImageCanvas } from "../components/ImageCanvas";
import { ROOM_ID } from "../config";

export default function Page() {
  return (
    <RoomProvider id={ROOM_ID}>
      <ImageCanvas />
    </RoomProvider>
  );
}
