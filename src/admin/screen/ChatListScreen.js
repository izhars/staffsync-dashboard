import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Search, MessageCircle, Users, RefreshCw } from 'lucide-react';
import EmployeesApi from '../api/EmployeesApi';
import { BASE_URL } from '../api/config';
import { AdminContext } from '../context/AdminContext';
import {
    GlobalStyles, GlobalStylesV2,
    Card, Badge, IconChip, Spinner,
    PAGE_BG, CARD_BG, PRIMARY, COLORS,
    font, btnGhost,
} from '../designSystem';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:7000';
const TOKEN_KEY = process.env.REACT_APP_TOKEN_KEY || 'token';

const extractParticipantId = (entry) => {
    if (!entry) return null;
    if (typeof entry === 'string') return entry;
    if (typeof entry === 'object') {
        const u = entry.user;
        if (u && typeof u === 'object') return String(u._id || u.id || '');
        if (typeof u === 'string') return u;
        return String(entry._id || entry.id || '');
    }
    return null;
};

const extractSenderId = (lm) => {
    if (!lm) return '';
    const s = lm.senderId ?? lm.sender;
    if (s && typeof s === 'object') return String(s._id || s.id || '');
    return s ? String(s) : '';
};

const formatChatTime = (rawTs) => {
    if (!rawTs) return '';
    const dt = new Date(rawTs);
    if (Number.isNaN(dt.getTime())) return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const msgDay = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
    if (msgDay.getTime() === today.getTime()) {
        return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (today.getTime() - msgDay.getTime() === 86400000) {
        return 'Yesterday';
    }
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const S = {
    page: {
        minHeight: '100vh',
        width: '100%',
        boxSizing: 'border-box',
        background: PAGE_BG,
        color: '#1a1d29',
        fontFamily: font,
    },
    title: { margin: 0, fontSize: 15, fontWeight: 600, color: '#1a1d29' },
    subtitle: { margin: '3px 0 0', color: '#9ca3af', fontSize: 12 },
    toolbar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        marginBottom: 18,
        flexWrap: 'wrap',
    },
    searchBox: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        width: '100%',
        maxWidth: 420,
        padding: '0 12px',
        height: 36,
        border: '0.5px solid #e5e7eb',
        borderRadius: 8,
        background: CARD_BG,
        color: '#9ca3af',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        fontFamily: font,
    },
    searchInput: {
        width: '100%',
        border: 'none',
        outline: 'none',
        background: 'transparent',
        fontSize: 13,
        color: '#1a1d29',
        fontFamily: font,
    },
    count: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        color: '#6b7280',
        fontSize: 12.5,
        whiteSpace: 'nowrap',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: 16,
    },
    card: {
        padding: 18,
        border: '0.5px solid #f3f4f6',
        borderRadius: 12,
        background: CARD_BG,
        cursor: 'pointer',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease, transform 0.2s ease',
        animation: 'fadeUp 0.25s ease both',
        fontFamily: font,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
    },
    cardTop: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    avatarWrap: { position: 'relative', width: 44, height: 44 },
    avatar: { width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' },
    avatarPlaceholder: {
        width: 44,
        height: 44,
        borderRadius: '50%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: COLORS.blue.bg,
        color: COLORS.blue.text,
        fontSize: 15,
        fontWeight: 700,
    },
    statusDot: (online) => ({
        position: 'absolute',
        right: 0,
        bottom: 1,
        width: 10,
        height: 10,
        border: '2px solid #fff',
        borderRadius: '50%',
        background: online ? '#22c55e' : '#94a3b8',
    }),
    empName: {
        margin: '0 0 3px',
        color: '#1a1d29',
        fontSize: 13.5,
        fontWeight: 600,
    },
    empId: {
        color: '#9ca3af',
        fontSize: 11,
    },
    designation: {
        margin: '6px 0 4px',
        color: '#6b7280',
        fontSize: 12,
    },
    deptTag: {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 6,
        background: '#f3f4f6',
        color: '#4b5563',
        fontSize: 11,
        fontWeight: 500,
    },
    cardFooter: {
        marginTop: 14,
        paddingTop: 12,
        borderTop: '0.5px solid #f3f4f6',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
        fontSize: 12,
        color: '#6b7280',
    },
    state: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        color: '#9ca3af',
        textAlign: 'center',
        padding: 40,
    },
    stateTitle: { margin: 0, color: '#1a1d29', fontSize: 15, fontWeight: 600 },
    stateText: { margin: 0, fontSize: 12.5 },
    retryBtn: {
        ...btnGhost,
        background: PRIMARY,
        color: '#fff',
        fontWeight: 600,
        border: '0.5px solid transparent',
        height: 32,
        padding: '0 14px',
        fontSize: 12.5,
        fontFamily: font,
    },
};

const ChatListScreen = () => {
    const navigate = useNavigate();
    const { admin } = useContext(AdminContext) || {};
    const currentUserId = String(admin?._id || admin?.id || '');

    const [employees, setEmployees] = useState([]);
    const [convByUserId, setConvByUserId] = useState({});
    const [onlineOverrides, setOnlineOverrides] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [onlyUnread, setOnlyUnread] = useState(false);
    const [hoveredId, setHoveredId] = useState(null);
    const [searchFocused, setSearchFocused] = useState(false);
    const socketRef = useRef(null);

    const indexConversations = useCallback(
        (convList) => {
            if (!Array.isArray(convList)) return;
            setConvByUserId((prev) => {
                const next = { ...prev };
                for (const conv of convList) {
                    if (!conv || (conv.type && conv.type !== 'direct')) continue;
                    let otherId = extractParticipantId(conv.otherParticipant);
                    if (!otherId || otherId === currentUserId) {
                        otherId = null;
                        for (const p of conv.participants || []) {
                            const pid = extractParticipantId(p);
                            if (pid && pid !== currentUserId) {
                                otherId = pid;
                                break;
                            }
                        }
                    }
                    if (!otherId) continue;
                    const prevConv = next[otherId];
                    const convTs = new Date(conv.updatedAt || 0).getTime();
                    const prevTs = new Date(prevConv?.updatedAt || 0).getTime();
                    if (!prevConv || convTs >= prevTs) {
                        next[otherId] = {
                            id: conv.id || conv._id,
                            lastMessage: conv.lastMessage || null,
                            unreadCount: Number(conv.unreadCount || 0),
                            updatedAt: conv.updatedAt || new Date().toISOString(),
                        };
                    }
                }
                return next;
            });
        },
        [currentUserId]
    );

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const token = localStorage.getItem(TOKEN_KEY);
            const [empRes, convRes] = await Promise.all([
                EmployeesApi.getAllEmployees(),
                token
                    ? fetch(`${BASE_URL}/chat/conversations?limit=50`, {
                        headers: { Authorization: `Bearer ${token}` },
                    })
                        .then((r) => (r.ok ? r.json() : null))
                        .catch(() => null)
                    : Promise.resolve(null),
            ]);

            if (!empRes.success) throw new Error(empRes.message || 'Failed to fetch employees');
            setEmployees((empRes.employees || []).filter((e) => String(e._id) !== currentUserId));

            const convList = convRes?.data || convRes?.conversations;
            if (Array.isArray(convList)) {
                indexConversations(convList);
            }
        } catch (err) {
            console.error('Error fetching chat list:', err);
            setError(err.message || 'Failed to fetch employees');
        } finally {
            setLoading(false);
        }
    }, [currentUserId, indexConversations]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Real-time socket listener so new messages from employees appear immediately
    useEffect(() => {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) return;

        const sock = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            auth: { token },
            extraHeaders: { Authorization: `Bearer ${token}` },
        });
        socketRef.current = sock;

        sock.on('connect', () => {
            sock.emit('load-conversations', {});
        });

        sock.on('conversations-loaded', (data) => {
            const list = data?.conversations || data?.data;
            if (Array.isArray(list)) indexConversations(list);
        });

        sock.on('receive-message', (data) => {
            if (!data) return;
            const senderId = String(data.senderId || data.sender?._id || data.sender || '');
            if (!senderId || senderId === currentUserId) return;
            setConvByUserId((prev) => {
                const existing = prev[senderId];
                return {
                    ...prev,
                    [senderId]: {
                        id: data.conversationId || existing?.id || '',
                        lastMessage: {
                            text: data.text || (data.attachment ? 'Attachment' : 'New message'),
                            senderId,
                            senderName: data.senderName || '',
                            timestamp: data.timestamp || new Date().toISOString(),
                        },
                        unreadCount: (existing?.unreadCount || 0) + 1,
                        updatedAt: data.timestamp || new Date().toISOString(),
                    },
                };
            });
        });

        sock.on('conversation-updated', (data) => {
            if (!data?.lastMessage) return;
            const lm = data.lastMessage;
            const senderId = extractSenderId(lm);
            if (!senderId || senderId === currentUserId) return;
            setConvByUserId((prev) => {
                const existing = prev[senderId];
                return {
                    ...prev,
                    [senderId]: {
                        id: data.conversationId || existing?.id || '',
                        lastMessage: lm,
                        unreadCount: existing?.unreadCount || 1,
                        updatedAt: data.updatedAt || lm.timestamp || new Date().toISOString(),
                    },
                };
            });
        });

        sock.on('user-presence-changed', (data) => {
            if (data?.userId) {
                setOnlineOverrides((prev) => ({ ...prev, [String(data.userId)]: !!data.isOnline }));
            }
        });

        return () => {
            sock.disconnect();
            socketRef.current = null;
        };
    }, [currentUserId, indexConversations]);

    const totalUnreadCount = useMemo(
        () => Object.values(convByUserId).reduce((sum, c) => sum + (c.unreadCount || 0), 0),
        [convByUserId]
    );

    const filteredEmployees = useMemo(() => {
        const query = search.trim().toLowerCase();
        let list = employees.filter((employee) => {
            if (onlyUnread && !(convByUserId[employee._id]?.unreadCount > 0)) {
                return false;
            }
            if (!query) return true;
            const name = `${employee.firstName || ''} ${employee.lastName || ''}`.toLowerCase();
            const employeeId = employee.employeeId?.toLowerCase() || '';
            const email = employee.email?.toLowerCase() || '';
            const department = employee.department?.name?.toLowerCase() || '';
            const designation = employee.designation?.toLowerCase() || '';
            return (
                name.includes(query) ||
                employeeId.includes(query) ||
                email.includes(query) ||
                department.includes(query) ||
                designation.includes(query)
            );
        });

        // Sort unread & most recently active conversations to the top
        list = [...list].sort((a, b) => {
            const ca = convByUserId[a._id];
            const cb = convByUserId[b._id];
            const ua = ca?.unreadCount || 0;
            const ub = cb?.unreadCount || 0;
            if (ua !== ub) return ub - ua;
            if (ca && cb) return new Date(cb.updatedAt).getTime() - new Date(ca.updatedAt).getTime();
            if (ca) return -1;
            if (cb) return 1;
            return `${a.firstName || ''} ${a.lastName || ''}`.localeCompare(
                `${b.firstName || ''} ${b.lastName || ''}`
            );
        });
        return list;
    }, [employees, search, onlyUnread, convByUserId]);

    const getInitials = (employee) =>
        `${employee.firstName?.charAt(0) || ''}${employee.lastName?.charAt(0) || ''}`.toUpperCase();

    const isOnline = (employee) => {
        if (Object.prototype.hasOwnProperty.call(onlineOverrides, employee._id)) {
            return onlineOverrides[employee._id];
        }
        return Array.isArray(employee.socketIds) && employee.socketIds.length > 0;
    };

    const openChat = (employee) => {
        const conv = convByUserId[employee._id];
        if (conv?.id && socketRef.current?.connected) {
            socketRef.current.emit('mark-conversation-read', { conversationId: conv.id });
        }
        setConvByUserId((prev) => {
            if (!prev[employee._id]) return prev;
            return {
                ...prev,
                [employee._id]: { ...prev[employee._id], unreadCount: 0 },
            };
        });
        navigate(`/admin/chat/${employee._id}`);
    };

    return (
        <>
            <GlobalStyles />
            <GlobalStylesV2 />

            <div style={S.page}>
                <div
                    style={{
                        position: 'sticky',
                        top: 0,
                        zIndex: 100,
                        background: PAGE_BG,
                        padding: '12px 12px 0',
                    }}
                >
                    <div
                        style={{
                            background: CARD_BG,
                            border: '0.5px solid #f3f4f6',
                            borderRadius: 14,
                            boxShadow:
                                '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
                        }}
                    >
                        <div
                            style={{
                                padding: '12px 18px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <IconChip tone="blue" size={28}>
                                    <MessageCircle size={14} />
                                </IconChip>

                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <h1 style={S.title}>Team Chat</h1>
                                        {totalUnreadCount > 0 && (
                                            <Badge tone="green">
                                                {totalUnreadCount} unread
                                            </Badge>
                                        )}
                                    </div>
                                    <p style={S.subtitle}>
                                        Connect and communicate with your team members
                                    </p>
                                </div>
                            </div>

                            <button
                                className="ds-btn-ghost"
                                style={{
                                    ...btnGhost,
                                    opacity: loading ? 0.6 : 1,
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                }}
                                onClick={fetchData}
                                disabled={loading}
                            >
                                <RefreshCw
                                    size={13}
                                    style={{
                                        animation: loading ? 'spin 0.8s linear infinite' : 'none',
                                    }}
                                />
                                Refresh
                            </button>
                        </div>
                    </div>
                </div>

                <main style={{ padding: '20px 12px 48px' }}>
                    <div style={S.toolbar}>
                        <div
                            style={{
                                ...S.searchBox,
                                borderColor: searchFocused ? PRIMARY : '#e5e7eb',
                                boxShadow: searchFocused ? '0 0 0 3px rgba(24,95,165,0.08)' : 'none',
                            }}
                        >
                            <Search size={15} />
                            <input
                                type="text"
                                placeholder="Search by name, employee ID, department..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onFocus={() => setSearchFocused(true)}
                                onBlur={() => setSearchFocused(false)}
                                style={S.searchInput}
                            />
                        </div>

                        <div style={S.count}>
                            <button
                                onClick={() => setOnlyUnread((v) => !v)}
                                style={{
                                    padding: '5px 12px',
                                    borderRadius: 999,
                                    border: `1px solid ${onlyUnread ? PRIMARY : '#e5e7eb'}`,
                                    background: onlyUnread ? PRIMARY : CARD_BG,
                                    color: onlyUnread ? '#fff' : '#4b5563',
                                    fontSize: 12,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                Unread {totalUnreadCount > 0 ? `(${totalUnreadCount})` : ''}
                            </button>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                <Users size={14} />
                                {filteredEmployees.length} Employees
                            </span>
                        </div>
                    </div>

                    {loading && (
                        <Card style={S.state}>
                            <Spinner size={26} color="#e5e7eb" accent={PRIMARY} />
                            <p style={S.stateText}>Loading conversations…</p>
                        </Card>
                    )}

                    {!loading && error && (
                        <Card style={{ ...S.state, borderColor: COLORS.red.border }}>
                            <Badge tone="red">Error</Badge>
                            <p style={{ ...S.stateText, color: '#6b7280' }}>{error}</p>
                            <button style={S.retryBtn} onClick={fetchData}>Try again</button>
                        </Card>
                    )}

                    {!loading && !error && (
                        filteredEmployees.length > 0 ? (
                            <div style={S.grid}>
                                {filteredEmployees.map((employee, i) => {
                                    const online = isOnline(employee);
                                    const hovered = hoveredId === employee._id;
                                    const conv = convByUserId[employee._id];
                                    const unread = conv?.unreadCount || 0;
                                    const lm = conv?.lastMessage;
                                    const lmSender = extractSenderId(lm);
                                    const lmText = lm?.text
                                        ? (lmSender === currentUserId ? `You: ${lm.text}` : lm.text)
                                        : '';
                                    const lmTime = formatChatTime(lm?.timestamp || conv?.updatedAt);

                                    return (
                                        <div
                                            key={employee._id}
                                            style={{
                                                ...S.card,
                                                animationDelay: `${i * 20}ms`,
                                                borderColor: unread > 0
                                                    ? '#22c55e'
                                                    : hovered
                                                        ? COLORS.blue.border
                                                        : '#f3f4f6',
                                                boxShadow: hovered ? '0 8px 24px rgba(15,23,42,0.06)' : 'none',
                                                transform: hovered ? 'translateY(-2px)' : 'none',
                                            }}
                                            onClick={() => openChat(employee)}
                                            onMouseEnter={() => setHoveredId(employee._id)}
                                            onMouseLeave={() => setHoveredId(null)}
                                        >
                                            <div>
                                                <div style={S.cardTop}>
                                                    <div style={S.avatarWrap}>
                                                        {employee.profilePicture ? (
                                                            <img
                                                                src={employee.profilePicture}
                                                                alt={`${employee.firstName} ${employee.lastName}`}
                                                                style={S.avatar}
                                                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                                            />
                                                        ) : (
                                                            <div style={S.avatarPlaceholder}>{getInitials(employee)}</div>
                                                        )}
                                                        <span style={S.statusDot(online)} />
                                                    </div>

                                                    {unread > 0 ? (
                                                        <span
                                                            style={{
                                                                minWidth: 22,
                                                                height: 22,
                                                                padding: '0 7px',
                                                                borderRadius: 999,
                                                                background: '#16a34a',
                                                                color: '#fff',
                                                                fontSize: 11,
                                                                fontWeight: 700,
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                            }}
                                                        >
                                                            {unread > 99 ? '99+' : unread}
                                                        </span>
                                                    ) : (
                                                        <Badge tone={online ? 'green' : 'slate'} dot>
                                                            {online ? 'Online' : 'Offline'}
                                                        </Badge>
                                                    )}
                                                </div>

                                                <div>
                                                    <h3 style={S.empName}>
                                                        {employee.firstName} {employee.lastName}
                                                    </h3>
                                                    <span style={S.empId}>{employee.employeeId}</span>
                                                    <p style={S.designation}>{employee.designation || 'Employee'}</p>
                                                    <span style={S.deptTag}>
                                                        {employee.department?.name || 'No Department'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div style={S.cardFooter}>
                                                <span
                                                    style={{
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        whiteSpace: 'nowrap',
                                                        fontWeight: unread > 0 ? 700 : 500,
                                                        color: unread > 0 ? '#111827' : '#6b7280',
                                                    }}
                                                >
                                                    {lmText || 'Start conversation'}
                                                </span>
                                                <span style={{ flexShrink: 0, fontSize: 11, color: unread > 0 ? '#16a34a' : '#9ca3af', fontWeight: unread > 0 ? 700 : 500 }}>
                                                    {lmTime || <MessageCircle size={14} />}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <Card style={S.state}>
                                <div style={{ fontSize: 32, opacity: 0.4 }}>🔍</div>
                                <h3 style={S.stateTitle}>No employees found</h3>
                                <p style={S.stateText}>
                                    {onlyUnread
                                        ? 'No unread messages right now.'
                                        : search
                                            ? 'Try searching with a different name or employee ID.'
                                            : 'No employees are available.'}
                                </p>
                            </Card>
                        )
                    )}
                </main>
            </div>
        </>
    );
};

export default ChatListScreen;
