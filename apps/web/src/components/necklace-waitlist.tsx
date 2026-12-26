"use client";

import { useActionState } from "react";
import { marketing, waitlistCopy } from "@truepointers/commerce";
import { idleWaitlistState, type WaitlistFormState } from "@/lib/waitlist-state";
import { WornPhoto } from "./worn-photo";

export function NecklaceWaitlist({
  price,
  vouchersOpen,
  voucherSaved,
  join,
}: {
  price: string;
  vouchersOpen: boolean;
  voucherSaved: boolean;
  join: (state: WaitlistFormState, formData: FormData) => Promise<WaitlistFormState>;
}) {
  const [state, action, pending] = useActionState(join, idleWaitlistState);
  return (
    <div className="listing container">
      <WornPhoto />
      <section className="buy-box" id="get-it" aria-labelledby="listing-name">
        <div>
          <h2 id="listing-name">{marketing.name}</h2>
          <p className="lede">{marketing.lede}</p>
          <p>{vouchersOpen ? waitlistCopy.open : waitlistCopy.full}</p>
        </div>
        <p className="price">{price}</p>

        {voucherSaved ? (
          <p className="voucher-note">{waitlistCopy.voucherSaved}</p>
        ) : state.joined ? (
          <p className="voucher-note" role="status">
            {state.joined}
          </p>
        ) : (
          <form action={action}>
            <div className="waitlist-row">
              <div className="choice">
                <label className="sr-only" htmlFor="waitlist-email">
                  {waitlistCopy.emailLabel}
                </label>
                <input
                  id="waitlist-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder={waitlistCopy.emailLabel}
                  required
                />
              </div>
              <button className="button primary" type="submit" disabled={pending}>
                {pending ? waitlistCopy.joining : waitlistCopy.join}
              </button>
            </div>
            <input className="trap" name="company" tabIndex={-1} autoComplete="off" aria-hidden />
            {state.error ? (
              <p className="alert" role="alert">
                {state.error}
              </p>
            ) : null}
            <p className="note">{waitlistCopy.consent}</p>
          </form>
        )}
      </section>
    </div>
  );
}
