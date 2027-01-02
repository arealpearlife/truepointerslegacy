import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  PRODUCT_HANDLE,
  parseMoney,
  voucherOfferFrom,
  type Product,
  type VoucherOffer,
} from "@truepointers/commerce";
import { listing, pricedCart } from "@truepointers/commerce/testing";
import type { ActionState } from "@/lib/action-state";
import { NecklaceListing } from "./necklace-listing";

function show(
  product: Product | null = listing(),
  voucherOffer: VoucherOffer | null = null,
  handle = PRODUCT_HANDLE,
) {
  const addToCart = vi.fn<(state: ActionState, data: FormData) => Promise<ActionState>>();
  addToCart.mockResolvedValue({ error: "Shopify could not update the cart." });
  render(
    <NecklaceListing
      handle={handle}
      title="Iced Jesus Piece"
      lede="Chain included. Same price in every size."
      visual={<img src="/photo.jpg" alt="Necklace" />}
      product={product}
      voucherOffer={voucherOffer}
      addToCart={addToCart}
    />,
  );
  return addToCart;
}

const stone = () => screen.getByLabelText<HTMLSelectElement>("Width");
const length = () => screen.getByLabelText<HTMLSelectElement>("Length");

describe("Necklace listing", () => {
  it("is one necklace, one photo, two dropdowns, and two ways to buy", () => {
    show();
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Add to bag",
      "Pay later",
    ]);
    expect(screen.getByText("Iced Jesus Piece")).toBeInTheDocument();
    expect(screen.getByText("Chain included. Same price in every size.")).toBeInTheDocument();
    expect(screen.getByText("$225")).toBeInTheDocument();
    expect(screen.getByText(/Shop Pay · Klarna · Afterpay/)).toBeInTheDocument();
  });

  it("chooses nothing for the customer", () => {
    show();
    expect(stone()).toHaveValue("");
    expect(length()).toHaveValue("");
    expect(stone()).toBeRequired();
    expect(length()).toBeRequired();
  });

  it("lists 5 mm as sold out and does not let it be chosen", () => {
    show();
    expect(within(stone()).getByRole("option", { name: "5 mm (sold out)" })).toBeDisabled();
    expect(within(stone()).getByRole("option", { name: "4 mm" })).toBeEnabled();
    expect(screen.queryByText(/5 mm is sold out/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Email realpearapp@icloud.com/i)).not.toBeInTheDocument();
  });

  it("does not explain the sizes", () => {
    show();
    expect(screen.queryByText(/How low it hangs/)).not.toBeInTheDocument();
    fireEvent.change(length(), { target: { value: "48 inches" } });
    expect(screen.queryByText(/Hangs lowest/)).not.toBeInTheDocument();
  });

  it("sends the choice and intent, and keeps the choice after an error", async () => {
    const addToCart = show();
    fireEvent.change(stone(), { target: { value: "4 mm" } });
    fireEvent.change(length(), { target: { value: "44 inches" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pay later" }));
    });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/could not update/));
    const data = addToCart.mock.calls[0]![1];
    expect(Object.fromEntries(data)).toEqual({
      handle: PRODUCT_HANDLE,
      "stone-size": "4 mm",
      "chain-length": "44 inches",
      intent: "pay-later",
    });
    expect(stone()).toHaveValue("4 mm");
    expect(length()).toHaveValue("44 inches");
  });

  it("mentions the $99 only while Shopify honours it", () => {
    show(listing(), voucherOfferFrom(pricedCart("applied")));
    expect(screen.getByText(/\$99 off\. \$126 in your cart/)).toBeInTheDocument();
  });

  it("stays quiet about a voucher that is used up", () => {
    show(listing(), voucherOfferFrom(pricedCart("used-up")));
    expect(screen.queryByText(/voucher/i)).not.toBeInTheDocument();
  });

  it("shows a From price when sizes cost different amounts, then the exact price", () => {
    const chain = listing([]);
    chain.variants[0] = { ...chain.variants[0]!, price: parseMoney("199.00", "USD") };
    show(chain);
    expect(screen.getByText("From $199")).toBeInTheDocument();
    fireEvent.change(stone(), { target: { value: "4 mm" } });
    fireEvent.change(length(), { target: { value: "44 inches" } });
    expect(screen.getByText("$225")).toBeInTheDocument();
  });

  it("gives the delivery time beside the price", () => {
    show(listing([]));
    expect(screen.getByText(/Handcrafted\. Up to 30 days/)).toBeInTheDocument();
    expect(screen.getByText("Steel. Lock clasp.")).toBeInTheDocument();
    expect(screen.getByText("Shipping from $10.")).toBeInTheDocument();
    expect(screen.getByText("Questions: realpearapp@icloud.com")).toBeInTheDocument();
  });

  it("shows no price and sells nothing until Shopify publishes the necklace", () => {
    show(null);
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
    expect(screen.getByText(/Not for sale yet/)).toBeInTheDocument();
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });
});
