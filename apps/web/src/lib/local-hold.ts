import "server-only";

import { cookies } from "next/headers";

const HOLD_COOKIE = "tp_local_hold";

export async function saveLocalHold(cartId: string): Promise<void> {
  const jar = await cookies();
  jar.set(HOLD_COOKIE, cartId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearLocalHold(): Promise<void> {
  const jar = await cookies();
  jar.delete(HOLD_COOKIE);
}

export async function cartOnHold(cartId: string): Promise<boolean> {
  const jar = await cookies();
  return jar.get(HOLD_COOKIE)?.value === cartId;
}
