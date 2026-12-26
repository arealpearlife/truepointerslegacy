"use client";

import Link from "next/link";

export default function ErrorPage() {
  return (
    <main id="main" className="container">
      <h1>This page could not be loaded.</h1>
      <p>
        <Link href="/">View the necklace</Link>
      </p>
    </main>
  );
}
