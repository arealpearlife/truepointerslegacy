"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  APPROVED_CHAIN_LENGTHS,
  APPROVED_STONE_SIZES,
  CHAIN_LENGTH,
  CUSTOMER_UNAVAILABLE,
  STONE_SIZE,
  displayPrice,
  formatMoney,
  isSoldOut,
  lowestPrice,
  marketing,
  optionValues,
  resolveVariant,
  selectionMessage,
  voucherOfferLine,
  type Product,
  type Selection,
  type VoucherOffer,
} from "@truepointers/commerce";
import { idleActionState, type ActionState } from "@/lib/action-state";
import { PayLaterMethods } from "./pay-later-methods";

export function NecklaceListing({
  handle,
  title,
  lede,
  headingLevel: Heading = "h2",
  visual,
  product,
  voucherOffer,
  addToCart,
}: {
  handle: string;
  title: string;
  lede?: string;
  headingLevel?: "h1" | "h2";
  visual: ReactNode;
  product: Product | null;
  voucherOffer: VoucherOffer | null;
  addToCart: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [selection, setSelection] = useState<Selection>({ stoneSize: null, chainLength: null });
  const [state, action, pending] = useActionState(addToCart, idleActionState);
  const price = product ? displayPrice(product, selection) : null;
  const fromPrice = product && !price ? lowestPrice(product) : null;
  const shownPrice = price ?? fromPrice;
  const complete = selection.stoneSize !== null && selection.chainLength !== null;
  const blocked =
    product !== null && complete && resolveVariant(product, selection).status !== "available";
  const stones = product ? optionValues(product, STONE_SIZE) : [...APPROVED_STONE_SIZES];
  const lengths = product ? optionValues(product, CHAIN_LENGTH) : [...APPROVED_CHAIN_LENGTHS];

  // Submitting through a transition keeps the chosen options on screen if Shopify returns an
  // error. React resets a form after its action runs, which would clear both dropdowns.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { submitter } = event.nativeEvent as SubmitEvent;
    const data = new FormData(event.currentTarget);
    if (submitter instanceof HTMLButtonElement) data.set("intent", submitter.value);
    startTransition(() => action(data));
  }

  return (
    <div className="listing container">
      {visual}

      <section className="buy-box" id="get-it" aria-labelledby="listing-name">
        <div>
          <Heading id="listing-name">{title}</Heading>
          {lede ? <p className="lede">{lede}</p> : null}
        </div>

        {shownPrice ? (
          <div className="price-block">
            <p className="price">
              {fromPrice ? `${marketing.from} ` : null}
              {formatMoney(shownPrice)}
            </p>
            <p className="note">{marketing.materials}</p>
            <p className="note">{marketing.deliveryNote}</p>
            <p className="note">{marketing.shippingFrom}</p>
            <p className="note">{marketing.support}</p>
            {product && isSoldOut(product, { stoneSize: "5 mm", chainLength: null }) ? (
              <p className="note">{marketing.soldOutAsk}</p>
            ) : null}
            {voucherOffer ? <p className="voucher-note">{voucherOfferLine(voucherOffer)}</p> : null}
          </div>
        ) : null}

        <form action={action} onSubmit={submit}>
          <input type="hidden" name="handle" value={handle} />
          <Choice
            id="stone-size"
            label={marketing.stoneLabel}
            values={stones}
            selected={selection.stoneSize}
            soldOut={(stoneSize) =>
              product !== null && isSoldOut(product, { stoneSize, chainLength: null })
            }
            onSelect={(stoneSize) => setSelection((current) => ({ ...current, stoneSize }))}
          />
          <Choice
            id="chain-length"
            label={marketing.lengthLabel}
            values={lengths}
            selected={selection.chainLength}
            soldOut={(chainLength) =>
              product !== null &&
              isSoldOut(product, { stoneSize: selection.stoneSize, chainLength })
            }
            onSelect={(chainLength) => setSelection((current) => ({ ...current, chainLength }))}
          />

          {product ? null : <p className="alert">{CUSTOMER_UNAVAILABLE}</p>}
          {blocked ? <p className="alert">{selectionMessage(product, selection)}</p> : null}
          {state.error ? (
            <p className="alert" role="alert">
              {state.error}
            </p>
          ) : null}

          <button
            className="button primary"
            type="submit"
            name="intent"
            value="cart"
            disabled={!product || blocked || pending}
          >
            {pending ? marketing.adding : marketing.addToCart}
          </button>
          <button
            className="button outline"
            type="submit"
            name="intent"
            value="pay-later"
            disabled={!product || blocked || pending}
          >
            {marketing.payLaterCta}
          </button>
        </form>

        <PayLaterMethods />

        <p className="assurance">
          <Link href="/policies/returns">{marketing.returns}</Link>
          <Link href="/policies/shipping">{marketing.shipping}</Link>
          <Link href="/policies/care">{marketing.care}</Link>
        </p>
      </section>
    </div>
  );
}

function Choice({
  id,
  label,
  values,
  selected,
  soldOut,
  onSelect,
}: {
  id: string;
  label: string;
  values: string[];
  selected: string | null;
  soldOut: (value: string) => boolean;
  onSelect: (value: string | null) => void;
}) {
  return (
    <div className="choice">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        name={id}
        required
        value={selected ?? ""}
        onChange={(event) => onSelect(event.target.value || null)}
      >
        <option value="" disabled>
          {marketing.choose}
        </option>
        {values.map((value) => {
          const unavailable = soldOut(value);
          return (
            <option key={value} value={value} disabled={unavailable}>
              {unavailable ? `${value} (${marketing.soldOut.toLowerCase()})` : value}
            </option>
          );
        })}
      </select>
    </div>
  );
}
