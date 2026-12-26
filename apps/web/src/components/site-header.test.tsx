import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SiteHeader } from "./site-header";

describe("Site header", () => {
  it("offers only the way home and the cart", () => {
    render(<SiteHeader cartCount={2} />);
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByLabelText("True Pointers Legacy home")).toHaveAttribute("href", "/");
    const cart = screen.getByRole("link", { name: "Cart 2" });
    expect(cart).toHaveAttribute("href", "/cart");
    expect(cart).toHaveTextContent("2");
  });
});
