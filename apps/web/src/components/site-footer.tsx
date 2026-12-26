import Link from "next/link";
import { marketing } from "@truepointers/commerce";

const links = [
  { href: "/support", label: "Support" },
  { href: "/policies/shipping", label: "Shipping" },
  { href: "/policies/returns", label: "Returns" },
  { href: "/policies/care", label: "Care" },
  { href: "/policies/warranty", label: "Warranty" },
  { href: "/policies/privacy", label: "Privacy" },
  { href: "/policies/terms", label: "Terms" },
] as const;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p className="footer-tag">{marketing.motto}</p>
        <nav aria-label="Help and policies">
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
