import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DealIntro } from "./deal-intro";

describe("Deal intro", () => {
  it("shows the complete piece, its two parts, and one way forward", () => {
    render(<DealIntro price="$389" action="Join the waiting list" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Jesus Pendant Necklace/);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Chain + pendant");
    expect(screen.getAllByRole("img")).toHaveLength(2);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "#get-it");
  });

  it("never plays sound and does not link to the chains sold on their own", () => {
    const { container } = render(<DealIntro price={null} action="Choose your size" />);
    expect(container.querySelector("video")?.muted).toBe(true);
    expect(container.querySelector('a[href^="/products"]')).toBeNull();
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });
});
