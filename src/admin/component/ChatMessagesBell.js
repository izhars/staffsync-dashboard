// src/admin/component/ChatMessagesBell.js
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { MessageCircle } from "lucide-react";
import { BASE_URL } from "../api/config";
import { AdminContext } from "../context/AdminContext";
import { CARD_BG, PRIMARY, COLORS, font } from "../designSystem";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:7000";
const TOKEN_KEY = process.env.REACT_APP_TOKEN_KEY || "token";

const extractOtherUser = (conv, currentUserId) => {
    const op = conv?.otherParticipant?.user || conv?.otherParticipant;
    if (op && typeof op === "object" && String(op._id || op.id || "") !== currentUserId) {
        return op;
    }
    for (const p of conv?.participants || []) {
        const u = p?.user && typeof p.user === "object" ? p.user : p;
        const uid = String(u?._id || u?.id || (typeof u === "string" ? u : ""));
        if (uid && uid !== currentUserId) {
            return typeof u === "object" ? u : { _id: uid };
        }
    }
    return null;
};

const formatRelTime = (raw) => {
    if (!raw) return "";
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return "";
    const diffMin = Math.floor((Date.now() - dt.getTime()) / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const ChatMessagesBell = ({ onNavigate }) => {
    const { admin } = useContext(AdminContext) || {};
    const currentUserId = String(admin?._id || admin?.id || "");

    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);
    const containerRef = useRef(null);
    const socketRef = useRef(null);

    const mapConversations = useCallback(
        (list) => {
            if (!Array.isArray(list)) return;
            const mapped = [];
            for (const conv of list) {
                if (!conv || (conv.type && conv.type !== "direct") || !conv.lastMessage) continue;
                const other = extractOtherUser(conv, currentUserId);
                const otherId = String(other?._id || other?.id || "");
                if (!otherId) continue;
                const fullName =
                    [other.firstName, other.lastName].filter(Boolean).join(" ").trim() ||
                    conv.lastMessage?.senderName ||
                    "Employee";
                const lmSender = conv.lastMessage?.senderId?._id || conv.lastMessage?.senderId;
                const isFromMe = String(lmSender || "") === currentUserId;
                mapped.push({
                    conversationId: String(conv.id || conv._id || ""),
                    userId: otherId,
                    name: fullName,
                    text: conv.lastMessage?.text || "Attachment",
                    isFromMe,
                    unreadCount: Number(conv.unreadCount || 0),
                    updatedAt: conv.lastMessage?.timestamp || conv.updatedAt,
                });
            }
            mapped.sort((a, b) => {
                if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
                return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
            });
            setItems(mapped);
        },
        [currentUserId]
    );

    const fetchConversations = useCallback(async () => {
        try {
            const token = localStorage.getItem(TOKEN_KEY);
            if (!token) return;
            const res = await fetch(`${BASE_URL}/chat/conversations?limit=15`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) return;
            const json = await res.json();
            const list = json?.data || json?.conversations;
            if (Array.isArray(list)) mapConversations(list);
        } catch (_) {
            // silent fallback
        }
    }, [mapConversations]);

    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    useEffect(() => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) return;

        const sock = io(SOCKET_URL, {
            transports: ["websocket", "polling"],
            auth: { token },
            extraHeaders: { Authorization: `Bearer ${token}` },
        });
        socketRef.current = sock;

        sock.on("connect", () => sock.emit("load-conversations", {}));
        sock.on("conversations-loaded", (data) => {
            const list = data?.conversations || data?.data;
            if (Array.isArray(list)) mapConversations(list);
        });
        sock.on("receive-message", (data) => {
            if (!data) return;
            const senderId = String(data.senderId || data.sender?._id || data.sender || "");
            if (!senderId || senderId === currentUserId) return;
            setItems((prev) => {
                const idx = prev.findIndex((x) => x.userId === senderId);
                const updated = {
                    conversationId: String(data.conversationId || (idx >= 0 ? prev[idx].conversationId : "")),
                    userId: senderId,
                    name: data.senderName || (idx >= 0 ? prev[idx].name : "Employee"),
                    text: data.text || (data.attachment ? "Attachment" : "New message"),
                    isFromMe: false,
                    unreadCount: (idx >= 0 ? prev[idx].unreadCount : 0) + 1,
                    updatedAt: data.timestamp || new Date().toISOString(),
                };
                const rest = prev.filter((x) => x.userId !== senderId);
                return [updated, ...rest];
            });
        });

        return () => {
            sock.disconnect();
            socketRef.current = null;
        };
    }, [currentUserId, mapConversations]);

    useEffect(() => {
        const handleOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const unreadTotal = useMemo(
        () => items.reduce((sum, x) => sum + (x.unreadCount > 0 ? x.unreadCount : 0), 0),
        [items]
    );

    const openConversation = (item) => {
        if (item.conversationId && socketRef.current?.connected) {
            socketRef.current.emit("mark-conversation-read", {
                conversationId: item.conversationId,
            });
        }
        setItems((prev) =>
            prev.map((x) => (x.userId === item.userId ? { ...x, unreadCount: 0 } : x))
        );
        setOpen(false);
        onNavigate(`/admin/chat/${item.userId}`);
    };

    return (
        <div ref={containerRef} style={{ position: "relative", fontFamily: font }}>
            <button
                type="button"
                onClick={() => {
                    const next = !open;
                    setOpen(next);
                    if (next) fetchConversations();
                }}
                title="Team Messages"
                style={{
                    position: "relative",
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    border: "0.5px solid #e5e7eb",
                    background: CARD_BG,
                    color: unreadTotal > 0 ? PRIMARY : "#4b5563",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                }}
            >
                <MessageCircle size={17} />
                {unreadTotal > 0 && (
                    <span
                        style={{
                            position: "absolute",
                            top: -5,
                            right: -5,
                            minWidth: 18,
                            height: 18,
                            padding: "0 5px",
                            borderRadius: 999,
                            background: "#16a34a",
                            color: "#fff",
                            fontSize: 10,
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "2px solid #fff",
                        }}
                    >
                        {unreadTotal > 99 ? "99+" : unreadTotal}
                    </span>
                )}
            </button>

            {open && (
                <div
                    style={{
                        position: "absolute",
                        top: 44,
                        right: 0,
                        width: 330,
                        maxHeight: 400,
                        background: CARD_BG,
                        border: "0.5px solid #e5e7eb",
                        borderRadius: 14,
                        boxShadow: "0 16px 36px rgba(15,23,42,0.14)",
                        zIndex: 1200,
                        display: "flex",
                        flexDirection: "column",
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            padding: "12px 14px",
                            borderBottom: "0.5px solid #f3f4f6",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}
                    >
                        <span style={{ fontSize: 13.5, fontWeight: 700, color: "#1a1d29" }}>
                            Messages
                        </span>
                        {unreadTotal > 0 && (
                            <span
                                style={{
                                    padding: "2px 8px",
                                    borderRadius: 999,
                                    background: COLORS.green.bg,
                                    color: COLORS.green.text,
                                    fontSize: 11,
                                    fontWeight: 700,
                                }}
                            >
                                {unreadTotal} unread
                            </span>
                        )}
                    </div>

                    <div style={{ flex: 1, overflowY: "auto" }}>
                        {items.length === 0 ? (
                            <div
                                style={{
                                    padding: "28px 16px",
                                    textAlign: "center",
                                    color: "#9ca3af",
                                    fontSize: 12.5,
                                }}
                            >
                                No recent messages yet.
                            </div>
                        ) : (
                            items.slice(0, 8).map((item) => (
                                <button
                                    key={item.userId}
                                    type="button"
                                    onClick={() => openConversation(item)}
                                    style={{
                                        width: "100%",
                                        padding: "10px 14px",
                                        border: "none",
                                        borderBottom: "0.5px solid #f3f4f6",
                                        background: item.unreadCount > 0 ? "#f0fdf4" : "transparent",
                                        textAlign: "left",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: 10,
                                    }}
                                >
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                                            <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1d29" }}>
                                                {item.name}
                                            </span>
                                            <span style={{ fontSize: 10.5, color: item.unreadCount > 0 ? "#16a34a" : "#9ca3af", fontWeight: 600 }}>
                                                {formatRelTime(item.updatedAt)}
                                            </span>
                                        </div>
                                        <div
                                            style={{
                                                marginTop: 2,
                                                fontSize: 12,
                                                color: item.unreadCount > 0 ? "#111827" : "#6b7280",
                                                fontWeight: item.unreadCount > 0 ? 600 : 400,
                                                whiteSpace: "nowrap",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                            }}
                                        >
                                            {item.isFromMe ? `You: ${item.text}` : item.text}
                                        </div>
                                    </div>
                                    {item.unreadCount > 0 && (
                                        <span
                                            style={{
                                                minWidth: 18,
                                                height: 18,
                                                padding: "0 5px",
                                                borderRadius: 999,
                                                background: "#16a34a",
                                                color: "#fff",
                                                fontSize: 10,
                                                fontWeight: 700,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                            }}
                                        >
                                            {item.unreadCount}
                                        </span>
                                    )}
                                </button>
                            ))
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            onNavigate("/admin/chat");
                        }}
                        style={{
                            padding: "10px 14px",
                            border: "none",
                            borderTop: "0.5px solid #f3f4f6",
                            background: "#f9fafb",
                            color: PRIMARY,
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: "pointer",
                        }}
                    >
                        Open Team Chat →
                    </button>
                </div>
            )}
        </div>
    );
};

export default ChatMessagesBell;
