import { Liveblocks } from "@liveblocks/node";
import { NextRequest, NextResponse } from "next/server";
import { ROOM_ID } from "../../../config";
import { NAMES } from "../../../database";

/**
 * Authenticating your Liveblocks application
 * https://liveblocks.io/docs/api-reference/authentication
 */

const USER_COOKIE = "demo-user";

export async function POST(request: NextRequest) {
  const secret = process.env.LIVEBLOCKS_SECRET_KEY;

  // `new Liveblocks()` throws when the key is missing or malformed, so check it
  // first to respond with something helpful. A 403 also stops the client from
  // retrying forever.
  if (!secret?.startsWith("sk_")) {
    console.error(
      "LIVEBLOCKS_SECRET_KEY is missing or invalid. Add it to .env.local and restart the server."
    );
    return new NextResponse("Comments are not configured", { status: 403 });
  }

  const liveblocks = new Liveblocks({ secret });
  const userIndex = getUserIndex(request.cookies.get(USER_COOKIE)?.value);

  // Create a session for the current user (access token auth)
  const session = liveblocks.prepareSession(`user-${userIndex}`, {
    userInfo: {
      name: NAMES[userIndex],
      avatar: `https://liveblocks.io/avatars/avatar-${userIndex}.png`,
    },
  });
  session.allow(ROOM_ID, ["*:write"]);

  // Authorize the user and return the result
  const { status, body } = await session.authorize();
  const response = new NextResponse(body, { status });

  // Stay the same user across refreshes, as only authors can edit their comments
  response.cookies.set(USER_COOKIE, String(userIndex), {
    httpOnly: true,
    sameSite: "lax",
  });
  return response;
}

/** Reuses the demo user from the cookie, or picks a random one. */
function getUserIndex(cookie: string | undefined) {
  const userIndex = Number(cookie);

  return cookie && NAMES[userIndex]
    ? userIndex
    : Math.floor(Math.random() * NAMES.length);
}
