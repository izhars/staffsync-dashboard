// src/component/LocationCell.js
import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";

const LocationCell = ({
  address,
  matchedLocationName,
  distanceFromOffice,
}) => {
  const [showPopup, setShowPopup] = useState(false);
  const [hoverPos, setHoverPos] = useState(null);
  const triggerRef = useRef(null);

  // Determine distance color: green if within 100m, amber otherwise
  const distanceColor =
    distanceFromOffice === undefined || distanceFromOffice === null
      ? null
      : distanceFromOffice <= 100
      ? "#22c55e"
      : "#f59e0b";

  const handleMouseEnter = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setHoverPos({
      top: rect.bottom + 6,
      left: Math.min(Math.max(rect.left, 12), window.innerWidth - 290),
    });
  };

  const handleMouseLeave = () => {
    setHoverPos(null);
  };

  const displayLabel = matchedLocationName || address || "View Location";

  return (
    <>
      <div
        style={{
          fontSize: "12px",
          color: "#475569",
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: 2,
          minWidth: 0,
          maxWidth: "100%",
        }}
      >
        {address || matchedLocationName ? (
          <>
            <span
              ref={triggerRef}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onClick={(e) => {
                e.stopPropagation();
                setShowPopup(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                background: "#f1f5f9",
                color: "#0f172a",
                padding: "3px 8px",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
                cursor: "pointer",
                fontSize: "11.5px",
                fontWeight: 600,
                maxWidth: 195,
              }}
            >
              <span>📍</span>
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {displayLabel}
              </span>
            </span>

            {distanceColor && (
              <span
                style={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: distanceColor,
                  fontFamily: "monospace",
                }}
              >
                {distanceFromOffice}m away
              </span>
            )}
          </>
        ) : (
          <span style={{ color: "#9ca3af" }}>—</span>
        )}
      </div>

      {/* Hover Tooltip */}
      {hoverPos &&
        (address || matchedLocationName) &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: hoverPos.top,
              left: hoverPos.left,
              width: 270,
              background: "#0f172a",
              color: "#f8fafc",
              borderRadius: "10px",
              padding: "10px 12px",
              boxShadow: "0 12px 28px rgba(15, 23, 42, 0.28)",
              zIndex: 2000,
              pointerEvents: "none",
              fontSize: "12px",
              lineHeight: 1.45,
            }}
          >
            {matchedLocationName && (
              <div style={{ fontWeight: 700, color: "#93c5fd", marginBottom: 4 }}>
                {matchedLocationName}
              </div>
            )}
            <div style={{ color: "#e2e8f0", wordBreak: "break-word" }}>
              {address || "No address recorded"}
            </div>
            {distanceColor && (
              <div
                style={{
                  marginTop: 6,
                  fontSize: "11px",
                  fontWeight: 600,
                  color: distanceColor,
                  fontFamily: "monospace",
                }}
              >
                Distance: {distanceFromOffice}m
              </div>
            )}
          </div>,
          document.body
        )}

      {/* Popup */}
      {showPopup &&
        createPortal(
          <div
            onClick={() => setShowPopup(false)}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              backgroundColor: "rgba(0,0,0,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "#fff",
                color: "#111827",
                borderRadius: "12px",
                padding: "20px",
                width: "90%",
                maxWidth: "440px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                textAlign: "center",
              }}
            >
              <h3 style={{ marginBottom: "10px", fontSize: "16px" }}>
                📍 Location Details
              </h3>

              {/* Matched location name */}
              {matchedLocationName && (
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    marginBottom: "8px",
                    color: "#3b82f6",
                  }}
                >
                  {matchedLocationName}
                </div>
              )}

              {/* Full address */}
              <p
                style={{
                  fontSize: "13px",
                  lineHeight: "1.4",
                  marginBottom: "12px",
                  color: "#475569",
                }}
              >
                {address || "No address available"}
              </p>

              {/* Distance info */}
              {distanceColor && (
                <div
                  style={{
                    display: "inline-block",
                    padding: "4px 10px",
                    borderRadius: "6px",
                    background: "#f9fafb",
                    border: `1px solid ${distanceColor}`,
                    color: distanceColor,
                    fontSize: "12px",
                    fontWeight: 600,
                    fontFamily: "monospace",
                    marginBottom: "14px",
                  }}
                >
                  {distanceFromOffice}m from office
                </div>
              )}

              {/* Open in Google Maps */}
              {address && (
                <div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      address
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-block",
                      background: "#3b82f6",
                      color: "white",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      textDecoration: "none",
                      fontSize: "13px",
                    }}
                  >
                    Open in Google Maps
                  </a>
                </div>
              )}

              <div style={{ marginTop: "15px" }}>
                <button
                  onClick={() => setShowPopup(false)}
                  style={{
                    background: "#e5e7eb",
                    color: "#111827",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default LocationCell;