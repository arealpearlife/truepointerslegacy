import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { pricedCart } from "@truepointers/commerce/testing";
import { CartView } from "./cart-view";

vi.mock("@/app/cart/actions", () => ({
  beginCheckout: vi.fn(),
  removeLine: vi.fn(),
  updateLine: vi.fn(),
}));

describe("Cart", () => {
  it("shows the discount and total Shopify returned", () => {
    render(<CartView cart={pricedCart("applied")} />);
    expect(screen.getByText("Voucher")).toBeInTheDocument();
    expect(screen.getByText("−$99")).toBeInTheDocument();
    expect(screen.getByText("$290")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check out" })).toBeEnabled();
    expect(screen.getByText(/Klarna/)).toBeInTheDocument();
    expect(screen.getByText(/handcrafted\. Allow up to 30 days for delivery/)).toBeInTheDocument();
  });

  it("charges full price without comment once the voucher is used up", () => {
    render(<CartView cart={pricedCart("used-up")} />);
    expect(screen.queryByText("Voucher")).not.toBeInTheDocument();
    expect(screen.getAllByText("$389")).toHaveLength(2);
  });

  it("points an empty cart back to the necklace", () => {
    render(<CartView cart={null} />);
    expect(screen.getByRole("link", { name: "View the necklace" })).toHaveAttribute("href", "/");
  });
});
