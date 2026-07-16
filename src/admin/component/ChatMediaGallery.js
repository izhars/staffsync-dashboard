// src/components/ChatMediaGallery.jsx
import React, { useState } from 'react';

const ChatMediaGallery = ({ messages, onClose, isDarkMode }) => {
    const [selectedType, setSelectedType] = useState('all');
    
    const themeColors = {
        background: isDarkMode ? "#0f172a" : "#f8f9fa",
        cardBg: isDarkMode ? "#1e293b" : "white",
        textPrimary: isDarkMode ? "#e2e8f0" : "#1e293b",
        textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
        border: isDarkMode ? "#334155" : "#e2e8f0",
    };

    const attachments = messages
        .map(msg => msg.attachment)
        .filter(attachment => attachment && attachment.url);

    const filteredAttachments = selectedType === 'all' 
        ? attachments
        : attachments.filter(attachment => 
            selectedType === 'images' 
                ? (attachment.type === 'image' || attachment.mimeType?.startsWith('image/'))
                : selectedType === 'videos'
                    ? (attachment.type === 'video' || attachment.mimeType?.startsWith('video/'))
                    : selectedType === 'documents'
                        ? (attachment.mimeType?.includes('pdf') || 
                           attachment.mimeType?.includes('document') || 
                           attachment.mimeType?.includes('text'))
                        : attachments
        );

    const getTypeCount = (type) => {
        if (type === 'all') return attachments.length;
        if (type === 'images') return attachments.filter(a => 
            a.type === 'image' || a.mimeType?.startsWith('image/')).length;
        if (type === 'videos') return attachments.filter(a => 
            a.type === 'video' || a.mimeType?.startsWith('video/')).length;
        if (type === 'documents') return attachments.filter(a => 
            a.mimeType?.includes('pdf') || 
            a.mimeType?.includes('document') || 
            a.mimeType?.includes('text')).length;
        return 0;
    };

    const getFileIcon = (attachment) => {
        if (attachment.type === 'image' || attachment.mimeType?.startsWith('image/')) return '📷';
        if (attachment.type === 'video' || attachment.mimeType?.startsWith('video/')) return '🎬';
        if (attachment.type === 'audio' || attachment.mimeType?.startsWith('audio/')) return '🎵';
        if (attachment.mimeType?.includes('pdf')) return '📄';
        if (attachment.mimeType?.includes('document')) return '📝';
        return '📎';
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
        }}>
            <div style={{
                width: '100%',
                maxWidth: '900px',
                height: '80vh',
                backgroundColor: themeColors.cardBg,
                borderRadius: '12px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '20px',
                    borderBottom: `1px solid ${themeColors.border}`
                }}>
                    <div>
                        <h2 style={{
                            margin: 0,
                            color: themeColors.textPrimary,
                            fontSize: '20px'
                        }}>
                            Shared Media
                        </h2>
                        <p style={{
                            margin: '4px 0 0',
                            color: themeColors.textSecondary,
                            fontSize: '14px'
                        }}>
                            {attachments.length} items
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '8px 16px',
                            background: 'none',
                            border: `1px solid ${themeColors.border}`,
                            borderRadius: '6px',
                            cursor: 'pointer',
                            color: themeColors.textSecondary,
                            fontSize: '14px'
                        }}
                    >
                        Close
                    </button>
                </div>

                {/* Filter Tabs */}
                <div style={{
                    display: 'flex',
                    gap: '8px',
                    padding: '16px 20px',
                    borderBottom: `1px solid ${themeColors.border}`,
                    overflowX: 'auto'
                }}>
                    {['all', 'images', 'videos', 'documents'].map((type) => (
                        <button
                            key={type}
                            onClick={() => setSelectedType(type)}
                            style={{
                                padding: '8px 16px',
                                background: selectedType === type ? '#3b82f6' : 'transparent',
                                border: `1px solid ${selectedType === type ? '#3b82f6' : themeColors.border}`,
                                borderRadius: '20px',
                                cursor: 'pointer',
                                color: selectedType === type ? 'white' : themeColors.textSecondary,
                                fontSize: '14px',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {type.charAt(0).toUpperCase() + type.slice(1)} 
                            <span style={{
                                marginLeft: '6px',
                                opacity: 0.8
                            }}>
                                ({getTypeCount(type)})
                            </span>
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '20px'
                }}>
                    {filteredAttachments.length === 0 ? (
                        <div style={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: themeColors.textSecondary
                        }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>
                                📁
                            </div>
                            <p style={{ fontSize: '16px', margin: 0 }}>
                                No {selectedType === 'all' ? '' : selectedType} shared yet
                            </p>
                        </div>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                            gap: '12px'
                        }}>
                            {filteredAttachments.map((attachment, index) => (
                                <a
                                    key={index}
                                    href={attachment.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                        display: 'block',
                                        textDecoration: 'none',
                                        color: 'inherit'
                                    }}
                                >
                                    <div style={{
                                        aspectRatio: '1',
                                        backgroundColor: isDarkMode ? '#2d3748' : '#f3f4f6',
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                        position: 'relative',
                                        cursor: 'pointer',
                                        transition: 'transform 0.2s',
                                        ':hover': {
                                            transform: 'scale(1.02)'
                                        }
                                    }}>
                                        {(attachment.type === 'image' || attachment.mimeType?.startsWith('image/')) ? (
                                            <img
                                                src={attachment.url}
                                                alt={attachment.fileName}
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover'
                                                }}
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                    e.target.parentElement.innerHTML = `
                                                        <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; font-size: 32px;">
                                                            ${getFileIcon(attachment)}
                                                        </div>
                                                    `;
                                                }}
                                            />
                                        ) : (
                                            <div style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '32px'
                                            }}>
                                                {getFileIcon(attachment)}
                                            </div>
                                        )}
                                        <div style={{
                                            position: 'absolute',
                                            bottom: 0,
                                            left: 0,
                                            right: 0,
                                            backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                            color: 'white',
                                            padding: '8px',
                                            fontSize: '11px',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            {attachment.fileName}
                                        </div>
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ChatMediaGallery;