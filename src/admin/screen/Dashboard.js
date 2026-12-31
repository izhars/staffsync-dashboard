import React, { useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import TodayAttendanceCard from "../component/TodayAttendanceCard";
import { AdminContext, normalizeRole, ROLE_LABELS } from "../context/AdminContext";
import { DashboardApi, AttendanceApi, EmployeesApi } from "../api";
import NotificationApi from "../api/NotificationApi";
import ChatMessagesBell from "../component/ChatMessagesBell";
import { useTheme } from "../context/ThemeContext";
import LoadingSpinner from "../component/LoadingSpinner";
import { io } from "socket.io-client";
import { BASE_URL } from "../api/config";
import { GlobalStyles, Card, SectionLabel, Badge, IconChip, StatRow, Spinner, PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono, btnGhost, btnPrimary, selectStyle, inputStyle } from "../designSystem";

// ====== Notification Bell Component ======

const NotificationBell = React.memo(({ onNavigate }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [newHighlightId, setNewHighlightId] = useState(null);
  const dropdownRef = useRef(null);
  const socketRef = useRef(null);
  const highlightTimeoutRef = useRef(null);

  /* ---------- fetch recent + global unread count ---------- */
  const fetchRecent = useCallback(async () => {
    try {
      setLoading(true);
      const res = await NotificationApi.getMyNotifications({
        page: 1,
        limit: 6,
      });
      const array = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : [];
      setNotifications(array);

      // Prefer server-provided global unread count (unaffected by pagination)
      if (typeof res.data?.pagination?.unread === "number") {
        setUnreadCount(res.data.pagination.unread);
      } else {
        // Fallback: local count from this page only
        setUnreadCount(array.filter((n) => !n.read).length);
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecent();
  }, [fetchRecent]);

  /* ---------- socket: /notifications namespace + token auth ---------- */
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    // Connect to the /notifications namespace with auth (matches server)
    socketRef.current = io(`${BASE_URL}/notifications`, {
      transports: ["websocket", "polling"],
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    // Server auto-joins user:<id>, role:<role>, all rooms on connection.
    // No need to emit "register".

    socketRef.current.on("notification:new", (n) => {
      setNotifications((prev) => {
        if (prev.some((x) => x._id === n._id)) return prev;
        return [n, ...prev].slice(0, 6);
      });

      if (!n.read) setUnreadCount((c) => c + 1);

      setNewHighlightId(n._id);
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = setTimeout(() => setNewHighlightId(null), 4000);

      // Play notification sound
      try {
        const audio = new Audio("/notification.mp3");
        audio.volume = 0.3;
        audio.play().catch(() => { });
      } catch { }
    });

    socketRef.current.on("notification:read", ({ id }) => {
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
    });

    socketRef.current.on("notification:read-all", () => {
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    });

    socketRef.current.on("notification:deleted", ({ ids, all, unreadCount: u }) => {
      if (all) {
        setUnreadCount(0);
        setNotifications([]);
        return;
      }
      if (Array.isArray(ids) && ids.length > 0) {
        setNotifications((prev) => prev.filter((n) => !ids.includes(n._id)));
      }
      if (typeof u === "number") {
        setUnreadCount((c) => Math.max(0, c - u));
      }
    });

    socketRef.current.on("connect_error", (err) =>
      console.error("[bell socket] connect_error:", err.message)
    );

    return () => {
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      socketRef.current?.disconnect();
    };
  }, []);

  /* ---------- refresh on dropdown open ---------- */
  useEffect(() => {
    if (open) fetchRecent();
  }, [open, fetchRecent]);

  /* ---------- close on outside click ---------- */
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  /* ---------- close on Escape ---------- */
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* ---------- actions ---------- */
  const handleMarkAsRead = useCallback(async (id) => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));

      await NotificationApi.markAsRead(id);
      // socket will confirm via notification:read, but local update is fine
    } catch (err) {
      console.error("Mark as read error:", err);
      // Roll back on failure
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: false } : n))
      );
      setUnreadCount((c) => c + 1);
    }
  }, []);

  const handleMarkAllAsRead = useCallback(async () => {
    try {
      // Optimistic
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);

      await NotificationApi.markAllAsRead();
      // socket will confirm via notification:read-all
    } catch (err) {
      console.error("Mark all as read error:", err);
      fetchRecent(); // resync
    }
  }, [fetchRecent]);

  const handleItemClick = useCallback(
    (notification) => {
      if (!notification.read) handleMarkAsRead(notification._id);
      setOpen(false);

      const { meta, link, type } = notification;
      if (link) {
        onNavigate(link);
      } else if (meta?.ticketId || type === "ticket") {
        onNavigate("/admin/tickets");
      } else if (meta?.payrollId || type === "payroll") {
        onNavigate("/admin/payroll");
      } else if (meta?.taskId || type === "task") {
        onNavigate(meta?.taskId ? `/admin/tasks/${meta.taskId}` : "/admin/tasks");
      } else if (meta?.leaveId || type === "leave" || type === "leave_update") {
        onNavigate(meta?.leaveId ? `/admin/leaves/${meta.leaveId}` : "/admin/leaves");
      } else if (meta?.applicantId) {
        onNavigate(`/admin/employee/${meta.applicantId}`);
      } else if (meta?.attendanceId || type === "attendance") {
        onNavigate("/admin/attendance");
      } else if (meta?.expenseId || type === "expense") {
        onNavigate("/admin/expenses");
      } else if (meta?.announcementId || type === "announcement") {
        onNavigate("/admin/announcements");
      } else {
        onNavigate("/admin/notifications");
      }
    },
    [handleMarkAsRead, onNavigate]
  );

  /* ---------- helpers ---------- */
  const formatTimeAgo = (dateString) => {
    if (!dateString) return "";
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateString).toLocaleDateString();
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "success":
      case "payroll":
        return COLORS.green;
      case "warning":
      case "leave":
      case "leave_update":
      case "task":
        return COLORS.amber;
      case "error":
      case "expense":
        return COLORS.red;
      case "system":
      case "ticket":
      case "announcement":
        return COLORS.purple || COLORS.blue;
      case "attendance":
      case "call":
      case "message":
      default:
        return COLORS.blue;
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "success":
        return "✅";
      case "warning":
        return "⚠️";
      case "error":
        return "❌";
      case "system":
        return "⚙️";
      case "ticket":
        return "🎫";
      case "attendance":
        return "🕒";
      case "leave":
      case "leave_update":
        return "🏖️";
      case "payroll":
        return "💰";
      case "task":
        return "📋";
      case "announcement":
        return "📢";
      case "expense":
        return "💳";
      case "message":
        return "💬";
      case "call":
        return "📞";
      default:
        return "ℹ️";
    }
  };

  return (
    <div style={{ position: "relative" }} ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        title="Notifications"
        style={{
          position: "relative",
          background: open ? COLORS.blue.bg : "#fff",
          border: `0.5px solid ${open ? COLORS.blue.border : "#e5e7eb"}`,
          borderRadius: 10,
          width: 40,
          height: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.15s ease",
          fontSize: 18,
        }}
      >
        <span role="img" aria-label="Notifications">
          🔔
        </span>
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -4,
              right: -4,
              minWidth: 18,
              height: 18,
              padding: "0 5px",
              borderRadius: 9,
              background: COLORS.red.text,
              color: "#fff",
              fontSize: 10,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: mono,
              border: "2px solid #fff",
              boxSizing: "border-box",
            }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 380,
            maxWidth: "90vw",
            background: CARD_BG,
            border: "0.5px solid #e5e7eb",
            borderRadius: 12,
            boxShadow: "0 16px 40px rgba(15,23,42,0.16)",
            zIndex: 100,
            overflow: "hidden",
            animation: "fadeUp 0.15s ease",
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: "14px 16px",
              borderBottom: "0.5px solid #f3f4f6",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1a1d29" }}>
                Notifications
              </div>
              <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 1 }}>
                {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                style={{
                  background: "transparent",
                  border: "none",
                  color: PRIMARY,
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: "4px 8px",
                  borderRadius: 6,
                }}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {loading ? (
              <div style={{ padding: 32, display: "flex", justifyContent: "center" }}>
                <Spinner size={20} color="#e5e7eb" accent={PRIMARY} />
              </div>
            ) : notifications.length === 0 ? (
              <div
                style={{
                  padding: "36px 20px",
                  textAlign: "center",
                  color: "#9ca3af",
                }}
              >
                <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.5 }}>🔕</div>
                <div style={{ fontSize: 12.5, fontWeight: 500 }}>
                  No notifications yet
                </div>
                <div style={{ fontSize: 11, marginTop: 2 }}>
                  New updates will appear here
                </div>
              </div>
            ) : (
              notifications.map((n) => {
                const tone = getTypeColor(n.type);
                const highlighted = newHighlightId === n._id;
                return (
                  <div
                    key={n._id}
                    onClick={() => handleItemClick(n)}
                    style={{
                      padding: "12px 16px",
                      borderBottom: "0.5px solid #f9fafb",
                      cursor: "pointer",
                      display: "flex",
                      gap: 10,
                      background: highlighted
                        ? COLORS.blue.bg
                        : !n.read
                          ? "#fafbff"
                          : "#fff",
                      transition: "background 0.15s ease",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#f9fafb")
                    }
                    onMouseLeave={(e) =>
                    (e.currentTarget.style.background = highlighted
                      ? COLORS.blue.bg
                      : !n.read
                        ? "#fafbff"
                        : "#fff")
                    }
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: tone.bg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {getTypeIcon(n.type)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          marginBottom: 2,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12.5,
                            fontWeight: n.read ? 500 : 700,
                            color: "#1a1d29",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            flex: 1,
                          }}
                        >
                          {n.title || "Notification"}
                        </span>
                        {!n.read && (
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              background: PRIMARY,
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          color: "#6b7280",
                          lineHeight: 1.4,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {n.message || n.body || ""}
                      </div>
                      <div style={{ fontSize: 10.5, color: "#9ca3af", marginTop: 4 }}>
                        {formatTimeAgo(n.createdAt)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div
            style={{
              padding: "10px 16px",
              borderTop: "0.5px solid #f3f4f6",
              background: "#fafbfc",
              textAlign: "center",
            }}
          >
            <button
              onClick={() => {
                setOpen(false);
                onNavigate("/admin/notifications");
              }}
              style={{
                background: "transparent",
                border: "none",
                color: PRIMARY,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                padding: "6px 10px",
                borderRadius: 6,
                width: "100%",
              }}
            >
              View all notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
// ====== Device & Location Helpers ======

const isMobileDevice = () => {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const iPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /Mobi|Android|iPhone|iPod|Opera Mini|IEMobile/i.test(ua) || iPadOS;
};

const buildDeviceInfo = () => {
  try {
    return JSON.stringify({
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screenResolution: `${window.screen.width}x${window.screen.height}`,
      maxTouchPoints: navigator.maxTouchPoints || 0,
      isMobile: isMobileDevice(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return JSON.stringify({
      userAgent: "unknown",
      timestamp: new Date().toISOString(),
    });
  }
};

async function getAddressFromCoords(lat, lon) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { "User-Agent": "AttendanceApp/1.0" } }
    );
    const data = await res.json();
    if (data?.display_name) return data.display_name;
  } catch (e) {
    console.warn("[reverseGeocode] failed:", e);
  }
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

const getBrowserCoords = ({ timeoutMs = 6000, highAccuracy = true } = {}) =>
  new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        console.warn("[geolocation] timed out");
        resolve(null);
      }
    }, timeoutMs + 500);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const { latitude, longitude } = pos.coords;
        const address = await getAddressFromCoords(latitude, longitude);
        resolve({ latitude, longitude, address });
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        console.warn("[geolocation] error:", err?.code, err?.message);
        resolve(null);
      },
      { enableHighAccuracy: highAccuracy, timeout: timeoutMs, maximumAge: 0 }
    );
  });

const buildPunchPayload = async () => {
  const mobile = isMobileDevice();
  const deviceInfo = buildDeviceInfo();

  if (mobile) {
    const coords = await getBrowserCoords({
      timeoutMs: 8000,
      highAccuracy: true,
    });
    return {
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      address: coords?.address ?? "Mobile / GPS unavailable",
      deviceInfo,
      clientType: "mobile",
    };
  }

  return {
    latitude: null,
    longitude: null,
    address: "Desktop / No GPS",
    deviceInfo,
    clientType: "desktop",
  };
};

// ====== Small UI components ======

const CompactDateTimePill = React.memo(() => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const dateStr = now.toLocaleDateString([], {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });

  return (
    <div
      title={now.toLocaleString()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 12px",
        borderRadius: 999,
        background: "#F8FAFC",
        border: "1px solid #E2E8F0",
        fontSize: 12,
        fontWeight: 600,
        color: "#0F172A",
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: "#10B981",
          boxShadow: "0 0 0 3px rgba(16, 185, 129, 0.16)",
          flexShrink: 0,
        }}
      />
      <span style={{ color: "#64748B", fontWeight: 500 }}>{dateStr}</span>
      <span style={{ color: "#CBD5E1" }}>·</span>
      <span style={{ fontFamily: mono, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
        {timeStr}
      </span>
    </div>
  );
});

const MetricCard = React.memo(({ stat, delay = 0 }) => (
  <Card
    delay={delay}
    style={{
      padding: 20,
      borderRadius: 14,
      border: "1px solid #E2E8F0",
      boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 6px 18px rgba(15,23,42,0.03)",
      transition: "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
      }}
    >
      <IconChip tone={stat.tone} size={38}>
        {stat.icon}
      </IconChip>
      {stat.trend && (
        <Badge tone={stat.trendUp ? "green" : "red"}>{stat.trend}</Badge>
      )}
    </div>
    <div
      style={{
        fontSize: 28,
        fontWeight: 800,
        color: "#0F172A",
        fontFamily: mono,
        fontVariantNumeric: "tabular-nums",
        lineHeight: 1.05,
        marginBottom: 6,
      }}
    >
      {typeof stat.value === "number"
        ? stat.value.toLocaleString()
        : stat.value ?? "0"}
    </div>
    <div
      style={{
        fontSize: 13,
        fontWeight: 700,
        color: "#334155",
        marginBottom: 2,
      }}
    >
      {stat.label}
    </div>
    <div style={{ fontSize: 11.5, color: "#94A3B8" }}>{stat.description}</div>
  </Card>
));

const GoodMorningCard = React.memo(
  ({ admin, getGreeting, punchError, successMessage, roleLabel }) => {
    const [quote, setQuote] = useState(null);
    const [loadingQuote, setLoadingQuote] = useState(true);

    const fetchQuote = useCallback(async () => {
      setLoadingQuote(true);
      try {
        const response = await fetch(`${BASE_URL}/quotes/qotd`);
        const data = await response.json();
        if (data?.quote?.text) {
          setQuote({ text: data.quote.text, author: data.quote.author || "" });
        }
      } catch (err) {
        console.error("Failed to fetch quote:", err);
      } finally {
        setLoadingQuote(false);
      }
    }, []);

    useEffect(() => {
      fetchQuote();
    }, [fetchQuote]);

    return (
      <Card
      style={{
        padding: 22,
        borderRadius: 16,
        border: "1px solid #E2E8F0",
        boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 10px 26px rgba(15,23,42,0.04)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, ${PRIMARY} 0%, #6366F1 55%, #0EA5E9 100%)`,
        }}
      />
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 18,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <IconChip tone="blue" size={44}>
              👋
            </IconChip>
            <div>
              <h3
                style={{
                  fontSize: 17,
                  fontWeight: 800,
                  color: "#0F172A",
                  margin: "0 0 3px 0",
                  letterSpacing: "-0.01em",
                }}
              >
                {getGreeting()}
              </h3>
              <p style={{ fontSize: 13, color: "#64748B", margin: 0, fontWeight: 500 }}>
                Welcome back,{" "}
                <strong style={{ color: "#1E293B", fontWeight: 700 }}>
                  {admin?.fullName || admin?.firstName || admin?.email}
                </strong>
              </p>
            </div>
          </div>
          {roleLabel && (
            <Badge tone="blue">{roleLabel}</Badge>
          )}
        </div>

        <div
          style={{
            borderLeft: `3px solid ${PRIMARY}`,
            background: "#F8FAFC",
            borderRadius: "0 10px 10px 0",
            padding: "12px 14px",
            marginBottom: punchError || successMessage ? 14 : 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 4,
            }}
          >
            <p
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "#64748B",
                margin: 0,
              }}
            >
              Today's focus
            </p>
            <button
              type="button"
              onClick={fetchQuote}
              disabled={loadingQuote}
              title="New quote"
              style={{
                border: "none",
                background: "transparent",
                color: "#64748B",
                fontSize: 11,
                fontWeight: 600,
                cursor: loadingQuote ? "default" : "pointer",
                padding: "2px 6px",
                borderRadius: 6,
              }}
            >
              {loadingQuote ? "Loading..." : "↻ Refresh"}
            </button>
          </div>
          {loadingQuote && !quote ? (
            <p style={{ fontSize: 12.5, color: "#94A3B8", margin: 0 }}>
              Fetching today's quote...
            </p>
          ) : quote ? (
            <>
              <p
                style={{
                  fontSize: 13,
                  color: "#334155",
                  margin: 0,
                  lineHeight: 1.55,
                  fontWeight: 500,
                }}
              >
                “{quote.text}”
              </p>
              {quote.author && (
                <p
                  style={{
                    fontSize: 11.5,
                    color: "#64748B",
                    margin: "6px 0 0 0",
                    fontWeight: 600,
                  }}
                >
                  — {quote.author}
                </p>
              )}
            </>
          ) : (
            <p style={{ fontSize: 12.5, color: "#94A3B8", margin: 0 }}>
              Unable to load quote right now.
            </p>
          )}
        </div>

        {punchError && (
          <div
            style={{
              borderRadius: 10,
              padding: "10px 12px",
              marginBottom: 10,
              fontSize: 12.5,
              background: COLORS.red.bg,
              border: `0.5px solid ${COLORS.red.border}`,
              color: COLORS.red.text,
            }}
          >
            {punchError}
          </div>
        )}
        {successMessage && (
          <div
            style={{
              borderRadius: 10,
              padding: "10px 12px",
              marginBottom: 4,
              fontSize: 12.5,
              background: COLORS.green.bg,
              border: `0.5px solid ${COLORS.green.border}`,
              color: COLORS.green.text,
            }}
          >
            {successMessage}
          </div>
        )}
      </div>
    </Card>
    );
  }
);

// ====== Availability Status Modal ======

const AvailabilityModal = React.memo(
  ({
    isVisible,
    onClose,
    tempStatus,
    setTempStatus,
    onSubmit,
    isLoading,
    mode = "custom",
  }) => {
    useEffect(() => {
      if (!isVisible) return;
      const onKey = (e) => e.key === "Escape" && onClose();
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [isVisible, onClose]);

    if (!isVisible) return null;

    const isDefaultMode = mode === "default";
    const title = isDefaultMode ? "Set default status" : "Set custom status";
    const description = isDefaultMode
      ? "Set the status employees see when they check your availability."
      : "Let people know why you're unavailable right now.";
    const placeholder = isDefaultMode
      ? "e.g., Available for queries, Away from desk, In meeting"
      : "e.g., In a meeting, On break, Out of office";

    return (
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15,23,42,0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            background: CARD_BG,
            borderRadius: 12,
            padding: 22,
            width: 380,
            maxWidth: "90vw",
            border: "0.5px solid #e5e7eb",
            boxShadow: "0 16px 32px rgba(15,23,42,0.12)",
            animation: "fadeUp 0.18s ease",
          }}
        >
          <h3
            style={{
              margin: "0 0 6px 0",
              fontSize: 15.5,
              fontWeight: 700,
              color: "#1a1d29",
            }}
          >
            {title}
          </h3>
          <p
            style={{
              margin: "0 0 14px 0",
              fontSize: 12.5,
              color: "#6b7280",
              lineHeight: 1.5,
            }}
          >
            {description}
          </p>

          <input
            type="text"
            style={{ ...inputStyle, marginBottom: 16 }}
            value={tempStatus}
            onChange={(e) => setTempStatus(e.target.value)}
            placeholder={placeholder}
            onKeyDown={(e) => e.key === "Enter" && onSubmit()}
            autoFocus
          />

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            {!isDefaultMode && (
              <button
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={onClose}
              >
                Cancel
              </button>
            )}
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, minWidth: 132 }}
              onClick={onSubmit}
              disabled={!tempStatus.trim() || isLoading}
            >
              {isLoading ? (
                <>
                  <Spinner size={12} color="rgba(255,255,255,0.35)" accent="#fff" />{" "}
                  Saving
                </>
              ) : isDefaultMode ? (
                "Set default status"
              ) : (
                "Save status"
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }
);

// ====== Employee Growth Mini Chart (inline SVG) ======

const EmployeeGrowthChart = React.memo(({ data }) => {
  if (!data || data.length === 0) return null;

  const width = 560;
  const height = 160;
  const padding = { top: 16, right: 16, bottom: 28, left: 32 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const totals = data.map((d) => d.total);
  const maxVal = Math.max(...totals, 1);
  const minVal = Math.min(...totals, 0);
  const range = Math.max(maxVal - minVal, 1);

  const points = data.map((d, i) => {
    const x = padding.left + (i / (data.length - 1)) * chartW;
    const y =
      padding.top + chartH - ((d.total - minVal) / range) * chartH;
    return { x, y, ...d };
  });

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
  const areaD = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartH
    } L ${points[0].x} ${padding.top + chartH} Z`;

  return (
    <Card style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 14,
        }}
      >
        <div
          style={{ fontSize: 13.5, fontWeight: 600, color: "#1a1d29" }}
        >
          Employee growth
        </div>
        <Badge tone="blue">
          {data[data.length - 1].total} current
        </Badge>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = padding.top + chartH * t;
          return (
            <line
              key={i}
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="#f3f4f6"
              strokeWidth="1"
            />
          );
        })}

        {/* Area */}
        <path d={areaD} fill={PRIMARY} opacity="0.08" />

        {/* Line */}
        <path
          d={pathD}
          fill="none"
          stroke={PRIMARY}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3.5" fill={CARD_BG} stroke={PRIMARY} strokeWidth="2" />
            {i % 2 === 0 && (
              <text
                x={p.x}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#9ca3af"
              >
                {p.monthName}
              </text>
            )}
          </g>
        ))}
      </svg>
    </Card>
  );
});

// ====== Departments Widget ======

const DepartmentsCard = React.memo(({ departments }) => {
  if (!departments || departments.length === 0) return null;

  const total = departments.reduce((acc, d) => acc + d.employeeCount, 0) || 1;

  return (
    <Card style={{ padding: 20 }}>
      <div
        style={{
          fontSize: 13.5,
          fontWeight: 600,
          color: "#1a1d29",
          marginBottom: 14,
        }}
      >
        Departments
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {departments.map((dept) => {
          const pct = Math.round((dept.employeeCount / total) * 100);
          return (
            <div key={dept._id}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  color: "#374151",
                  marginBottom: 4,
                }}
              >
                <span style={{ fontWeight: 600 }}>
                  {dept.code} · {dept.name}
                </span>
                <span style={{ color: "#6b7280" }}>
                  {dept.employeeCount} ({pct}%)
                </span>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 4,
                  background: "#f3f4f6",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    background: PRIMARY,
                    borderRadius: 4,
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
});
// ====== Celebrations Widget ======

const CelebrationList = ({ items, emptyLabel, tone, icon, renderSubtitle }) => {
  if (!items || items.length === 0) {
    return (
      <div style={{ fontSize: 11.5, color: "#9ca3af", padding: "6px 0" }}>
        {emptyLabel}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {items.map((u) => (
        <div
          key={u._id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "6px 8px",
            borderRadius: 8,
            background: tone.bg,
            border: `0.5px solid ${tone.border}`,
          }}
        >
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: "50%",
              background: tone.text,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {(u.firstName?.[0] || "") + (u.lastName?.[0] || "")}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "#1a1d29",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {u.firstName} {u.lastName}
            </div>
            <div
              style={{
                fontSize: 10.5,
                color: "#6b7280",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {renderSubtitle(u)}
            </div>
          </div>
          <span style={{ fontSize: 14 }}>{icon}</span>
        </div>
      ))}
    </div>
  );
};

const CelebrationsCard = React.memo(({ celebrations }) => {
  if (!celebrations) return null;

  const {
    birthdays = {},
    marriageAnniversaries = {},
    workAnniversaries = {},
  } = celebrations;

  const hasAny =
    (birthdays.total || 0) +
    (marriageAnniversaries.total || 0) +
    (workAnniversaries.total || 0);

  return (
    <Card style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 14,
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 600, color: "#1a1d29" }}>
          🎉 Celebrations today
        </div>
        <Badge tone="purple">{hasAny} total</Badge>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Birthdays */}
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#9ca3af",
              marginBottom: 6,
            }}
          >
            🎂 Birthdays ({birthdays.total || 0})
          </div>
          <CelebrationList
            items={birthdays.data}
            emptyLabel="No birthdays today"
            tone={COLORS.purple || COLORS.blue}
            icon="🎂"
            renderSubtitle={(u) => u.designation || u.department?.name || ""}
          />
        </div>

        {/* Marriage anniversaries */}
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#9ca3af",
              marginBottom: 6,
            }}
          >
            💍 Marriage anniversaries ({marriageAnniversaries.total || 0})
          </div>
          <CelebrationList
            items={marriageAnniversaries.data}
            emptyLabel="No anniversaries today"
            tone={COLORS.amber}
            icon="💍"
            renderSubtitle={(u) => u.designation || u.department?.name || ""}
          />
        </div>

        {/* Work anniversaries */}
        <div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#9ca3af",
              marginBottom: 6,
            }}
          >
            🏆 Work anniversaries ({workAnniversaries.total || 0})
          </div>
          <CelebrationList
            items={workAnniversaries.data}
            emptyLabel="No work anniversaries today"
            tone={COLORS.green}
            icon="🏆"
            renderSubtitle={(u) =>
              u.yearsOfService
                ? `${u.yearsOfService} year${u.yearsOfService > 1 ? "s" : ""} · ${u.designation || ""
                }`
                : u.designation || ""
            }
          />
        </div>
      </div>
    </Card>
  );
});

// ====== Recent Activity Feed Widget ======

const RecentActivityCard = React.memo(({ activities, onNavigate, onRefresh, loading }) => {
  const getActivityIcon = (type) => {
    switch (type) {
      case 'attendance': return '🕒';
      case 'leave': return '🌴';
      case 'ticket': return '🎫';
      case 'task': return '✅';
      case 'announcement': return '📢';
      default: return '📌';
    }
  };

  const getActivityTone = (type) => {
    switch (type) {
      case 'attendance': return 'green';
      case 'leave': return 'amber';
      case 'ticket': return 'red';
      case 'task': return 'blue';
      case 'announcement': return 'purple';
      default: return 'blue';
    }
  };

  const formatTimeAgo = (dateString) => {
    if (!dateString) return '';
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateString).toLocaleDateString();
  };

  const handleActivityClick = (act) => {
    if (!onNavigate) return;
    switch (act.type) {
      case 'ticket': onNavigate('/admin/tickets'); break;
      case 'leave': onNavigate('/admin/leaves'); break;
      case 'attendance': onNavigate('/admin/attendence-today'); break;
      case 'task': onNavigate('/admin/tasks'); break;
      case 'announcement': onNavigate('/admin/announcements'); break;
      default: break;
    }
  };

  return (
    <Card style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1d29' }}>
            ⚡ Live Activity Feed
          </div>
          <Badge tone="blue">{activities?.length || 0} recent</Badge>
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            style={{
              background: 'transparent',
              border: 'none',
              color: PRIMARY,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              padding: '2px 6px',
              borderRadius: 4,
            }}
          >
            Refresh
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '30px 0', display: 'flex', justifyContent: 'center' }}>
          <Spinner size={20} color="#e5e7eb" accent={PRIMARY} />
        </div>
      ) : !activities || activities.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 12px', color: '#9ca3af' }}>
          <div style={{ fontSize: 26, marginBottom: 6, opacity: 0.6 }}>💤</div>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: '#6b7280' }}>No recent activity</div>
          <div style={{ fontSize: 11, marginTop: 2 }}>Events like punches, leaves and tickets will stream here</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 420, overflowY: 'auto' }}>
          {activities.map((act) => {
            const tone = getActivityTone(act.type);
            return (
              <div
                key={act.id}
                onClick={() => handleActivityClick(act)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#fafbfc',
                  border: '0.5px solid #f3f4f6',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f3f4f6';
                  e.currentTarget.style.borderColor = '#e5e7eb';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#fafbfc';
                  e.currentTarget.style.borderColor = '#f3f4f6';
                }}
              >
                <IconChip tone={tone} size={32}>
                  {getActivityIcon(act.type)}
                </IconChip>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#1a1d29', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {act.title}
                    </span>
                    <span style={{ fontSize: 10.5, color: '#9ca3af', flexShrink: 0, fontFamily: mono }}>
                      {formatTimeAgo(act.timestamp)}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#6b7280', lineHeight: 1.4, marginBottom: 4 }}>
                    {act.description}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {act.user?.name && (
                      <span style={{ fontSize: 11, color: '#374151', fontWeight: 500 }}>
                        {act.user.name}
                      </span>
                    )}
                    {act.badge?.label && (
                      <Badge tone={act.badge.tone || 'blue'}>{act.badge.label}</Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
});

// ====== Department Performance & Attendance Card ======

const DepartmentStatsCard = React.memo(({ departments }) => {
  if (!departments || departments.length === 0) return null;

  return (
    <Card style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1d29' }}>
          🏢 Department Attendance & Strength
        </div>
        <Badge tone="blue">{departments.length} departments</Badge>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 420, overflowY: 'auto' }}>
        {departments.map((dept) => {
          const rate = dept.attendanceRate != null ? dept.attendanceRate : 0;
          const rateColor =
            rate >= 90 ? COLORS.green.text : rate >= 75 ? PRIMARY : rate >= 50 ? COLORS.amber.text : COLORS.red.text;
          const barColor =
            rate >= 90 ? COLORS.green.text : rate >= 75 ? PRIMARY : rate >= 50 ? COLORS.amber.text : COLORS.red.text;

          return (
            <div
              key={dept._id || dept.code}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: '#fafbfc',
                border: '0.5px solid #f3f4f6',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: '#1a1d29' }}>
                    {dept.name}
                  </span>
                  {dept.code && (
                    <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 6, fontFamily: mono }}>
                      ({dept.code})
                    </span>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: rateColor, fontFamily: mono }}>
                    {rate}%
                  </span>
                  <span style={{ fontSize: 11, color: '#6b7280', marginLeft: 6 }}>
                    ({dept.presentToday || 0}/{dept.employeeCount || 0} present)
                  </span>
                </div>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 4,
                  background: '#e5e7eb',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, rate))}%`,
                    height: '100%',
                    background: barColor,
                    borderRadius: 4,
                    transition: 'width 0.5s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
});

// ====== Finance & Payroll Pipeline Card ======

const FinancePipelineCard = React.memo(({ stats, onNavigate }) => {
  if (!stats) return null;

  const pendingApproval = stats.pendingPayrollApproval ?? 0;
  const pendingProcessing = stats.pendingPayrollProcessing ?? stats.financeMetrics?.pendingPayrollReview ?? 0;
  const pendingPayment = stats.pendingPayrollPayment ?? stats.financeMetrics?.pendingPayrollDisbursement ?? 0;
  const paidThisMonth = stats.paidPayrollsThisMonth ?? stats.financeMetrics?.paidPayrollsThisMonth ?? 0;
  const monthlySpend = stats.monthlyPayrollSpend ?? stats.financeMetrics?.monthlyPayrollSpend ?? 0;
  const pendingDisbursementAmount = stats.pendingPayrollDisbursementAmount ?? stats.financeMetrics?.pendingPayrollDisbursementAmount ?? 0;

  const stages = [
    {
      step: '1',
      title: 'Awaiting HR Approval',
      count: pendingApproval,
      sub: 'HR Drafts',
      tone: 'amber',
      path: '/admin/payroll?status=draft',
      badge: 'HR Stage',
    },
    {
      step: '2',
      title: 'Ready for Review',
      count: pendingProcessing,
      sub: 'Approved by HR',
      tone: 'blue',
      path: '/admin/payroll?status=approved',
      badge: 'Action Required',
      actionLabel: 'Review & Process',
      urgent: pendingProcessing > 0,
    },
    {
      step: '3',
      title: 'Ready for Disbursement',
      count: pendingPayment,
      sub: 'Processed & Verified',
      tone: 'purple',
      path: '/admin/payroll?status=processed',
      badge: 'Payout Pending',
      actionLabel: 'Execute Payment',
      urgent: pendingPayment > 0,
    },
    {
      step: '4',
      title: 'Paid This Month',
      count: paidThisMonth,
      sub: `₹${Number(monthlySpend).toLocaleString('en-IN')}`,
      tone: 'green',
      path: '/admin/payroll?status=paid',
      badge: 'Settled',
    },
  ];

  return (
    <Card style={{ padding: 20, marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>💳</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1d29' }}>
              Payroll & Disbursement Pipeline
            </div>
            <Badge tone="purple">Finance Portal</Badge>
          </div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
            Real-time tracking of payroll preparation, verification, and disbursement stages
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => onNavigate('/admin/payroll')}
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              background: '#fff',
              border: '0.5px solid #e5e7eb',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              color: '#374151',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>📊</span> Full Payroll Module
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        {stages.map((st, i) => (
          <div
            key={i}
            onClick={() => onNavigate(st.path)}
            style={{
              padding: '14px 16px',
              borderRadius: 10,
              background: st.urgent ? COLORS[st.tone]?.bg || '#f9fafb' : '#fafbfc',
              border: `0.5px solid ${st.urgent ? COLORS[st.tone]?.border || '#e5e7eb' : '#f3f4f6'}`,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: COLORS[st.tone]?.text || PRIMARY,
                  color: '#fff',
                  fontSize: 11,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: mono,
                }}>
                  {st.step}
                </span>
                <Badge tone={st.tone}>{st.badge}</Badge>
              </div>

              <div style={{ fontSize: 24, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1.1, marginBottom: 4 }}>
                {st.count}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 2 }}>
                {st.title}
              </div>
              <div style={{ fontSize: 11.5, color: '#6b7280' }}>
                {st.sub}
              </div>
            </div>

            {st.actionLabel && st.count > 0 && (
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: '0.5px solid rgba(0,0,0,0.06)' }}>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: COLORS[st.tone]?.text || PRIMARY }}>
                  {st.actionLabel} →
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 16,
        padding: '12px 16px',
        borderRadius: 8,
        background: '#f8fafc',
        border: '0.5px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        fontSize: 12.5,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span style={{ color: '#64748b' }}>Pending Release: </span>
            <strong style={{ color: COLORS.amber.text, fontFamily: mono }}>
              ₹{Number(pendingDisbursementAmount).toLocaleString('en-IN')}
            </strong>
          </div>
          <div>
            <span style={{ color: '#64748b' }}>Settled Spend This Month: </span>
            <strong style={{ color: COLORS.green.text, fontFamily: mono }}>
              ₹{Number(monthlySpend).toLocaleString('en-IN')}
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => onNavigate('/admin/reimbursement-batches')}
            style={{
              background: 'none',
              border: 'none',
              color: PRIMARY,
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            Reimbursement Batches ({stats.pendingReimbursements ?? 0}) →
          </button>
        </div>
      </div>
    </Card>
  );
});

// ====== Quick Actions Bar ======

const QuickActionsBar = React.memo(({ role, onNavigate }) => {
  const actions = useMemo(() => {
    switch (role) {
      case 'superadmin':
      case 'hr_admin':
        return [
          { label: '+ Add Employee', path: '/admin/create-employee', icon: '👤' },
          { label: 'Review Leaves', path: '/admin/leaves', icon: '🌴' },
          { label: 'Support Tickets', path: '/admin/tickets', icon: '🎫' },
          { label: 'Manage Tasks', path: '/admin/tasks', icon: '📋' },
          { label: "Today's Attendance", path: '/admin/attendence-today', icon: '🕒' },
        ];
      case 'manager':
      case 'team_lead':
        return [
          { label: 'Team Directory', path: '/admin/all-employee', icon: '👥' },
          { label: 'Review Leaves', path: '/admin/leaves', icon: '🌴' },
          { label: 'Assign Task', path: '/admin/tasks/create', icon: '➕' },
          { label: 'Support Tickets', path: '/admin/tickets', icon: '🎫' },
        ];
      case 'finance':
        return [
          { label: 'Process Payroll', path: '/admin/payroll?status=approved', icon: '🏦' },
          { label: 'Disburse Salaries', path: '/admin/payroll?status=processed', icon: '💸' },
          { label: 'Review Expenses', path: '/admin/expenses', icon: '💳' },
          { label: 'Reimbursements', path: '/admin/reimbursement-batches', icon: '💵' },
          { label: 'Payroll & Reports', path: '/admin/payroll', icon: '📊' },
          { label: 'Support Tickets', path: '/admin/tickets', icon: '🎫' },
        ];
      case 'employee':
        return [
          { label: 'Request Leave', path: '/admin/leaves', icon: '🌴' },
          { label: 'Raise Ticket', path: '/admin/tickets', icon: '🎫' },
          { label: 'My Tasks', path: '/admin/tasks', icon: '📋' },
          { label: 'Holiday Calendar', path: '/admin/holiday', icon: '📅' },
        ];
      default:
        return [];
    }
  }, [role]);

  if (!actions.length) return null;

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>
        Quick actions
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {actions.map((act, i) => (
          <button
            key={i}
            onClick={() => onNavigate(act.path)}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              background: '#fff',
              border: '0.5px solid #e5e7eb',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              fontWeight: 600,
              color: '#374151',
              boxShadow: '0 1px 2px rgba(15,23,42,0.04)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = PRIMARY;
              e.currentTarget.style.color = PRIMARY;
              e.currentTarget.style.background = '#f9fafb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e5e7eb';
              e.currentTarget.style.color = '#374151';
              e.currentTarget.style.background = '#fff';
            }}
          >
            <span>{act.icon}</span>
            <span>{act.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
});

// ====== Main Dashboard Page ======

const DashboardPage = () => {
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const [dashboardStats, setDashboardStats] = useState(null);
  const [attendanceOverview, setAttendanceOverview] = useState(null);
  const [leaveOverview, setLeaveOverview] = useState(null);
  const [employeeGrowth, setEmployeeGrowth] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState("");

  const [recentActivities, setRecentActivities] = useState([]);
  const [recentActivitiesLoading, setRecentActivitiesLoading] = useState(false);
  const [departmentStats, setDepartmentStats] = useState([]);

  const [myAttendance, setMyAttendance] = useState(null);
  const [punchLoading, setPunchLoading] = useState(false);
  const [punchError, setPunchError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [isAvailable, setIsAvailable] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState(
    "Available for queries"
  );
  const [nextAvailableAt, setNextAvailableAt] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [showDefaultStatusModal, setShowDefaultStatusModal] = useState(false);
  const [tempAvailabilityStatus, setTempAvailabilityStatus] = useState("");
  const [tempDefaultStatus, setTempDefaultStatus] = useState("");
  const [celebrations, setCelebrations] = useState(null);
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const currentRole = useMemo(() => normalizeRole(admin?.role), [admin?.role]);

  const isPrivileged = useMemo(
    () => ["superadmin", "hr_admin", "manager", "team_lead", "finance"].includes(currentRole),
    [currentRole]
  );

  const canManageHRAvailability = useMemo(
    () => ["superadmin", "hr_admin"].includes(currentRole),
    [currentRole]
  );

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

  // ====== Fetching ======

  const fetchAvailabilityStatus = useCallback(async () => {
    if (!admin?.id) return;
    try {
      const result = await EmployeesApi.getAvailabilityStatus(admin.id);
      if (result.success) {
        setIsAvailable(result.data?.isAvailable ?? true);
        setAvailabilityStatus(
          result.data?.availabilityStatus || "Available for queries"
        );
        setNextAvailableAt(result.data?.nextAvailableAt || null);
        setLastUpdated(result.data?.lastUpdated || null);
        if (!result.data?.availabilityStatus) {
          setTimeout(() => setShowDefaultStatusModal(true), 500);
        }
      }
    } catch (err) {
      console.error("Failed to fetch availability status:", err);
    }
  }, [admin?.id]);

  const fetchMyAttendance = useCallback(async () => {
    try {
      const result = await AttendanceApi.getMyTodayAttendance();
      setMyAttendance(result.success ? result.data : null);
    } catch (err) {
      console.error("[fetchMyAttendance] Error:", err);
      setMyAttendance(null);
    }
  }, []);

  const fetchRecentActivities = useCallback(async () => {
    try {
      setRecentActivitiesLoading(true);
      const res = await DashboardApi.getRecentActivity({ limit: 12 });
      if (res.data?.activities) {
        setRecentActivities(res.data.activities);
      }
    } catch (err) {
      console.warn("Failed to fetch recent activity feed:", err);
    } finally {
      setRecentActivitiesLoading(false);
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    if (!admin) return;
    setDataLoading(true);
    setError("");
    try {
      // 1. Core role-aware dashboard stats
      const statsRes = await DashboardApi.getDashboardStats();
      setDashboardStats(statsRes.data?.stats || null);

      // 2. Personal punch status
      await fetchMyAttendance();

      // 3. Parallel feed & department stats
      fetchRecentActivities();
      DashboardApi.getDepartmentStats()
        .then((deptRes) => {
          if (deptRes.data?.departments) {
            setDepartmentStats(deptRes.data.departments);
          }
        })
        .catch((e) => console.warn("Failed to load department stats:", e));

      // 4. Availability for HR / Admin
      if (canManageHRAvailability) {
        fetchAvailabilityStatus();
      }

      // 5. Analytics & Celebrations (safe with allSettled)
      const [attendanceRes, leaveRes, growthRes, celebrationsRes] = await Promise.allSettled([
        DashboardApi.getAttendanceOverview({
          month: selectedMonth + 1,
          year: selectedYear,
        }),
        DashboardApi.getLeaveOverview({ year: selectedYear }),
        DashboardApi.getEmployeeGrowth({ year: selectedYear }),
        DashboardApi.getCelebrations({ page: 1, limit: 5 }),
      ]);

      if (attendanceRes.status === "fulfilled") {
        setAttendanceOverview(attendanceRes.value.data?.overview || null);
      }
      if (leaveRes.status === "fulfilled") {
        setLeaveOverview(leaveRes.value.data?.overview || null);
      }
      if (growthRes.status === "fulfilled") {
        setEmployeeGrowth(growthRes.value.data?.data || null);
      }
      if (celebrationsRes.status === "fulfilled") {
        setCelebrations(celebrationsRes.value.data?.celebrations || null);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setDataLoading(false);
    }
  }, [
    admin,
    canManageHRAvailability,
    selectedMonth,
    selectedYear,
    fetchMyAttendance,
    fetchRecentActivities,
    fetchAvailabilityStatus,
  ]);

  // ====== Availability ======

  const updateAvailabilityStatus = useCallback(
    async (available, status) => {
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
    },
    [admin?.id]
  );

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

  // ====== Punch In / Out ======

  const handlePunchIn = useCallback(async () => {
    setPunchLoading(true);
    setPunchError("");
    setSuccessMessage("");
    try {
      const payload = await buildPunchPayload();
      console.log("[punch-in] payload:", {
        ...payload,
        deviceInfo: "…truncated…",
      });

      const result = await AttendanceApi.checkIn(payload);

      if (result.success) {
        setSuccessMessage(result.message || "Successfully punched in!");
        await fetchMyAttendance();
        await fetchDashboardData();
      } else {
        setPunchError(result.message || "Failed to punch in");
      }
    } catch (err) {
      console.error("Punch in error:", err);
      setPunchError(
        err?.response?.data?.message ||
        err.message ||
        "Failed to punch in. Please try again."
      );
    } finally {
      setPunchLoading(false);
    }
  }, [fetchMyAttendance, fetchDashboardData]);

  const handlePunchOut = useCallback(async () => {
    setPunchLoading(true);
    setPunchError("");
    setSuccessMessage("");
    try {
      const payload = await buildPunchPayload();
      console.log("[punch-out] payload:", {
        ...payload,
        deviceInfo: "…truncated…",
      });

      const result = await AttendanceApi.checkOut(payload);

      if (result.success) {
        setSuccessMessage(result.message || "Successfully punched out!");
        await fetchMyAttendance();
        await fetchDashboardData();
      } else {
        setPunchError(result.message || "Failed to punch out");
      }
    } catch (err) {
      console.error("Punch out error:", err);
      setPunchError(
        err?.response?.data?.message ||
        err.message ||
        "Failed to punch out. Please try again."
      );
    } finally {
      setPunchLoading(false);
    }
  }, [fetchMyAttendance, fetchDashboardData]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ====== Derived ======

  const metrics = useMemo(() => {
    if (!dashboardStats) return [];

    if (currentRole === "employee") {
      const punchStatus = myAttendance?.isCheckedOut
        ? "Punched Out"
        : myAttendance?.isCheckedIn
          ? "Checked In"
          : "Not Checked In";
      const hoursWorked =
        myAttendance?.totalWorkHours != null
          ? `${myAttendance.totalWorkHours.toFixed(1)} hrs`
          : "0.0 hrs";
      const leaveBal =
        dashboardStats.leaves?.balance != null
          ? dashboardStats.leaves.balance
          : (dashboardStats.leaves?.totalAllocated || 0) -
          (dashboardStats.leaves?.used || 0);

      return [
        {
          label: "Today's Status",
          value: punchStatus,
          icon: myAttendance?.isCheckedIn ? "✅" : "⏰",
          tone: myAttendance?.isCheckedIn ? "green" : "amber",
          description: myAttendance?.checkIn
            ? `In at ${new Date(myAttendance.checkIn).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}`
            : "Ready to punch",
        },
        {
          label: "Hours Worked",
          value: hoursWorked,
          icon: "⏳",
          tone: "blue",
          description: "Logged today",
        },
        {
          label: "Leave Balance",
          value: leaveBal,
          icon: "🌴",
          tone: "purple",
          description: `${dashboardStats.leaves?.used || 0} days used this year`,
        },
        {
          label: "Pending Leaves",
          value: dashboardStats.leaves?.pending || 0,
          icon: "📝",
          tone: "amber",
          description: "Awaiting approval",
        },
        {
          label: "My Open Tasks",
          value: dashboardStats.myOpenTasks || 0,
          icon: "📋",
          tone: "blue",
          description: "Active assignments",
        },
        {
          label: "My Support Tickets",
          value: dashboardStats.myActiveTickets || 0,
          icon: "🎫",
          tone: "green",
          description: "Tickets in progress",
        },
      ];
    }

    if (currentRole === "manager" || currentRole === "team_lead") {
      return [
        {
          label: "My Team Size",
          value: dashboardStats.teamMembersCount ?? 0,
          icon: "👥",
          tone: "blue",
          description: "Direct reports",
        },
        {
          label: "Team Present Today",
          value: dashboardStats.teamPresentToday ?? 0,
          icon: "✅",
          tone: "green",
          description: "On-duty today",
        },
        {
          label: "Team Absent Today",
          value: dashboardStats.teamAbsentToday ?? 0,
          icon: "❌",
          tone: "red",
          description: "Unaccounted / absent",
        },
        {
          label: "Team Pending Leaves",
          value: dashboardStats.teamPendingLeaves ?? 0,
          icon: "⏳",
          tone: "amber",
          description: "Requires review",
        },
        {
          label: "Team Open Tasks",
          value: dashboardStats.teamOpenTasks ?? 0,
          icon: "📋",
          tone: "purple",
          description: "Tasks in progress",
        },
        {
          label: "Company Workforce",
          value: dashboardStats.totalEmployees ?? 0,
          icon: "🏢",
          tone: "blue",
          description: "Total company staff",
        },
      ];
    }

    if (currentRole === "finance") {
      const pendingProcessing = dashboardStats.pendingPayrollProcessing ?? dashboardStats.financeMetrics?.pendingPayrollReview ?? 0;
      const pendingPayment = dashboardStats.pendingPayrollPayment ?? dashboardStats.financeMetrics?.pendingPayrollDisbursement ?? 0;
      const paidThisMonth = dashboardStats.paidPayrollsThisMonth ?? dashboardStats.financeMetrics?.paidPayrollsThisMonth ?? 0;
      const monthlySpend = dashboardStats.monthlyPayrollSpend ?? dashboardStats.financeMetrics?.monthlyPayrollSpend ?? 0;
      const pendingDisbursementAmount = dashboardStats.pendingPayrollDisbursementAmount ?? dashboardStats.financeMetrics?.pendingPayrollDisbursementAmount ?? 0;

      return [
        {
          label: "Payrolls to Process",
          value: pendingProcessing,
          icon: "🏦",
          tone: pendingProcessing > 0 ? "amber" : "blue",
          description: "Approved by HR, awaiting review",
        },
        {
          label: "Payrolls to Disburse",
          value: pendingPayment,
          icon: "💸",
          tone: pendingPayment > 0 ? "purple" : "green",
          description: "Processed, ready for payment",
        },
        {
          label: "Monthly Payroll Spend",
          value: `₹${Number(monthlySpend).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
          icon: "💰",
          tone: "green",
          description: `${paidThisMonth} payrolls paid this month`,
        },
        {
          label: "Pending Disbursement",
          value: `₹${Number(pendingDisbursementAmount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
          icon: "⏳",
          tone: "amber",
          description: "Total pending salary release",
        },
        {
          label: "Pending Expenses",
          value: dashboardStats.pendingExpenses ?? 0,
          icon: "💳",
          tone: "amber",
          description: "Claims needing review",
        },
        {
          label: "Pending Reimbursements",
          value: dashboardStats.pendingReimbursements ?? 0,
          icon: "💵",
          tone: "purple",
          description: "Batches to disburse",
        },
      ];
    }

    // Default: superadmin & hr_admin
    return [
      {
        label: "Total employees",
        value: dashboardStats.totalEmployees,
        icon: "👥",
        tone: "blue",
        trend: "+12%",
        trendUp: true,
        description: "Registered workforce",
      },
      {
        label: "Departments",
        value: dashboardStats.totalDepartments,
        icon: "🏢",
        tone: "purple",
        trend: null,
        trendUp: true,
        description: "Active departments",
      },
      {
        label: "Present today",
        value: dashboardStats.presentToday,
        icon: "✅",
        tone: "green",
        trend: "+5%",
        trendUp: true,
        description: "Active attendance",
      },
      {
        label: "Late today",
        value: dashboardStats.lateToday,
        icon: "⏰",
        tone: "amber",
        trend: null,
        trendUp: false,
        description: "Late check-ins",
      },
      {
        label: "Absent today",
        value: dashboardStats.absentToday,
        icon: "❌",
        tone: "red",
        trend: "-2%",
        trendUp: false,
        description: "Missing today",
      },
      {
        label: "On leave",
        value: dashboardStats.onLeaveToday,
        icon: "🌴",
        tone: "blue",
        trend: null,
        trendUp: true,
        description: "Approved leaves today",
      },
      {
        label: "Pending leaves",
        value: dashboardStats.pendingLeaves,
        icon: "⏳",
        tone: "amber",
        trend: "+8%",
        trendUp: true,
        description: "Awaiting approval",
      },
      {
        label: "Open tickets",
        value: dashboardStats.openTickets ?? 0,
        icon: "🎫",
        tone: dashboardStats.urgentTickets > 0 ? "red" : "purple",
        trend:
          dashboardStats.urgentTickets > 0
            ? `${dashboardStats.urgentTickets} urgent`
            : null,
        trendUp: false,
        description: "Support tickets",
      },
      {
        label: "Open tasks",
        value: dashboardStats.openTasks ?? 0,
        icon: "📋",
        tone: "blue",
        trend: null,
        trendUp: true,
        description: "Pending projects",
      },
      {
        label: "Month leaves",
        value: dashboardStats.monthLeaves,
        icon: "📅",
        tone: "purple",
        trend: null,
        trendUp: true,
        description: "Leaves this month",
      },
    ];
  }, [dashboardStats, currentRole, myAttendance]);

  const canPunchIn = useMemo(
    () => !myAttendance || !myAttendance.isCheckedIn,
    [myAttendance]
  );
  const canPunchOut = useMemo(
    () =>
      myAttendance && myAttendance.isCheckedIn && !myAttendance.isCheckedOut,
    [myAttendance]
  );

  // ====== Guards ======

  if (adminLoading) {
    return (
      <LoadingSpinner
        message="Loading dashboard…"
        subtitle="Fetching your latest stats and attendance"
        fullscreen
        size={56}
      />
    );
  }

  if (!adminLoading && !admin) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PAGE_BG,
        }}
      >
        <GlobalStyles />
        <div
          style={{
            background: CARD_BG,
            padding: 40,
            borderRadius: 12,
            textAlign: "center",
            border: "0.5px solid #f3f4f6",
            maxWidth: 340,
          }}
        >
          <IconChip tone="red" size={44}>
            🔒
          </IconChip>
          <h2
            style={{
              margin: "16px 0 6px 0",
              fontSize: 18,
              fontWeight: 700,
              color: "#1a1d29",
            }}
          >
            Access denied
          </h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>
            You are not authorized to access this page.
          </p>
        </div>
      </div>
    );
  }

  // ====== Render ======

  return (
    <div
      className="ds-root"
      style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}
    >
      <GlobalStyles />

      {/* Sticky sub-header — now a floating rounded card with padding matching sidebar */}
      {/* Sticky wrapper — full-width, background matches page so nothing shows through */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: "12px 12px 0",
        }}
      >
        {/* Inner rounded card */}
        <div
          style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            {/* Left side: icon + title */}
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IconChip tone="blue" size={28}>
                📊
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                  Dashboard
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  Your overview for today
                </div>
              </div>
            </div>

            {/* Right side: compact live date/time pill + messages & bell */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <CompactDateTimePill />
              <ChatMessagesBell onNavigate={navigate} />
              <NotificationBell onNavigate={navigate} />
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: "20px 12px 48px" }}>
        {/* HR availability banner */}
        {canManageHRAvailability && (
          <Card
            style={{
              padding: "14px 18px",
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#9ca3af",
                  marginBottom: 6,
                }}
              >
                HR availability
              </div>
              <Badge tone={isAvailable ? "green" : "amber"} dot>
                {availabilityStatus}
              </Badge>
              {!isAvailable && (nextAvailableAt || lastUpdated) && (
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    fontSize: 11,
                    color: "#9ca3af",
                    marginTop: 8,
                  }}
                >
                  {nextAvailableAt && (
                    <span>
                      Next available: {formatDateTime(nextAvailableAt)}
                    </span>
                  )}
                  {lastUpdated && (
                    <span>Last updated: {formatDateTime(lastUpdated)}</span>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => setShowAvailabilityModal(true)}
                disabled={isAvailable || availabilityLoading}
              >
                Custom status
              </button>
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, minWidth: 122 }}
                onClick={handleToggleAvailability}
                disabled={availabilityLoading}
              >
                {availabilityLoading ? (
                  <>
                    <Spinner
                      size={12}
                      color="rgba(255,255,255,0.35)"
                      accent="#fff"
                    />{" "}
                    Updating
                  </>
                ) : isAvailable ? (
                  "Set unavailable"
                ) : (
                  "Set available"
                )}
              </button>
            </div>
          </Card>
        )}

        {/* Modals */}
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

        {/* Top: greeting + attendance */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: 16,
            marginBottom: 24,
          }}
        >
          <GoodMorningCard
            admin={admin}
            getGreeting={getGreeting}
            punchError={punchError}
            successMessage={successMessage}
            roleLabel={ROLE_LABELS[currentRole] || currentRole}
          />
          <TodayAttendanceCard
            attendance={myAttendance}
            themeColors={{
              success: COLORS.green.text,
              warning: COLORS.amber.text,
              error: COLORS.red.text,
              primary: PRIMARY,
            }}
            onPunchIn={handlePunchIn}
            onPunchOut={handlePunchOut}
            canPunchIn={canPunchIn}
            canPunchOut={canPunchOut}
            punchLoading={punchLoading}
          />
        </div>

        {/* Loading */}
        {dataLoading && (
          <LoadingSpinner
            fullscreen={false}
            injectGlobalStyles={false}
            message="Loading metrics…"
            subtitle="Crunching today's numbers"
            size={36}
          />
        )}

        {/* Error */}
        {error && !dataLoading && (
          <Card
            style={{
              padding: "14px 16px",
              marginBottom: 24,
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              borderColor: COLORS.red.border,
            }}
          >
            <Badge tone="red">Error</Badge>
            <p style={{ color: "#6b7280", margin: 0, fontSize: 13 }}>
              {error}
            </p>
          </Card>
        )}

        {/* Metrics + overviews */}
        {!dataLoading && dashboardStats && (
          <div>
            {/* Quick actions */}
            <QuickActionsBar role={currentRole} onNavigate={navigate} />

            {/* Key metrics */}
            <div style={{ marginBottom: 32 }}>
              <SectionLabel>Key metrics</SectionLabel>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 16,
                }}
              >
                {metrics.map((stat, idx) => (
                  <MetricCard key={idx} stat={stat} delay={idx * 30} />
                ))}
              </div>
            </div>

            {/* Live Activity Feed + Department Attendance Rate */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
                gap: 16,
                marginBottom: 32,
              }}
            >
              <RecentActivityCard
                activities={recentActivities}
                loading={recentActivitiesLoading}
                onRefresh={fetchRecentActivities}
                onNavigate={navigate}
              />
              <DepartmentStatsCard
                departments={
                  departmentStats && departmentStats.length > 0
                    ? departmentStats
                    : dashboardStats?.departments
                }
              />
            </div>

            {/* Privileged sections */}
            {isPrivileged && (
              <div>
                {(currentRole === 'finance' || currentRole === 'superadmin') && (
                  <FinancePipelineCard stats={dashboardStats} onNavigate={navigate} />
                )}

                {/* Month/Year selector */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 18,
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: "#374151",
                    }}
                  >
                    View attendance for
                  </span>
                  <select
                    className="ds-select"
                    style={selectStyle}
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={i}>
                        {new Date(0, i).toLocaleString("default", {
                          month: "long",
                        })}
                      </option>
                    ))}
                  </select>
                  <select
                    className="ds-select"
                    style={selectStyle}
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                  >
                    {Array.from(
                      { length: 6 },
                      (_, i) => new Date().getFullYear() - i
                    ).map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Attendance + Leave */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: 16,
                    marginBottom: 16,
                  }}
                >
                  {attendanceOverview && (
                    <Card style={{ padding: 20 }}>
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: "#1a1d29",
                          marginBottom: 12,
                        }}
                      >
                        Attendance — {getMonthYearLabel()}
                      </div>
                      <StatRow
                        label="Present"
                        value={attendanceOverview.present}
                        tone="green"
                      />
                      <StatRow
                        label="Absent"
                        value={attendanceOverview.absent}
                        tone="red"
                      />
                      <StatRow
                        label="Half days"
                        value={attendanceOverview.halfDay}
                        tone="amber"
                      />
                      <StatRow
                        label="On leave"
                        value={attendanceOverview.onLeave}
                        tone="blue"
                      />
                      <StatRow
                        label="Late arrivals"
                        value={attendanceOverview.late}
                        tone="amber"
                      />
                      <StatRow
                        label="Total records"
                        value={attendanceOverview.totalRecords}
                        tone="blue"
                      />
                      <StatRow
                        label="Total work hours"
                        value={
                          attendanceOverview.totalWorkHours != null
                            ? attendanceOverview.totalWorkHours.toFixed(1)
                            : "0"
                        }
                        tone="purple"
                      />
                    </Card>
                  )}

                  {leaveOverview && (
                    <Card style={{ padding: 20 }}>
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: "#1a1d29",
                          marginBottom: 12,
                        }}
                      >
                        Leave overview — {selectedYear}
                      </div>
                      <StatRow
                        label="Total"
                        value={leaveOverview.total}
                        tone="blue"
                      />
                      <StatRow
                        label="Pending"
                        value={leaveOverview.pending}
                        tone="amber"
                      />
                      <StatRow
                        label="Approved"
                        value={leaveOverview.approved}
                        tone="green"
                      />
                      <StatRow
                        label="Rejected"
                        value={leaveOverview.rejected}
                        tone="red"
                      />
                      <StatRow
                        label="Cancelled"
                        value={leaveOverview.cancelled}
                        tone="blue"
                      />
                      <StatRow
                        label="Total days"
                        value={leaveOverview.totalDays}
                        tone="purple"
                      />
                      {leaveOverview.byType && (
                        <>
                          <StatRow
                            label="Casual"
                            value={leaveOverview.byType.casual}
                            tone="blue"
                          />
                          <StatRow
                            label="Combo"
                            value={leaveOverview.byType.combo}
                            tone="purple"
                          />
                        </>
                      )}
                    </Card>
                  )}
                </div>

                {/* Growth + Departments */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: 16,
                    marginTop: 16, // add spacing since we now have 3 cards
                  }}
                >
                  {employeeGrowth && <EmployeeGrowthChart data={employeeGrowth} />}
                  {dashboardStats?.departments && (
                    <DepartmentsCard departments={dashboardStats.departments} />
                  )}
                  {celebrations && <CelebrationsCard celebrations={celebrations} />}
                </div>
              </div>
            )}

            {/* Celebrations for team members when privileged analytics are hidden */}
            {!isPrivileged && celebrations && (
              <div style={{ marginTop: 24, maxWidth: 540 }}>
                <CelebrationsCard celebrations={celebrations} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default React.memo(DashboardPage);