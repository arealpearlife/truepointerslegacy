import "server-only";

import { cookies } from "next/headers";

const HOLD_COOKIE = "tp_local_hold";
const DELIVERY_COOKIE = "tp_local_delivery";

const holdCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 14,
};

export async function saveLocalHold(cartId: string): Promise<void> {
  const jar = await cookies();
  jar.set(HOLD_COOKIE, cartId, holdCookie);
}

export async function clearLocalHold(): Promise<void> {
  const jar = await cookies();
  jar.delete(HOLD_COOKIE);
}

export async function cartOnHold(cartId: string): Promise<boolean> {
  const jar = await cookies();
  return jar.get(HOLD_COOKIE)?.value === cartId;
}

export async function saveLocalDelivery(cartId: string): Promise<void> {
  const jar = await cookies();
  jar.set(DELIVERY_COOKIE, cartId, holdCookie);
}

export async function clearLocalDelivery(): Promise<void> {
  const jar = await cookies();
  jar.delete(DELIVERY_COOKIE);
}

export async function cartOnLocalDelivery(cartId: string): Promise<boolean> {
  const jar = await cookies();
  return jar.get(DELIVERY_COOKIE)?.value === cartId;
}
