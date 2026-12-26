import Link from "next/link";

export function SiteHeader({ cartCount }: { cartCount: number }) {
  return (
    <header className="site-header">
      <div className="container masthead">
        <Link className="wordmark" href="/" aria-label="True Pointers Legacy home">
          True Pointers <span>Legacy</span>
        </Link>
        <Link
          className="cart-link"
          href="/cart"
          aria-label={cartCount > 0 ? `Cart ${cartCount}` : "Cart"}
        >
          Cart{cartCount > 0 ? <span className="cart-count">{cartCount}</span> : null}
        </Link>
      </div>
    </header>
  );
}
