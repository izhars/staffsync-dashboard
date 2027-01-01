// src/pages/AdminNotifications.jsx
import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import NotificationApi from "../api/NotificationApi";
import { BASE_URL } from "../api/config";
import {
  GlobalStyles,
  getTheme,
  font,
  mono,
  Card,
  SectionLabel,
  Badge,
  IconChip,
  Skeleton,
  btnGhost,
  btnPrimary,
  selectStyle,
} from "../designSystem";

const t = getTheme(false);

/* ---------- tiny inline icon set ---------- */
const Icon = ({ name, size = 16, color = "currentColor" }) => {
  const paths = {
    bell: "M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.83V3.5a1.5 1.5 0 1 0-3 0v.67A7 7 0 0 0 5 11v5l-1.5 1.5V19h17v-1.5L19 16Z",
    bellOff: "M20 18.7 3.3 2 2 3.3l3.7 3.7A7 7 0 0 0 5 11v5l-1.5 1.5V19h13.2l1.5 1.5L20 18.7ZM12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11c0-1.2-.3-2.3-.83-3.3L19 7.7V16Z",
    refresh: "M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35Z",
    trash: "M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z",
    check: "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17Z",
    checkAll: "M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7Zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41ZM.41 13.41 6 19l1.41-1.41L1.83 12 .41 13.41Z",
    clear: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41Z",
    list: "M3 13h2v-2H3v2Zm0 4h2v-2H3v2Zm0-8h2V7H3v2Zm4 4h14v-2H7v2Zm0 4h14v-2H7v2ZM7 7v2h14V7H7Z",
    grid: "M3 3h8v8H3V3Zm10 0h8v8h-8V3ZM3 13h8v8H3v-8Zm10 0h8v8h-8v-8Z",
    chevronL: "M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12l4.58-4.59Z",
    chevronR: "M8.59 16.59 10 18l6-6-6-6-1.41 1.41L13.17 12l-4.58 4.59Z",
    first: "M18.41 16.59 13.82 12l4.59-4.59L17 6l-6 6 6 6 1.41-1.41ZM6 6h2v12H6V6Z",
    last: "M5.59 7.41 10.18 12l-4.59 4.59L7 18l6-6-6-6-1.41 1.41ZM16 6h2v12h-2V6Z",
    info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z",
    success: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9Z",
    warning: "M1 21h22L12 2 1 21Zm12-3h-2v-2h2v2Zm0-4h-2v-4h2v4Z",
    error: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59Z",
    system: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.43-2.53a7.7 7.7 0 0 0 0-1.94l2.03-1.58a.49.49 0 0 0 .12-.62l-1.92-3.32a.49.49 0 0 0-.6-.22l-2.39.96a7.7 7.7 0 0 0-1.68-.97l-.36-2.54a.49.49 0 0 0-.48-.42h-3.84a.49.49 0 0 0-.48.42l-.36 2.54c-.6.25-1.16.58-1.68.97l-2.39-.96a.49.49 0 0 0-.6.22L2.42 8.83a.49.49 0 0 0 .12.62l2.03 1.58a7.7 7.7 0 0 0 0 1.94l-2.03 1.58a.49.49 0 0 0-.12.62l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.52.39 1.08.72 1.68.97l.36 2.54c.05.24.24.42.48.42h3.84c.24 0 .43-.18.48-.42l.36-2.54c.6-.25 1.16-.58 1.68-.97l2.39.96c.21.08.47 0 .6-.22l1.92-3.32a.49.49 0 0 0-.12-.62l-2.03-1.58Z",
    ticket: "M22 10V6a2 2 0 0 0-2-2H4c-1.1 0-1.99.9-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2Zm-2-1.46c-1.19.69-2 1.99-2 3.46s.81 2.77 2 3.46V18H4v-1.46c1.19-.69 2-1.99 2-3.46s-.81-2.77-2-3.46V6h16v2.54Z",
    attendance: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2ZM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8Zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
    leave: "M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z",
    leave_update: "M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z",
    payroll: "M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z",
    announcement: "M20 2v3h-2V4h-1.5v3h-2V2H20zm-8 4v2H4V6h8zm0 4v2H4v-2h8zm0 4v2H4v-2h8zm6-4v2h-4v-2h4zm0 4v2h-4v-2h4z",
    expense: "M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z",
    task: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-9 14l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z",
    message: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2Zm0 14H6l-2 2V4h16v12Z",
    settings: "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z",
  };
  const path = paths[name] || paths.bell;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d={path} />
    </svg>
  );
};

const TYPE_TONE = {
  info: "blue",
  success: "green",
  warning: "amber",
  error: "red",
  system: "purple",
  call: "blue",
  meeting: "purple",
  task: "amber",
  ticket: "purple",
  attendance: "blue",
  leave: "amber",
  leave_update: "amber",
  payroll: "green",
  expense: "red",
  announcement: "purple",
  message: "blue",
  security: "amber",
  asset: "blue",
  celebration: "green",
  holiday: "green",
  onboarding: "blue",
};

export default function AdminNotifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState({ type: "", read: "" });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newHighlightId, setNewHighlightId] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [selectedNotifications, setSelectedNotifications] = useState([]);

  /* ---------- Notification Preferences & Quiet Hours state ---------- */
  const [preferencesModalOpen, setPreferencesModalOpen] = useState(false);
  const [prefData, setPrefData] = useState({
    pushEnabled: true,
    categories: {
      attendance: true,
      leave: true,
      payroll: true,
      announcements: true,
      polls: true,
      tasks: true,
      expenses: true,
      tickets: true,
      assets: true,
      messages: true,
      security: true,
    },
    quietHours: {
      enabled: false,
      start: "22:00",
      end: "07:00",
      timezone: "Asia/Kolkata",
    },
  });
  const [prefLoading, setPrefLoading] = useState(false);
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefError, setPrefError] = useState(null);
  const [prefSuccess, setPrefSuccess] = useState(null);

  const fetchPreferences = useCallback(async () => {
    setPrefLoading(true);
    setPrefError(null);
    try {
      const res = await NotificationApi.getPreferences();
      if (res?.data) {
        setPrefData({
          pushEnabled: res.data.pushEnabled ?? true,
          categories: {
            attendance: res.data.categories?.attendance ?? true,
            leave: res.data.categories?.leave ?? true,
            payroll: res.data.categories?.payroll ?? true,
            announcements: res.data.categories?.announcements ?? true,
            polls: res.data.categories?.polls ?? true,
            tasks: res.data.categories?.tasks ?? true,
            expenses: res.data.categories?.expenses ?? true,
            tickets: res.data.categories?.tickets ?? true,
            assets: res.data.categories?.assets ?? true,
            messages: res.data.categories?.messages ?? true,
            security: res.data.categories?.security ?? true,
          },
          quietHours: {
            enabled: res.data.quietHours?.enabled ?? false,
            start: res.data.quietHours?.start ?? "22:00",
            end: res.data.quietHours?.end ?? "07:00",
            timezone: res.data.quietHours?.timezone ?? "Asia/Kolkata",
          },
        });
      }
    } catch (err) {
      console.error("Preferences load error:", err);
      setPrefError("Failed to load notification preferences");
    } finally {
      setPrefLoading(false);
    }
  }, []);

  const handleOpenPreferences = () => {
    setPreferencesModalOpen(true);
    fetchPreferences();
  };

  const handleSavePreferences = async () => {
    setPrefSaving(true);
    setPrefError(null);
    setPrefSuccess(null);
    try {
      await NotificationApi.updatePreferences(prefData);
      setPrefSuccess("Notification preferences saved successfully");
      setTimeout(() => {
        setPrefSuccess(null);
        setPreferencesModalOpen(false);
      }, 1000);
    } catch (err) {
      console.error("Save preferences error:", err);
      setPrefError("Failed to save preferences. Please try again.");
    } finally {
      setPrefSaving(false);
    }
  };

  const socketRef = useRef(null);
  const highlightTimeoutRef = useRef(null);

  /* ---------- data fetching ---------- */
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await NotificationApi.getMyNotifications({
        page,
        limit,
        type: filter.type,
        read: filter.read,
      });
      const array = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setNotifications(array);
      setTotalPages(res.data?.pagination?.pages || 1);
      setTotalItems(res.data?.pagination?.total || 0);
      if (typeof res.data?.pagination?.unread === "number") {
        setUnreadCount(res.data.pagination.unread);
      }
      setSelectedNotifications([]);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to load notifications. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, limit, filter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  /* ---------- socket ---------- */
  useEffect(() => {
    if (localStorage.getItem("isAuthenticated") !== "1") return;

    // Connect to the /notifications namespace with HttpOnly cookie auth
    socketRef.current = io(`${BASE_URL}/notifications`, {
      transports: ["websocket", "polling"],
      withCredentials: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    const onConnect = () => {
      // server auto-joins user:<id>, role:<role>, all on connection
      console.log("[socket] connected to /notifications");
    };
    socketRef.current.on("connect", onConnect);

    socketRef.current.on("notification:new", (n) => {
      // 1. Prepend to list
      setNotifications((prev) =>
        prev.some((x) => x._id === n._id) ? prev : [n, ...prev]
      );

      // 2. Highlight + sound
      setNewHighlightId(n._id);
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = setTimeout(() => setNewHighlightId(null), 4000);
      playNotificationSound();

      // 3. Bump global unread count (only if new notification is unread)
      if (!n.read) setUnreadCount((c) => c + 1);
      setTotalItems((c) => c + 1);
    });

    socketRef.current.on("notification:read", () => {
      setUnreadCount((c) => Math.max(0, c - 1));
    });

    socketRef.current.on("notification:read-all", () => {
      setUnreadCount(0);
    });

    socketRef.current.on("notification:deleted", ({ ids, all, unreadCount: u }) => {
      if (all) {
        setUnreadCount(0);
        return;
      }
      if (typeof u === "number") {
        setUnreadCount((c) => Math.max(0, c - u));
      }
    });

    socketRef.current.on("connect_error", (err) =>
      console.error("[socket] connect_error:", err.message)
    );

    return () => {
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      socketRef.current?.off("connect", onConnect);
      socketRef.current?.disconnect();
    };
  }, []);

  const playNotificationSound = () => {
    try {
      const audio = new Audio("/notification.mp3");
      audio.volume = 0.3;
      audio.play().catch((e) => console.log("Audio play failed:", e));
    } catch (e) {
      console.log("Sound error:", e);
    }
  };

  /* ---------- actions ---------- */
  const handleMarkAsRead = async (id) => {
    try {
      await NotificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setSelectedNotifications((prev) => prev.filter((nId) => nId !== id));
      // Decrement locally — socket will also fire, but local is authoritative here
      setUnreadCount((c) => Math.max(0, c - 1));
      setSuccessMessage("Notification marked as read");
    } catch (err) {
      console.error("Mark as read error:", err);
      setError("Failed to mark notification as read");
    }
  };

  const handleMarkSelectedAsRead = async () => {
    if (selectedNotifications.length === 0) return;
    const ids = [...selectedNotifications];
    const unreadSelected = notifications.filter(
      (n) => ids.includes(n._id) && !n.read
    ).length;
    try {
      await Promise.all(ids.map((id) => NotificationApi.markAsRead(id)));
      setNotifications((prev) =>
        prev.map((n) => (ids.includes(n._id) ? { ...n, read: true } : n))
      );
      setSelectedNotifications([]);
      setUnreadCount((c) => Math.max(0, c - unreadSelected));
      setSuccessMessage(`${ids.length} notification(s) marked as read`);
    } catch (err) {
      console.error("Mark selected as read error:", err);
      setError("Failed to mark notifications as read");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await NotificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setSelectedNotifications([]);
      setUnreadCount(0);
      setSuccessMessage("All notifications marked as read");
    } catch (err) {
      console.error("Mark all as read error:", err);
      setError("Failed to mark all notifications as read");
    }
  };

  const handleDelete = async (id) => {
    try {
      const wasUnread = !notifications.find((n) => n._id === id)?.read;
      await NotificationApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setSelectedNotifications((prev) => prev.filter((nId) => nId !== id));
      if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
      setTotalItems((c) => Math.max(0, c - 1));
      setSuccessMessage("Notification deleted");
    } catch (err) {
      console.error("Delete error:", err);
      setError("Failed to delete notification");
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedNotifications.length === 0) return;
    const ids = [...selectedNotifications];
    const unreadSelected = notifications.filter(
      (n) => ids.includes(n._id) && !n.read
    ).length;
    try {
      await NotificationApi.deleteMultiple(ids);
      setNotifications((prev) => prev.filter((n) => !ids.includes(n._id)));
      setSelectedNotifications([]);
      setUnreadCount((c) => Math.max(0, c - unreadSelected));
      setTotalItems((c) => Math.max(0, c - ids.length));
      setSuccessMessage(`${ids.length} notification(s) deleted`);
    } catch (err) {
      console.error("Delete selected error:", err);
      setError("Failed to delete notifications");
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm("Are you sure you want to delete all notifications?")) return;
    try {
      await NotificationApi.deleteAll();
      setNotifications([]);
      setSelectedNotifications([]);
      setUnreadCount(0);
      setTotalItems(0);
      setTotalPages(1);
      setPage(1);
      setSuccessMessage("All notifications deleted");
    } catch (err) {
      console.error("Delete all error:", err);
      setError("Failed to delete all notifications");
    }
  };

  const handleClick = (notification) => {
    const { _id, read, meta, link, type } = notification;
    if (!read) handleMarkAsRead(_id);
    if (link) {
      navigate(link);
      return;
    }
    if (meta?.ticketId || type === "ticket") {
      navigate("/admin/tickets");
    } else if (meta?.payrollId || type === "payroll") {
      navigate("/admin/payroll");
    } else if (meta?.taskId || type === "task") {
      navigate(meta?.taskId ? `/admin/tasks/${meta.taskId}` : "/admin/tasks");
    } else if (meta?.leaveId || type === "leave" || type === "leave_update") {
      navigate(meta?.leaveId ? `/admin/leaves/${meta.leaveId}` : "/admin/leaves");
    } else if (meta?.applicantId) {
      navigate(`/admin/employee/${meta.applicantId}`);
    } else if (meta?.attendanceId || type === "attendance") {
      navigate("/admin/attendance");
    } else if (meta?.expenseId || type === "expense") {
      navigate("/admin/expenses");
    } else if (meta?.announcementId || type === "announcement") {
      navigate("/admin/announcements");
    } else if (meta?.pollId || type === "poll") {
      navigate("/admin/polls");
    }
  };

  const handleSelectNotification = (id) => {
    setSelectedNotifications((prev) =>
      prev.includes(id) ? prev.filter((nId) => nId !== id) : [...prev, id]
    );
  };

  const handleFilterChange = (key, value) => {
    setFilter((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilter({ type: "", read: "" });
    setPage(1);
  };

  const hasFilters = Boolean(filter.type || filter.read);

  const groupedNotifications = useMemo(() => {
    const groups = {};
    notifications.forEach((n) => {
      const date = new Date(n.createdAt).toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(n);
    });
    return groups;
  }, [notifications]);

  /* ============================================================
     RENDER
     ============================================================ */
  return (
    <>
      <GlobalStyles />

      <div
        className="ds-root"
        style={{
          minHeight: "100vh",
          background: t.pageBg,
          color: t.textPrimary,
          padding: "24px 16px",
        }}
      >
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          {/* Header */}
          <Card style={{ padding: 20, marginBottom: 18 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 18,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ position: "relative" }}>
                  <IconChip tone="blue" size={48}>
                    <Icon name="bell" size={22} color={t.colors.blue.text} />
                  </IconChip>
                  {unreadCount > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: -4,
                        right: -4,
                        minWidth: 20,
                        height: 20,
                        padding: "0 5px",
                        borderRadius: 10,
                        background: t.colors.red.text,
                        color: "#fff",
                        fontSize: 10,
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: mono,
                      }}
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </div>
                <div>
                  <h1
                    style={{
                      margin: 0,
                      fontSize: 22,
                      fontWeight: 700,
                      color: t.textPrimary,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    Notifications
                  </h1>
                  <div
                    style={{
                      fontSize: 12,
                      color: t.textSecondary,
                      marginTop: 4,
                      fontFamily: mono,
                    }}
                  >
                    {totalItems} total · {unreadCount} unread ·{" "}
                    {selectedNotifications.length} selected
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  className="ds-btn-ghost"
                  onClick={handleOpenPreferences}
                  style={{ ...btnGhost, gap: 6 }}
                  title="Preferences & Quiet Hours"
                >
                  <Icon name="settings" size={14} color={t.textSecondary} />
                  <span>Preferences</span>
                </button>

                <button
                  className="ds-btn-ghost"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  style={btnGhost}
                  title="Refresh"
                >
                  <span
                    style={{
                      display: "inline-flex",
                      animation: refreshing ? "spin 1s linear infinite" : "none",
                    }}
                  >
                    <Icon name="refresh" size={14} color={t.textSecondary} />
                  </span>
                </button>

                <div
                  style={{
                    display: "inline-flex",
                    border: `0.5px solid ${t.border}`,
                    borderRadius: 8,
                    overflow: "hidden",
                    background: t.cardBg,
                  }}
                >
                  {["list", "grid"].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      style={{
                        width: 32,
                        height: 32,
                        border: "none",
                        background: viewMode === mode ? t.hoverBg : "transparent",
                        color: viewMode === mode ? t.textPrimary : t.textMuted,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name={mode === "list" ? "list" : "grid"} size={15} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Filters */}
            <div style={{ marginTop: 22 }}>
              <SectionLabel>Filters</SectionLabel>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 10,
                }}
              >
                <select
                  className="ds-select"
                  value={filter.type}
                  onChange={(e) => handleFilterChange("type", e.target.value)}
                  style={{ ...selectStyle, width: "100%" }}
                >
                  <option value="">All Types</option>
                  <option value="attendance">🕒 Attendance</option>
                  <option value="leave">🏖️ Leave</option>
                  <option value="payroll">💰 Payroll</option>
                  <option value="task">📋 Tasks</option>
                  <option value="announcement">📢 Announcements</option>
                  <option value="poll">📊 Polls</option>
                  <option value="ticket">🎫 Support Tickets</option>
                  <option value="expense">💳 Expenses</option>
                  <option value="info">ℹ️ Info</option>
                  <option value="success">✅ Success</option>
                  <option value="warning">⚠️ Warning</option>
                  <option value="error">❌ Error</option>
                  <option value="system">⚙️ System</option>
                </select>

                <select
                  className="ds-select"
                  value={filter.read}
                  onChange={(e) => handleFilterChange("read", e.target.value)}
                  style={{ ...selectStyle, width: "100%" }}
                >
                  <option value="">All Status</option>
                  <option value="false">● Unread</option>
                  <option value="true">○ Read</option>
                </select>

                <select
                  className="ds-select"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  style={{ ...selectStyle, width: "100%" }}
                >
                  <option value={4}>4 per page</option>
                  <option value={8}>8 per page</option>
                  <option value={12}>12 per page</option>
                  <option value={20}>20 per page</option>
                </select>

                <button
                  className="ds-btn-ghost"
                  onClick={handleClearFilters}
                  disabled={!hasFilters}
                  style={btnGhost}
                >
                  <Icon name="clear" size={13} color={t.textSecondary} />
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Bulk actions */}
            {selectedNotifications.length > 0 && (
              <div
                style={{
                  marginTop: 18,
                  padding: 12,
                  borderRadius: 10,
                  background: t.colors.blue.bg,
                  border: `0.5px solid ${t.colors.blue.border}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: t.colors.blue.text,
                  }}
                >
                  {selectedNotifications.length} notification(s) selected
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    className="ds-btn-primary"
                    onClick={handleMarkSelectedAsRead}
                    style={btnPrimary}
                  >
                    <Icon name="checkAll" size={13} color="#fff" />
                    Mark Read
                  </button>
                  <button
                    className="ds-btn-ghost"
                    onClick={handleDeleteSelected}
                    style={{
                      ...btnGhost,
                      color: t.colors.red.text,
                      borderColor: t.colors.red.border,
                    }}
                  >
                    <Icon name="trash" size={13} color={t.colors.red.text} />
                    Delete
                  </button>
                </div>
              </div>
            )}
          </Card>

          {/* Main content */}
          {loading ? (
            <div style={{ display: "grid", gap: 12 }}>
              {[...Array(limit)].map((_, i) => (
                <Card key={i} delay={i * 40} style={{ padding: 16 }}>
                  <Skeleton width="30%" height={12} />
                  <div style={{ height: 8 }} />
                  <Skeleton width="80%" height={14} />
                  <div style={{ height: 8 }} />
                  <Skeleton width="55%" height={12} />
                </Card>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <Card style={{ padding: 60, textAlign: "center" }}>
              <div
                style={{
                  display: "inline-flex",
                  width: 72,
                  height: 72,
                  borderRadius: 20,
                  background: t.hoverBg,
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 14,
                }}
              >
                <Icon name="bellOff" size={34} color={t.textMuted} />
              </div>
              <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600 }}>
                No notifications found
              </h3>
              <p
                style={{
                  margin: "0 0 18px",
                  fontSize: 13,
                  color: t.textSecondary,
                  maxWidth: 380,
                  marginInline: "auto",
                }}
              >
                {hasFilters
                  ? "Try adjusting your filters to see more results."
                  : "You're all caught up! New notifications will appear here."}
              </p>
              {hasFilters && (
                <button
                  className="ds-btn-ghost"
                  onClick={handleClearFilters}
                  style={btnGhost}
                >
                  Clear Filters
                </button>
              )}
            </Card>
          ) : viewMode === "list" ? (
            <div style={{ display: "grid", gap: 22 }}>
              {Object.entries(groupedNotifications).map(([date, items]) => (
                <div key={date}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 600,
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        color: t.textMuted,
                        fontFamily: mono,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {date}
                    </span>
                    <span style={{ flex: 1, height: 0.5, background: t.borderLight }} />
                  </div>
                  <div style={{ display: "grid", gap: 10 }}>
                    {items.map((n) => (
                      <NotificationRow
                        key={n._id}
                        notification={n}
                        highlight={newHighlightId === n._id}
                        selected={selectedNotifications.includes(n._id)}
                        onRead={() => handleMarkAsRead(n._id)}
                        onDelete={() => handleDelete(n._id)}
                        onClick={() => handleClick(n)}
                        onSelect={() => handleSelectNotification(n._id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                gap: 12,
              }}
            >
              {notifications.map((n) => (
                <NotificationRow
                  key={n._id}
                  notification={n}
                  grid
                  highlight={newHighlightId === n._id}
                  selected={selectedNotifications.includes(n._id)}
                  onRead={() => handleMarkAsRead(n._id)}
                  onDelete={() => handleDelete(n._id)}
                  onClick={() => handleClick(n)}
                  onSelect={() => handleSelectNotification(n._id)}
                />
              ))}
            </div>
          )}

          {/* Global actions */}
          {notifications.length > 0 && (
            <Card
              style={{
                marginTop: 22,
                padding: 14,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 12, color: t.textSecondary }}>
                Showing {Math.min(limit, notifications.length)} of {totalItems}{" "}
                notifications
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  className="ds-btn-ghost"
                  onClick={handleMarkAllAsRead}
                  disabled={unreadCount === 0}
                  style={btnGhost}
                >
                  <Icon name="checkAll" size={13} color={t.textSecondary} />
                  Mark All Read
                </button>
                <button
                  className="ds-btn-ghost"
                  onClick={handleDeleteAll}
                  disabled={notifications.length === 0}
                  style={{
                    ...btnGhost,
                    color: t.colors.red.text,
                    borderColor: t.colors.red.border,
                  }}
                >
                  <Icon name="trash" size={13} color={t.colors.red.text} />
                  Delete All
                </button>
              </div>
            </Card>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", marginTop: 22 }}>
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          )}
        </div>

        {/* Preferences Modal */}
        {preferencesModalOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.45)",
              backdropFilter: "blur(4px)",
              zIndex: 1000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
            onClick={() => setPreferencesModalOpen(false)}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 560,
                maxHeight: "88vh",
                overflowY: "auto",
                background: t.cardBg,
                borderRadius: 16,
                border: `0.5px solid ${t.border}`,
                boxShadow: "0 24px 48px -12px rgba(0, 0, 0, 0.25)",
                display: "flex",
                flexDirection: "column",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: "20px 24px",
                  borderBottom: `0.5px solid ${t.borderLight}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: 17,
                      fontWeight: 700,
                      color: t.textPrimary,
                    }}
                  >
                    Notification Preferences
                  </h3>
                  <p
                    style={{
                      margin: "3px 0 0",
                      fontSize: 12.5,
                      color: t.textSecondary,
                    }}
                  >
                    Control push delivery channels and quiet hours schedule
                  </p>
                </div>
                <button
                  onClick={() => setPreferencesModalOpen(false)}
                  style={{
                    background: "transparent",
                    border: "none",
                    fontSize: 20,
                    color: t.textMuted,
                    cursor: "pointer",
                    padding: 4,
                    lineHeight: 1,
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div style={{ padding: 24, display: "grid", gap: 20 }}>
                {prefLoading ? (
                  <div style={{ padding: 32, textAlign: "center" }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>⏳</div>
                    <div style={{ fontSize: 13, color: t.textSecondary }}>
                      Loading preferences...
                    </div>
                  </div>
                ) : (
                  <>
                    {prefError && (
                      <div
                        style={{
                          padding: "10px 14px",
                          borderRadius: 8,
                          background: t.colors.red.bg,
                          border: `0.5px solid ${t.colors.red.border}`,
                          color: t.colors.red.text,
                          fontSize: 12.5,
                        }}
                      >
                        {prefError}
                      </div>
                    )}
                    {prefSuccess && (
                      <div
                        style={{
                          padding: "10px 14px",
                          borderRadius: 8,
                          background: t.colors.green.bg,
                          border: `0.5px solid ${t.colors.green.border}`,
                          color: t.colors.green.text,
                          fontSize: 12.5,
                        }}
                      >
                        {prefSuccess}
                      </div>
                    )}

                    {/* Master Push Toggle */}
                    <div
                      style={{
                        padding: 16,
                        borderRadius: 12,
                        background: t.hoverBg,
                        border: `0.5px solid ${t.borderLight}`,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 14,
                            fontWeight: 600,
                            color: t.textPrimary,
                          }}
                        >
                          Push Notifications
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: t.textSecondary,
                            marginTop: 2,
                          }}
                        >
                          Enable or disable all incoming push alerts
                        </div>
                      </div>
                      <label
                        style={{
                          position: "relative",
                          display: "inline-block",
                          width: 44,
                          height: 24,
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={prefData.pushEnabled}
                          onChange={(e) =>
                            setPrefData((prev) => ({
                              ...prev,
                              pushEnabled: e.target.checked,
                            }))
                          }
                          style={{ opacity: 0, width: 0, height: 0 }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            inset: 0,
                            borderRadius: 24,
                            background: prefData.pushEnabled
                              ? t.colors.blue.text
                              : t.border,
                            transition: "0.2s",
                          }}
                        >
                          <span
                            style={{
                              position: "absolute",
                              height: 18,
                              width: 18,
                              left: prefData.pushEnabled ? 23 : 3,
                              bottom: 3,
                              background: "white",
                              borderRadius: "50%",
                              transition: "0.2s",
                            }}
                          />
                        </span>
                      </label>
                    </div>

                    {/* Category Toggles */}
                    <div>
                      <SectionLabel>Notification Categories</SectionLabel>
                      <div
                        style={{
                          display: "grid",
                          gap: 10,
                          opacity: prefData.pushEnabled ? 1 : 0.45,
                          pointerEvents: prefData.pushEnabled ? "auto" : "none",
                        }}
                      >
                        {[
                          {
                            key: "attendance",
                            label: "Attendance",
                            desc: "Punch-ins, check-outs & late notifications",
                            icon: "attendance",
                          },
                          {
                            key: "leave",
                            label: "Leaves & Time Off",
                            desc: "Leave requests, approvals & balance changes",
                            icon: "leave",
                          },
                          {
                            key: "payroll",
                            label: "Payroll & Salary",
                            desc: "Payslips generated & disbursement updates",
                            icon: "payroll",
                          },
                          {
                            key: "tasks",
                            label: "Tasks & Projects",
                            desc: "Task assignments, updates & completions",
                            icon: "task",
                          },
                          {
                            key: "tickets",
                            label: "Support Tickets",
                            desc: "Ticket assignments, replies & resolutions",
                            icon: "ticket",
                          },
                          {
                            key: "announcements",
                            label: "Announcements",
                            desc: "Important company-wide and role announcements",
                            icon: "announcement",
                          },
                          {
                            key: "polls",
                            label: "Polls & Surveys",
                            desc: "New employee polls and voting reminders",
                            icon: "poll",
                          },
                          {
                            key: "expenses",
                            label: "Expenses & Reimbursements",
                            desc: "Expense submissions and claim payouts",
                            icon: "expense",
                          },
                          {
                            key: "security",
                            label: "Security & Login",
                            desc: "2FA codes and new device alerts",
                            icon: "system",
                          },
                          {
                            key: "messages",
                            label: "Chat & Messages",
                            desc: "Direct messages, group chats & mentions",
                            icon: "message",
                          },
                        ].map((cat) => {
                          const isChecked =
                            prefData.categories?.[cat.key] !== false;
                          return (
                            <div
                              key={cat.key}
                              style={{
                                padding: "10px 14px",
                                borderRadius: 10,
                                background: t.cardBg,
                                border: `0.5px solid ${t.borderLight}`,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  gap: 10,
                                  alignItems: "center",
                                }}
                              >
                                <IconChip tone="slate" size={26}>
                                  <Icon
                                    name={cat.icon}
                                    size={13}
                                    color={t.textSecondary}
                                  />
                                </IconChip>
                                <div>
                                  <div
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 600,
                                      color: t.textPrimary,
                                    }}
                                  >
                                    {cat.label}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 11.5,
                                      color: t.textSecondary,
                                    }}
                                  >
                                    {cat.desc}
                                  </div>
                                </div>
                              </div>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) =>
                                  setPrefData((prev) => ({
                                    ...prev,
                                    categories: {
                                      ...prev.categories,
                                      [cat.key]: e.target.checked,
                                    },
                                  }))
                                }
                                style={{
                                  width: 17,
                                  height: 17,
                                  accentColor: t.colors.blue.text,
                                  cursor: "pointer",
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quiet Hours */}
                    <div>
                      <SectionLabel>Quiet Hours Schedule</SectionLabel>
                      <div
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          background: t.cardBg,
                          border: `0.5px solid ${t.borderLight}`,
                          display: "grid",
                          gap: 14,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: 13.5,
                                fontWeight: 600,
                                color: t.textPrimary,
                              }}
                            >
                              Enable Quiet Hours
                            </div>
                            <div
                              style={{
                                fontSize: 12,
                                color: t.textSecondary,
                                marginTop: 2,
                              }}
                            >
                              Mute non-urgent push notifications during sleep hours
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={prefData.quietHours?.enabled}
                            onChange={(e) =>
                              setPrefData((prev) => ({
                                ...prev,
                                quietHours: {
                                  ...prev.quietHours,
                                  enabled: e.target.checked,
                                },
                              }))
                            }
                            style={{
                              width: 17,
                              height: 17,
                              accentColor: t.colors.blue.text,
                              cursor: "pointer",
                            }}
                          />
                        </div>

                        {prefData.quietHours?.enabled && (
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: 12,
                              paddingTop: 8,
                              borderTop: `0.5px solid ${t.borderLight}`,
                            }}
                          >
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  color: t.textSecondary,
                                  marginBottom: 4,
                                }}
                              >
                                Start Time
                              </label>
                              <input
                                type="time"
                                value={prefData.quietHours?.start || "22:00"}
                                onChange={(e) =>
                                  setPrefData((prev) => ({
                                    ...prev,
                                    quietHours: {
                                      ...prev.quietHours,
                                      start: e.target.value,
                                    },
                                  }))
                                }
                                style={{
                                  ...selectStyle,
                                  width: "100%",
                                  padding: "6px 10px",
                                }}
                              />
                            </div>
                            <div>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  color: t.textSecondary,
                                  marginBottom: 4,
                                }}
                              >
                                End Time
                              </label>
                              <input
                                type="time"
                                value={prefData.quietHours?.end || "07:00"}
                                onChange={(e) =>
                                  setPrefData((prev) => ({
                                    ...prev,
                                    quietHours: {
                                      ...prev.quietHours,
                                      end: e.target.value,
                                    },
                                  }))
                                }
                                style={{
                                  ...selectStyle,
                                  width: "100%",
                                  padding: "6px 10px",
                                }}
                              />
                            </div>
                            <div style={{ gridColumn: "1 / -1" }}>
                              <label
                                style={{
                                  display: "block",
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  color: t.textSecondary,
                                  marginBottom: 4,
                                }}
                              >
                                Timezone
                              </label>
                              <select
                                value={
                                  prefData.quietHours?.timezone || "Asia/Kolkata"
                                }
                                onChange={(e) =>
                                  setPrefData((prev) => ({
                                    ...prev,
                                    quietHours: {
                                      ...prev.quietHours,
                                      timezone: e.target.value,
                                    },
                                  }))
                                }
                                style={{ ...selectStyle, width: "100%" }}
                              >
                                <option value="Asia/Kolkata">
                                  Asia/Kolkata (IST +5:30)
                                </option>
                                <option value="Asia/Dubai">
                                  Asia/Dubai (GST +4:00)
                                </option>
                                <option value="Asia/Singapore">
                                  Asia/Singapore (SGT +8:00)
                                </option>
                                <option value="Europe/London">
                                  Europe/London (GMT/BST)
                                </option>
                                <option value="America/New_York">
                                  America/New_York (EST)
                                </option>
                                <option value="UTC">UTC</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: "16px 24px",
                  borderTop: `0.5px solid ${t.borderLight}`,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                }}
              >
                <button
                  className="ds-btn-ghost"
                  onClick={() => setPreferencesModalOpen(false)}
                  style={btnGhost}
                >
                  Cancel
                </button>
                <button
                  className="ds-btn-primary"
                  onClick={handleSavePreferences}
                  disabled={prefSaving || prefLoading}
                  style={btnPrimary}
                >
                  {prefSaving ? "Saving..." : "Save Preferences"}
                </button>
              </div>
            </div>
          </div>
        )}

        <Toast
          open={!!successMessage}
          message={successMessage}
          tone="green"
          onClose={() => setSuccessMessage("")}
        />
        <Toast
          open={!!error}
          message={error}
          tone="red"
          onClose={() => setError(null)}
        />
      </div>
    </>
  );
}

/* ============================================================
   NotificationRow
   ============================================================ */
function NotificationRow({
  notification,
  grid = false,
  highlight,
  selected,
  onRead,
  onDelete,
  onClick,
  onSelect,
}) {
  const tone = TYPE_TONE[notification.type] || "slate";
  const c = t.colors[tone];
  const unread = !notification.read;

  return (
    <div
      onClick={onClick}
      style={{
        display: "flex",
        gap: 12,
        padding: 14,
        borderRadius: 12,
        background: selected
          ? t.colors.blue.bg
          : highlight
          ? t.colors.amber.bg
          : t.cardBg,
        border: `0.5px solid ${
          selected
            ? t.colors.blue.border
            : highlight
            ? t.colors.amber.border
            : t.borderLight
        }`,
        cursor: "pointer",
        transition: "all 0.15s ease",
        flexDirection: grid ? "column" : "row",
      }}
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
        style={{
          width: 16,
          height: 16,
          borderRadius: 4,
          border: `1.5px solid ${selected ? t.colors.blue.text : t.border}`,
          background: selected ? t.colors.blue.text : "transparent",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          marginTop: 2,
          cursor: "pointer",
        }}
      >
        {selected && <Icon name="check" size={11} color="#fff" />}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 6,
            flexWrap: "wrap",
          }}
        >
          <IconChip tone={tone} size={26}>
            <Icon name={notification.type || "info"} size={13} color={c.text} />
          </IconChip>
          <Badge tone={tone}>{notification.type || "info"}</Badge>
          {unread && (
            <Badge tone="blue" dot>
              New
            </Badge>
          )}
          <span
            style={{
              marginLeft: "auto",
              fontSize: 10.5,
              color: t.textMuted,
              fontFamily: mono,
            }}
          >
            {new Date(notification.createdAt).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>

        <div
          style={{
            fontSize: 13.5,
            fontWeight: 600,
            color: t.textPrimary,
            marginBottom: 4,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: grid ? 2 : 1,
            WebkitBoxOrient: "vertical",
          }}
        >
          {notification.title || "Notification"}
        </div>

        <div
          style={{
            fontSize: 12.5,
            color: t.textSecondary,
            lineHeight: 1.5,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: grid ? 3 : 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {notification.message || notification.body || ""}
        </div>

        <div style={{ display: "flex", gap: 6, marginTop: 10, justifyContent: "flex-end" }}>
          {unread && (
            <button
              className="ds-btn-ghost"
              onClick={(e) => {
                e.stopPropagation();
                onRead?.();
              }}
              style={{ ...btnGhost, height: 26, padding: "0 10px", fontSize: 11.5 }}
            >
              <Icon name="check" size={12} color={t.colors.green.text} />
              Mark read
            </button>
          )}
          <button
            className="ds-btn-ghost"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
            style={{
              ...btnGhost,
              height: 26,
              padding: "0 10px",
              fontSize: 11.5,
              color: t.colors.red.text,
              borderColor: t.colors.red.border,
            }}
          >
            <Icon name="trash" size={12} color={t.colors.red.text} />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Pagination
   ============================================================ */
function Pagination({ page, totalPages, onChange }) {
  const pages = [];
  const push = (n) => pages.push(n);
  const addEllipsis = () => pages.push("...");

  const windowSize = 1;
  push(1);
  if (page - windowSize > 2) addEllipsis();
  for (
    let i = Math.max(2, page - windowSize);
    i <= Math.min(totalPages - 1, page + windowSize);
    i++
  )
    push(i);
  if (page + windowSize < totalPages - 1) addEllipsis();
  if (totalPages > 1) push(totalPages);

  const btnBase = {
    minWidth: 32,
    height: 32,
    padding: "0 8px",
    borderRadius: 8,
    border: `0.5px solid ${t.border}`,
    background: t.cardBg,
    color: t.textPrimary,
    fontSize: 12.5,
    fontFamily: mono,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };
  const active = { ...btnBase, background: t.primary, color: "#fff", borderColor: t.primary, fontWeight: 600 };
  const disabled = { ...btnBase, opacity: 0.4, cursor: "not-allowed" };

  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <button style={page === 1 ? disabled : btnBase} disabled={page === 1} onClick={() => onChange(1)}>
        <Icon name="first" size={14} />
      </button>
      <button style={page === 1 ? disabled : btnBase} disabled={page === 1} onClick={() => onChange(page - 1)}>
        <Icon name="chevronL" size={14} />
      </button>

      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`e${i}`} style={{ padding: "0 4px", color: t.textMuted, fontSize: 12 }}>
            …
          </span>
        ) : (
          <button key={p} style={p === page ? active : btnBase} onClick={() => onChange(p)}>
            {p}
          </button>
        )
      )}

      <button
        style={page === totalPages ? disabled : btnBase}
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
      >
        <Icon name="chevronR" size={14} />
      </button>
      <button
        style={page === totalPages ? disabled : btnBase}
        disabled={page === totalPages}
        onClick={() => onChange(totalPages)}
      >
        <Icon name="last" size={14} />
      </button>
    </div>
  );
}

/* ============================================================
   Toast
   ============================================================ */
function Toast({ open, message, tone = "green", onClose }) {
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(onClose, 3000);
    return () => clearTimeout(id);
  }, [open, onClose]);

  if (!open) return null;
  const c = t.colors[tone] || t.colors.green;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: 1400,
        minWidth: 260,
        maxWidth: 380,
        padding: "12px 14px",
        borderRadius: 10,
        background: c.bg,
        border: `0.5px solid ${c.border}`,
        color: c.text,
        fontSize: 12.5,
        fontWeight: 500,
        display: "flex",
        alignItems: "center",
        gap: 10,
        boxShadow: "0 12px 32px rgba(15,23,42,0.12)",
      }}
    >
      <Icon name={tone === "red" ? "error" : "success"} size={16} color={c.text} />
      <span style={{ flex: 1 }}>{message}</span>
      <button
        onClick={onClose}
        style={{
          background: "transparent",
          border: "none",
          color: c.text,
          cursor: "pointer",
          display: "inline-flex",
          padding: 2,
        }}
        aria-label="Close"
      >
        <Icon name="clear" size={13} color={c.text} />
      </button>
    </div>
  );
}