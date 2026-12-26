import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="container">
      <h1>Page not found</h1>
      <p>
        <Link href="/">View the necklace</Link>
      </p>
    </main>
  );
}
