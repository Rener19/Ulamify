"use client";

import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      className="container"
      style={{
        minHeight: "65vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: "var(--space-4)",
        paddingBlock: "var(--space-16)",
      }}
    >
      <span style={{ fontSize: "3rem", lineHeight: 1 }} aria-hidden="true">
        🍳
      </span>
      <h1 style={{ fontSize: "var(--text-3xl)", fontWeight: 700 }}>
        Something went wrong
      </h1>
      <p style={{ maxWidth: "42ch", color: "var(--text-secondary)" }}>
        An unexpected error occurred while loading this page. Please try again.
      </p>
      <div style={{ display: "flex", gap: "var(--space-3)", flexWrap: "wrap", justifyContent: "center" }}>
        <button type="button" onClick={reset} className="btn btn-primary">
          Try Again
        </button>
        <Link href="/" className="btn btn-secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
