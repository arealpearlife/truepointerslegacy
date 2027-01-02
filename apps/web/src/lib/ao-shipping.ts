import "server-only";

import {
  AO_CODE,
  AO_SHIPPING_CODE,
  LOCAL_SHIPPING_CODE,
  isAoCode,
  isPrivateShippingCode,
} from "@truepointers/commerce";

export { AO_SHIPPING_CODE, LOCAL_SHIPPING_CODE, isPrivateShippingCode };

export function discountCodesForApply(code: string, localDelivery = false): string[] {
  if (isAoCode(code)) return [AO_CODE, AO_SHIPPING_CODE];
  return localDelivery ? [code, LOCAL_SHIPPING_CODE] : [code];
}

export function isAoShippingCode(code: string): boolean {
  return code.trim().toUpperCase() === AO_SHIPPING_CODE;
}
