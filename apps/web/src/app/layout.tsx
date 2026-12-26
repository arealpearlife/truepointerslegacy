import type { Metadata, Viewport } from "next";
import { Lato, Tenor_Sans } from "next/font/google";
import { discovery } from "@truepointers/commerce";
import { cssVariables } from "@truepointers/tokens";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCart } from "@/lib/cart";
import { jsonLd, organizationGraph, pageMetadata } from "@/lib/seo";
import { PUBLIC_INDEXING, publicSiteUrl } from "@/lib/site";
import { stripCursorRefScript } from "@/lib/strip-cursor-refs";
import "./globals.css";

const display = Tenor_Sans({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});
const body = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: publicSiteUrl(),
  ...pageMetadata({
    title: discovery.homeTitle,
    description: discovery.homeDescription,
    path: "/",
  }),
  title: { default: discovery.homeTitle, template: discovery.titleTemplate },
  robots: PUBLIC_INDEXING,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#101012",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cart = await getCart();
  return (
    <html lang="en">
      <head>
        <style>{cssVariables}</style>
      </head>
      <body className={`${display.variable} ${body.variable}`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(organizationGraph()) }}
        />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader cartCount={cart?.totalQuantity ?? 0} />
        {children}
        <SiteFooter />
        {process.env.NODE_ENV === "development" ? (
          <script dangerouslySetInnerHTML={{ __html: stripCursorRefScript }} />
        ) : null}
      </body>
    </html>
  );
}
