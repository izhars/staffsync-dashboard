// src/components/FileUploadProgress.jsx
import React from 'react';

const FileUploadProgress = ({ progress, fileName, onCancel }) => {
    const themeColors = {
        textPrimary: "#1e293b",
        textSecondary: "#64748b",
        primary: "#3b82f6",
    };

    return (
        <div style={{
            padding: '12px',
            backgroundColor: '#f3f4f6',
            borderRadius: '8px',
            marginTop: '8px'
        }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px'
            }}>
                <div style={{
                    fontSize: '14px',
                    color: themeColors.textPrimary,
                    fontWeight: '500',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    flex: 1
                }}>
                    {fileName}
                </div>
                <div style={{
                    fontSize: '12px',
                    color: themeColors.textSecondary
                }}>
                    {Math.round(progress * 100)}%
                </div>
            </div>
            <div style={{
                height: '4px',
                backgroundColor: '#d1d5db',
                borderRadius: '2px',
                overflow: 'hidden'
            }}>
                <div style={{
                    width: `${progress * 100}%`,
                    height: '100%',
                    backgroundColor: themeColors.primary,
                    transition: 'width 0.3s ease'
                }} />
            </div>
            {onCancel && (
                <button
                    onClick={onCancel}
                    style={{
                        marginTop: '8px',
                        padding: '4px 12px',
                        fontSize: '12px',
                        color: themeColors.textSecondary,
                        backgroundColor: 'transparent',
                        border: `1px solid ${themeColors.textSecondary}`,
                        borderRadius: '4px',
                        cursor: 'pointer',
                        float: 'right'
                    }}
                >
                    Cancel
                </button>
            )}
        </div>
    );
};

export default FileUploadProgress;