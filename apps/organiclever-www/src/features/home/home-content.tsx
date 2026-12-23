import type { ReactElement } from "react";
import { LANDING_ACCESSIBILITY_COLORS } from "./core/accessibility-style";

const PRODUCT_NAME = "OrganicLever";
const HEADLINE = "OrganicLever is coming soon.";
const PAUSED_MESSAGE = "The OrganicLever product is paused for now — check back later for what's next.";
const COPYRIGHT = "© 2026 OrganicLever";

// Static coming-soon page for the paused OrganicLever product.
export function HomeContent(): ReactElement {
  return (
    <main
      data-testid="coming-soon"
      style={{
        fontFamily: "var(--font-sans)",
        background: LANDING_ACCESSIBILITY_COLORS.background,
        color: LANDING_ACCESSIBILITY_COLORS.text,
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 20px",
      }}
    >
      <div style={{ maxWidth: 640, textAlign: "center" }}>
        <p
          style={{
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: ".12em",
            textTransform: "uppercase",
            color: "var(--hue-teal-ink)",
            marginBottom: 16,
          }}
        >
          {PRODUCT_NAME}
        </p>
        <h1
          style={{
            fontSize: "clamp(2.5rem, 6vw, 4rem)",
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            marginBottom: 16,
          }}
        >
          {HEADLINE}
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.65, marginBottom: 24 }}>{PAUSED_MESSAGE}</p>
        <p style={{ fontSize: 14, color: "oklch(42% 0.015 70)" }}>{COPYRIGHT}</p>
      </div>
    </main>
  );
}
