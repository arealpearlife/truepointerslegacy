import { beforeEach, describe, expect, it, vi } from "vitest";
import { idleWaitlistState } from "@/lib/waitlist-state";
import { joinWaitlistAction } from "./actions";

const list = vi.hoisted(() => ({ joinWaitlist: vi.fn() }));
vi.mock("@/lib/waitlist", () => list);

function form(email: string, company = ""): FormData {
  const data = new FormData();
  data.set("email", email);
  data.set("company", company);
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("joinWaitlistAction", () => {
  it("tells the first ten their voucher is coming, and everyone else the truth", async () => {
    list.joinWaitlist.mockResolvedValueOnce({ voucher: true, emailed: true });
    const winner = await joinWaitlistAction(idleWaitlistState, form(" Buyer@Example.com "));
    expect(list.joinWaitlist).toHaveBeenCalledWith("buyer@example.com");
    expect(winner.joined).toMatch(/first 10.*\$99 voucher/);

    list.joinWaitlist.mockResolvedValueOnce({ voucher: false, emailed: true });
    const later = await joinWaitlistAction(idleWaitlistState, form("later@example.com"));
    expect(later.joined).not.toMatch(/voucher/);
  });

  it("asks for another try when the email did not send", async () => {
    list.joinWaitlist.mockResolvedValue({ voucher: true, emailed: false });
    const result = await joinWaitlistAction(idleWaitlistState, form("buyer@example.com"));
    expect(result).toEqual({ error: expect.stringMatching(/did not send/), joined: null });
  });

  it("saves nothing for a bad address or a bot", async () => {
    expect((await joinWaitlistAction(idleWaitlistState, form("nope"))).error).toMatch(/valid/);
    await joinWaitlistAction(idleWaitlistState, form("bot@example.com", "Bot Inc"));
    expect(list.joinWaitlist).not.toHaveBeenCalled();
  });

  it("does not log the address when Shopify fails", async () => {
    list.joinWaitlist.mockRejectedValue(new Error("Shopify Admin request failed (500)."));
    const result = await joinWaitlistAction(idleWaitlistState, form("buyer@example.com"));
    expect(result.error).toMatch(/try again/);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("buyer@example.com");
  });
});
