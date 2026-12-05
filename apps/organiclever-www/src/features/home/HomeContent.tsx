import { LANDING_ACCESSIBILITY_COLORS } from "./core/accessibility-style";

/**
 * HomeContent is the static coming-soon placeholder for organiclever-www.
 *
 * The OrganicLever product is paused, so the site renders one headline and
 * one line of explanation. No forms, no navigation, no backend calls —
 * just static content on the shared marketing tokens.
 */
export function HomeContent() {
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
          OrganicLever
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
          OrganicLever is coming soon.
        </h1>
        <p style={{ fontSize: 18, lineHeight: 1.65, marginBottom: 24 }}>
          The OrganicLever product is paused for now — check back later for what&apos;s next.
        </p>
        <p style={{ fontSize: 14, color: "oklch(42% 0.015 70)" }}>© 2026 OrganicLever</p>
      </div>
    </main>
  );
}
