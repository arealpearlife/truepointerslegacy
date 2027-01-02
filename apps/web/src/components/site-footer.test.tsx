import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SiteFooter } from "./site-footer";

describe("Site footer", () => {
  it("carries help links and no other products", () => {
    render(<SiteFooter />);
    expect(screen.queryByText("Hits last forever.")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Returns" })).toHaveAttribute(
      "href",
      "/policies/returns",
    );
    expect(screen.getByRole("link", { name: "Support" })).toHaveAttribute("href", "/support");
    expect(screen.getByRole("link", { name: "realpearapp@icloud.com" })).toHaveAttribute(
      "href",
      "mailto:realpearapp@icloud.com",
    );
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^(\/(support|policies\/)|mailto:)/);
    }
  });
});
