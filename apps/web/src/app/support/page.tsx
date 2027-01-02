import { SUPPORT_EMAIL } from "@truepointers/commerce";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Support",
  description: "Support for Iced Jesus piece orders from Legacybytp.",
  path: "/support",
});

export default function SupportPage() {
  return (
    <main id="main" className="policy container">
      <h1>Support</h1>
      <p>
        Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with your order number.
      </p>
    </main>
  );
}
