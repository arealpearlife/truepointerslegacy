import "server-only";

import { AO_CODE, isAoCode } from "@truepointers/commerce";

/** Paired with AO so checkout shipping is free. Never shown in the discount box. */
export const AO_SHIPPING_CODE = "AOSHIP7K2M9Q";

export function discountCodesForApply(code: string): string[] {
  return isAoCode(code) ? [AO_CODE, AO_SHIPPING_CODE] : [code];
}

export function isAoShippingCode(code: string): boolean {
  return code.trim().toUpperCase() === AO_SHIPPING_CODE;
}
