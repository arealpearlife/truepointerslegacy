import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { pricedCart } from "@truepointers/commerce/testing";
import { CartView } from "./cart-view";

vi.mock("@/app/cart/actions", () => ({
  applyDiscountCode: vi.fn(),
  beginCheckout: vi.fn(),
  releaseLocalHold: vi.fn(),
  requestLocalHold: vi.fn(),
  removeLine: vi.fn(),
  updateLine: vi.fn(),
}));

describe("Cart", () => {
  it("shows the discount and total Shopify returned", () => {
    render(<CartView cart={pricedCart("applied")} />);
    expect(screen.getByText("Voucher")).toBeInTheDocument();
    expect(screen.getByText("−$99")).toBeInTheDocument();
    expect(screen.getByText("$126")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check out" })).toBeEnabled();
    expect(screen.getByLabelText("Discount code")).toHaveValue("JESUS-TESTW2X3");
    expect(screen.getByText(/Klarna/)).toBeInTheDocument();
    expect(screen.getByText(/Handcrafted\. Up to 30 days/)).toBeInTheDocument();
    expect(screen.getByText("Shipping from $10.")).toBeInTheDocument();
    expect(screen.getByText("Questions: realpearapp@icloud.com")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Iced Jesus Piece" })).toBeInTheDocument();
  });

  it("shows TASTEMAKER in the discount box and the $99 credit", () => {
    render(<CartView cart={pricedCart("tastemaker")} />);
    expect(screen.getByText("Discount")).toBeInTheDocument();
    expect(screen.getByText("−$99")).toBeInTheDocument();
    expect(screen.getByText("$126")).toBeInTheDocument();
    expect(screen.getByLabelText("Discount code")).toHaveValue("TASTEMAKER");
  });

  it("shows AO as a $100 cart with no shipping", () => {
    render(<CartView cart={pricedCart("ao")} />);
    expect(screen.getByText("−$125")).toBeInTheDocument();
    expect(screen.getByText("$100")).toBeInTheDocument();
    expect(screen.getByLabelText("Discount code")).toHaveValue("AO");
    expect(screen.getByText("No shipping.")).toBeInTheDocument();
    expect(screen.queryByText("Shipping from $10.")).not.toBeInTheDocument();
  });

  it("charges full price without comment once the voucher is used up", () => {
    render(<CartView cart={pricedCart("used-up")} />);
    expect(screen.queryByText("Voucher")).not.toBeInTheDocument();
    expect(screen.getAllByText("$225")).toHaveLength(2);
  });

  it("points an empty cart back to the necklace", () => {
    render(<CartView cart={null} />);
    expect(screen.getByRole("link", { name: "See the piece" })).toHaveAttribute("href", "/");
  });

  it("offers a local hold and keeps purchase closed while the piece is held", () => {
    const { rerender } = render(<CartView cart={pricedCart("tastemaker")} />);
    expect(screen.getByRole("button", { name: "Local hold" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check out" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Local hold" }));
    expect(screen.queryByRole("button", { name: "Check out" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hold for local delivery" })).toBeEnabled();
    rerender(<CartView cart={pricedCart("tastemaker")} hold />);
    expect(screen.getByText("On hold for local delivery. No payment yet.")).toBeInTheDocument();
    expect(screen.getByText("Local hold. No shipping.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Email realpearapp@icloud.com" })).toHaveAttribute(
      "href",
      "mailto:realpearapp@icloud.com",
    );
    expect(screen.queryByRole("button", { name: "Check out" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Switch to purchase" })).toBeEnabled();
    rerender(<CartView cart={pricedCart("tastemaker")} localDelivery />);
    expect(screen.getByRole("button", { name: "Check out" })).toBeEnabled();
    expect(screen.getByText("No shipping.")).toBeInTheDocument();
    expect(screen.queryByText("Shipping from $10.")).not.toBeInTheDocument();
  });
});
