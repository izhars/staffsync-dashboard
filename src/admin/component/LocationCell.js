// src/component/LocationCell.js
import React, { useState } from "react";
import { createPortal } from "react-dom";

const LocationCell = ({
  address,
  matchedLocationName,
  distanceFromOffice,
}) => {
  const [showPopup, setShowPopup] = useState(false);

  // Determine distance color: green if within 100m, amber otherwise
  const distanceColor =
    distanceFromOffice === undefined || distanceFromOffice === null
      ? null
      : distanceFromOffice <= 100
      ? "#22c55e"
      : "#f59e0b";

  return (
    <>
      <td
        style={{
          padding: "16px",
          fontSize: "12px",
          color: "#475569",
          textAlign: "center",
          verticalAlign: "middle",
        }}
      >
        {address || matchedLocationName ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
            }}
          >
            {/* Matched location name (bold) */}
            {matchedLocationName && (
              <div
                title={matchedLocationName}
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#111827",
                  maxWidth: 180,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {matchedLocationName}
              </div>
            )}

            {/* View Location button */}
            <button
              onClick={() => setShowPopup(true)}
              style={{
                background: "#e2e8f0",
                color: "#111827",
                padding: "4px 8px",
                borderRadius: "6px",
                border: "none",
                cursor: "pointer",
                fontSize: "12px",
                transition: "0.2s",
              }}
              onMouseEnter={(e) => (e.target.style.opacity = 0.8)}
              onMouseLeave={(e) => (e.target.style.opacity = 1)}
            >
              📍 View Location
            </button>

            {/* Distance from office */}
            {distanceColor && (
              <div
                style={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: distanceColor,
                  fontFamily: "monospace",
                }}
              >
                {distanceFromOffice}m from office
              </div>
            )}
          </div>
        ) : (
          <span style={{ color: "#9ca3af" }}>—</span>
        )}
      </td>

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