import { PRODUCT_HANDLE } from "@truepointers/commerce";
import { getProduct } from "@/lib/catalog";

export async function GET() {
  const listed = (await getProduct(PRODUCT_HANDLE)) !== null;
  return Response.json({ state: listed ? "live" : "unavailable" });
}
