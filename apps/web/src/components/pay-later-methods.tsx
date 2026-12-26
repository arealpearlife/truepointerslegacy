import { PAY_LATER_METHODS, marketing } from "@truepointers/commerce";

export function PayLaterMethods() {
  return (
    <p className="pay-later">
      <strong>{PAY_LATER_METHODS.map((method) => method.label).join(" · ")}</strong>
      <span>{marketing.payLaterNote}</span>
    </p>
  );
}
