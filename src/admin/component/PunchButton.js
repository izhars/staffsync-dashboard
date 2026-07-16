import React from "react";

const PunchButton = React.memo(({ type, onClick, disabled, loading }) => {
  const config = {
    in: { label: "Punch In", icon: "📥", className: "pb-in" },
    out: { label: "Punch Out", icon: "📤", className: "pb-out" },
  };

  const buttonConfig = config[type];

  return (
    <button
      className={`pb-btn ${buttonConfig.className}`}
      onClick={onClick}
      disabled={disabled || loading}
    >
      <style>{`
        .pb-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 12px 24px; color: #fff; border: none; border-radius: 12px;
          font-size: 14px; font-weight: 600; min-width: 140px;
          box-shadow: 0 2px 8px rgba(15,23,42,0.12);
          transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
          cursor: pointer;
        }
        .pb-btn:disabled { cursor: not-allowed; opacity: 0.6; }
        .pb-btn:not(:disabled):hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(15,23,42,0.16); }
        .pb-in { background: var(--success); }
        .pb-in:not(:disabled):hover { background: #047857; }
        .pb-out { background: var(--primary); }
        .pb-out:not(:disabled):hover { background: #0e4e63; }
        .pb-spinner {
          width: 16px; height: 16px; border-radius: 50%;
          border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff;
          animation: pb-spin 0.8s linear infinite;
        }
        @keyframes pb-spin { to { transform: rotate(360deg); } }
      `}</style>

      {loading ? (
        <>
          <div className="pb-spinner" />
          <span>Processing…</span>
        </>
      ) : (
        <>
          <span style={{ fontSize: "18px" }}>{buttonConfig.icon}</span>
          <span>{buttonConfig.label}</span>
        </>
      )}
    </button>
  );
});

export default PunchButton;