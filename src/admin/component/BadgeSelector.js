// src/component/BadgeSelector.js
import React, { useState, useEffect } from "react";
import BadgeApi from "../api/BadgeApi";
import {
  Card, Badge, IconChip, Spinner,
  CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  trophy: ["M6 9H4.5a2.5 2.5 0 0 1 0-5H6", "M18 9h1.5a2.5 2.5 0 0 0 0-5H18", "M4 22h16", "M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22", "M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22", "M18 2H6v7a6 6 0 0 0 12 0V2Z"],
  star: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"],
  check: "M20 6L9 17l-5-5",
  close: ["M18 6L6 18", "M6 6l12 12"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  image: ["M3 3h18a2 2 0 012 2v14a2 2 0 01-2 2H3a2 2 0 01-2-2V5a2 2 0 012-2z", "M9 9a2 2 0 100-4 2 2 0 000 4z", "M21 15l-3.086-3.086a2 2 0 00-2.828 0L6 21"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
};

// ─── Badge Preview ──────────────────────────────────────────────────────────
const BadgePreview = ({ badge, size = "medium" }) => {
  const sizeMap = {
    small: 28,
    medium: 40,
    large: 60,
    xlarge: 80,
  };
  const px = sizeMap[size] || 40;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [badge?.imageUrl]);

  return (
    <div style={{
      width: px, height: px,
      borderRadius: "50%",
      overflow: "hidden",
      border: `1.5px solid ${COLORS.slate.border}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: COLORS.slate.bg,
      flexShrink: 0,
    }}>
      {badge && badge.imageUrl && !imgError ? (
        <img
          src={badge.imageUrl}
          alt={badge.name}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
          onError={() => setImgError(true)}
        />
      ) : imgError ? (
        <Icon d={Icons.image} size={px * 0.45} color={COLORS.red.text} />
      ) : (
        <Icon d={Icons.trophy} size={px * 0.5} color={COLORS.slate.text} />
      )}
    </div>
  );
};

// ─── Badge Grid Item ────────────────────────────────────────────────────────
const BadgeGridItem = ({ badge, isSelected, onClick }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={() => onClick(badge)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "14px 12px",
        borderRadius: 10,
        border: `1.5px solid ${isSelected
          ? PRIMARY
          : hovered
            ? COLORS.slate.border
            : '#f3f4f6'}`,
        backgroundColor: isSelected
          ? COLORS.blue.bg
          : hovered
            ? '#f9fafb'
            : CARD_BG,
        cursor: "pointer",
        transition: "all 0.15s ease",
        textAlign: "center",
        minHeight: 130,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        position: "relative",
      }}
    >
      {isSelected && (
        <div style={{
          position: "absolute", top: 8, right: 8,
          width: 20, height: 20, borderRadius: "50%",
          background: PRIMARY,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon d={Icons.check} size={11} color="#fff" />
        </div>
      )}

      <BadgePreview badge={badge} size="large" />

      <div style={{ minWidth: 0, width: "100%" }}>
        <div style={{
          fontWeight: 600,
          fontSize: 13,
          color: '#1a1d29',
          marginBottom: 2,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}>
          {badge.name}
        </div>
        {badge.description && (
          <div style={{
            fontSize: 11,
            color: '#9ca3af',
            lineHeight: 1.3,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}>
            {badge.description}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const BadgeSelector = ({
  selectedBadge,
  onBadgeSelect,
  disabled = false,
}) => {
  const [badges, setBadges] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await BadgeApi.getBadges();

      // Handle different possible shapes from the backend
      const list =
        response?.data?.data ||              // { data: { data: [...] } }
        response?.data ||                    // { data: [...] }
        response?.badges ||                  // { badges: [...] }
        (Array.isArray(response) ? response : []);

      if (Array.isArray(list)) {
        setBadges(list);
      } else {
        setBadges([]);
      }
    } catch (err) {
      console.error("Error fetching badges:", err);
      setError("Failed to load badges");
      setBadges([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBadgeClick = (badge) => {
    if (disabled) return;
    onBadgeSelect(badge);
    setShowModal(false);
  };

  const clearSelection = () => {
    if (disabled) return;
    onBadgeSelect(null);
  };

  return (
    <>
      {/* ── Badge Selector Input ─────────────────────────────────────────── */}
      <div style={{ marginBottom: 14 }}>
        <label style={{
          display: "block",
          fontSize: 11.5,
          fontWeight: 600,
          color: '#9ca3af',
          marginBottom: 6,
        }}>
          Badge selection
        </label>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 12px",
          border: `1px solid ${COLORS.slate.border}`,
          borderRadius: 8,
          backgroundColor: CARD_BG,
          minHeight: 56,
        }}>
          <BadgePreview badge={selectedBadge} size="medium" />

          <div style={{ flex: 1, minWidth: 0 }}>
            {selectedBadge ? (
              <>
                <div style={{
                  fontWeight: 600,
                  color: '#1a1d29',
                  fontSize: 13,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}>
                  {selectedBadge.name}
                </div>
                {selectedBadge.description && (
                  <div style={{
                    fontSize: 11.5,
                    color: '#9ca3af',
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}>
                    {selectedBadge.description}
                  </div>
                )}
              </>
            ) : (
              <div style={{ color: '#9ca3af', fontSize: 12.5 }}>
                No badge selected
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              disabled={disabled}
              className="ds-btn-primary"
              style={{
                ...btnPrimary,
                height: 30,
                padding: '0 12px',
                fontSize: 12,
                opacity: disabled ? 0.5 : 1,
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              <Icon d={Icons.star} size={12} color="#fff" />
              Choose
            </button>

            {selectedBadge && (
              <button
                type="button"
                onClick={clearSelection}
                disabled={disabled}
                className="ds-btn-ghost"
                style={{
                  ...btnGhost,
                  height: 30,
                  padding: '0 12px',
                  fontSize: 12,
                  color: COLORS.red.text,
                  background: COLORS.red.bg,
                  borderColor: COLORS.red.border,
                  opacity: disabled ? 0.5 : 1,
                  cursor: disabled ? "not-allowed" : "pointer",
                }}
              >
                <Icon d={Icons.close} size={12} color={COLORS.red.text} />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Badge Selection Modal ────────────────────────────────────────── */}
      {showModal && (
        <div
          style={{
            position: "fixed",
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div style={{
            backgroundColor: CARD_BG,
            borderRadius: 12,
            width: "100%",
            maxWidth: 720,
            maxHeight: "85vh",
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 20px 25px -5px rgba(15,23,42,0.2)",
            border: "0.5px solid #f3f4f6",
            overflow: "hidden",
          }}>
            {/* Modal Header */}
            <div style={{
              padding: "16px 20px",
              borderBottom: `0.5px solid #f3f4f6`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconChip tone="amber" size={32}>
                  <Icon d={Icons.star} size={16} color={COLORS.amber.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>
                    Choose a badge
                  </div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>
                    Select a badge to attach to this award
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 4,
                  color: '#9ca3af',
                  display: "flex",
                }}
              >
                <Icon d={Icons.close} size={18} color="#9ca3af" />
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ flex: 1, padding: 20, overflow: "auto" }}>
              {loading ? (
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 60,
                  flexDirection: "column",
                  gap: 16,
                }}>
                  <Spinner size={30} />
                  <p style={{ color: '#6b7280', fontSize: 13, margin: 0 }}>
                    Loading badges…
                  </p>
                </div>
              ) : error ? (
                <div style={{ textAlign: "center", padding: "60px 20px" }}>
                  <IconChip tone="red" size={48}>
                    <Icon d={Icons.alert} size={22} color={COLORS.red.text} />
                  </IconChip>
                  <p style={{ color: COLORS.red.text, margin: "14px 0 16px", fontSize: 13 }}>
                    {error}
                  </p>
                  <button
                    onClick={fetchBadges}
                    className="ds-btn-primary"
                    style={{
                      ...btnPrimary,
                      display: "inline-flex",
                    }}
                  >
                    <Icon d={Icons.refresh} size={12} color="#fff" />
                    Retry
                  </button>
                </div>
              ) : badges.length === 0 ? (
                <div style={{ textAlign: "center", padding: "56px 20px" }}>
                  <div style={{ display: "inline-flex", marginBottom: 14 }}>
                    <IconChip tone="slate" size={48}>
                      <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                    </IconChip>
                  </div>
                  <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
                    No badges available
                  </h3>
                  <p style={{ color: '#9ca3af', fontSize: 13, margin: 0 }}>
                    Badges created by admins will appear here.
                  </p>
                </div>
              ) : (
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                  gap: 14,
                }}>
                  {badges.map((badge) => (
                    <BadgeGridItem
                      key={badge._id}
                      badge={badge}
                      isSelected={selectedBadge?._id === badge._id}
                      onClick={handleBadgeClick}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: "12px 20px",
              borderTop: `0.5px solid #f3f4f6`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              background: '#f9fafb',
            }}>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>
                {badges.length} badge{badges.length !== 1 ? "s" : ""} available
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 14px', fontSize: 12 }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BadgeSelector;