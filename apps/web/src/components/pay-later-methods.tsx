import { PAY_LATER_METHODS } from "@truepointers/commerce";

export function PayLaterMethods() {
  return (
    <p className="pay-later">
      <strong>{PAY_LATER_METHODS.map((method) => method.label).join(" · ")}</strong>
    </p>
  );
}
