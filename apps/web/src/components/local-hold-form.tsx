"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { LOCAL_HOLD_STATES, SUPPORT_EMAIL, marketing } from "@truepointers/commerce";
import { idleActionState } from "@/lib/action-state";
import { releaseLocalHold, requestLocalHold } from "@/app/cart/actions";

export function LocalHoldPanel({ hold, children }: { hold: boolean; children?: ReactNode }) {
  const [local, setLocal] = useState(false);
  const [holdState, holdAction, holdPending] = useActionState(requestLocalHold, idleActionState);
  const [releaseState, releaseAction, releasePending] = useActionState(
    releaseLocalHold,
    idleActionState,
  );

  useEffect(() => {
    if (!hold) setLocal(false);
  }, [hold]);

  if (hold) {
    return (
      <section className="local-hold" aria-labelledby="local-hold-title">
        <h2 id="local-hold-title">{marketing.deliveryLocal}</h2>
        <p className="note">{marketing.localHoldOn}</p>
        <p className="note">
          <a href={`mailto:${SUPPORT_EMAIL}`}>{marketing.localHoldMail}</a>
        </p>
        <form action={releaseAction}>
          {releaseState.error ? (
            <p className="alert" role="alert">
              {releaseState.error}
            </p>
          ) : null}
          <button className="button primary" type="submit" disabled={releasePending}>
            {marketing.localHoldSwitch}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="local-hold" aria-labelledby="delivery-title">
      <h2 id="delivery-title">Delivery</h2>
      <div className="delivery-choice">
        <button
          className={local ? "button outline" : "button primary"}
          type="button"
          onClick={() => setLocal(false)}
        >
          {marketing.deliveryShip}
        </button>
        <button
          className={local ? "button primary" : "button outline"}
          type="button"
          onClick={() => setLocal(true)}
        >
          {marketing.deliveryLocal}
        </button>
      </div>
      {local ? (
        <form className="local-hold-form" action={holdAction}>
          <p className="note">{marketing.localHoldNote}</p>
          <label htmlFor="local-hold-email">{marketing.localHoldEmail}</label>
          <input id="local-hold-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="local-hold-state">{marketing.localHoldState}</label>
          <select id="local-hold-state" name="state" required defaultValue="">
            <option value="" disabled>
              {marketing.choose}
            </option>
            {LOCAL_HOLD_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
          {holdState.error ? (
            <p className="alert" role="alert">
              {holdState.error}
            </p>
          ) : null}
          <button className="button primary" type="submit" disabled={holdPending}>
            {holdPending ? marketing.localHoldPlacing : marketing.localHoldPlace}
          </button>
        </form>
      ) : (
        children
      )}
    </section>
  );
}
