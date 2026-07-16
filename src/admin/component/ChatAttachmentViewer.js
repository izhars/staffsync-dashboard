// src/components/ChatAttachmentViewer.jsx
import React, { useState, useEffect, useRef } from 'react';

const ChatAttachmentViewer = ({ attachment, onClose, isDarkMode }) => {
    const [isZoomed, setIsZoomed] = useState(false);
    const modalRef = useRef(null);

    const themeColors = {
        background: isDarkMode ? "#0f172a" : "#f8f9fa",
        cardBg: isDarkMode ? "#1e293b" : "white",
        textPrimary: isDarkMode ? "#e2e8f0" : "#1e293b",
        textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
        border: isDarkMode ? "#334155" : "#e2e8f0"
    };

    const isImage = attachment.type === 'image' || attachment.mimeType?.startsWith('image/');
    const isVideo = attachment.type === 'video' || attachment.mimeType?.startsWith('video/');
    const isAudio = attachment.type === 'audio' || attachment.mimeType?.startsWith('audio/');

    const formatFileSize = (bytes) => {
        if (!bytes) return '';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    };

    const getFileIcon = () => {
        if (isVideo) return '🎬';
        if (isAudio) return '🎵';
        if (attachment.mimeType?.includes('pdf')) return '📄';
        if (attachment.mimeType?.includes('document')) return '📝';
        if (attachment.mimeType?.includes('text')) return '📃';
        return '📎';
    };

    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape') onClose();
        };
        
        const handleClickOutside = (e) => {
            if (modalRef.current && !modalRef.current.contains(e.target)) {
                onClose();
            }
        };
        
        document.addEventListener('keydown', handleEscape);
        document.addEventListener('mousedown', handleClickOutside);
        
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div 
                ref={modalRef}
                style={{
                    position: 'relative',
                    width: 'auto',
                    maxWidth: 'min(800px, 90vw)',
                    maxHeight: '90vh',
                    backgroundColor: themeColors.cardBg,
                    borderRadius: '12px',
                    overflow: 'hidden',
                    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                }}
            >
                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 20px',
                    borderBottom: `1px solid ${themeColors.border}`,
                    backgroundColor: themeColors.cardBg
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', overflow: 'hidden' }}>
                        <div style={{ fontSize: '20px', flexShrink: 0 }}>{getFileIcon()}</div>
                        <div style={{ overflow: 'hidden' }}>
                            <div style={{ 
                                fontSize: '16px', 
                                fontWeight: '500',
                                color: themeColors.textPrimary,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                            }}>
                                {attachment.fileName}
                            </div>
                            {attachment.fileSize && (
                                <div style={{ 
                                    fontSize: '12px', 
                                    color: themeColors.textSecondary 
                                }}>
                                    {formatFileSize(attachment.fileSize)}
                                </div>
                            )}
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        {isImage && (
                            <button
                                onClick={() => setIsZoomed(!isZoomed)}
                                style={{
                                    padding: '8px 12px',
                                    background: isDarkMode ? '#374151' : '#f3f4f6',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    color: themeColors.textPrimary,
                                    fontSize: '14px',
                                    fontWeight: '500'
                                }}
                            >
                                {isZoomed ? 'Zoom Out' : 'Zoom In'}
                            </button>
                        )}
                        <a
                            href={attachment.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                padding: '8px 16px',
                                background: '#3b82f6',
                                color: 'white',
                                borderRadius: '6px',
                                textDecoration: 'none',
                                fontSize: '14px',
                                fontWeight: '500'
                            }}
                        >
                            Download
                        </a>
                        <button
                            onClick={onClose}
                            style={{
                                padding: '8px',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: themeColors.textSecondary,
                                fontSize: '24px',
                                lineHeight: '1',
                                marginLeft: '4px'
                            }}
                        >
                            ×
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div style={{
                    padding: isImage ? '0' : '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    maxHeight: 'calc(90vh - 73px)',
                    overflow: 'auto'
                }}>
                    {isImage ? (
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: '400px',
                            minHeight: '300px',
                            maxWidth: '100%',
                            maxHeight: '100%',
                            overflow: 'hidden'
                        }}>
                            <img
                                src={attachment.url}
                                alt={attachment.fileName}
                                style={{
                                    width: isZoomed ? '100%' : 'auto',
                                    height: isZoomed ? '100%' : 'auto',
                                    maxWidth: '100%',
                                    maxHeight: '100%',
                                    objectFit: isZoomed ? 'contain' : 'scale-down',
                                    cursor: isZoomed ? 'zoom-out' : 'zoom-in',
                                    borderRadius: '4px'
                                }}
                                onClick={() => setIsZoomed(!isZoomed)}
                            />
                        </div>
                    ) : isVideo ? (
                        <video
                            controls
                            style={{
                                maxWidth: '100%',
                                maxHeight: '100%',
                                borderRadius: '8px'
                            }}
                        >
                            <source src={attachment.url} type={attachment.mimeType} />
                            Your browser does not support the video tag.
                        </video>
                    ) : isAudio ? (
                        <div style={{
                            width: '100%',
                            padding: '40px',
                            textAlign: 'center'
                        }}>
                            <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎵</div>
                            <audio
                                controls
                                style={{ width: '100%' }}
                            >
                                <source src={attachment.url} type={attachment.mimeType} />
                                Your browser does not support the audio element.
                            </audio>
                        </div>
                    ) : (
                        <div style={{
                            width: '100%',
                            padding: '40px',
                            textAlign: 'center'
                        }}>
                            <div style={{ fontSize: '48px', marginBottom: '20px' }}>{getFileIcon()}</div>
                            <p style={{ 
                                color: themeColors.textSecondary, 
                                marginBottom: '20px',
                                fontSize: '16px'
                            }}>
                                Preview not available for this file type
                            </p>
                            <a
                                href={attachment.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    padding: '12px 24px',
                                    background: '#3b82f6',
                                    color: 'white',
                                    borderRadius: '6px',
                                    textDecoration: 'none',
                                    fontSize: '16px',
                                    display: 'inline-block',
                                    fontWeight: '500'
                                }}
                            >
                                Download File
                            </a>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatAttachmentViewer;