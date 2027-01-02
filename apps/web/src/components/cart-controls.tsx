"use client";

import { useActionState } from "react";
import { MAX_LINE_QUANTITY, marketing, type CartLine } from "@truepointers/commerce";
import { idleActionState, type ActionState } from "@/lib/action-state";
import { applyDiscountCode, removeLine, updateLine } from "@/app/cart/actions";

export function CartLineControls({ line }: { line: CartLine }) {
  const [updateState, updateAction, updatePending] = useActionState(updateLine, idleActionState);
  const [removeState, removeAction, removePending] = useActionState(removeLine, idleActionState);
  const error = updateState.error ?? removeState.error;
  return (
    <div className="quantity">
      <form action={updateAction}>
        <input type="hidden" name="lineId" value={line.id} />
        <label>
          Quantity
          <input
            name="quantity"
            type="number"
            min={1}
            max={MAX_LINE_QUANTITY}
            defaultValue={line.quantity}
            key={line.quantity}
          />
        </label>
        <button className="text-button" type="submit" disabled={updatePending}>
          Update
        </button>
      </form>
      <form action={removeAction}>
        <input type="hidden" name="lineId" value={line.id} />
        <button className="text-button" type="submit" disabled={removePending}>
          Remove
        </button>
      </form>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function DiscountForm({ code }: { code: string }) {
  const [state, formAction, pending] = useActionState(applyDiscountCode, idleActionState);
  return (
    <form className="discount-form" action={formAction}>
      <label htmlFor="discount-code">{marketing.discountCode}</label>
      <div className="discount-row">
        <input
          id="discount-code"
          name="code"
          type="text"
          autoComplete="off"
          spellCheck={false}
          defaultValue={code}
          key={code}
        />
        <button className="button outline" type="submit" disabled={pending}>
          {pending ? marketing.applyingCode : marketing.applyCode}
        </button>
      </div>
      {state.error ? (
        <p className="alert" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function CheckoutForm({
  action,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, formAction, pending] = useActionState(action, idleActionState);
  return (
    <form action={formAction}>
      {state.error ? (
        <p className="alert" role="alert">
          {state.error}
        </p>
      ) : null}
      <button className="button primary" type="submit" disabled={pending}>
        {pending ? marketing.openingCheckout : marketing.checkout}
      </button>
    </form>
  );
}
