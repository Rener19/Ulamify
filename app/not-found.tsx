import Link from "next/link";

export default function NotFound() {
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
        🍲
      </span>
      <h1 style={{ fontSize: "var(--text-3xl)", fontWeight: 700 }}>
        Recipe Not Found
      </h1>
      <p style={{ maxWidth: "42ch", color: "var(--text-secondary)" }}>
        We couldn&apos;t find the dish or page you were looking for. Explore our
        collection of 1,885+ Filipino recipes instead!
      </p>
      <Link href="/" className="btn btn-primary">
        Back to Discover
      </Link>
    </div>
  );
}
