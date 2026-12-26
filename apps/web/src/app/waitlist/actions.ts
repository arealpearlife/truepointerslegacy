"use server";

import { normalizeEmail, waitlistCopy } from "@truepointers/commerce";
import { joinWaitlist } from "@/lib/waitlist";
import type { WaitlistFormState } from "@/lib/waitlist-state";

export async function joinWaitlistAction(
  _state: WaitlistFormState,
  formData: FormData,
): Promise<WaitlistFormState> {
  // People never see this field. A bot that fills it is told it worked and nothing is saved.
  if (String(formData.get("company") ?? "") !== "") {
    return { error: null, joined: waitlistCopy.joined };
  }
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { error: waitlistCopy.invalidEmail, joined: null };
  try {
    const { voucher, emailed } = await joinWaitlist(email);
    if (!emailed) return { error: waitlistCopy.emailFailed, joined: null };
    return { error: null, joined: voucher ? waitlistCopy.joinedVoucher : waitlistCopy.joined };
  } catch (error) {
    console.error("Waiting list sign-up failed.", error instanceof Error ? error.message : "");
    return { error: waitlistCopy.failed, joined: null };
  }
}
