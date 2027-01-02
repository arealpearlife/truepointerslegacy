import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SupportPage from "./page";

describe("Support", () => {
  it("publishes the support email", () => {
    render(<SupportPage />);
    expect(screen.getByRole("link", { name: "realpearapp@icloud.com" })).toHaveAttribute(
      "href",
      "mailto:realpearapp@icloud.com",
    );
    expect(screen.queryByText(/has not been published yet/i)).not.toBeInTheDocument();
  });
});
