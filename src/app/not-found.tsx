import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <p className="eyebrow">404</p>
        <h1 style={{ font: "var(--text-heading-1)" }}>Page not found</h1>
        <p style={{ marginTop: "var(--space-4)", color: "var(--ink-soft)" }}>
          That page doesn&apos;t exist. Try our services and prices, or book an
          appointment.
        </p>
        <div
          style={{
            display: "flex",
            gap: "var(--space-3)",
            marginTop: "var(--space-8)",
            flexWrap: "wrap",
          }}
        >
          <Link href="/" className="btn btn--primary">
            Back to home
          </Link>
          <Link href="/services" className="btn btn--ghost">
            Services &amp; prices
          </Link>
        </div>
      </div>
    </section>
  );
}
