import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MessageCircle, Users, RefreshCw } from 'lucide-react';
import EmployeesApi from '../api/EmployeesApi';
import {
    GlobalStyles, GlobalStylesV2,
    Card, Badge, IconChip, Spinner,
    PAGE_BG, CARD_BG, PRIMARY, PRIMARY_HOVER, COLORS,
    font, mono, btnGhost, inputStyle,
} from '../designSystem'; // adjust path

/* ============================================================
   Inline styles — font scale matches AllEmployees.js
   ============================================================ */

const S = {
    page: {
        minHeight: '100vh',
        width: '100%',
        boxSizing: 'border-box',
        background: PAGE_BG,
        color: '#1a1d29',
        fontFamily: font,
        // NOTE: no horizontal/bottom padding here —
        // the <main> below owns "20px 12px 48px" to match the Dashboard.
    },
    /* Header — compact like the sticky "Employee management" bar */
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        marginBottom: 20,
        flexWrap: 'wrap',
    },
    titleWrap: { display: 'flex', alignItems: 'center', gap: 10 },
    title: { margin: 0, fontSize: 15, fontWeight: 600, color: '#1a1d29' },
    subtitle: { margin: '3px 0 0', color: '#9ca3af', fontSize: 12 },

    /* Toolbar */
    toolbar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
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
        gap: 6,
        color: '#6b7280',
        fontSize: 12.5,
        whiteSpace: 'nowrap',
    },

    /* Grid */
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        gap: 16,
    },

    /* Card — matches Card component metrics */
    card: {
        padding: 18,
        border: '0.5px solid #f3f4f6',
        borderRadius: 12,
        background: CARD_BG,
        cursor: 'pointer',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease, transform 0.2s ease',
        animation: 'fadeUp 0.25s ease both',
        fontFamily: font,
    },
    cardTop: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 14,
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

    /* Text scale — mirrors AllEmployees table cells */
    empName: {
        margin: '0 0 3px',
        color: '#1a1d29',
        fontSize: 13,
        fontWeight: 600,
    },
    empId: {
        color: '#9ca3af',
        fontSize: 11,
        fontFamily: mono,
    },
    designation: {
        margin: '10px 0 6px',
        color: '#374151',
        fontSize: 12.5,
        fontWeight: 500,
    },
    deptTag: {
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 6,
        background: COLORS.blue.bg,
        color: COLORS.blue.text,
        fontSize: 10.5,
        fontWeight: 500,
        border: `0.5px solid ${COLORS.blue.border}`,
    },

    /* Footer */
    cardFooter: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 14,
        paddingTop: 12,
        borderTop: '0.5px solid #f3f4f6',
        color: PRIMARY,
        fontSize: 11.5,
        fontWeight: 600,
    },

    /* States */
    state: {
        minHeight: 220,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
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

/* ============================================================
   Component
   ============================================================ */

const ChatListScreen = () => {
    const navigate = useNavigate();

    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [hoveredId, setHoveredId] = useState(null);
    const [searchFocused, setSearchFocused] = useState(false);

    const fetchEmployees = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await EmployeesApi.getAllEmployees();
            if (!res.success) throw new Error(res.message || 'Failed to fetch employees');
            setEmployees(res.employees || []);
        } catch (err) {
            console.error('Error fetching employees:', err);
            setError(err.message || 'Failed to fetch employees');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchEmployees(); }, []);

    const filteredEmployees = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return employees;
        return employees.filter((employee) => {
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
    }, [employees, search]);

    const getInitials = (employee) =>
        `${employee.firstName?.charAt(0) || ''}${employee.lastName?.charAt(0) || ''}`.toUpperCase();

    const isOnline = (employee) =>
        Array.isArray(employee.socketIds) && employee.socketIds.length > 0;

    const openChat = (employee) => navigate(`/admin/chat/${employee._id}`);

    return (
        <>
            <GlobalStyles />
            <GlobalStylesV2 />

            <div style={S.page}>
                {/* Sticky Header — same padding pattern as Dashboard */}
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
                                    <h1 style={S.title}>Team Chat</h1>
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
                                onClick={fetchEmployees}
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

                {/* Body — matches Dashboard's <main style={{ padding: "20px 12px 48px" }}> */}
                <main style={{ padding: '20px 12px 48px' }}>
                    {/* Toolbar */}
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
                            <Users size={14} />
                            <span>{filteredEmployees.length} Employees</span>
                        </div>
                    </div>

                    {/* Loading */}
                    {loading && (
                        <Card style={S.state}>
                            <Spinner size={26} color="#e5e7eb" accent={PRIMARY} />
                            <p style={S.stateText}>Loading employees…</p>
                        </Card>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <Card style={{ ...S.state, borderColor: COLORS.red.border }}>
                            <Badge tone="red">Error</Badge>
                            <p style={{ ...S.stateText, color: '#6b7280' }}>{error}</p>
                            <button style={S.retryBtn} onClick={fetchEmployees}>Try again</button>
                        </Card>
                    )}

                    {/* Grid */}
                    {!loading && !error && (
                        filteredEmployees.length > 0 ? (
                            <div style={S.grid}>
                                {filteredEmployees.map((employee, i) => {
                                    const online = isOnline(employee);
                                    const hovered = hoveredId === employee._id;
                                    return (
                                        <div
                                            key={employee._id}
                                            style={{
                                                ...S.card,
                                                animationDelay: `${i * 20}ms`,
                                                borderColor: hovered ? COLORS.blue.border : '#f3f4f6',
                                                boxShadow: hovered ? '0 8px 24px rgba(15,23,42,0.06)' : 'none',
                                                transform: hovered ? 'translateY(-2px)' : 'none',
                                            }}
                                            onClick={() => openChat(employee)}
                                            onMouseEnter={() => setHoveredId(employee._id)}
                                            onMouseLeave={() => setHoveredId(null)}
                                        >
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

                                                <Badge tone={online ? 'green' : 'slate'} dot>
                                                    {online ? 'Online' : 'Offline'}
                                                </Badge>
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

                                            <div style={S.cardFooter}>
                                                <span>Start conversation</span>
                                                <MessageCircle size={14} />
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
                                    {search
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