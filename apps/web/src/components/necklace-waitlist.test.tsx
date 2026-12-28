import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { WaitlistFormState } from "@/lib/waitlist-state";
import { NecklaceWaitlist } from "./necklace-waitlist";

function show(
  result: WaitlistFormState,
  {
    vouchersOpen = true,
    voucherSaved = false,
  }: { vouchersOpen?: boolean; voucherSaved?: boolean } = {},
) {
  const join = vi.fn<(state: WaitlistFormState, data: FormData) => Promise<WaitlistFormState>>();
  join.mockResolvedValue(result);
  render(
    <NecklaceWaitlist
      price="$225"
      vouchersOpen={vouchersOpen}
      voucherSaved={voucherSaved}
      join={join}
    />,
  );
  return join;
}

async function submit(email: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Notify me" }));
  });
}

describe("Necklace waiting list", () => {
  it("asks for an email and nothing else", () => {
    show({ error: null, joined: null });
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByText("$225")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Iced Jesus Piece");
    expect(screen.getByText("Chain included. Same price in every size.")).toBeInTheDocument();
    expect(screen.getByText(/First 10 get \$99 off/)).toBeInTheDocument();
  });

  it("stops promising a voucher once all ten are claimed", () => {
    show({ error: null, joined: null }, { vouchersOpen: false });
    expect(screen.queryByText(/First 10 get/)).not.toBeInTheDocument();
    expect(screen.getByText(/We'll email you when it drops/)).toBeInTheDocument();
  });

  it("replaces the form with the result", async () => {
    const join = show({ error: null, joined: "You're in the first 10." });
    await submit("buyer@example.com");
    expect(join.mock.calls[0]![1].get("email")).toBe("buyer@example.com");
    expect(screen.getByRole("status")).toHaveTextContent("You're in the first 10.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the form when joining fails", async () => {
    show({ error: "Please try again.", joined: null });
    await submit("buyer@example.com");
    expect(screen.getByRole("alert")).toHaveTextContent("Please try again.");
    expect(screen.getByRole("button", { name: "Notify me" })).toBeEnabled();
  });

  it("confirms a voucher opened from the email before release", () => {
    show({ error: null, joined: null }, { voucherSaved: true });
    expect(screen.getByText(/\$99 off is saved on this device/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
