import React, { useContext, useEffect, useState, useCallback, useMemo } from "react";
import Sidebar from "../component/Sidebar";
import Navbar from "../component/Navbar";
import DayTimeWidget from "../component/DayTimeWidget";
import TodayAttendanceCard from "../component/TodayAttendanceCard";
import { AdminContext } from "../context/AdminContext";
import { DashboardApi, AttendanceApi, EmployeesApi } from "../api";
import { useTheme } from "../context/ThemeContext";

// ====== Global styles (injected once) ======

const DashboardStyles = () => (
  <style>{`
    .dp-root {
      display: flex;
      min-height: 100vh;
      background: var(--bg);
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    .dp-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: var(--bg);
      transition: margin-left 0.25s ease;
    }
    .dp-main {
      flex: 1;
      overflow: auto;
      padding: 24px 28px 40px;
      padding-top: 88px;
    }

    .dp-header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
    .dp-title {
      font-family: 'Sora', 'Inter', sans-serif;
      font-size: 26px;
      font-weight: 700;
      margin: 0 0 6px 0;
      color: var(--text-primary);
      letter-spacing: -0.02em;
    }
    .dp-subtitle {
      font-size: 14.5px;
      margin: 0;
      color: var(--text-secondary);
    }

    /* ---- Availability control ---- */
    .dp-availability {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }
    .dp-availability-row { display: flex; align-items: center; gap: 10px; }
    .dp-availability-info { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
    .dp-availability-eyebrow {
      font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;
      color: var(--text-muted);
    }
    .dp-status-pill {
      display: flex; align-items: center; gap: 7px;
      font-size: 13.5px; font-weight: 600; color: var(--text-primary);
    }
    .dp-status-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--success);
      box-shadow: 0 0 0 0 rgba(5,150,105,0.5);
      animation: dp-pulse 2s infinite;
    }
    .dp-status-dot.is-away { background: var(--warning); box-shadow: 0 0 0 0 rgba(217,119,6,0.5); animation: dp-pulse-warning 2s infinite; }
    @keyframes dp-pulse {
      0% { box-shadow: 0 0 0 0 rgba(5,150,105,0.45); }
      70% { box-shadow: 0 0 0 6px rgba(5,150,105,0); }
      100% { box-shadow: 0 0 0 0 rgba(5,150,105,0); }
    }
    @keyframes dp-pulse-warning {
      0% { box-shadow: 0 0 0 0 rgba(217,119,6,0.45); }
      70% { box-shadow: 0 0 0 6px rgba(217,119,6,0); }
      100% { box-shadow: 0 0 0 0 rgba(217,119,6,0); }
    }

    .dp-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      padding: 9px 16px; border-radius: 9px; font-size: 13.5px; font-weight: 600;
      border: 1px solid transparent; cursor: pointer; transition: all 0.15s ease;
      min-width: 118px;
    }
    .dp-btn:disabled { cursor: not-allowed; opacity: 0.6; }
    .dp-btn-solid-success { background: var(--success); color: #fff; }
    .dp-btn-solid-success:hover:not(:disabled) { background: #047857; }
    .dp-btn-solid-warning { background: var(--warning); color: #fff; }
    .dp-btn-solid-warning:hover:not(:disabled) { background: #b45309; }
    .dp-btn-outline {
      background: var(--card); color: var(--text-primary); border-color: var(--border);
    }
    .dp-btn-outline:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
    .dp-btn-ghost {
      background: transparent; color: var(--text-primary); border-color: var(--border);
    }
    .dp-spinner-sm {
      width: 12px; height: 12px; border-radius: 50%;
      border: 2px solid rgba(255,255,255,0.35); border-top-color: #fff;
      animation: dp-spin 0.8s linear infinite;
    }
    .dp-availability-meta {
      display: flex; gap: 14px; font-size: 11.5px; color: var(--text-muted);
    }

    /* ---- Modal ---- */
    .dp-modal-overlay {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45);
      display: flex; align-items: center; justify-content: center; z-index: 1000;
      backdrop-filter: blur(2px);
    }
    .dp-modal {
      background: var(--card); border-radius: 14px; padding: 26px;
      width: 400px; max-width: 90vw; border: 1px solid var(--border);
      box-shadow: 0 20px 40px rgba(15,23,42,0.18);
      animation: dp-modal-in 0.18s ease;
    }
    @keyframes dp-modal-in {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .dp-modal-title { margin: 0 0 8px 0; font-size: 17px; font-weight: 700; color: var(--text-primary); font-family: 'Sora','Inter',sans-serif; }
    .dp-modal-desc { margin: 0 0 16px 0; font-size: 13.5px; color: var(--text-secondary); line-height: 1.5; }
    .dp-modal-input {
      width: 100%; padding: 11px 13px; border-radius: 9px; border: 1px solid var(--border);
      background: var(--bg); color: var(--text-primary); font-size: 14px; margin-bottom: 18px;
      box-sizing: border-box; transition: border-color 0.15s ease;
    }
    .dp-modal-input:focus { outline: none; border-color: var(--primary); }
    .dp-modal-actions { display: flex; gap: 10px; justify-content: flex-end; }

    /* ---- Two column top row ---- */
    .dp-two-col {
      display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 28px;
    }
    @media (max-width: 900px) { .dp-two-col { grid-template-columns: 1fr; } }

    .dp-card {
      background: var(--card); border-radius: 14px; border: 1px solid var(--border);
      box-shadow: 0 1px 2px rgba(15,23,42,0.04);
    }

    /* ---- Greeting card ---- */
    .dp-greeting-card {
      padding: 22px; height: 100%; display: flex; flex-direction: column; justify-content: space-between;
      animation: dp-fade-in 0.3s ease;
    }
    @keyframes dp-fade-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    .dp-greeting-head { display: flex; align-items: center; gap: 13px; margin-bottom: 18px; }
    .dp-avatar {
      width: 50px; height: 50px; border-radius: 13px; flex-shrink: 0;
      background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%);
      display: flex; align-items: center; justify-content: center; font-size: 22px;
    }
    .dp-greeting-name { font-size: 18.5px; font-weight: 700; color: var(--text-primary); margin: 0 0 2px 0; font-family: 'Sora','Inter',sans-serif; }
    .dp-greeting-sub { font-size: 13.5px; color: var(--text-secondary); margin: 0; }
    .dp-quote {
      border-left: 3px solid var(--primary); padding: 4px 0 4px 14px; margin-bottom: 18px;
    }
    .dp-quote-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); margin: 0 0 6px 0; }
    .dp-quote-text { font-size: 14px; color: var(--text-primary); margin: 0; font-style: italic; line-height: 1.5; }

    .dp-alert {
      border-radius: 9px; padding: 11px 13px; margin-bottom: 14px; font-size: 13.5px;
      display: flex; align-items: center; gap: 8px; animation: dp-slide-in 0.25s ease;
    }
    @keyframes dp-slide-in { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
    .dp-alert-error { background: rgba(220,38,38,0.08); border: 1px solid rgba(220,38,38,0.25); color: var(--error); }
    .dp-alert-success { background: rgba(5,150,105,0.08); border: 1px solid rgba(5,150,105,0.25); color: var(--success); }

    /* ---- Loading / error / empty ---- */
    .dp-loading-full { height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg); }
    .dp-loading-box { display: flex; justify-content: center; align-items: center; height: 200px; margin-bottom: 24px; }
    .dp-spinner { width: 36px; height: 36px; border-radius: 50%; border: 3px solid var(--border); border-top-color: var(--primary); animation: dp-spin 0.9s linear infinite; margin: 0 auto 14px; }
    @keyframes dp-spin { to { transform: rotate(360deg); } }
    .dp-loading-text { color: var(--text-secondary); font-size: 14px; margin: 0; }

    .dp-error-banner {
      background: var(--card); border: 1px solid rgba(220,38,38,0.35); border-left: 4px solid var(--error);
      border-radius: 10px; padding: 14px 16px; margin-bottom: 24px; display: flex; gap: 12px; align-items: flex-start;
    }
    .dp-unauth-card { background: var(--card); padding: 44px; border-radius: 18px; text-align: center; border: 1px solid var(--border); box-shadow: 0 12px 30px rgba(15,23,42,0.08); }

    /* ---- Metrics ---- */
    .dp-section-title { font-size: 17px; font-weight: 700; margin: 0 0 14px 0; color: var(--text-primary); font-family: 'Sora','Inter',sans-serif; }
    .dp-metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; margin-bottom: 32px; }
    .dp-metric-card {
      position: relative; overflow: hidden; padding: 20px; border-radius: 14px;
      background: var(--card); border: 1px solid var(--border-light);
      box-shadow: 0 1px 3px rgba(15,23,42,0.05);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    .dp-metric-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15,23,42,0.08); }
    .dp-metric-accent { position: absolute; top: 0; left: 0; right: 0; height: 3px; }
    .dp-metric-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
    .dp-metric-icon { width: 42px; height: 42px; border-radius: 11px; display: flex; align-items: center; justify-content: center; font-size: 19px; }
    .dp-metric-trend { font-size: 11.5px; font-weight: 700; padding: 3px 8px; border-radius: 20px; }
    .dp-metric-value { font-size: 30px; font-weight: 800; margin-bottom: 3px; line-height: 1; font-family: 'Sora','Inter',sans-serif; }
    .dp-metric-label { font-size: 13.5px; font-weight: 600; color: var(--text-primary); margin-bottom: 3px; }
    .dp-metric-desc { font-size: 12px; color: var(--text-secondary); }

    /* ---- Picker ---- */
    .dp-picker-row { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
    .dp-picker-label { font-weight: 600; color: var(--text-primary); font-size: 13.5px; display: flex; align-items: center; gap: 6px; }
    .dp-select {
      padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border);
      background: var(--card); color: var(--text-primary); font-size: 13.5px; min-width: 120px;
      cursor: pointer;
    }
    .dp-select:focus { outline: none; border-color: var(--primary); }

    /* ---- Overview cards ---- */
    .dp-overview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; }
    .dp-overview-card { padding: 20px; }
    .dp-overview-title { font-size: 15px; font-weight: 700; margin-bottom: 14px; color: var(--text-primary); }
    .dp-stat-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 11px 14px; background: var(--card-secondary); border-radius: 9px; border: 1px solid var(--border-light);
    }
    .dp-stat-list { display: grid; gap: 10px; }
    .dp-stat-label { font-size: 13.5px; color: var(--text-secondary); font-weight: 500; display: flex; align-items: center; gap: 8px; }
    .dp-stat-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .dp-stat-value { font-size: 15.5px; font-weight: 700; }
  `}</style>
);

// ====== Small UI components ======

const StatItem = React.memo(({ label, value, color }) => (
  <div className="dp-stat-row">
    <span className="dp-stat-label">
      <span className="dp-stat-dot" style={{ background: color }} />
      {label}
    </span>
    <strong className="dp-stat-value" style={{ color }}>
      {value?.toLocaleString() ?? "0"}
    </strong>
  </div>
));

const MetricCard = React.memo(({ stat }) => (
  <div className="dp-metric-card">
    <div className="dp-metric-accent" style={{ background: stat.color }} />
    <div className="dp-metric-top">
      <div className="dp-metric-icon" style={{ background: `${stat.color}15` }}>{stat.icon}</div>
      <span className="dp-metric-trend" style={{ color: stat.color, background: `${stat.color}15` }}>
        {stat.trend}
      </span>
    </div>
    <div className="dp-metric-value" style={{ color: stat.color }}>
      {stat.value?.toLocaleString() ?? "0"}
    </div>
    <div className="dp-metric-label">{stat.label}</div>
    <div className="dp-metric-desc">{stat.description}</div>
  </div>
));

const GoodMorningCard = React.memo(({ admin, isDarkMode, getGreeting, punchError, successMessage }) => (
  <div className="dp-card dp-greeting-card">
    <div>
      <div className="dp-greeting-head">
        <div className="dp-avatar">👋</div>
        <div>
          <h3 className="dp-greeting-name">{getGreeting()}</h3>
          <p className="dp-greeting-sub">Welcome back, {admin?.fullName || admin?.firstName || admin?.email}!</p>
        </div>
      </div>

      <div className="dp-quote">
        <p className="dp-quote-eyebrow">Today's Focus</p>
        <p className="dp-quote-text">
          "Success is not final, failure is not fatal: it is the courage to continue that counts."
        </p>
      </div>

      {punchError && (
        <div className="dp-alert dp-alert-error">⚠️ {punchError}</div>
      )}
      {successMessage && (
        <div className="dp-alert dp-alert-success">✅ {successMessage}</div>
      )}
    </div>

    <DayTimeWidget isDarkMode={isDarkMode} />
  </div>
));

// ====== Availability Status Modal ======
const AvailabilityModal = React.memo(({
  isVisible,
  onClose,
  tempStatus,
  setTempStatus,
  onSubmit,
  isLoading,
  mode = "custom",
}) => {
  if (!isVisible) return null;

  const isDefaultMode = mode === "default";
  const title = isDefaultMode ? "Set default status" : "Set custom status";
  const description = isDefaultMode
    ? "Set the status employees see when they check your availability."
    : "Let people know why you're unavailable right now.";
  const placeholder = isDefaultMode
    ? "e.g., Available for queries, Away from desk, In meeting…"
    : "e.g., In a meeting, On break, Out of office…";

  return (
    <div className="dp-modal-overlay" onClick={onClose}>
      <div className="dp-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="dp-modal-title">{title}</h3>
        <p className="dp-modal-desc">{description}</p>

        <input
          type="text"
          className="dp-modal-input"
          value={tempStatus}
          onChange={(e) => setTempStatus(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          autoFocus
        />

        <div className="dp-modal-actions">
          {!isDefaultMode && (
            <button className="dp-btn dp-btn-ghost" onClick={onClose}>Cancel</button>
          )}
          <button
            className="dp-btn dp-btn-solid-success"
            style={{ minWidth: 140 }}
            onClick={onSubmit}
            disabled={!tempStatus.trim() || isLoading}
          >
            {isLoading ? "Saving…" : isDefaultMode ? "Set default status" : "Save status"}
          </button>
        </div>
      </div>
    </div>
  );
});

// ====== Main Dashboard Page ======

const DashboardPage = () => {
  const { isDarkMode } = useTheme();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  // UI
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Dashboard data
  const [dashboardStats, setDashboardStats] = useState(null);
  const [attendanceOverview, setAttendanceOverview] = useState(null);
  const [leaveOverview, setLeaveOverview] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState("");

  // Punch states
  const [myAttendance, setMyAttendance] = useState(null);
  const [punchLoading, setPunchLoading] = useState(false);
  const [punchError, setPunchError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // HR Availability states
  const [isAvailable, setIsAvailable] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState("Available for queries");
  const [nextAvailableAt, setNextAvailableAt] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Modal states
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [showDefaultStatusModal, setShowDefaultStatusModal] = useState(false);
  const [tempAvailabilityStatus, setTempAvailabilityStatus] = useState("");
  const [tempDefaultStatus, setTempDefaultStatus] = useState("");

  // Month/Year
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const handleMenuToggle = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  // Theme tokens -> exposed as CSS custom properties on the root wrapper
  const themeColors = useMemo(
    () => ({
      bg: isDarkMode ? "#0b1220" : "#f6f7fb",
      card: isDarkMode ? "#131b2e" : "#ffffff",
      cardSecondary: isDarkMode ? "#1b2436" : "#f3f5f9",
      textPrimary: isDarkMode ? "#eef2f8" : "#1a1d29",
      textSecondary: isDarkMode ? "#a8b3c7" : "#64748b",
      textMuted: isDarkMode ? "#7c8aa3" : "#94a3b8",
      border: isDarkMode ? "#223049" : "#e7e9f0",
      borderLight: isDarkMode ? "#2a3750" : "#eef0f5",
      success: "#059669",
      warning: "#d97706",
      error: "#dc2626",
      primary: "#155e75",
      accent: "#7c3aed",
    }),
    [isDarkMode]
  );

  const cssVars = useMemo(
    () => ({
      "--bg": themeColors.bg,
      "--card": themeColors.card,
      "--card-secondary": themeColors.cardSecondary,
      "--text-primary": themeColors.textPrimary,
      "--text-secondary": themeColors.textSecondary,
      "--text-muted": themeColors.textMuted,
      "--border": themeColors.border,
      "--border-light": themeColors.borderLight,
      "--success": themeColors.success,
      "--warning": themeColors.warning,
      "--error": themeColors.error,
      "--primary": themeColors.primary,
      "--accent": themeColors.accent,
    }),
    [themeColors]
  );

  const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

  const getMonthYearLabel = useCallback(() => {
    return new Date(selectedYear, selectedMonth).toLocaleString("default", {
      month: "long",
      year: "numeric",
    });
  }, [selectedMonth, selectedYear]);

  const getGreeting = useCallback(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const formatDateTime = useCallback((dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  const fetchAvailabilityStatus = useCallback(async () => {
    if (!admin?.id) return;

    try {
      const result = await EmployeesApi.getAvailabilityStatus(admin.id);

      if (result.success) {
        setIsAvailable(result.data?.isAvailable ?? true);
        setAvailabilityStatus(result.data?.availabilityStatus || "Available for queries");
        setNextAvailableAt(result.data?.nextAvailableAt || null);
        setLastUpdated(result.data?.lastUpdated || null);

        if (!result.data?.availabilityStatus) {
          setTimeout(() => {
            setShowDefaultStatusModal(true);
          }, 500);
        }
      }
    } catch (err) {
      console.error("Failed to fetch availability status:", err);
    }
  }, [admin?.id]);

  const updateAvailabilityStatus = useCallback(async (available, status) => {
    if (!admin?.id) return { success: false, message: "Admin ID is required" };

    setAvailabilityLoading(true);
    try {
      const result = await EmployeesApi.updateAvailability(admin.id, {
        isAvailable: available,
        availabilityStatus: status || "Available for queries",
      });

      if (result.success) {
        setIsAvailable(available);
        setAvailabilityStatus(status || "Available for queries");
        setNextAvailableAt(result.data?.nextAvailableAt || null);
        setLastUpdated(result.data?.lastUpdated || null);
        setShowAvailabilityModal(false);
        return { success: true };
      }
      return { success: false, message: result.message };
    } catch (err) {
      console.error("Failed to update availability:", err);
      return { success: false, message: err.message };
    } finally {
      setAvailabilityLoading(false);
    }
  }, [admin?.id]);

  const handleToggleAvailability = useCallback(async () => {
    if (isAvailable) {
      setTempAvailabilityStatus("Away from desk");
      setShowAvailabilityModal(true);
    } else {
      await updateAvailabilityStatus(true, "Available for queries");
    }
  }, [isAvailable, updateAvailabilityStatus]);

  const handleCustomStatusSubmit = useCallback(async () => {
    if (!tempAvailabilityStatus.trim()) return;
    await updateAvailabilityStatus(false, tempAvailabilityStatus);
    setTempAvailabilityStatus("");
  }, [tempAvailabilityStatus, updateAvailabilityStatus]);

  const handleDefaultStatusSubmit = useCallback(async () => {
    if (!tempDefaultStatus.trim()) return;
    await updateAvailabilityStatus(false, tempDefaultStatus);
    setTempDefaultStatus("");
  }, [tempDefaultStatus, updateAvailabilityStatus]);

  async function getAddressFromCoords(lat, lon) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
        { headers: { "User-Agent": "MyApp" } }
      );
      const data = await res.json();
      if (data?.display_name) return data.display_name;
    } catch (e) {
      console.warn("Nominatim failed:", e);
    }
    return `https://maps.google.com/?q=${lat},${lon}`;
  }

  const getLocation = useCallback(() => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({ latitude: null, longitude: null, address: "Unable to access GPS" });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          const address = await getAddressFromCoords(latitude, longitude);

          resolve({
            latitude,
            longitude,
            address,
            deviceInfo: JSON.stringify({
              userAgent: navigator.userAgent,
              platform: navigator.platform,
              language: navigator.language,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              screenResolution: `${window.screen.width}x${window.screen.height}`,
              timestamp: new Date().toISOString(),
            }),
          });
        },
        async (error) => {
          console.error("Geolocation error:", error);
          try {
            const res = await fetch("https://ipapi.co/json/");
            const ip = await res.json();
            if (ip?.latitude && ip?.longitude) {
              resolve({
                latitude: ip.latitude,
                longitude: ip.longitude,
                address: `${ip.city}, ${ip.region}, ${ip.country_name}`,
              });
              return;
            }
          } catch (e) {
            console.warn("IP fallback failed:", e);
          }
          resolve({ latitude: null, longitude: null, address: "Unable to fetch location" });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }, []);

  const fetchMyAttendance = useCallback(async () => {
    try {
      const result = await AttendanceApi.getMyTodayAttendance();
      if (result.success) {
        setMyAttendance(result.data);
      } else {
        console.warn("[fetchMyAttendance] ⚠️ API returned success=false", result);
        setMyAttendance(null);
      }
    } catch (err) {
      console.error("[fetchMyAttendance] ❌ Error fetching today's attendance:", err);
      setMyAttendance(null);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    if (!admin) return;

    setDataLoading(true);
    setError("");

    try {
      const statsRes = await DashboardApi.getDashboardStats();
      setDashboardStats(statsRes.data?.stats || null);

      await fetchMyAttendance();

      if (["hr", "manager", "superadmin"].includes(admin.role)) {
        await fetchAvailabilityStatus();

        const [attendanceRes, leaveRes] = await Promise.all([
          DashboardApi.getAttendanceOverview({
            month: selectedMonth + 1,
            year: selectedYear,
          }),
          DashboardApi.getLeaveOverview(),
        ]);

        setAttendanceOverview(attendanceRes.data?.overview || null);
        setLeaveOverview(leaveRes.data?.overview || null);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setDataLoading(false);
    }
  }, [admin, selectedMonth, selectedYear, fetchMyAttendance, fetchAvailabilityStatus]);

  const handlePunchIn = useCallback(async () => {
    setPunchLoading(true);
    setPunchError("");
    setSuccessMessage("");

    try {
      const location = await getLocation();

      if (!location.latitude || !location.longitude) {
        setPunchError("Location permission denied. Please enable location services.");
        setPunchLoading(false);
        return;
      }

      const result = await AttendanceApi.checkIn(location);

      if (result.success) {
        setSuccessMessage(result.message || "Successfully punched in!");
        await fetchMyAttendance();
        await fetchDashboardData();
      } else {
        setPunchError(result.message || "Failed to punch in");
      }
    } catch (err) {
      console.error("Punch in error:", err);
      setPunchError(err.message || "Failed to punch in. Please try again.");
    } finally {
      setPunchLoading(false);
    }
  }, [getLocation, fetchMyAttendance, fetchDashboardData]);

  const handlePunchOut = useCallback(async () => {
    setPunchLoading(true);
    setPunchError("");
    setSuccessMessage("");

    try {
      const location = await getLocation();
      const result = await AttendanceApi.checkOut(location);

      if (result.success) {
        setSuccessMessage(result.message || "Successfully punched out!");
        await fetchMyAttendance();
        await fetchDashboardData();
      } else {
        setPunchError(result.message || "Failed to punch out");
      }
    } catch (err) {
      console.error("Punch out error:", err);
      setPunchError(err.message || "Failed to punch out. Please try again.");
    } finally {
      setPunchLoading(false);
    }
  }, [getLocation, fetchMyAttendance, fetchDashboardData]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const metrics = useMemo(() => {
    if (!dashboardStats) return [];
    return [
      {
        label: "Total Employees",
        value: dashboardStats.totalEmployees,
        icon: "👥",
        color: themeColors.primary,
        trend: "+12%",
        description: "Registered workforce",
      },
      {
        label: "Present Today",
        value: dashboardStats.presentToday,
        icon: "✅",
        color: themeColors.success,
        trend: "+5%",
        description: "Active attendance",
      },
      {
        label: "Absent Today",
        value: dashboardStats.absentToday,
        icon: "❌",
        color: themeColors.error,
        trend: "-2%",
        description: "Missing today",
      },
      {
        label: "Pending Leaves",
        value: dashboardStats.pendingLeaves,
        icon: "⏳",
        color: themeColors.warning,
        trend: "+8%",
        description: "Awaiting approval",
      },
    ];
  }, [dashboardStats, themeColors]);

  const canPunchIn = useMemo(() => {
    if (!myAttendance) return true;
    return !myAttendance.isCheckedIn;
  }, [myAttendance]);

  const canPunchOut = useMemo(() => {
    if (!myAttendance) return false;
    return myAttendance.isCheckedIn && !myAttendance.isCheckedOut;
  }, [myAttendance]);

  // Auth loading
  if (adminLoading) {
    return (
      <div className="dp-loading-full" style={cssVars}>
        <DashboardStyles />
        <div style={{ textAlign: "center" }}>
          <div className="dp-spinner" />
          <p className="dp-loading-text">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  // Unauthorized
  if (!adminLoading && !admin) {
    return (
      <div className="dp-loading-full" style={{ ...cssVars, color: "var(--text-primary)" }}>
        <DashboardStyles />
        <div className="dp-unauth-card">
          <div style={{ fontSize: "56px", marginBottom: "14px", opacity: 0.7 }}>🔒</div>
          <h2 style={{ marginBottom: "8px", fontSize: "22px", fontWeight: 700, color: "var(--text-primary)" }}>
            Access denied
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "15px", margin: 0 }}>
            You are not authorized to access this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dp-root" style={cssVars}>
      <DashboardStyles />

      <Sidebar isCollapsed={sidebarCollapsed} onToggle={handleMenuToggle} isDarkMode={isDarkMode} />

      <div className="dp-content" style={{ marginLeft: sidebarWidth }}>
        <Navbar onMenuClick={handleMenuToggle} isCollapsed={sidebarCollapsed} isDarkMode={isDarkMode} admin={admin} />

        <main className="dp-main">
          <div className="dp-header-row">
            <div>
              <h1 className="dp-title">📊 Dashboard</h1>
              <p className="dp-subtitle">Welcome to your dashboard. Here's your overview for today.</p>
            </div>

            {admin?.role === "hr" && (
              <div className="dp-availability">
                <div className="dp-availability-row">
                  <div className="dp-availability-info">
                    <span className="dp-availability-eyebrow">HR Availability</span>
                    <span className="dp-status-pill">
                      <span className={`dp-status-dot${isAvailable ? "" : " is-away"}`} />
                      {availabilityStatus}
                    </span>
                  </div>

                  <button
                    className={`dp-btn ${isAvailable ? "dp-btn-solid-warning" : "dp-btn-solid-success"}`}
                    onClick={handleToggleAvailability}
                    disabled={availabilityLoading}
                  >
                    {availabilityLoading ? (
                      <>
                        <span className="dp-spinner-sm" /> Updating…
                      </>
                    ) : isAvailable ? (
                      "Set unavailable"
                    ) : (
                      "Set available"
                    )}
                  </button>

                  <button
                    className="dp-btn dp-btn-outline"
                    onClick={() => setShowAvailabilityModal(true)}
                    disabled={isAvailable || availabilityLoading}
                    style={{ minWidth: "auto" }}
                  >
                    ⚙️ Custom status
                  </button>
                </div>

                {!isAvailable && (nextAvailableAt || lastUpdated) && (
                  <div className="dp-availability-meta">
                    {nextAvailableAt && <span>Next available: {formatDateTime(nextAvailableAt)}</span>}
                    {lastUpdated && <span>Last updated: {formatDateTime(lastUpdated)}</span>}
                  </div>
                )}
              </div>
            )}
          </div>

          <AvailabilityModal
            isVisible={showDefaultStatusModal}
            onClose={() => setShowDefaultStatusModal(false)}
            tempStatus={tempDefaultStatus}
            setTempStatus={setTempDefaultStatus}
            onSubmit={handleDefaultStatusSubmit}
            isLoading={availabilityLoading}
            mode="default"
          />

          <AvailabilityModal
            isVisible={showAvailabilityModal}
            onClose={() => setShowAvailabilityModal(false)}
            tempStatus={tempAvailabilityStatus}
            setTempStatus={setTempAvailabilityStatus}
            onSubmit={handleCustomStatusSubmit}
            isLoading={availabilityLoading}
            mode="custom"
          />

          <div className="dp-two-col">
            <GoodMorningCard
              admin={admin}
              isDarkMode={isDarkMode}
              getGreeting={getGreeting}
              punchError={punchError}
              successMessage={successMessage}
            />
            <TodayAttendanceCard
              attendance={myAttendance}
              themeColors={themeColors}
              onPunchIn={handlePunchIn}
              onPunchOut={handlePunchOut}
              canPunchIn={canPunchIn}
              canPunchOut={canPunchOut}
              punchLoading={punchLoading}
            />
          </div>

          {dataLoading && (
            <div className="dp-card dp-loading-box">
              <div style={{ textAlign: "center" }}>
                <div className="dp-spinner" />
                <p className="dp-loading-text">Loading dashboard data…</p>
              </div>
            </div>
          )}

          {error && !dataLoading && (
            <div className="dp-error-banner">
              <span style={{ fontSize: "20px" }}>⚠️</span>
              <div style={{ flex: 1 }}>
                <strong style={{ color: "var(--error)", fontSize: "13.5px" }}>Error</strong>
                <p style={{ color: "var(--text-secondary)", margin: "4px 0 0 0", fontSize: "13.5px" }}>{error}</p>
              </div>
            </div>
          )}

          {!dataLoading && dashboardStats && (
            <div>
              <div style={{ marginBottom: "32px" }}>
                <h2 className="dp-section-title">Key Metrics</h2>
                <div className="dp-metrics-grid">
                  {metrics.map((stat, idx) => (
                    <MetricCard key={idx} stat={stat} />
                  ))}
                </div>
              </div>

              {["hr", "manager", "superadmin"].includes(admin?.role) && (
                <div>
                  <div className="dp-picker-row">
                    <span className="dp-picker-label">📅 View attendance for:</span>

                    <select
                      className="dp-select"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i} value={i}>
                          {new Date(0, i).toLocaleString("default", { month: "long" })}
                        </option>
                      ))}
                    </select>

                    <select
                      className="dp-select"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                    >
                      {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="dp-overview-grid">
                    {attendanceOverview && (
                      <div className="dp-card dp-overview-card">
                        <h3 className="dp-overview-title">📊 Attendance — {getMonthYearLabel()}</h3>
                        <div className="dp-stat-list">
                          <StatItem label="Present" value={attendanceOverview.present} color={themeColors.success} />
                          <StatItem label="Absent" value={attendanceOverview.absent} color={themeColors.error} />
                          <StatItem label="Half Days" value={attendanceOverview.halfDay} color={themeColors.warning} />
                          <StatItem label="On Leave" value={attendanceOverview.onLeave} color={themeColors.primary} />
                        </div>
                      </div>
                    )}

                    {leaveOverview && (
                      <div className="dp-card dp-overview-card">
                        <h3 className="dp-overview-title">🏖️ Leave Overview</h3>
                        <div className="dp-stat-list">
                          <StatItem label="Pending" value={leaveOverview.pending} color={themeColors.warning} />
                          <StatItem label="Approved" value={leaveOverview.approved} color={themeColors.success} />
                          <StatItem label="Rejected" value={leaveOverview.rejected} color={themeColors.error} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default React.memo(DashboardPage);