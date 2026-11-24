import React from "react";
import {
  GlobalStyles,
  GlobalStylesV2,
  CardV2,
  Spinner,
  PRIMARY,
  COLORS,
  font,
} from "../designSystem"; // adjust path to your design system file

// ----- Inline SVG icon for a subtle loading hint -----
const ClockIcon = ({ size = 20, color = PRIMARY }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15 14" />
  </svg>
);

const LoadingSpinner = ({
  message = "Loading…",
  subtitle = "Please wait while we set things up",
  fullscreen = true,
  size = 56,
}) => {
  const containerStyle = fullscreen
    ? {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background:
          "radial-gradient(circle at 20% 20%, #eef2ff 0%, #f9fafb 65%)",
      }
    : {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      };

  return (
    <>
      {/* Inject design system styles */}
      <GlobalStyles />
      <GlobalStylesV2 />

      <div className="ds-root" style={containerStyle}>
        <CardV2
          delay={50}
          style={{
            padding: "36px 40px",
            borderRadius: 20,
            minWidth: 280,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            boxShadow:
              "0 18px 35px -12px rgba(0,0,0,0.10), 0 0 0 0.5px rgba(0,0,0,0.02)",
          }}
        >
          {/* ---------- Spinner ---------- */}
          <div
            style={{
              position: "relative",
              width: size,
              height: size,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 22,
            }}
          >
            {/* soft pulsing halo behind the spinner */}
            <div
              style={{
                position: "absolute",
                inset: -10,
                borderRadius: "50%",
                background: COLORS.blue.bg,
                animation: "shimmer 1.8s ease-in-out infinite",
              }}
            />
            <div style={{ position: "relative", zIndex: 1 }}>
              <Spinner size={size} color="#e5e7eb" accent={PRIMARY} />
            </div>
          </div>

          {/* ---------- Message ---------- */}
          <h2
            style={{
              fontSize: 17,
              fontWeight: 600,
              color: "#1a1d29",
              letterSpacing: "-0.01em",
              marginBottom: 6,
            }}
          >
            {message}
          </h2>

          <p
            style={{
              fontSize: 13,
              color: "#6b7280",
              fontWeight: 400,
              lineHeight: 1.55,
              maxWidth: 240,
            }}
          >
            {subtitle}
          </p>

          {/* ---------- Subtle footer hint ---------- */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginTop: 22,
              padding: "6px 12px",
              borderRadius: 8,
              background: COLORS.slate.bg,
              border: `0.5px solid ${COLORS.slate.border}`,
              color: COLORS.slate.text,
              fontSize: 11,
              fontWeight: 500,
            }}
          >
            <ClockIcon size={13} color={COLORS.slate.text} />
            Just a moment
          </div>
        </CardV2>
      </div>
    </>
  );
};

export default LoadingSpinner;