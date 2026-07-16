// src/pages/ChatPage.jsx
import React, { useEffect, useState, useRef, useContext, useCallback } from "react";
import { useParams, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import Sidebar from "../component/Sidebar";
import Navbar from "../component/Navbar";
import { AdminContext } from "../context/AdminContext";
import EmployeesApi from "../api/EmployeesApi";
import ChatApi from "../api/ChatApi";
import UploadService from '../api/UploadService';
import ChatAttachmentViewer from "../component/ChatAttachmentViewer";
import ChatMediaGallery from "../component/ChatMediaGallery";
import UserInfoPanel from "../component/UserInfoPanel";
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const ChatPage = () => {
    const { employeeId } = useParams();
    const location = useLocation();
    const { fullName } = location.state || {};

    /* ---------- ADMIN & LAYOUT STATE ---------- */
    const { admin, loading: adminLoading } = useContext(AdminContext);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(() => {
        const saved = localStorage.getItem("darkMode");
        return saved ? JSON.parse(saved) : false;
    });

    /* ---------- CHAT STATE ---------- */
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [socket, setSocket] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState("disconnected");
    const [activeUsers, setActiveUsers] = useState([]);
    const [employeeInfo, setEmployeeInfo] = useState(null);
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const textAreaRef = useRef(null);

    /* ---------- NEW FEATURES STATE ---------- */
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
    const [cancelTokens, setCancelTokens] = useState({});
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [page, setPage] = useState(1);

    // Typing timeout ref
    const typingTimeoutRef = useRef(null);
    const typingDebounceRef = useRef(null);

    /* ---------- THEME & SIDEBAR HANDLERS ---------- */
    const handleMenuToggle = () => setSidebarCollapsed((prev) => !prev);
    const handleThemeToggle = () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        localStorage.setItem("darkMode", JSON.stringify(newMode));
    };

    const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

    const themeColors = {
        background: isDarkMode ? "#0f172a" : "#f8f9fa",
        cardBg: isDarkMode ? "#1e293b" : "white",
        textPrimary: isDarkMode ? "#e2e8f0" : "#1e293b",
        textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
        border: isDarkMode ? "#334155" : "#e2e8f0",
        success: "#10b981",
        warning: "#f59e0b",
        error: "#ef4444",
        primary: "#3b82f6",
        primaryLight: isDarkMode ? "#60a5fa" : "#93c5fd",
        online: "#10b981",
        offline: "#9ca3af",
        gradientPrimary: "linear-gradient(135deg, #3b82f6, #1b2333ff)",
        gradientSuccess: "linear-gradient(135deg, #10b981, #059669)",
        gradientWarning: "linear-gradient(135deg, #f59e0b, #d97706)",
    };

    /* ---------- UTILITY FUNCTIONS ---------- */
    const isUserOnline = (userId) => {
        if (!userId) return false;
        return activeUsers.some((u) => {
            const uId = typeof u === 'object' ? u.userId : u;
            return uId && uId.toString() === userId.toString();
        });
    };

    const isEmployeeOnline = isUserOnline(employeeId);

    /* ---------- TOAST NOTIFICATIONS ---------- */
    const showToast = (message, type = "info") => {
        const toastOptions = {
            position: "bottom-right",
            autoClose: 3000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
            theme: isDarkMode ? "dark" : "light",
        };

        switch (type) {
            case "success":
                toast.success(message, toastOptions);
                break;
            case "error":
                toast.error(message, toastOptions);
                break;
            case "warning":
                toast.warning(message, toastOptions);
                break;
            case "info":
                toast.info(message, toastOptions);
                break;
            default:
                toast(message, toastOptions);
        }
    };

    /* ---------- FETCH LAST SEEN ---------- */
    const fetchLastSeen = async (employeeId) => {
        if (!employeeId) return;

        setLastSeenLoading(true);
        try {
            const result = await EmployeesApi.getLastSeen(employeeId);
            const employeeData = result?.data?.data || result?.data;

            if (employeeData?.lastSeen) {
                setLastSeen(employeeData.lastSeen);
            } else {
                setLastSeen(null);
            }
        } catch (error) {
            console.error('Error fetching last seen:', error);
            setLastSeen(null);
        } finally {
            setLastSeenLoading(false);
        }
    };

    /* ---------- FETCH EMPLOYEE INFO ---------- */
    const fetchEmployeeInfo = async () => {
        if (!employeeId) {
            console.log("⚠️ No employeeId provided, skipping fetch.");
            return;
        }

        console.log("📡 Fetching employee info for ID:", employeeId);

        try {
            const result = await EmployeesApi.getEmployeeInfo(employeeId);

            console.log("✅ Employee info fetched:", result?.data?.data || result?.data);

            setEmployeeInfo(result?.data?.data || result?.data);
        } catch (error) {
            console.error("❌ Error fetching employee info:", error);
        }
    };

    /* ---------- LOAD MORE MESSAGES ---------- */
    const loadMoreMessages = useCallback(async () => {
        if (!employeeId || isLoadingHistory || !hasMoreMessages) return;

        setIsLoadingHistory(true);
        try {
            const result = await ChatApi.getChatHistory(employeeId, page + 1);
            const newMessages = result?.data?.data || result?.data?.messages || [];

            if (newMessages.length > 0) {
                const formattedMessages = newMessages.map((msg) => ({
                    ...msg,
                    from: msg.fromRole === "hr" || msg.fromRole === "manager" ? "hr" : "employee",
                    timestamp: new Date(msg.timestamp).toLocaleTimeString(),
                    delivered: true,
                    read: msg.readAt ? true : false,
                }));

                setMessages(prev => [...formattedMessages, ...prev]);
                setPage(prev => prev + 1);

                if (newMessages.length < 50) {
                    setHasMoreMessages(false);
                }
            } else {
                setHasMoreMessages(false);
            }
        } catch (error) {
            console.error('Error loading more messages:', error);
            showToast('Failed to load more messages', 'error');
        } finally {
            setIsLoadingHistory(false);
        }
    }, [employeeId, page, isLoadingHistory, hasMoreMessages]);

    /* ---------- FILE HANDLING ---------- */
    const handleFileSelect = async (event) => {
        const files = Array.from(event.target.files);
        if (!files.length) return;

        // Validate files
        for (const file of files) {
            try {
                await UploadService.validateFile(file);
            } catch (error) {
                showToast(error.message, 'error');
                event.target.value = '';
                return;
            }
        }

        // For single file, upload immediately
        if (files.length === 1) {
            await uploadFile(files[0]);
        } else {
            // For multiple files, show selection
            setAttachments(files);
        }

        // Clear input
        event.target.value = '';
    };

    const uploadFile = async (file) => {
        if (!socket || !employeeId) {
            showToast('Not connected to chat', 'error');
            return;
        }

        setIsUploading(true);
        const tempMessageId = `temp_${Date.now()}`;

        // Validate file first
        try {
            await UploadService.validateFile(file);
        } catch (error) {
            showToast(error.message, 'error');
            setIsUploading(false);
            return;
        }

        // Create placeholder message
        const placeholderMessage = {
            _id: tempMessageId,
            text: file.name,
            from: admin.role === 'employee' ? 'employee' : 'hr',
            timestamp: new Date().toISOString(),
            delivered: false,
            read: false,
            optimistic: true,
            uploadStatus: 'uploading',
            attachment: {
                type: UploadService.getFileMimeType(file).startsWith('image/') ? 'image' :
                    UploadService.getFileMimeType(file).startsWith('video/') ? 'video' :
                        UploadService.getFileMimeType(file).startsWith('audio/') ? 'audio' : 'file',
                fileName: file.name,
                fileSize: file.size,
                mimeType: UploadService.getFileMimeType(file),
                localUrl: URL.createObjectURL(file),
                icon: UploadService.getFileIcon(file)
            }
        };

        setMessages(prev => [...prev, placeholderMessage]);
        setUploadProgress(prev => ({ ...prev, [tempMessageId]: 0 }));

        try {
            // Progress callback
            const progressCallback = (percent) => {
                setUploadProgress(prev => ({
                    ...prev,
                    [tempMessageId]: percent / 100
                }));
            };

            // Use UploadService to upload the file
            const result = await UploadService.uploadSingleFile(
                file,
                'chat',
                null,
                employeeId,
                progressCallback
            );

            if (result.success) {
                // Get the file data from response
                const fileData = result.file;
                const socketData = result.socketData;

                console.log('📦 Upload result for frontend:', fileData);
                console.log('📤 Socket data to send:', socketData);

                // Send message via socket WITH COMPLETE ATTACHMENT DATA
                socket.emit('send-message', {
                    toUserId: employeeId,
                    text: '', // Empty text for file-only messages
                    attachment: socketData, // Send the complete socket data
                    fileName: file.name,
                    fileType: file.type
                });

                // Update message with server data
                setMessages(prev => prev.map(msg =>
                    msg._id === tempMessageId
                        ? {
                            ...msg,
                            uploadStatus: 'completed',
                            text: `${UploadService.getFileIcon(file)} ${file.name}`,
                            attachment: {
                                ...msg.attachment,
                                ...fileData,
                                url: fileData.url || fileData.secure_url,
                                fileName: fileData.fileName || fileData.originalName || file.name,
                                fileSize: fileData.fileSize || fileData.size || file.size,
                                mimeType: fileData.mimeType || file.type,
                                type: fileData.type || msg.attachment.type
                            },
                            delivered: true,
                            optimistic: false
                        }
                        : msg
                ));

                showToast('File uploaded successfully', 'success');
            } else {
                throw new Error(result.error || 'Upload failed');
            }
        } catch (error) {
            console.error('Upload error:', error);
            setMessages(prev => prev.map(msg =>
                msg._id === tempMessageId
                    ? {
                        ...msg,
                        uploadStatus: 'failed',
                        uploadError: error.message || 'Upload failed'
                    }
                    : msg
            ));
            showToast(`Upload failed: ${error.message || 'Unknown error'}`, 'error');
        } finally {
            setIsUploading(false);
            setUploadProgress(prev => {
                const newProgress = { ...prev };
                delete newProgress[tempMessageId];
                return newProgress;
            });
        }
    };

    const cancelUpload = (messageId) => {
        setMessages(prev => prev.filter(msg => msg._id !== messageId));
        showToast('Upload cancelled', 'info');

        // Clean up
        setUploadProgress(prev => {
            const newProgress = { ...prev };
            delete newProgress[messageId];
            return newProgress;
        });
        setCancelTokens(prev => {
            const newTokens = { ...prev };
            delete newTokens[messageId];
            return newTokens;
        });
    };

    const retryUpload = async (message) => {
        if (!message.attachment?.localUrl) {
            showToast('Cannot retry upload: original file not found', 'error');
            return;
        }

        try {
            // Fetch the file from the local URL
            const response = await fetch(message.attachment.localUrl);
            const blob = await response.blob();
            const file = new File([blob], message.attachment.fileName, {
                type: message.attachment.mimeType
            });

            // Remove the failed message
            setMessages(prev => prev.filter(msg => msg._id !== message._id));

            // Upload the file again
            await uploadFile(file);
        } catch (error) {
            showToast('Failed to retry upload', 'error');
        }
    };

    /* ---------- TYPING INDICATORS ---------- */
    const handleTypingStart = () => {
        if (!socket || !employeeId || typingStatus) return;

        socket.emit('typing-start', { toUserId: employeeId });
        setTypingStatus(true);
    };

    const handleTypingStop = () => {
        if (!socket || !employeeId || !typingStatus) return;

        socket.emit('typing-stop', { toUserId: employeeId });
        setTypingStatus(false);
    };

    const handleInputChange = (e) => {
        const value = e.target.value;
        setInput(value);

        // Auto-resize textarea
        if (textAreaRef.current) {
            textAreaRef.current.style.height = 'auto';
            textAreaRef.current.style.height = Math.min(textAreaRef.current.scrollHeight, 120) + 'px';
        }

        // Handle typing indicators
        if (value.trim() && !typingStatus) {
            handleTypingStart();
        } else if (!value.trim() && typingStatus) {
            handleTypingStop();
        }

        // Clear existing timeout
        if (typingDebounceRef.current) {
            clearTimeout(typingDebounceRef.current);
        }

        // Set new timeout for typing stop
        typingDebounceRef.current = setTimeout(() => {
            if (typingStatus) {
                handleTypingStop();
            }
        }, 2000);
    };

    /* ---------- MESSAGE STATUS ---------- */
    const markMessagesAsRead = () => {
        if (!socket) return;

        const unreadMessageIds = messages
            .filter(msg => msg.from === "employee" && !msg.read)
            .map(msg => msg._id);

        if (unreadMessageIds.length > 0) {
            socket.emit('mark-as-read', { messageIds: unreadMessageIds });
        }
    };

    /* ---------- MEDIA VIEWER ---------- */
    const openAttachmentViewer = (attachment) => {
        setSelectedAttachment(attachment);
    };

    const closeAttachmentViewer = () => {
        setSelectedAttachment(null);
    };

    /* ---------- UTILITIES ---------- */
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    /* ---------- SOCKET INITIALIZATION ---------- */
    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) return;

        const newSocket = io("http://localhost:5000", {
            auth: { token },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000
        });
        setSocket(newSocket);

        newSocket.on("connect", () => {
            setConnectionStatus("connected");
            showToast('Connected to chat server', 'success');
        });

        newSocket.on("connect_error", (error) => {
            console.error("Socket connection error:", error);
            setConnectionStatus("error");
            showToast('Connection error. Reconnecting...', 'error');
        });

        newSocket.on("disconnect", () => {
            setConnectionStatus("disconnected");
            showToast('Disconnected from chat server', 'warning');
        });

        newSocket.on("reconnect", () => {
            showToast('Reconnected to chat server', 'success');
        });

        // Enhanced socket listeners
        newSocket.on("receive-message", (data) => {
            console.log('📩 Received message:', data);
            
            // Check if this message is for the current chat
            if (data.to !== employeeId && data.from !== employeeId) {
                console.log(`⚠️ Message not for current chat. Current: ${employeeId}, From: ${data.from}, To: ${data.to}`);
                return;
            }
            
            const message = {
                ...data,
                from: data.fromRole === "hr" || data.fromRole === "manager" ? "hr" : "employee",
                timestamp: new Date(data.timestamp).toLocaleTimeString(),
                delivered: true,
                read: false,
            };

            setMessages((prev) => [...prev, message]);
            showToast(`New message from ${fullName}`, 'info');

            // Auto-mark as read if chat is open
            if (document.hasFocus()) {
                newSocket.emit('mark-as-read', { messageId: data._id });
            }
        });

        newSocket.on("message-sent", (data) => {
            setMessages((prev) =>
                prev.map((msg) =>
                    msg.optimistic && msg.text === data.text
                        ? {
                            ...data,
                            from: admin.role === 'employee' ? 'employee' : 'hr',
                            timestamp: new Date(data.timestamp).toLocaleTimeString(),
                            delivered: true,
                            optimistic: false
                        }
                        : msg
                )
            );
        });

        newSocket.on("message-delivered", (data) => {
            setMessages((prev) =>
                prev.map((msg) =>
                    msg._id === data.messageId
                        ? { ...msg, delivered: true }
                        : msg
                )
            );
        });

        newSocket.on("message-read", (data) => {
            setMessages((prev) =>
                prev.map((msg) =>
                    msg._id === data.messageId
                        ? { ...msg, read: true }
                        : msg
                )
            );
        });

        // Typing indicators
        newSocket.on("user-typing", (data) => {
            if (data.fromUserId === employeeId) {
                setTypingUsers(prev => [...prev.filter(id => id !== data.fromUserId), data.fromUserId]);

                // Clear typing after 3 seconds
                if (typingTimeoutRef.current) {
                    clearTimeout(typingTimeoutRef.current);
                }

                typingTimeoutRef.current = setTimeout(() => {
                    setTypingUsers(prev => prev.filter(id => id !== data.fromUserId));
                }, 3000);
            }
        });

        newSocket.on("user-stopped-typing", (data) => {
            setTypingUsers(prev => prev.filter(id => id !== data.fromUserId));
        });

        newSocket.on("chat-history", (data) => {
            console.log('📜 Chat history received:', data);
            
            // Check if this history is for the current chat
            if (data.targetUserId && data.targetUserId !== employeeId) {
                console.log(`⚠️ Received history for wrong user. Expected: ${employeeId}, Got: ${data.targetUserId}`);
                return;
            }
            
            const history = data.messages || data;
            
            const formatted = history.map((msg) => ({
                ...msg,
                from: msg.fromRole === "hr" || msg.fromRole === "manager" ? "hr" : "employee",
                timestamp: new Date(msg.timestamp).toLocaleTimeString(),
                delivered: true,
                read: msg.readAt ? true : false,
            }));
            
            setMessages(formatted);
            console.log(`✅ Loaded ${formatted.length} messages for chat with ${employeeId}`);
        });

        newSocket.on("active-users-list", (users) => {
            console.log('Active users list received:', users);
            const usersWithStringIds = users.map(user => ({
                userId: user.userId ? user.userId.toString() : user.id.toString(),
                name: user.name || 'Unknown',
                role: user.role || 'user'
            }));
            setActiveUsers(usersWithStringIds);
        });

        newSocket.on("user-online", (user) => {
            console.log('User online event:', user);
            setActiveUsers((prev) => {
                const filtered = prev.filter((u) => u.userId !== user.id);
                return [...filtered, { 
                    userId: user.id.toString(), 
                    name: user.name,
                    role: user.role 
                }];
            });

            if (user.id.toString() === employeeId) {
                setEmployeeInfo(prev => ({ ...prev, online: true }));
                setLastSeen(null);
                showToast(`${fullName} is now online`, 'success');
            }
        });

        newSocket.on("user-offline", (user) => {
            console.log('User offline event:', user);
            setActiveUsers((prev) => prev.filter((u) => u.userId !== user.id.toString()));

            if (user.id.toString() === employeeId) {
                setEmployeeInfo(prev => ({ ...prev, online: false }));
                // Store last seen from the event if available
                if (user.lastSeen) {
                    setLastSeen(user.lastSeen);
                } else {
                    fetchLastSeen(employeeId);
                }
                showToast(`${fullName} is now offline`, 'warning');
            }
        });

        // Upload error
        newSocket.on("upload-error", (data) => {
            showToast(data.message || 'Upload failed', 'error');
        });

        // Error handler
        newSocket.on("error", (data) => {
            console.error('Socket error:', data);
            showToast(data.message || 'An error occurred', 'error');
        });

        return () => {
            newSocket.disconnect();
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
        };
    }, [employeeId, fullName, admin.role]);

    /* ---------- LOAD HISTORY ---------- */
    useEffect(() => {
        if (socket && employeeId && connectionStatus === "connected") {
            console.log(`📡 Loading chat history for employee: ${employeeId}`);
            
            // Clear previous messages first
            setMessages([]);
            
            // Load history for this specific employee
            socket.emit("load-history", { 
                targetUserId: employeeId 
            });
            
            socket.emit("get-active-users");
            fetchEmployeeInfo();
        }
    }, [socket, employeeId, connectionStatus]);

    /* ---------- FETCH LAST SEEN ---------- */
    useEffect(() => {
        if (employeeId && !isEmployeeOnline) {
            fetchLastSeen(employeeId);
        }
    }, [employeeId, isEmployeeOnline]);

    /* ---------- AUTO-SCROLL & MARK READ ---------- */
    useEffect(() => {
        scrollToBottom();
        markMessagesAsRead();
    }, [messages]);

    /* ---------- CLEAR MESSAGES WHEN SWITCHING CHATS ---------- */
    useEffect(() => {
        return () => {
            // Clear messages when switching between chats
            setMessages([]);
            setPage(1);
            setHasMoreMessages(true);
        };
    }, [employeeId]);

    /* ---------- MESSAGE SENDING ---------- */
    const sendMessage = () => {
        if (!input.trim() || !socket || !employeeId) return;

        const tempId = `temp_${Date.now()}`;
        const fromRole = admin.role === 'employee' ? 'employee' : 'hr';
        
        socket.emit("send-message", { toUserId: employeeId, text: input });

        setMessages((prev) => [
            ...prev,
            {
                text: input,
                from: fromRole,
                timestamp: new Date().toLocaleTimeString(),
                _id: tempId,
                optimistic: true,
                delivered: false,
                read: false,
            },
        ]);
        setInput("");
        handleTypingStop();

        // Reset textarea height
        if (textAreaRef.current) {
            textAreaRef.current.style.height = 'auto';
        }
    };

    const sendMessageWithEnter = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    /* ---------- RENDER HELPERS ---------- */
    const renderMessageStatus = (message) => {
        if (message.from !== "hr") return null;

        if (message.uploadStatus === 'uploading') {
            const progress = uploadProgress[message._id] || 0;
            return (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: '4rem', height: '0.125rem', backgroundColor: isDarkMode ? '#4b5563' : '#d1d5db', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div
                            style={{
                                height: '100%',
                                backgroundColor: '#3b82f6',
                                borderRadius: '9999px',
                                transition: 'all 0.3s',
                                width: `${progress * 100}%`
                            }}
                        />
                    </div>
                    <span style={{ fontSize: '0.75rem', color: isDarkMode ? '#9ca3af' : '#6b7280' }}>
                        {Math.round(progress * 100)}%
                    </span>
                    <button
                        onClick={() => cancelUpload(message._id)}
                        style={{ fontSize: '0.75rem', color: '#ef4444', transition: 'color 0.2s' }}
                        onMouseEnter={(e) => e.currentTarget.style.color = isDarkMode ? '#f87171' : '#dc2626'}
                        onMouseLeave={(e) => e.currentTarget.style.color = '#ef4444'}
                    >
                        Cancel
                    </button>
                </div>
            );
        }

        if (message.uploadStatus === 'failed') {
            return (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#ef4444' }}>
                        Failed
                    </span>
                    <button
                        onClick={() => retryUpload(message)}
                        style={{ fontSize: '0.75rem', color: '#3b82f6', textDecoration: 'underline', transition: 'color 0.2s' }}
                        onMouseEnter={(e) => e.currentTarget.style.color = isDarkMode ? '#93c5fd' : '#1d4ed8'}
                        onMouseLeave={(e) => e.currentTarget.style.color = '#3b82f6'}
                    >
                        Retry
                    </button>
                </div>
            );
        }

        return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <svg
                    style={{ width: '1rem', height: '1rem', color: message.read ? '#3b82f6' : isDarkMode ? '#6b7280' : '#9ca3af' }}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    {message.read && (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13l4 4L23 7" />
                    )}
                </svg>
                {message.read && (
                    <span style={{ fontSize: '0.75rem', color: '#3b82f6' }}>
                        Read
                    </span>
                )}
            </div>
        );
    };

    const renderAttachment = (attachment) => {
        if (!attachment) return null;

        const isImage = attachment.type === 'image' || attachment.mimeType?.startsWith('image/');
        const isVideo = attachment.type === 'video' || attachment.mimeType?.startsWith('video/');
        const isAudio = attachment.type === 'audio' || attachment.mimeType?.startsWith('audio/');

        if (isImage) {
            return (
                <div style={{ marginTop: '0.5rem', maxWidth: '24rem' }}>
                    <div
                        onClick={() => openAttachmentViewer(attachment)}
                        style={{
                            position: 'relative',
                            cursor: 'pointer',
                            borderRadius: '0.5rem',
                            overflow: 'hidden',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                            transition: 'all 0.3s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'}
                        onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'}
                    >
                        <img
                            src={attachment.url || attachment.localUrl}
                            alt={attachment.fileName}
                            style={{
                                maxHeight: '20rem',
                                width: '100%',
                                objectFit: 'contain',
                                backgroundColor: isDarkMode ? '#1f2937' : '#f3f4f6',
                                borderRadius: '0.5rem'
                            }}
                            loading="lazy"
                            onError={(e) => {
                                e.target.src = '';
                                e.target.outerHTML = `
                                <div style="display: flex; align-items: center; justify-content: center; height: 12rem; background-color: ${isDarkMode ? '#374151' : '#e5e7eb'}; border-radius: 0.5rem;">
                                    <span style="font-size: 1.5rem">📷</span>
                                </div>
                            `;
                            }}
                        />
                        <div style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: 'rgba(0, 0, 0, 0)',
                            transition: 'all 0.3s',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.2)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0)'}
                        >
                            <div style={{
                                opacity: 0,
                                transition: 'opacity 0.3s',
                                color: 'white',
                                fontSize: '0.875rem',
                                fontWeight: 500,
                                backgroundColor: '#2563eb',
                                padding: '0.375rem 0.75rem',
                                borderRadius: '9999px'
                            }}
                                onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                            >
                                Click to enlarge
                            </div>
                        </div>
                        <div style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            background: 'linear-gradient(to top, rgba(0, 0, 0, 0.7), transparent)',
                            padding: '0.75rem',
                            color: 'white'
                        }}>
                            <p style={{ fontSize: '0.75rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{attachment.fileName}</p>
                            <p style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                                {UploadService.formatFileSize(attachment.fileSize)}
                            </p>
                        </div>
                    </div>
                </div>
            );
        }

        // For non-image files (documents, videos, etc.)
        return (
            <div style={{ marginTop: '0.5rem' }}>
                <div
                    onClick={() => !isVideo && openAttachmentViewer(attachment)}
                    style={{
                        cursor: !isVideo ? 'pointer' : 'default',
                        border: `1px solid ${isDarkMode ? '#374151' : '#d1d5db'}`,
                        borderRadius: '0.5rem',
                        overflow: 'hidden',
                        maxWidth: '24rem',
                        backgroundColor: isDarkMode ? '#1f2937' : 'white',
                        transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => !isVideo && (e.currentTarget.style.borderColor = isDarkMode ? '#4b5563' : '#9ca3af', e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)')}
                    onMouseLeave={(e) => !isVideo && (e.currentTarget.style.borderColor = isDarkMode ? '#374151' : '#d1d5db', e.currentTarget.style.boxShadow = 'none')}
                >
                    {isVideo ? (
                        <video controls style={{ width: '100%', maxHeight: '20rem', borderRadius: '0.5rem 0.5rem 0 0' }}>
                            <source src={attachment.url} type={attachment.mimeType} />
                            Your browser does not support video.
                        </video>
                    ) : (
                        <div style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ fontSize: '1.5rem' }}>
                                {UploadService.getFileIcon({ name: attachment.fileName, type: attachment.mimeType })}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: '0.875rem', fontWeight: 500, color: isDarkMode ? '#f3f4f6' : '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {attachment.fileName}
                                </p>
                                <p style={{ fontSize: '0.75rem', color: isDarkMode ? '#9ca3af' : '#6b7280' }}>
                                    {UploadService.formatFileSize(attachment.fileSize)}
                                </p>
                            </div>
                            <a
                                href={attachment.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    padding: '0.5rem 1rem',
                                    fontSize: '0.875rem',
                                    backgroundColor: '#2563eb',
                                    color: 'white',
                                    borderRadius: '0.375rem',
                                    textDecoration: 'none',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1d4ed8'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
                            >
                                Open
                            </a>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    /* ---------- FORMAT LAST SEEN ---------- */
    function formatLastSeen(dateString) {
        if (!dateString) return "Unknown";

        try {
            const date = new Date(dateString);
            const now = new Date();

            if (isNaN(date.getTime())) {
                return "Unknown";
            }

            const diffInMs = now.getTime() - date.getTime();
            const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
            const diffInHours = Math.floor(diffInMinutes / 60);
            const diffInDays = Math.floor(diffInHours / 24);

            if (diffInMinutes < 1) {
                return "Just now";
            } else if (diffInMinutes < 60) {
                return `${diffInMinutes} minute${diffInMinutes === 1 ? '' : 's'} ago`;
            } else if (diffInHours < 24) {
                return `${diffInHours} hour${diffInHours === 1 ? '' : 's'} ago`;
            } else if (diffInDays < 7) {
                return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
            } else {
                // Show date if older than 7 days
                return date.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                }) + ' ' + date.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit"
                });
            }
        } catch (error) {
            console.error("Error formatting last seen:", error);
            return "Unknown";
        }
    }

    /* ---------- COMPONENT RENDER ---------- */
    if (adminLoading) {
        return (
            <div style={{
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: isDarkMode
                    ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'
                    : 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: '4rem',
                        height: '4rem',
                        border: '4px solid #3b82f6',
                        borderTopColor: 'transparent',
                        borderRadius: '9999px',
                        animation: 'spin 1s linear infinite',
                        margin: '0 auto 1rem auto'
                    }}></div>
                    <p style={{ color: isDarkMode ? '#cbd5e1' : '#4b5563' }}>Loading chat...</p>
                </div>
            </div>
        );
    }

    if (!admin || !admin.role) {
        return (
            <div style={{
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: isDarkMode
                    ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'
                    : 'linear-gradient(135deg, #fef2f2 0%, #ffe4e6 100%)'
            }}>
                <div style={{ textAlign: 'center', padding: '2rem', backgroundColor: isDarkMode ? '#1f2937' : 'white', borderRadius: '1rem', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)' }}>
                    <div style={{
                        width: '5rem',
                        height: '5rem',
                        backgroundColor: isDarkMode ? '#7f1d1d' : '#fee2e2',
                        borderRadius: '9999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem auto'
                    }}>
                        <svg style={{ width: '2.5rem', height: '2.5rem', color: '#ef4444' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: isDarkMode ? 'white' : '#1f2937', marginBottom: '0.5rem' }}>Access Denied</h2>
                    <p style={{ color: isDarkMode ? '#cbd5e1' : '#4b5563' }}>You are not authorized to access this page.</p>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="chat-page" style={{
                display: 'flex',
                height: '100vh',
                overflow: 'hidden',
                background: isDarkMode
                    ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)'
                    : 'linear-gradient(135deg, #f9fafb 0%, #e0f2fe 100%)',
                fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif"
            }}>
                <Sidebar isCollapsed={sidebarCollapsed} onToggle={handleMenuToggle} isDarkMode={isDarkMode} />

                <div
                    style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        height: '100vh',
                        overflow: 'hidden',
                        transition: 'all 0.3s ease-in-out',
                        marginLeft: sidebarWidth
                    }}
                >
                    <div style={{ flexShrink: 0 }}>
                        <Navbar
                            onMenuClick={handleMenuToggle}
                            isCollapsed={sidebarCollapsed}
                            isDarkMode={isDarkMode}
                            onThemeToggle={handleThemeToggle}
                            admin={admin}
                        />
                    </div>

                    <div style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        backgroundColor: isDarkMode ? '#1f2937' : 'white',
                        overflow: 'hidden',
                        minHeight: 0,
                        boxShadow: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
                        marginTop: '50px',
                    }}>
                        {/* Chat Header */}
                        <div style={{
                            flexShrink: 0,
                            backgroundColor: isDarkMode ? '#1f2937' : 'white',
                            borderBottom: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                            padding: '1rem 1.5rem',
                            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ position: 'relative' }}>
                                        <div style={{
                                            width: '3.5rem',
                                            height: '3.5rem',
                                            borderRadius: '9999px',
                                            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: 'white',
                                            fontWeight: 'bold',
                                            fontSize: '1.125rem',
                                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
                                        }}>
                                            {fullName?.split(' ').map(n => n[0]).join('').toUpperCase() || 'E'}
                                        </div>
                                        {isEmployeeOnline && (
                                            <div style={{
                                                position: 'absolute',
                                                bottom: '0.25rem',
                                                right: '0.25rem',
                                                width: '0.75rem',
                                                height: '0.75rem',
                                                backgroundColor: '#10b981',
                                                borderRadius: '9999px',
                                                border: `2px solid ${isDarkMode ? '#1f2937' : 'white'}`,
                                                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                                            }}></div>
                                        )}
                                    </div>
                                    <div>
                                        <h2 style={{
                                            fontSize: '1.25rem',
                                            fontWeight: 'bold',
                                            color: isDarkMode ? 'white' : '#111827'
                                        }}>
                                            {fullName}
                                        </h2>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <div style={{
                                                width: '0.5rem',
                                                height: '0.5rem',
                                                borderRadius: '9999px',
                                                backgroundColor: isEmployeeOnline ? '#10b981' : '#9ca3af',
                                                animation: isEmployeeOnline ? 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite' : 'none'
                                            }}></div>
                                            <span style={{
                                                fontSize: '0.875rem',
                                                fontWeight: 500,
                                                color: isEmployeeOnline
                                                    ? (isDarkMode ? '#34d399' : '#059669')
                                                    : (isDarkMode ? '#9ca3af' : '#6b7280')
                                            }}>
                                                {isEmployeeOnline ? 'Online' : 'Offline'}
                                            </span>
                                            {!isEmployeeOnline && lastSeen && (
                                                <>
                                                    <span style={{ color: isDarkMode ? '#4b5563' : '#d1d5db' }}>•</span>
                                                    <span style={{ fontSize: '0.875rem', color: isDarkMode ? '#9ca3af' : '#6b7280' }}>
                                                        Last seen {formatLastSeen(lastSeen)}
                                                    </span>
                                                </>
                                            )}
                                            {lastSeenLoading && (
                                                <div style={{
                                                    width: '0.75rem',
                                                    height: '0.75rem',
                                                    border: '2px solid #d1d5db',
                                                    borderTopColor: '#3b82f6',
                                                    borderRadius: '9999px',
                                                    animation: 'spin 1s linear infinite'
                                                }}></div>
                                            )}
                                        </div>
                                        {/* Typing indicator */}
                                        {typingUsers.includes(employeeId) && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                                                <div style={{ display: 'flex', gap: '0.125rem' }}>
                                                    <div style={{
                                                        width: '0.375rem',
                                                        height: '0.375rem',
                                                        borderRadius: '9999px',
                                                        backgroundColor: '#3b82f6',
                                                        animation: 'typing 1.4s infinite ease-in-out'
                                                    }}></div>
                                                    <div style={{
                                                        width: '0.375rem',
                                                        height: '0.375rem',
                                                        borderRadius: '9999px',
                                                        backgroundColor: '#3b82f6',
                                                        animation: 'typing 1.4s infinite ease-in-out',
                                                        animationDelay: '0.2s'
                                                    }}></div>
                                                    <div style={{
                                                        width: '0.375rem',
                                                        height: '0.375rem',
                                                        borderRadius: '9999px',
                                                        backgroundColor: '#3b82f6',
                                                        animation: 'typing 1.4s infinite ease-in-out',
                                                        animationDelay: '0.4s'
                                                    }}></div>
                                                </div>
                                                <span style={{ fontSize: '0.75rem', color: isDarkMode ? '#9ca3af' : '#6b7280', fontStyle: 'italic' }}>
                                                    typing...
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{
                                        padding: '0.375rem 0.75rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.875rem',
                                        fontWeight: 500,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        backgroundColor: connectionStatus === "connected"
                                            ? (isDarkMode ? 'rgba(34, 197, 94, 0.2)' : '#dcfce7')
                                            : connectionStatus === "error"
                                                ? (isDarkMode ? 'rgba(239, 68, 68, 0.2)' : '#fee2e2')
                                                : (isDarkMode ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7'),
                                        color: connectionStatus === "connected"
                                            ? (isDarkMode ? '#34d399' : '#166534')
                                            : connectionStatus === "error"
                                                ? (isDarkMode ? '#f87171' : '#991b1b')
                                                : (isDarkMode ? '#fbbf24' : '#92400e')
                                    }}>
                                        <div style={{
                                            width: '0.5rem',
                                            height: '0.5rem',
                                            borderRadius: '9999px',
                                            backgroundColor: connectionStatus === "connected" ? '#10b981'
                                                : connectionStatus === "error" ? '#ef4444'
                                                    : '#f59e0b',
                                            animation: connectionStatus === "connected" || connectionStatus === "disconnected" ? 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite' : 'none'
                                        }}></div>
                                        <span>
                                            {connectionStatus === "connected"
                                                ? "Connected"
                                                : connectionStatus === "error"
                                                    ? "Connection Error"
                                                    : "Connecting..."}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => setShowUserInfo(true)}
                                        style={{
                                            padding: '0.625rem',
                                            borderRadius: '0.5rem',
                                            backgroundColor: isDarkMode ? '#374151' : '#f3f4f6',
                                            border: `1px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'}`,
                                            transition: 'all 0.2s',
                                            cursor: 'pointer'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#4b5563' : '#e5e7eb'}
                                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#374151' : '#f3f4f6'}
                                    >
                                        <svg style={{ width: '1.25rem', height: '1.25rem', color: isDarkMode ? '#d1d5db' : '#4b5563' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </button>
                                    <button
                                        onClick={() => setShowMediaGallery(true)}
                                        style={{
                                            padding: '0.625rem',
                                            borderRadius: '0.5rem',
                                            backgroundColor: isDarkMode ? '#374151' : '#f3f4f6',
                                            border: `1px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'}`,
                                            transition: 'all 0.2s',
                                            cursor: 'pointer'
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#4b5563' : '#e5e7eb'}
                                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#374151' : '#f3f4f6'}
                                    >
                                        <svg style={{ width: '1.25rem', height: '1.25rem', color: isDarkMode ? '#d1d5db' : '#4b5563' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Active Users Bar */}
                        {activeUsers.length > 0 && (
                            <div style={{
                                flexShrink: 0,
                                background: isDarkMode
                                    ? 'linear-gradient(90deg, rgba(30, 64, 175, 0.2) 0%, rgba(79, 70, 229, 0.2) 100%)'
                                    : 'linear-gradient(90deg, #eff6ff 0%, #e0e7ff 100%)',
                                padding: '0.5rem 1.5rem',
                                borderBottom: `1px solid ${isDarkMode ? 'rgba(59, 130, 246, 0.3)' : '#dbeafe'}`
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <svg style={{ width: '1rem', height: '1rem', color: '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                                    </svg>
                                    <span style={{ fontSize: '0.875rem', fontWeight: 600, color: isDarkMode ? '#d1d5db' : '#374151' }}>Online ({activeUsers.length}):</span>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        {activeUsers.map((u) => (
                                            <span
                                                key={u.userId}
                                                style={{
                                                    padding: '0.25rem 0.75rem',
                                                    backgroundColor: isDarkMode ? 'rgba(31, 41, 55, 0.8)' : 'rgba(255, 255, 255, 0.8)',
                                                    backdropFilter: 'blur(8px)',
                                                    borderRadius: '9999px',
                                                    fontSize: '0.75rem',
                                                    fontWeight: 500,
                                                    color: isDarkMode ? '#93c5fd' : '#1e40af',
                                                    border: `1px solid ${isDarkMode ? 'rgba(59, 130, 246, 0.5)' : '#bfdbfe'}`,
                                                    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                                                }}
                                            >
                                                {u.name} {u.role && `(${u.role})`}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Messages Area */}
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
                            {/* Load More Button */}
                            {hasMoreMessages && (
                                <div style={{ flexShrink: 0, padding: '0.75rem 1.5rem', borderBottom: `1px solid ${isDarkMode ? '#374151' : '#f3f4f6'}` }}>
                                    <button
                                        onClick={loadMoreMessages}
                                        disabled={isLoadingHistory}
                                        style={{
                                            width: '100%',
                                            padding: '0.5rem 1rem',
                                            borderRadius: '0.5rem',
                                            fontSize: '0.875rem',
                                            fontWeight: 500,
                                            transition: 'all 0.2s',
                                            backgroundColor: isLoadingHistory
                                                ? (isDarkMode ? '#374151' : '#f3f4f6')
                                                : (isDarkMode ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe'),
                                            color: isLoadingHistory
                                                ? (isDarkMode ? '#9ca3af' : '#6b7280')
                                                : (isDarkMode ? '#93c5fd' : '#1e40af'),
                                            cursor: isLoadingHistory ? 'not-allowed' : 'pointer',
                                            border: 'none'
                                        }}
                                        onMouseEnter={(e) => !isLoadingHistory && (e.currentTarget.style.backgroundColor = isDarkMode ? 'rgba(59, 130, 246, 0.3)' : '#bfdbfe')}
                                        onMouseLeave={(e) => !isLoadingHistory && (e.currentTarget.style.backgroundColor = isDarkMode ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe')}
                                    >
                                        {isLoadingHistory ? (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                                <div style={{
                                                    width: '1rem',
                                                    height: '1rem',
                                                    border: '2px solid #3b82f6',
                                                    borderTopColor: 'transparent',
                                                    borderRadius: '9999px',
                                                    animation: 'spin 1s linear infinite'
                                                }}></div>
                                                <span>Loading more messages...</span>
                                            </div>
                                        ) : (
                                            'Load more messages'
                                        )}
                                    </button>
                                </div>
                            )}

                            <div
                                className="messages-container"
                                style={{
                                    flex: 1,
                                    overflowY: 'auto',
                                    padding: '1rem 1.5rem',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '1rem',
                                    backgroundImage: isDarkMode
                                        ? 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0)'
                                        : 'radial-gradient(circle at 1px 1px, rgba(0,0,0,0.05) 1px, transparent 0)',
                                    backgroundSize: '20px 20px',
                                    scrollbarWidth: 'thin',
                                    scrollbarColor: isDarkMode ? '#4b5563 transparent' : '#9ca3af transparent'
                                }}
                            >
                                {messages.length === 0 ? (
                                    <div style={{
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: isDarkMode ? '#6b7280' : '#9ca3af'
                                    }}>
                                        <div style={{
                                            width: '6rem',
                                            height: '6rem',
                                            borderRadius: '9999px',
                                            background: isDarkMode
                                                ? 'linear-gradient(135deg, #374151 0%, #1f2937 100%)'
                                                : 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            marginBottom: '1.5rem',
                                            boxShadow: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)'
                                        }}>
                                            <svg style={{ width: '3rem', height: '3rem' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                            </svg>
                                        </div>
                                        <p style={{ fontSize: '1.125rem', fontWeight: 600, color: isDarkMode ? '#9ca3af' : '#6b7280', marginBottom: '0.5rem' }}>No messages yet</p>
                                        <p style={{ fontSize: '0.875rem' }}>Start a conversation with {fullName}!</p>
                                    </div>
                                ) : (
                                    <>
                                        {messages.map((msg, i) => (
                                            <div
                                                key={`${msg._id}-${i}`}
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: msg.from === "hr" ? "flex-end" : "flex-start",
                                                    animation: `fadeIn 0.3s ease-out forwards`,
                                                    animationDelay: `${i * 0.05}s`,
                                                    opacity: 0
                                                }}
                                            >
                                                <div style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: msg.from === "hr" ? "flex-end" : "flex-start",
                                                    maxWidth: '48rem'
                                                }}>
                                                    {/* Message bubble */}
                                                    <div style={{
                                                        position: 'relative',
                                                        borderRadius: '1rem',
                                                        padding: '0.75rem 1rem',
                                                        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                                                        maxWidth: '80%',
                                                        background: msg.from === "hr"
                                                            ? 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)'
                                                            : isDarkMode
                                                                ? '#374151'
                                                                : '#f3f4f6',
                                                        color: msg.from === "hr"
                                                            ? 'white'
                                                            : isDarkMode
                                                                ? '#f3f4f6'
                                                                : '#1f2937',
                                                        borderRadius: msg.from === "hr"
                                                            ? '1rem 1rem 0.25rem 1rem'
                                                            : isDarkMode
                                                                ? '1rem 1rem 1rem 0.25rem'
                                                                : '1rem 1rem 1rem 0.25rem',
                                                        opacity: msg.optimistic ? 0.7 : 1
                                                    }}>
                                                        {/* Message text */}
                                                        <div style={{
                                                            wordBreak: 'break-word',
                                                            whiteSpace: 'pre-wrap'
                                                        }}>
                                                            {msg.text}
                                                        </div>

                                                        {/* Attachment */}
                                                        {msg.attachment && renderAttachment(msg.attachment)}

                                                        {/* Optimistic indicator */}
                                                        {msg.optimistic && (
                                                            <div style={{ position: 'absolute', top: '-0.5rem', right: '-0.5rem', width: '1rem', height: '1rem' }}>
                                                                <div style={{
                                                                    width: '100%',
                                                                    height: '100%',
                                                                    backgroundColor: '#3b82f6',
                                                                    borderRadius: '9999px',
                                                                    animation: 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite'
                                                                }}></div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Message metadata */}
                                                    <div style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '0.5rem',
                                                        marginTop: '0.375rem',
                                                        padding: '0 0.25rem',
                                                        flexDirection: msg.from === "hr" ? "row-reverse" : "row"
                                                    }}>
                                                        <span style={{ fontSize: '0.75rem', color: isDarkMode ? '#9ca3af' : '#6b7280' }}>
                                                            {msg.timestamp}
                                                        </span>
                                                        {msg.from === "hr" && renderMessageStatus(msg)}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        <div ref={messagesEndRef} />
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Input Area */}
                        <div style={{
                            flexShrink: 0,
                            borderTop: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                            padding: '1rem 1.5rem',
                            backgroundColor: isDarkMode ? '#1f2937' : 'white'
                        }}>
                            {/* Attachment preview */}
                            {attachments.length > 0 && (
                                <div style={{
                                    marginBottom: '1rem',
                                    padding: '1rem',
                                    backgroundColor: isDarkMode ? 'rgba(55, 65, 81, 0.5)' : '#f9fafb',
                                    borderRadius: '0.75rem',
                                    border: `1px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'}`
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                        <span style={{ fontSize: '0.875rem', fontWeight: 500, color: isDarkMode ? '#d1d5db' : '#374151' }}>
                                            {attachments.length} file{attachments.length > 1 ? 's' : ''} selected
                                        </span>
                                        <button
                                            onClick={() => setAttachments([])}
                                            style={{
                                                fontSize: '0.875rem',
                                                color: '#ef4444',
                                                transition: 'color 0.2s',
                                                backgroundColor: 'transparent',
                                                border: 'none',
                                                cursor: 'pointer'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.color = isDarkMode ? '#f87171' : '#dc2626'}
                                            onMouseLeave={(e) => e.currentTarget.style.color = '#ef4444'}
                                        >
                                            Clear all
                                        </button>
                                    </div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                                        {attachments.map((file, index) => (
                                            <div
                                                key={index}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '0.75rem',
                                                    padding: '0.75rem',
                                                    backgroundColor: isDarkMode ? '#1f2937' : 'white',
                                                    borderRadius: '0.5rem',
                                                    border: `1px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'}`,
                                                    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                                                }}
                                            >
                                                <div style={{ fontSize: '1.5rem' }}>
                                                    {UploadService.getFileIcon(file)}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{
                                                        fontSize: '0.875rem',
                                                        fontWeight: 500,
                                                        color: isDarkMode ? '#f3f4f6' : '#111827',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        whiteSpace: 'nowrap',
                                                        maxWidth: '180px'
                                                    }}>
                                                        {file.name}
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: isDarkMode ? '#9ca3af' : '#6b7280' }}>
                                                        {UploadService.formatFileSize(file.size)}
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const newAttachments = [...attachments];
                                                        newAttachments.splice(index, 1);
                                                        setAttachments(newAttachments);
                                                    }}
                                                    style={{
                                                        padding: '0.25rem',
                                                        color: '#9ca3af',
                                                        transition: 'color 0.2s',
                                                        backgroundColor: 'transparent',
                                                        border: 'none',
                                                        cursor: 'pointer'
                                                    }}
                                                    onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                                                    onMouseLeave={(e) => e.currentTarget.style.color = '#9ca3af'}
                                                >
                                                    <svg style={{ width: '1rem', height: '1rem' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                                        <button
                                            onClick={async () => {
                                                for (const file of attachments) {
                                                    await uploadFile(file);
                                                }
                                                setAttachments([]);
                                            }}
                                            style={{
                                                flex: 1,
                                                padding: '0.625rem 1rem',
                                                background: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                                                color: 'white',
                                                fontWeight: 500,
                                                borderRadius: '0.5rem',
                                                transition: 'all 0.2s',
                                                border: 'none',
                                                cursor: isUploading ? 'not-allowed' : 'pointer'
                                            }}
                                            disabled={isUploading}
                                            onMouseEnter={(e) => !isUploading && (e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)', e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)')}
                                            onMouseLeave={(e) => !isUploading && (e.currentTarget.style.background = 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)', e.currentTarget.style.boxShadow = 'none')}
                                        >
                                            {isUploading ? (
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                                                    <div style={{
                                                        width: '1rem',
                                                        height: '1rem',
                                                        border: '2px solid white',
                                                        borderTopColor: 'transparent',
                                                        borderRadius: '9999px',
                                                        animation: 'spin 1s linear infinite'
                                                    }}></div>
                                                    <span>Uploading...</span>
                                                </div>
                                            ) : (
                                                `Upload All (${attachments.length})`
                                            )}
                                        </button>
                                        <button
                                            onClick={() => setAttachments([])}
                                            style={{
                                                padding: '0.625rem 1.5rem',
                                                border: `1px solid ${isDarkMode ? '#4b5563' : '#d1d5db'}`,
                                                color: isDarkMode ? '#d1d5db' : '#374151',
                                                fontWeight: 500,
                                                borderRadius: '0.5rem',
                                                transition: 'background-color 0.2s',
                                                backgroundColor: 'transparent',
                                                cursor: 'pointer'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = isDarkMode ? '#374151' : '#f9fafb'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Input controls */}
                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.75rem' }}>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    style={{ display: 'none' }}
                                    onChange={handleFileSelect}
                                    multiple
                                    accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.7z"
                                />
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    style={{
                                        padding: '0.75rem',
                                        borderRadius: '0.75rem',
                                        background: isDarkMode
                                            ? 'linear-gradient(135deg, #374151 0%, #1f2937 100%)'
                                            : 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
                                        border: `1px solid ${isDarkMode ? '#4b5563' : '#d1d5db'}`,
                                        transition: 'all 0.2s',
                                        cursor: isUploading ? 'not-allowed' : 'pointer',
                                        opacity: isUploading ? 0.5 : 1
                                    }}
                                    disabled={isUploading}
                                    onMouseEnter={(e) => !isUploading && (e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)', e.currentTarget.style.transform = 'scale(1.05)')}
                                    onMouseLeave={(e) => !isUploading && (e.currentTarget.style.boxShadow = 'none', e.currentTarget.style.transform = 'scale(1)')}
                                    onMouseDown={(e) => !isUploading && (e.currentTarget.style.transform = 'scale(0.95)')}
                                    onMouseUp={(e) => !isUploading && (e.currentTarget.style.transform = 'scale(1.05)')}
                                >
                                    <svg style={{ width: '1.5rem', height: '1.5rem', color: isDarkMode ? '#d1d5db' : '#4b5563' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                    </svg>
                                </button>

                                <div style={{ flex: 1, position: 'relative' }}>
                                    <textarea
                                        ref={textAreaRef}
                                        value={input}
                                        onChange={handleInputChange}
                                        onKeyDown={sendMessageWithEnter}
                                        placeholder={`Message ${fullName}...`}
                                        style={{
                                            width: '100%',
                                            padding: '0.75rem 1rem',
                                            backgroundColor: isDarkMode ? '#374151' : '#f9fafb',
                                            border: `2px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'}`,
                                            borderRadius: '0.75rem',
                                            borderColor: isDarkMode ? '#4b5563' : '#e5e7eb',
                                            outline: 'none',
                                            transition: 'all 0.2s',
                                            resize: 'none',
                                            minHeight: '48px',
                                            maxHeight: '120px',
                                            color: isDarkMode ? '#f3f4f6' : '#1f2937',
                                            fontFamily: 'inherit'
                                        }}
                                        disabled={!socket || connectionStatus !== "connected"}
                                        rows={1}
                                        onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                                        onBlur={(e) => e.target.style.borderColor = isDarkMode ? '#4b5563' : '#e5e7eb'}
                                    />
                                    <div style={{ position: 'absolute', bottom: '0.5rem', right: '0.75rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                                        Press Enter to send, Shift+Enter for new line
                                    </div>
                                </div>

                                <button
                                    onClick={sendMessage}
                                    disabled={!input.trim() || !socket || connectionStatus !== "connected"}
                                    style={{
                                        padding: '0.75rem',
                                        borderRadius: '0.75rem',
                                        transition: 'all 0.2s',
                                        background: input.trim() && socket && connectionStatus === "connected"
                                            ? 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)'
                                            : (isDarkMode ? '#4b5563' : '#d1d5db'),
                                        color: 'white',
                                        border: 'none',
                                        cursor: input.trim() && socket && connectionStatus === "connected" ? 'pointer' : 'not-allowed'
                                    }}
                                    onMouseEnter={(e) => input.trim() && socket && connectionStatus === "connected" && (e.currentTarget.style.background = 'linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)', e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)')}
                                    onMouseLeave={(e) => input.trim() && socket && connectionStatus === "connected" && (e.currentTarget.style.background = 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)', e.currentTarget.style.boxShadow = 'none')}
                                    onMouseDown={(e) => input.trim() && socket && connectionStatus === "connected" && (e.currentTarget.style.transform = 'scale(0.95)')}
                                    onMouseUp={(e) => input.trim() && socket && connectionStatus === "connected" && (e.currentTarget.style.transform = 'scale(1)')}
                                >
                                    <svg style={{ width: '1.5rem', height: '1.5rem' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Attachment Viewer Modal */}
            {selectedAttachment && (
                <ChatAttachmentViewer
                    attachment={selectedAttachment}
                    onClose={closeAttachmentViewer}
                    isDarkMode={isDarkMode}
                />
            )}

            {/* Media Gallery Modal */}
            {showMediaGallery && (
                <ChatMediaGallery
                    messages={messages.filter(msg => msg.attachment)}
                    onClose={() => setShowMediaGallery(false)}
                    isDarkMode={isDarkMode}
                />
            )}

            {/* User Info Modal */}
            {showUserInfo && (
                <UserInfoPanel
                    employeeId={employeeId}
                    fullName={fullName}
                    onClose={() => setShowUserInfo(false)}
                    isDarkMode={isDarkMode}
                />
            )}

            {/* Toast Container */}
            <ToastContainer />
        </>
    );
};

export default ChatPage;