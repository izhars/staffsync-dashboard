// src/admin/component/ChatMediaGallery.js
import React, { useMemo, useState } from "react";
import { PRIMARY } from "../designSystem";

const isImage = (a) =>
    a.type === "image" || a.mimeType?.startsWith("image/");
const isVideo = (a) =>
    a.type === "video" || a.mimeType?.startsWith("video/");
const isDocument = (a) => !isImage(a) && !isVideo(a);

const ChatMediaGallery = ({ messages = [], onClose, isDarkMode = false }) => {
    const [selectedType, setSelectedType] = useState("all");
    const [previewItem, setPreviewItem] = useState(null);

    const colors = {
        backdrop: isDarkMode ? "rgba(2, 6, 23, 0.78)" : "rgba(15, 23, 42, 0.48)",
        cardBg: isDarkMode ? "#0F172A" : "#FFFFFF",
        subCardBg: isDarkMode ? "#1E293B" : "#F8FAFC",
        textPrimary: isDarkMode ? "#F8FAFC" : "#0F172A",
        textSecondary: isDarkMode ? "#94A3B8" : "#64748B",
        border: isDarkMode ? "#1E293B" : "#E2E8F0",
        subBorder: isDarkMode ? "#334155" : "#E2E8F0",
        primary: PRIMARY || "#0F766E",
        primarySoft: isDarkMode ? "rgba(15, 118, 110, 0.22)" : "#F0FDFA",
    };

    const attachments = useMemo(() => {
        const list = [];
        for (const msg of messages) {
            if (msg?.attachment?.url) {
                list.push({
                    ...msg.attachment,
                    _timestamp: msg.rawTimestamp || msg.createdAt || msg.timestamp,
                    _senderName: msg.senderName || "",
                });
            }
            if (Array.isArray(msg?.attachments)) {
                for (const att of msg.attachments) {
                    if (att?.url) {
                        list.push({
                            ...att,
                            _timestamp: msg.rawTimestamp || msg.createdAt || msg.timestamp,
                            _senderName: msg.senderName || "",
                        });
                    }
                }
            }
        }
        return list.reverse();
    }, [messages]);

    const filteredAttachments = useMemo(() => {
        if (selectedType === "all") return attachments;
        if (selectedType === "images") return attachments.filter(isImage);
        if (selectedType === "videos") return attachments.filter(isVideo);
        if (selectedType === "documents") return attachments.filter(isDocument);
        return attachments;
    }, [attachments, selectedType]);

    const counts = useMemo(
        () => ({
            all: attachments.length,
            images: attachments.filter(isImage).length,
            videos: attachments.filter(isVideo).length,
            documents: attachments.filter(isDocument).length,
        }),
        [attachments]
    );

    const formatSize = (bytes) => {
        if (!bytes || typeof bytes !== "number") return "";
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const getDocExtension = (a) => {
        const name = a.filename || a.originalName || "";
        const ext = name.includes(".") ? name.split(".").pop().toUpperCase() : "";
        if (ext && ext.length <= 5) return ext;
        if (a.mimeType?.includes("pdf")) return "PDF";
        if (a.mimeType?.includes("audio")) return "AUDIO";
        return "FILE";
    };

    return (
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                backgroundColor: colors.backdrop,
                backdropFilter: "blur(4px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
                padding: "20px",
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: "100%",
                    maxWidth: "820px",
                    height: "82vh",
                    backgroundColor: colors.cardBg,
                    borderRadius: "18px",
                    border: `1px solid ${colors.border}`,
                    boxShadow: isDarkMode
                        ? "0 24px 48px rgba(0, 0, 0, 0.55)"
                        : "0 24px 48px rgba(15, 23, 42, 0.18)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                {/* Header */}
                <div
                    style={{
                        padding: "16px 20px",
                        background: `linear-gradient(135deg, ${colors.primary} 0%, #0D9488 55%, #0284C7 100%)`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <div>
                        <div
                            style={{
                                fontSize: "11px",
                                fontWeight: 700,
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                                color: "rgba(255,255,255,0.78)",
                            }}
                        >
                            Chat Attachments
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "2px" }}>
                            <h2
                                style={{
                                    margin: 0,
                                    color: "#FFFFFF",
                                    fontSize: "17px",
                                    fontWeight: 700,
                                }}
                            >
                                Shared Media
                            </h2>
                            <span
                                style={{
                                    padding: "2px 9px",
                                    borderRadius: "999px",
                                    background: "rgba(255,255,255,0.18)",
                                    color: "#FFFFFF",
                                    fontSize: "11.5px",
                                    fontWeight: 700,
                                }}
                            >
                                {attachments.length} {attachments.length === 1 ? "item" : "items"}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        aria-label="Close"
                        style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "10px",
                            background: "rgba(255,255,255,0.16)",
                            border: "1px solid rgba(255,255,255,0.22)",
                            cursor: "pointer",
                            color: "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Filter Tabs */}
                <div
                    style={{
                        display: "flex",
                        gap: "8px",
                        padding: "12px 20px",
                        borderBottom: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardBg,
                        overflowX: "auto",
                    }}
                >
                    {[
                        { key: "all", label: "All" },
                        { key: "images", label: "Images" },
                        { key: "videos", label: "Videos" },
                        { key: "documents", label: "Documents" },
                    ].map(({ key, label }) => {
                        const active = selectedType === key;
                        return (
                            <button
                                key={key}
                                onClick={() => {
                                    setSelectedType(key);
                                    setPreviewItem(null);
                                }}
                                style={{
                                    padding: "7px 14px",
                                    background: active ? colors.primary : colors.subCardBg,
                                    border: `1px solid ${active ? colors.primary : colors.subBorder}`,
                                    borderRadius: "999px",
                                    cursor: "pointer",
                                    color: active ? "#FFFFFF" : colors.textSecondary,
                                    fontSize: "12.5px",
                                    fontWeight: 600,
                                    whiteSpace: "nowrap",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                }}
                            >
                                <span>{label}</span>
                                <span
                                    style={{
                                        padding: "1px 6px",
                                        borderRadius: "999px",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        background: active
                                            ? "rgba(255,255,255,0.22)"
                                            : isDarkMode
                                                ? "#334155"
                                                : "#E2E8F0",
                                        color: active ? "#FFFFFF" : colors.textPrimary,
                                    }}
                                >
                                    {counts[key]}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Content or Lightbox Preview */}
                {previewItem ? (
                    <div
                        style={{
                            flex: 1,
                            display: "flex",
                            flexDirection: "column",
                            backgroundColor: isDarkMode ? "#020617" : "#F1F5F9",
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                padding: "10px 18px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                borderBottom: `1px solid ${colors.border}`,
                                backgroundColor: colors.cardBg,
                            }}
                        >
                            <button
                                onClick={() => setPreviewItem(null)}
                                style={{
                                    padding: "6px 12px",
                                    borderRadius: "8px",
                                    border: `1px solid ${colors.subBorder}`,
                                    background: colors.subCardBg,
                                    color: colors.textPrimary,
                                    fontSize: "12.5px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                }}
                            >
                                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                                Back to gallery
                            </button>
                            <span
                                style={{
                                    fontSize: "12.5px",
                                    fontWeight: 600,
                                    color: colors.textSecondary,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                    maxWidth: "45%",
                                }}
                            >
                                {previewItem.filename || previewItem.originalName || "Attachment"}
                            </span>
                            <a
                                href={previewItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    padding: "6px 12px",
                                    borderRadius: "8px",
                                    background: colors.primary,
                                    color: "#FFFFFF",
                                    fontSize: "12.5px",
                                    fontWeight: 600,
                                    textDecoration: "none",
                                }}
                            >
                                Open original
                            </a>
                        </div>
                        <div
                            style={{
                                flex: 1,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "16px",
                                overflow: "auto",
                            }}
                        >
                            {isImage(previewItem) ? (
                                <img
                                    src={previewItem.url}
                                    alt={previewItem.filename || "Preview"}
                                    style={{
                                        maxWidth: "100%",
                                        maxHeight: "100%",
                                        borderRadius: "10px",
                                        objectFit: "contain",
                                        boxShadow: "0 12px 32px rgba(0,0,0,0.22)",
                                    }}
                                />
                            ) : (
                                <video
                                    src={previewItem.url}
                                    controls
                                    style={{
                                        maxWidth: "100%",
                                        maxHeight: "100%",
                                        borderRadius: "10px",
                                    }}
                                />
                            )}
                        </div>
                    </div>
                ) : (
                    <div
                        style={{
                            flex: 1,
                            overflowY: "auto",
                            padding: "18px 20px",
                        }}
                    >
                        {filteredAttachments.length === 0 ? (
                            <div
                                style={{
                                    height: "100%",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    color: colors.textSecondary,
                                    gap: "10px",
                                }}
                            >
                                <div
                                    style={{
                                        width: "56px",
                                        height: "56px",
                                        borderRadius: "16px",
                                        backgroundColor: colors.primarySoft,
                                        color: colors.primary,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <svg width="26" height="26" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div style={{ fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                                    No {selectedType === "all" ? "shared media" : selectedType} yet
                                </div>
                                <div style={{ fontSize: "12.5px", color: colors.textSecondary }}>
                                    Photos, videos, and files shared in this conversation will appear here.
                                </div>
                            </div>
                        ) : (
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fill, minmax(165px, 1fr))",
                                    gap: "12px",
                                }}
                            >
                                {filteredAttachments.map((attachment, index) => {
                                    const img = isImage(attachment);
                                    const vid = isVideo(attachment);
                                    const name =
                                        attachment.filename ||
                                        attachment.originalName ||
                                        (img ? "Image" : vid ? "Video" : "Document");
                                    const sizeLabel = formatSize(attachment.size ?? attachment.fileSize);

                                    if (img || vid) {
                                        return (
                                            <button
                                                key={`${attachment.url}-${index}`}
                                                onClick={() => setPreviewItem(attachment)}
                                                style={{
                                                    padding: 0,
                                                    border: `1px solid ${colors.subBorder}`,
                                                    borderRadius: "12px",
                                                    overflow: "hidden",
                                                    backgroundColor: colors.subCardBg,
                                                    cursor: "pointer",
                                                    textAlign: "left",
                                                    display: "flex",
                                                    flexDirection: "column",
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: "100%",
                                                        aspectRatio: "4 / 3",
                                                        position: "relative",
                                                        backgroundColor: isDarkMode ? "#020617" : "#E2E8F0",
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    {img ? (
                                                        <img
                                                            src={attachment.url}
                                                            alt={name}
                                                            loading="lazy"
                                                            style={{
                                                                width: "100%",
                                                                height: "100%",
                                                                objectFit: "cover",
                                                                display: "block",
                                                            }}
                                                        />
                                                    ) : (
                                                        <div
                                                            style={{
                                                                width: "100%",
                                                                height: "100%",
                                                                display: "flex",
                                                                alignItems: "center",
                                                                justifyContent: "center",
                                                                color: "#FFFFFF",
                                                                background: "linear-gradient(135deg, #0F172A, #1E293B)",
                                                            }}
                                                        >
                                                            <div
                                                                style={{
                                                                    width: "40px",
                                                                    height: "40px",
                                                                    borderRadius: "50%",
                                                                    background: "rgba(255,255,255,0.18)",
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                }}
                                                            >
                                                                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
                                                                    <path d="M8 5v14l11-7z" />
                                                                </svg>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{ padding: "8px 10px" }}>
                                                    <div
                                                        style={{
                                                            fontSize: "12px",
                                                            fontWeight: 600,
                                                            color: colors.textPrimary,
                                                            whiteSpace: "nowrap",
                                                            overflow: "hidden",
                                                            textOverflow: "ellipsis",
                                                        }}
                                                    >
                                                        {name}
                                                    </div>
                                                    {sizeLabel && (
                                                        <div style={{ fontSize: "10.5px", color: colors.textSecondary, marginTop: "2px" }}>
                                                            {sizeLabel}
                                                        </div>
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    }

                                    return (
                                        <a
                                            key={`${attachment.url}-${index}`}
                                            href={attachment.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{
                                                textDecoration: "none",
                                                border: `1px solid ${colors.subBorder}`,
                                                borderRadius: "12px",
                                                backgroundColor: colors.subCardBg,
                                                padding: "12px",
                                                display: "flex",
                                                flexDirection: "column",
                                                justifyContent: "space-between",
                                                gap: "10px",
                                            }}
                                        >
                                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                                <div
                                                    style={{
                                                        width: "38px",
                                                        height: "38px",
                                                        borderRadius: "10px",
                                                        backgroundColor: colors.primarySoft,
                                                        color: colors.primary,
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                    }}
                                                >
                                                    <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </div>
                                                <span
                                                    style={{
                                                        padding: "2px 7px",
                                                        borderRadius: "6px",
                                                        backgroundColor: colors.cardBg,
                                                        border: `1px solid ${colors.subBorder}`,
                                                        color: colors.primary,
                                                        fontSize: "10px",
                                                        fontWeight: 800,
                                                    }}
                                                >
                                                    {getDocExtension(attachment)}
                                                </span>
                                            </div>
                                            <div>
                                                <div
                                                    style={{
                                                        fontSize: "12.5px",
                                                        fontWeight: 600,
                                                        color: colors.textPrimary,
                                                        whiteSpace: "nowrap",
                                                        overflow: "hidden",
                                                        textOverflow: "ellipsis",
                                                    }}
                                                >
                                                    {name}
                                                </div>
                                                <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "2px" }}>
                                                    {sizeLabel || "Click to open"}
                                                </div>
                                            </div>
                                        </a>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatMediaGallery;
