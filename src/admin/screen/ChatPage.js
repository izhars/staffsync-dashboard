// src/pages/ChatPage.jsx
import React, {
    useEffect, useState, useRef, useContext, useCallback, useMemo,
} from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { AdminContext } from "../context/AdminContext";
import EmployeesApi from "../api/EmployeesApi";
import ChatApi from "../api/ChatApi";
import UploadService from "../api/UploadService";
import ChatAttachmentViewer from "../component/ChatAttachmentViewer";
import ChatMediaGallery from "../component/ChatMediaGallery";
import UserInfoPanel from "../component/UserInfoPanel";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
    GlobalStyles,
    GlobalStylesV2,
    getTheme,
    font,
    PRIMARY,
    BadgeV2 as Badge,
    SpinnerV2 as Spinner,
    btnGhostV2,
    btnPrimaryV2,
    inputStyleV2,
} from "../designSystem";

/* ------------------------------------------------------------------ *
 * Env
 * ------------------------------------------------------------------ */

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:7000";
const PAGE_SIZE = parseInt(process.env.REACT_APP_CHAT_PAGE_SIZE || "50", 10);
const SOCKET_RECONNECTION_ATTEMPTS = parseInt(
    process.env.REACT_APP_SOCKET_RECONNECTION_ATTEMPTS || "5",
    10,
);
const SOCKET_RECONNECTION_DELAY = parseInt(
    process.env.REACT_APP_SOCKET_RECONNECTION_DELAY || "1000",
    10,
);
const TYPING_DEBOUNCE_MS = parseInt(
    process.env.REACT_APP_TYPING_DEBOUNCE_MS || "2000",
    10,
);
const TYPING_INDICATOR_TIMEOUT_MS = parseInt(
    process.env.REACT_APP_TYPING_INDICATOR_TIMEOUT_MS || "3000",
    10,
);
const MAX_TEXTAREA_HEIGHT = parseInt(
    process.env.REACT_APP_MAX_TEXTAREA_HEIGHT || "120",
    10,
);
const TOKEN_KEY = process.env.REACT_APP_TOKEN_KEY || "token";
const DARK_MODE_KEY = process.env.REACT_APP_DARK_MODE_KEY || "darkMode";

/* ------------------------------------------------------------------ *
 * Role helpers — single source of truth
 * ------------------------------------------------------------------ */

const STAFF_ROLES = new Set([
    "superadmin",
    "hr_admin",
    "finance",
    "manager",
    "team_lead",
]);

// Legacy aliases the backend may still emit
const STAFF_ALIASES = new Set(["hr", "admin"]);

const isStaffRole = (role) => {
    if (!role) return false;
    const r = String(role).toLowerCase();
    return STAFF_ROLES.has(r) || STAFF_ALIASES.has(r);
};

/**
 * Decide which side of the chat a message belongs to.
 * Returns "hr" (staff/admin side) or "employee".
 *
 * Priority:
 *   1. explicit fromRole / role field
 *   2. legacy `from` field
 *   3. fallback: "employee"
 */
const idOf = (v) =>
    v == null ? null : String(typeof v === "object" ? v._id || v.id || v.userId : v);

const resolveMessageSide = (m, employeeId) => {
    const empId = idOf(employeeId);
    const fromId = idOf(m.from ?? m.fromUserId ?? m.senderId ?? m.sender);
    const toId = idOf(m.to ?? m.toUserId ?? m.receiverId);

    // 1. ID based (most reliable)
    if (fromId && fromId === empId) return "employee";
    if (toId && toId === empId) return "hr";

    // 2. Role fallback
    const role = m.fromRole || m.role;
    if (role) return isStaffRole(role) ? "hr" : "employee";

    if (m.from) {
        const f = String(m.from).toLowerCase();
        if (f === "hr" || f === "admin" || STAFF_ROLES.has(f)) return "hr";
    }
    return "employee";
};
/* ------------------------------------------------------------------ *
 * Message normalizer — single source of truth
 * ------------------------------------------------------------------ */

const normalizeMessage = (m, employeeId) => ({
    ...m,
    _id: m._id || m.id || `srv_${m.timestamp}_${Math.random()}`,
    from: resolveMessageSide(m, employeeId),
    timestamp: m.timestamp
        ? new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "",
    delivered: m.delivered ?? true,
    read: m.read ?? !!m.readAt,
});

/** Merge two message arrays by _id, preserving chronological order. */
const mergeMessages = (older, newer) => {
    const byId = new Map();
    [...older, ...newer].forEach((m) => {
        if (m && m._id) byId.set(m._id, m);
    });
    return Array.from(byId.values());
};

/* ================================================================== *
 * Component
 * ================================================================== */

const ChatPage = () => {
    const { employeeId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { fullName } = location.state || {};

    const { admin, loading: adminLoading } = useContext(AdminContext);

    const [isDarkMode, setIsDarkMode] = useState(() => {
        const saved = localStorage.getItem(DARK_MODE_KEY);
        return saved ? JSON.parse(saved) : false;
    });

    /* ---------- Chat state ---------- */
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [socket, setSocket] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState("disconnected");
    const [activeUsers, setActiveUsers] = useState([]);
    const [employeeInfo, setEmployeeInfo] = useState(null);

    const [lastSeen, setLastSeen] = useState(null);
    const [lastSeenLoading, setLastSeenLoading] = useState(false);
    const [typingStatus, setTypingStatus] = useState(false);
    const [typingUsers, setTypingUsers] = useState([]);

    const [attachments, setAttachments] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState({});
    const [selectedAttachment, setSelectedAttachment] = useState(null);
    const [showMediaGallery, setShowMediaGallery] = useState(false);
    const [showUserInfo, setShowUserInfo] = useState(false);
    const chatEmployee = employeeInfo?.employee || employeeInfo?.user || employeeInfo;

    /* ---------- Pagination (unified) ---------- */
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [page, setPage] = useState(1);

    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const textAreaRef = useRef(null);
    const typingTimeoutRef = useRef(null);
    const typingDebounceRef = useRef(null);
    const initialLoadRef = useRef(false);

    /* ---------- Theme ---------- */
    const t = getTheme(isDarkMode);
    const g = btnGhostV2(isDarkMode);
    const p = btnPrimaryV2(isDarkMode);
    const inp = inputStyleV2(isDarkMode);

    const handleThemeToggle = () => {
        const next = !isDarkMode;
        setIsDarkMode(next);
        localStorage.setItem(DARK_MODE_KEY, JSON.stringify(next));
    };

    /* ---------- Utils ---------- */
    const isUserOnline = useCallback(
        (userId) => {
            if (!userId) return false;
            return activeUsers.some((u) => {
                const id = typeof u === "object" ? u.userId : u;
                return id && id.toString() === userId.toString();
            });
        },
        [activeUsers],
    );
    const isEmployeeOnline = isUserOnline(employeeId);

    const showToast = useCallback(
        (message, type = "info") => {
            const opts = {
                position: "bottom-right",
                autoClose: 3000,
                theme: isDarkMode ? "dark" : "light",
            };
            const fn = {
                success: toast.success,
                error: toast.error,
                warning: toast.warning,
                info: toast.info,
            }[type] || toast;
            fn(message, opts);
        },
        [isDarkMode],
    );

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    const handleBack = () => {
        if (window.history.length > 1) navigate(-1);
        else navigate("/admin/leaves");
    };

    /* ---------- Fetchers ---------- */
    const fetchLastSeen = useCallback(async (empId) => {
        if (!empId) return;
        setLastSeenLoading(true);
        try {
            const r = await EmployeesApi.getLastSeen(empId);
            const d = r?.data?.data || r?.data;
            setLastSeen(d?.lastSeen || null);
        } catch {
            setLastSeen(null);
        } finally {
            setLastSeenLoading(false);
        }
    }, []);

    const fetchEmployeeInfo = useCallback(async () => {
        if (!employeeId) return;
        try {
            const r = await EmployeesApi.getEmployeeInfo(employeeId);
            setEmployeeInfo(r?.data?.data || r?.data);
        } catch (e) {
            console.error("Employee info error:", e);
        }
    }, [employeeId]);

    /* ---------- Pagination: load earlier messages ---------- */
    const loadMoreMessages = useCallback(async () => {
        if (!employeeId || isLoadingHistory || !hasMoreMessages) return;

        setIsLoadingHistory(true);
        try {
            const nextPage = page + 1;
            const { messages: older, hasMore } = await ChatApi.getChatHistory(
                employeeId,
                nextPage,
                PAGE_SIZE,
            );

            if (older.length === 0) {
                setHasMoreMessages(false);
                return;
            }

            const normalized = older.map((msg) => normalizeMessage(msg, employeeId));

            setMessages((prev) => mergeMessages(normalized, prev));
            setPage(nextPage);
            setHasMoreMessages(hasMore && older.length >= PAGE_SIZE);
        } catch (err) {
            showToast(err?.message || "Failed to load more messages", "error");
        } finally {
            setIsLoadingHistory(false);
        }
    }, [employeeId, page, isLoadingHistory, hasMoreMessages, showToast]);

    /* ---------- File upload ---------- */
    const handleFileSelect = async (e) => {
        const files = Array.from(e.target.files);
        if (!files.length) return;

        for (const f of files) {
            try {
                await UploadService.validateFile(f);
            } catch (err) {
                showToast(err.message, "error");
                e.target.value = "";
                return;
            }
        }

        if (files.length === 1) await uploadFile(files[0]);
        else setAttachments(files);

        e.target.value = "";
    };

    const displayName = useMemo(() => {
        const firstName = chatEmployee?.firstName || "";
        const lastName = chatEmployee?.lastName || "";

        return (
            fullName ||
            chatEmployee?.fullName ||
            chatEmployee?.name ||
            `${firstName} ${lastName}`.trim() ||
            chatEmployee?.email ||
            "Employee"
        );
    }, [fullName, chatEmployee]);

    const profileImage =
        chatEmployee?.profilePicture?.url ||
        chatEmployee?.profilePicture ||
        chatEmployee?.avatar ||
        chatEmployee?.profileImage ||
        null;

    const avatarInitials = displayName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const uploadFile = async (file) => {
        if (!socket || !employeeId) {
            showToast("Not connected", "error");
            return;
        }

        setIsUploading(true);
        const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`;

        try {
            await UploadService.validateFile(file);
        } catch (err) {
            showToast(err.message, "error");
            setIsUploading(false);
            return;
        }

        const mime = UploadService.getFileMimeType(file);
        const typeFromMime = mime.startsWith("image/")
            ? "image"
            : mime.startsWith("video/")
                ? "video"
                : mime.startsWith("audio/")
                    ? "audio"
                    : "file";

        // FIX: use role helper instead of hard-coded "employee"/"hr"
        const selfSide = isStaffRole(admin.role) ? "hr" : "employee";

        setMessages((prev) => [
            ...prev,
            {
                _id: tempId,
                clientId: tempId,
                text: file.name,
                from: selfSide,
                timestamp: new Date().toISOString(),
                delivered: false,
                read: false,
                optimistic: true,
                uploadStatus: "uploading",
                attachment: {
                    type: typeFromMime,
                    fileName: file.name,
                    fileSize: file.size,
                    mimeType: mime,
                    localUrl: URL.createObjectURL(file),
                    icon: UploadService.getFileIcon(file),
                },
            },
        ]);
        setUploadProgress((prev) => ({ ...prev, [tempId]: 0 }));

        try {
            const res = await UploadService.uploadSingleFile(
                file,
                "chat",
                null,
                employeeId,
                (pct) =>
                    setUploadProgress((prev) => ({ ...prev, [tempId]: pct / 100 })),
            );

            if (!res.success) throw new Error(res.error || "Upload failed");

            const fd = res.file;
            const sd = res.socketData;

            socket.emit("send-message", {
                toUserId: employeeId,
                text: "",
                attachment: sd,
                fileName: file.name,
                fileType: file.type,
                clientId: tempId,
            });

            setMessages((prev) =>
                prev.map((m) =>
                    m._id === tempId
                        ? {
                            ...m,
                            uploadStatus: "completed",
                            text: `${UploadService.getFileIcon(file)} ${file.name}`,
                            attachment: {
                                ...m.attachment,
                                ...fd,
                                url: fd.url || fd.secure_url,
                                fileName: fd.fileName || fd.originalName || file.name,
                                fileSize: fd.fileSize || fd.size || file.size,
                                mimeType: fd.mimeType || file.type,
                                type: fd.type || m.attachment.type,
                            },
                            delivered: true,
                            optimistic: false,
                        }
                        : m,
                ),
            );
            showToast("File uploaded", "success");
        } catch (err) {
            setMessages((prev) =>
                prev.map((m) =>
                    m._id === tempId
                        ? { ...m, uploadStatus: "failed", uploadError: err.message }
                        : m,
                ),
            );
            showToast(`Upload failed: ${err.message}`, "error");
        } finally {
            setIsUploading(false);
            setUploadProgress((prev) => {
                const next = { ...prev };
                delete next[tempId];
                return next;
            });
        }
    };

    const cancelUpload = (id) => {
        setMessages((prev) => prev.filter((m) => m._id !== id));
        showToast("Upload cancelled", "info");
        setUploadProgress((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
    };

    const retryUpload = async (message) => {
        if (!message.attachment?.localUrl) {
            showToast("Original file missing", "error");
            return;
        }
        try {
            const blob = await (await fetch(message.attachment.localUrl)).blob();
            const file = new File([blob], message.attachment.fileName, {
                type: message.attachment.mimeType,
            });
            setMessages((prev) => prev.filter((m) => m._id !== message._id));
            await uploadFile(file);
        } catch {
            showToast("Retry failed", "error");
        }
    };

    /* ---------- Typing indicators ---------- */
    const handleTypingStart = useCallback(() => {
        if (!socket || !employeeId || typingStatus) return;
        socket.emit("typing-start", { toUserId: employeeId });
        setTypingStatus(true);
    }, [socket, employeeId, typingStatus]);

    const handleTypingStop = useCallback(() => {
        if (!socket || !employeeId || !typingStatus) return;
        socket.emit("typing-stop", { toUserId: employeeId });
        setTypingStatus(false);
    }, [socket, employeeId, typingStatus]);

    const handleInputChange = (e) => {
        const v = e.target.value;
        setInput(v);

        if (textAreaRef.current) {
            textAreaRef.current.style.height = "auto";
            textAreaRef.current.style.height =
                Math.min(textAreaRef.current.scrollHeight, MAX_TEXTAREA_HEIGHT) + "px";
        }

        if (v.trim() && !typingStatus) handleTypingStart();
        else if (!v.trim() && typingStatus) handleTypingStop();

        if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
        typingDebounceRef.current = setTimeout(() => {
            if (typingStatus) handleTypingStop();
        }, TYPING_DEBOUNCE_MS);
    };

    const markMessagesAsRead = useCallback(() => {
        if (!socket) return;
        const ids = messages
            .filter((m) => m.from === "employee" && !m.read && m._id && !m.optimistic)
            .map((m) => m._id);
        if (ids.length) socket.emit("mark-as-read", { messageIds: ids });
    }, [socket, messages]);

    /* ---------- Send text ---------- */
    const sendMessage = useCallback(() => {
        if (!input.trim() || !socket || !employeeId) return;
        const text = input;
        const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`;

        socket.emit("send-message", {
            toUserId: employeeId,
            text,
            clientId: tempId,
        });

        // FIX: use role helper instead of hard-coded "employee"/"hr"
        const selfSide = isStaffRole(admin.role) ? "hr" : "employee";

        setMessages((prev) => [
            ...prev,
            {
                text,
                from: selfSide,
                timestamp: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                }),
                _id: tempId,
                clientId: tempId,
                optimistic: true,
                delivered: false,
                read: false,
            },
        ]);

        setInput("");
        handleTypingStop();
        if (textAreaRef.current) textAreaRef.current.style.height = "auto";
    }, [input, socket, employeeId, admin.role, handleTypingStop]);

    const sendMessageWithEnter = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    /* ---------- Socket lifecycle ---------- */
    useEffect(() => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) return;

        const s = io(SOCKET_URL, {
            auth: { token },
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: SOCKET_RECONNECTION_ATTEMPTS,
            reconnectionDelay: SOCKET_RECONNECTION_DELAY,
        });
        setSocket(s);

        s.on("connect", () => {
            setConnectionStatus("connected");
        });
        s.on("connect_error", () => {
            setConnectionStatus("error");
            showToast("Connection error", "error");
        });
        s.on("disconnect", () => {
            setConnectionStatus("disconnected");
        });
        s.on("reconnect", () => {
            showToast("Reconnected", "success");
            initialLoadRef.current = false;
        });

        /* -- Incoming message -- */
        s.on("receive-message", (data) => {
            const fromId = idOf(data.senderId ?? data.sender ?? data.from);
            const toId = idOf(data.toUserId ?? data.to ?? data.receiverId);
            if (toId !== employeeId && fromId !== employeeId) return;
            const normalized = normalizeMessage(data, employeeId);
            setMessages((prev) => mergeMessages(prev, [normalized]));
            showToast(`New message from ${fullName}`, "info");
            if (document.hasFocus()) {
                if (data.conversationId) {
                    s.emit("mark-conversation-read", { conversationId: data.conversationId });
                } else if (normalized._id) {
                    s.emit("mark-as-read", { messageId: normalized._id });
                }
            }
        });

        s.on("message-failed", (d) => {
            if (!d?.clientId && !d?.tempId) return;
            setMessages((prev) =>
                prev.map((m) =>
                    (d.clientId && m.clientId === d.clientId) ||
                    (d.tempId && m._id === d.tempId)
                        ? { ...m, optimistic: false, failed: true }
                        : m
                )
            );
        });

        /* -- Our own message echoed back -- */
        s.on("message-sent", (data) => {
            const normalized = normalizeMessage(data, employeeId);

            setMessages((prev) => {
                let matchIdx = -1;

                if (data.clientId) {
                    matchIdx = prev.findIndex((m) => m.clientId === data.clientId);
                }

                if (matchIdx === -1 && data._id) {
                    matchIdx = prev.findIndex((m) => m._id === data._id);
                }

                if (matchIdx === -1 && normalized.text) {
                    matchIdx = prev.findIndex(
                        (m) => m.optimistic && m.text === normalized.text
                    );
                }

                if (matchIdx >= 0) {
                    const next = [...prev];
                    const existing = next[matchIdx];

                    next[matchIdx] = {
                        ...existing,
                        ...normalized,
                        optimistic: false,
                        delivered: true,
                        attachment: normalized.attachment || existing.attachment,
                    };
                    return next;
                }
                return mergeMessages(prev, [normalized]);
            });
        });

        s.on("message-delivered", (d) =>
            setMessages((prev) =>
                prev.map((m) =>
                    m._id === d.messageId ? { ...m, delivered: true } : m,
                ),
            ),
        );
        s.on("message-read", (d) =>
            setMessages((prev) =>
                prev.map((m) => (m._id === d.messageId ? { ...m, read: true } : m)),
            ),
        );

        /* -- Typing -- */
        s.on("user-typing", (d) => {
            if (d.fromUserId !== employeeId) return;
            setTypingUsers((prev) => [
                ...prev.filter((x) => x !== d.fromUserId),
                d.fromUserId,
            ]);
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(
                () =>
                    setTypingUsers((prev) =>
                        prev.filter((x) => x !== d.fromUserId),
                    ),
                TYPING_INDICATOR_TIMEOUT_MS,
            );
        });
        s.on("user-stopped-typing", (d) =>
            setTypingUsers((prev) => prev.filter((x) => x !== d.fromUserId)),
        );

        /* -- Initial chat history (from server) -- */
        s.on("chat-history", (data) => {
            if (data.targetUserId && data.targetUserId !== employeeId) return;

            const raw = data.messages || data || [];
            const list = Array.isArray(raw) ? raw : [];
            const normalized = list.map((msg) => normalizeMessage(msg, employeeId));

            setMessages((prev) => {
                if (!initialLoadRef.current) {
                    initialLoadRef.current = true;
                    return normalized;
                }
                return mergeMessages(normalized, prev);
            });

            if (data.hasMore === false) setHasMoreMessages(false);
        });

        /* -- Presence -- */
        s.on("online-users-list", (data) =>
            setActiveUsers(
                (data?.users || []).map((x) => ({
                    userId: x.id.toString(),
                    name: x.name || "Unknown",
                    role: x.role || "user",
                })),
            ),
        );

        s.on("user-online", (u) => {
            const uid = u.userId?.toString();
            if (!uid) return;
            setActiveUsers((prev) => [
                ...prev.filter((x) => x.userId !== uid),
                { userId: uid, name: u.userInfo?.name, role: u.userInfo?.role },
            ]);
            if (uid === employeeId) {
                setEmployeeInfo((prev) => ({ ...prev, online: true }));
                setLastSeen(null);
            }
        });
        s.on("user-offline", (u) => {
            const uid = u.userId?.toString();
            if (!uid) return;
            setActiveUsers((prev) => prev.filter((x) => x.userId !== uid));
            if (uid === employeeId) {
                setEmployeeInfo((prev) => ({ ...prev, online: false }));
                if (u.lastSeen) setLastSeen(u.lastSeen);
                else fetchLastSeen(employeeId);
            }
        });

        s.on("upload-error", (d) =>
            showToast(d.message || "Upload failed", "error"),
        );
        s.on("error", (d) => showToast(d.message || "Socket error", "error"));

        return () => {
            s.disconnect();
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [employeeId]);

    /* ---------- Reset state on conversation change ---------- */
    useEffect(() => {
        setMessages([]);
        setPage(1);
        setHasMoreMessages(true);
        setLastSeen(null);
        initialLoadRef.current = false;
    }, [employeeId]);

    /* ---------- Trigger initial load ---------- */
    useEffect(() => {
        if (!socket || !employeeId || connectionStatus !== "connected") return;

        socket.emit("load-history", { targetUserId: employeeId });
        socket.emit("get-online-users");
    }, [socket, employeeId, connectionStatus]);

    /* ---------- Last-seen refresh when offline ---------- */
    useEffect(() => {
        if (employeeId && !isEmployeeOnline) fetchLastSeen(employeeId);
    }, [employeeId, isEmployeeOnline, fetchLastSeen]);

    /* ---------- Auto-scroll + read receipts ---------- */
    useEffect(() => {
        scrollToBottom();
        markMessagesAsRead();
    }, [messages, scrollToBottom, markMessagesAsRead]);

    useEffect(() => {
        if (employeeId) {
            fetchEmployeeInfo();
        }
    }, [employeeId, fetchEmployeeInfo]);

    /* ---------- Render helpers ---------- */
    const renderMessageStatus = (m) => {
        if (m.from !== "hr") return null;

        if (m.uploadStatus === "uploading") {
            const pr = uploadProgress[m._id] || 0;
            return (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div
                        style={{
                            width: 48,
                            height: 2,
                            background: "rgba(255,255,255,0.35)",
                            borderRadius: 9999,
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                height: "100%",
                                background: "#fff",
                                width: `${pr * 100}%`,
                                transition: "width 0.3s",
                            }}
                        />
                    </div>
                    <span style={{ fontSize: 10.5, color: "rgba(255,255,255,0.85)" }}>
                        {Math.round(pr * 100)}%
                    </span>
                    <button
                        onClick={() => cancelUpload(m._id)}
                        style={{
                            fontSize: 10.5,
                            color: "#fecaca",
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: 0,
                        }}
                    >
                        Cancel
                    </button>
                </div>
            );
        }

        if (m.uploadStatus === "failed") {
            return (
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 10.5, color: "#fecaca" }}>Failed</span>
                    <button
                        onClick={() => retryUpload(m)}
                        style={{
                            fontSize: 10.5,
                            color: "#fff",
                            textDecoration: "underline",
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: 0,
                        }}
                    >
                        Retry
                    </button>
                </div>
            );
        }

        return (
            <svg
                style={{
                    width: 13,
                    height: 13,
                    color: m.read ? "#fff" : "rgba(255,255,255,0.6)",
                }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                />
                {m.read && (
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 13l4 4L23 7"
                    />
                )}
            </svg>
        );
    };

    const renderAttachment = (a) => {
        if (!a) return null;
        const isImage = a.type === "image" || a.mimeType?.startsWith("image/");
        const isVideo = a.type === "video" || a.mimeType?.startsWith("video/");

        if (isImage) {
            return (
                <div style={{ marginTop: 6, maxWidth: 300 }}>
                    <div
                        onClick={() => setSelectedAttachment(a)}
                        style={{
                            position: "relative",
                            cursor: "pointer",
                            borderRadius: 8,
                            overflow: "hidden",
                        }}
                    >
                        <img
                            src={a.url || a.localUrl}
                            alt={a.fileName}
                            style={{
                                maxHeight: 260,
                                width: "100%",
                                objectFit: "contain",
                                background: t.inputBg,
                                borderRadius: 8,
                                display: "block",
                            }}
                            loading="lazy"
                        />
                        <div
                            style={{
                                position: "absolute",
                                bottom: 0,
                                left: 0,
                                right: 0,
                                background:
                                    "linear-gradient(to top, rgba(0,0,0,0.7), transparent)",
                                padding: 8,
                                color: "#fff",
                            }}
                        >
                            <p
                                style={{
                                    fontSize: 10.5,
                                    margin: 0,
                                    fontWeight: 500,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {a.fileName}
                            </p>
                            {UploadService.formatFileSize(a.fileSize ?? a.size) && (
                                <p style={{ fontSize: 10.5, margin: 0, opacity: 0.9 }}>
                                    {UploadService.formatFileSize(a.fileSize ?? a.size)}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div style={{ marginTop: 6 }}>
                <div
                    onClick={() => !isVideo && setSelectedAttachment(a)}
                    style={{
                        border: `0.5px solid ${t.border}`,
                        borderRadius: 8,
                        overflow: "hidden",
                        maxWidth: 300,
                        background: t.cardBg,
                        cursor: !isVideo ? "pointer" : "default",
                    }}
                >
                    {isVideo ? (
                        <video
                            controls
                            style={{ width: "100%", maxHeight: 260, display: "block" }}
                        >
                            <source src={a.url} type={a.mimeType} />
                        </video>
                    ) : (
                        <div
                            style={{ padding: 10, display: "flex", alignItems: "center", gap: 8 }}
                        >
                            <div style={{ fontSize: 20 }}>
                                {UploadService.getFileIcon({
                                    name: a.fileName,
                                    type: a.mimeType,
                                })}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <p
                                    style={{
                                        fontSize: 12,
                                        fontWeight: 500,
                                        color: t.textPrimary,
                                        margin: 0,
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    {a.fileName}
                                </p>
                                {UploadService.formatFileSize(a.fileSize ?? a.size) && (
                                    <p style={{ fontSize: 10.5, color: t.textSecondary, margin: 0 }}>
                                        {UploadService.formatFileSize(a.fileSize ?? a.size)}
                                    </p>
                                )}
                            </div>
                            <a
                                href={a.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    padding: "4px 10px",
                                    fontSize: 11,
                                    background: PRIMARY,
                                    color: "#fff",
                                    borderRadius: 5,
                                    textDecoration: "none",
                                }}
                            >
                                Open
                            </a>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const formatLastSeen = (s) => {
        if (!s) return "Unknown";
        const d = new Date(s);
        if (isNaN(d.getTime())) return "Unknown";
        const m = Math.floor((Date.now() - d.getTime()) / 60000);
        const h = Math.floor(m / 60);
        const dd = Math.floor(h / 24);
        if (m < 1) return "just now";
        if (m < 60) return `${m}m ago`;
        if (h < 24) return `${h}h ago`;
        if (dd < 7) return `${dd}d ago`;
        return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    };

    const visibleMessages = useMemo(() => messages, [messages]);

    /* ---------- Guards ---------- */
    if (adminLoading) {
        return (
            <div
                style={{
                    height: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: t.pageBg,
                }}
            >
                <GlobalStyles />
                <GlobalStylesV2 />
                <Spinner size={30} isDark={isDarkMode} />
            </div>
        );
    }

    if (!admin || !admin.role) {
        return (
            <div
                style={{
                    height: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: t.pageBg,
                }}
            >
                <GlobalStyles />
                <GlobalStylesV2 />
                <div
                    style={{
                        background: t.cardBg,
                        padding: 40,
                        borderRadius: 12,
                        textAlign: "center",
                        border: `0.5px solid ${t.border}`,
                        maxWidth: 340,
                    }}
                >
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
                    <h2
                        style={{
                            margin: "0 0 6px",
                            fontSize: 18,
                            fontWeight: 700,
                            color: t.textPrimary,
                        }}
                    >
                        Access denied
                    </h2>
                    <p style={{ color: t.textSecondary, fontSize: 13, margin: 0 }}>
                        You are not authorized.
                    </p>
                </div>
            </div>
        );
    }

    const canSend = !!input.trim() && !!socket && connectionStatus === "connected";

    /* ---------- Main render ---------- */
    return (
        <div
            className="ds-root"
            style={{
                height: "100vh",
                width: "100%",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                background: t.pageBg,
                fontFamily: font,
            }}
        >
            <GlobalStyles />
            <GlobalStylesV2 />

            {/* ─── Sticky Sub-Header ─────────────────────────────────── */}
            <div
                style={{
                    flexShrink: 0,
                    position: "sticky",
                    top: 0,
                    zIndex: 20,
                    background: t.cardBg,
                    borderBottom: `0.5px solid ${t.border}`,
                }}
            >
                <div
                    style={{
                        maxWidth: 960,
                        margin: "0 auto",
                        padding: "12px 24px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            minWidth: 0,
                        }}
                    >
                        <button
                            onClick={handleBack}
                            title="Back"
                            style={{
                                ...g,
                                width: 36,
                                height: 36,
                                padding: 0,
                                justifyContent: "center",
                                borderRadius: 9,
                                flexShrink: 0,
                            }}
                        >
                            <svg
                                width="16"
                                height="16"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 12H5M12 19l-7-7 7-7"
                                />
                            </svg>
                        </button>

                        <div style={{ position: "relative", flexShrink: 0 }}>
                            <div
                                style={{
                                    width: 42,
                                    height: 42,
                                    borderRadius: "50%",
                                    background: `linear-gradient(135deg, ${PRIMARY} 0%, #8b5cf6 100%)`,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    color: "#fff",
                                    fontWeight: 700,
                                    fontSize: 14,
                                    overflow: "hidden",
                                }}
                            >
                                {avatarInitials || "E"}

                                {profileImage && (
                                    <img
                                        src={profileImage}
                                        alt={displayName}
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                        }}
                                        style={{
                                            position: "absolute",
                                            inset: 0,
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            borderRadius: "50%",
                                            background: t.cardBg,
                                        }}
                                    />
                                )}
                            </div>

                            {isEmployeeOnline && (
                                <div
                                    style={{
                                        position: "absolute",
                                        bottom: 0,
                                        right: 0,
                                        width: 11,
                                        height: 11,
                                        background: "#10b981",
                                        borderRadius: "50%",
                                        border: `2px solid ${t.cardBg}`,
                                    }}
                                />
                            )}
                        </div>

                        <div style={{ minWidth: 0 }}>
                            <div
                                style={{
                                    fontSize: 14.5,
                                    fontWeight: 600,
                                    color: t.textPrimary,
                                    lineHeight: 1.2,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {displayName}
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    marginTop: 1,
                                }}
                            >
                                {typingUsers.includes(employeeId) ? (
                                    <>
                                        <div style={{ display: "flex", gap: 2 }}>
                                            {[0, 1, 2].map((i) => (
                                                <div
                                                    key={i}
                                                    style={{
                                                        width: 4,
                                                        height: 4,
                                                        borderRadius: "50%",
                                                        background: PRIMARY,
                                                        animation: "typing 1.4s infinite ease-in-out",
                                                        animationDelay: `${i * 0.2}s`,
                                                    }}
                                                />
                                            ))}
                                        </div>
                                        <span
                                            style={{
                                                fontSize: 11.5,
                                                color: t.textSecondary,
                                                fontStyle: "italic",
                                            }}
                                        >
                                            typing…
                                        </span>
                                    </>
                                ) : (
                                    <span
                                        style={{
                                            fontSize: 11.5,
                                            color: isEmployeeOnline
                                                ? t.colors.green.text
                                                : t.textSecondary,
                                            fontWeight: 500,
                                        }}
                                    >
                                        {isEmployeeOnline
                                            ? "Online"
                                            : lastSeen
                                                ? `Last seen ${formatLastSeen(lastSeen)}`
                                                : "Offline"}
                                    </span>
                                )}
                                {lastSeenLoading && <Spinner size={9} isDark={isDarkMode} />}
                            </div>
                        </div>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            flexShrink: 0,
                        }}
                    >
                        <Badge
                            tone={
                                connectionStatus === "connected"
                                    ? "green"
                                    : connectionStatus === "error"
                                        ? "red"
                                        : "amber"
                            }
                            dot
                            isDark={isDarkMode}
                        >
                            {connectionStatus === "connected"
                                ? "Live"
                                : connectionStatus === "error"
                                    ? "Error"
                                    : "…"}
                        </Badge>
                        <button
                            onClick={() => setShowMediaGallery(true)}
                            style={{
                                ...g,
                                width: 30,
                                height: 30,
                                padding: 0,
                                justifyContent: "center",
                            }}
                            title="Media"
                        >
                            <svg
                                width="14"
                                height="14"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                            </svg>
                        </button>
                        <button
                            onClick={() => setShowUserInfo(true)}
                            style={{
                                ...g,
                                width: 30,
                                height: 30,
                                padding: 0,
                                justifyContent: "center",
                            }}
                            title="Info"
                        >
                            <svg
                                width="14"
                                height="14"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                        </button>
                        <button
                            onClick={handleThemeToggle}
                            style={{
                                ...g,
                                width: 30,
                                height: 30,
                                padding: 0,
                                justifyContent: "center",
                            }}
                            title="Theme"
                        >
                            {isDarkMode ? (
                                <svg
                                    width="14"
                                    height="14"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                                    />
                                </svg>
                            ) : (
                                <svg
                                    width="14"
                                    height="14"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                                    />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* ─── Messages ───────────────────────────────────────────── */}
            <div
                className="ds-scroll"
                style={{
                    flex: 1,
                    minHeight: 0,
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                <div
                    style={{
                        maxWidth: 960,
                        width: "100%",
                        margin: "0 auto",
                        padding: "16px 24px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                    }}
                >
                    {hasMoreMessages && messages.length > 0 && (
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "center",
                                paddingBottom: 4,
                            }}
                        >
                            <button
                                onClick={loadMoreMessages}
                                disabled={isLoadingHistory}
                                style={{ ...g, height: 26, fontSize: 11 }}
                            >
                                {isLoadingHistory ? "Loading…" : "Load earlier messages"}
                            </button>
                        </div>
                    )}

                    {visibleMessages.length === 0 ? (
                        <div
                            style={{
                                flex: 1,
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                color: t.textMuted,
                                padding: "60px 0",
                            }}
                        >
                            <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.5 }}>
                                💬
                            </div>
                            <p
                                style={{
                                    fontSize: 14,
                                    fontWeight: 600,
                                    color: t.textSecondary,
                                    margin: 0,
                                }}
                            >
                                No messages yet
                            </p>
                            <p style={{ fontSize: 12, margin: "4px 0 0" }}>
                                Start the conversation with {fullName}
                            </p>
                        </div>
                    ) : (
                        visibleMessages.map((msg, i) => (
                            <div
                                key={`${msg._id}-${i}`}
                                style={{
                                    display: "flex",
                                    justifyContent:
                                        msg.from === "hr" ? "flex-end" : "flex-start",
                                    animation: "fadeIn 0.25s ease-out both",
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: msg.from === "hr" ? "flex-end" : "flex-start",
                                        maxWidth: "70%",
                                    }}
                                >
                                    <div
                                        style={{
                                            padding: "7px 11px",
                                            background:
                                                msg.from === "hr"
                                                    ? `linear-gradient(135deg, ${PRIMARY} 0%, #0C447C 100%)`
                                                    : t.cardBg,
                                            color: msg.from === "hr" ? "#fff" : t.textPrimary,
                                            border:
                                                msg.from === "hr" ? "none" : `0.5px solid ${t.border}`,
                                            borderRadius:
                                                msg.from === "hr"
                                                    ? "12px 12px 3px 12px"
                                                    : "12px 12px 12px 3px",
                                            opacity: msg.optimistic ? 0.7 : 1,
                                            wordBreak: "break-word",
                                            whiteSpace: "pre-wrap",
                                            fontSize: 13,
                                            lineHeight: 1.4,
                                        }}
                                    >
                                        {msg.text}
                                        {msg.attachment && renderAttachment(msg.attachment)}
                                    </div>
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 5,
                                            marginTop: 2,
                                            padding: "0 4px",
                                            flexDirection: msg.from === "hr" ? "row-reverse" : "row",
                                        }}
                                    >
                                        <span style={{ fontSize: 10, color: t.textMuted }}>
                                            {msg.timestamp}
                                        </span>
                                        {msg.from === "hr" && renderMessageStatus(msg)}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* ─── Composer ──────────────────────────────────────────── */}
            <div
                style={{
                    flexShrink: 0,
                    background: t.cardBg,
                    borderTop: `0.5px solid ${t.border}`,
                }}
            >
                <div style={{ maxWidth: 960, margin: "0 auto", padding: "10px 24px 12px" }}>
                    {attachments.length > 0 && (
                        <div
                            style={{
                                marginBottom: 8,
                                padding: 10,
                                background: t.hoverBg,
                                borderRadius: 10,
                                border: `0.5px solid ${t.border}`,
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: 6,
                                }}
                            >
                                <span
                                    style={{
                                        fontSize: 11.5,
                                        fontWeight: 600,
                                        color: t.textPrimary,
                                    }}
                                >
                                    {attachments.length} file(s) selected
                                </span>
                                <button
                                    onClick={() => setAttachments([])}
                                    style={{
                                        fontSize: 11.5,
                                        color: "#ef4444",
                                        background: "none",
                                        border: "none",
                                        cursor: "pointer",
                                    }}
                                >
                                    Clear
                                </button>
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    gap: 6,
                                    marginBottom: 8,
                                }}
                            >
                                {attachments.map((f, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            padding: "6px 8px",
                                            background: t.cardBg,
                                            borderRadius: 6,
                                            border: `0.5px solid ${t.border}`,
                                        }}
                                    >
                                        <span style={{ fontSize: 16 }}>
                                            {UploadService.getFileIcon(f)}
                                        </span>
                                        <span
                                            style={{
                                                fontSize: 11.5,
                                                color: t.textPrimary,
                                                maxWidth: 140,
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {f.name}
                                        </span>
                                        <button
                                            onClick={() => {
                                                const next = [...attachments];
                                                next.splice(i, 1);
                                                setAttachments(next);
                                            }}
                                            style={{
                                                color: t.textMuted,
                                                background: "none",
                                                border: "none",
                                                cursor: "pointer",
                                                padding: 0,
                                            }}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button
                                onClick={async () => {
                                    for (const f of attachments) await uploadFile(f);
                                    setAttachments([]);
                                }}
                                disabled={isUploading}
                                style={{ ...p, width: "100%", height: 30 }}
                            >
                                {isUploading ? "Uploading…" : `Upload (${attachments.length})`}
                            </button>
                        </div>
                    )}

                    <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
                        <input
                            type="file"
                            ref={fileInputRef}
                            style={{ display: "none" }}
                            onChange={handleFileSelect}
                            multiple
                            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.7z"
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploading}
                            style={{
                                ...g,
                                width: 36,
                                height: 36,
                                padding: 0,
                                justifyContent: "center",
                                borderRadius: 9,
                            }}
                        >
                            <svg
                                width="15"
                                height="15"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                                />
                            </svg>
                        </button>

                        <textarea
                            ref={textAreaRef}
                            value={input}
                            onChange={handleInputChange}
                            onKeyDown={sendMessageWithEnter}
                            placeholder={`Message ${fullName}…`}
                            disabled={!socket || connectionStatus !== "connected"}
                            rows={1}
                            style={{
                                ...inp,
                                flex: 1,
                                height: 36,
                                minHeight: 36,
                                maxHeight: 110,
                                padding: "8px 12px",
                                resize: "none",
                                borderRadius: 9,
                                fontSize: 13,
                                lineHeight: 1.4,
                                fontFamily: font,
                            }}
                            onFocus={(e) => (e.target.style.borderColor = PRIMARY)}
                            onBlur={(e) => (e.target.style.borderColor = t.border)}
                        />

                        <button
                            onClick={sendMessage}
                            disabled={!canSend}
                            style={{
                                width: 36,
                                height: 36,
                                borderRadius: 9,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: canSend
                                    ? PRIMARY
                                    : isDarkMode
                                        ? "#374151"
                                        : "#e5e7eb",
                                color: canSend ? "#fff" : t.textMuted,
                                border: "none",
                                cursor: canSend ? "pointer" : "not-allowed",
                            }}
                            title="Send"
                        >
                            <svg
                                width="15"
                                height="15"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                                />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {selectedAttachment && (
                <ChatAttachmentViewer
                    attachment={selectedAttachment}
                    onClose={() => setSelectedAttachment(null)}
                    isDarkMode={isDarkMode}
                />
            )}
            {showMediaGallery && (
                <ChatMediaGallery
                    messages={messages.filter((m) => m.attachment)}
                    onClose={() => setShowMediaGallery(false)}
                    isDarkMode={isDarkMode}
                />
            )}
            {showUserInfo && (
                <UserInfoPanel
                    employeeId={employeeId}
                    fullName={fullName}
                    initialUserInfo={chatEmployee}
                    isOnline={isEmployeeOnline}
                    lastSeenProp={lastSeen}
                    onClose={() => setShowUserInfo(false)}
                    isDarkMode={isDarkMode}
                />
            )}

            <ToastContainer />
        </div>
    );
};

export default ChatPage;