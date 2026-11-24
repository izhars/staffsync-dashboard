// src/pages/TokensDashboard.js
import React, { useEffect, useState, useContext, useCallback, useMemo } from "react";
import { AdminContext } from '../context/AdminContext';
import TokensApi from "../api/TokensApi";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  key: ["M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  check: "M20 6L9 17l-5-5",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  copy: ["M20 9h-9a2 2 0 00-2 2v9a2 2 0 002 2h9a2 2 0 002-2v-9a2 2 0 00-2-2z", "M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  eyeOff: ["M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24", "M1 1l22 22"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  mail: ["M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z", "M22 6l-10 7L2 6"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  filter: ["M22 3H2l8 9.46V19l4 2v-8.54L22 3z"],
};

// ─── Constants ──────────────────────────────────────────────────────────────
const ROLE_TONE = {
  admin: 'blue',
  user: 'green',
  employee: 'green',
  hr: 'purple',
  manager: 'amber',
  moderator: 'amber',
  superadmin: 'red',
};

const ROLE_ICON = {
  admin: Icons.shield,
  employee: Icons.user,
  hr: Icons.briefcase,
  manager: Icons.briefcase,
  user: Icons.user,
  superadmin: Icons.shield,
};

const EXPIRY_TONE = {
  expired: 'red',
  expiring: 'amber',
  valid: 'green',
};

const EXPIRY_LABEL = {
  expired: 'Expired',
  expiring: 'Expiring Soon',
  valid: 'Valid',
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const roleTone = (role) => ROLE_TONE[(role || '').toLowerCase()] || 'slate';
const roleIcon = (role) => ROLE_ICON[(role || '').toLowerCase()] || Icons.user;

const getExpiryStatus = (expiresAt) => {
  if (!expiresAt) return { status: 'valid' };
  const now = new Date();
  const expiryDate = new Date(expiresAt);
  const diffDays = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { status: 'expired' };
  if (diffDays <= 7) return { status: 'expiring' };
  return { status: 'valid' };
};

const fmtDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return '—'; }
};

// ─── Main Component ─────────────────────────────────────────────────────────
const TokensDashboard = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [copiedTokenId, setCopiedTokenId] = useState(null);
  const [showToken, setShowToken] = useState({});

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3000); };

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchTokens = useCallback(async () => {
    try {
      setError(null);
      const result = await TokensApi.getAllTokens();
      if (result.success) {
        setTokens(result.data || []);
      } else {
        setError(result.message || 'Failed to fetch tokens');
      }
    } catch (err) {
      console.error("Error while fetching tokens:", err);
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchTokens(); }, [fetchTokens]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    await fetchTokens();
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const filteredTokens = useMemo(() => {
    let result = [...tokens];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(t =>
        t.user?.fullName?.toLowerCase().includes(term) ||
        t.user?.email?.toLowerCase().includes(term) ||
        t.token?.toLowerCase().includes(term) ||
        t.role?.toLowerCase().includes(term) ||
        t.user?.role?.toLowerCase().includes(term)
      );
    }
    if (filterRole !== 'all') {
      result = result.filter(t => t.role === filterRole || t.user?.role === filterRole);
    }
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt || b.issuedAt) - new Date(a.createdAt || a.issuedAt);
        case 'oldest':
          return new Date(a.createdAt || a.issuedAt) - new Date(b.createdAt || b.issuedAt);
        case 'expiringSoon':
          return new Date(a.expiresAt) - new Date(b.expiresAt);
        default:
          return 0;
      }
    });
    return result;
  }, [tokens, searchTerm, filterRole, sortBy]);

  const stats = useMemo(() => {
    const valid = tokens.filter(t => getExpiryStatus(t.expiresAt).status === 'valid').length;
    const expiring = tokens.filter(t => getExpiryStatus(t.expiresAt).status === 'expiring').length;
    const expired = tokens.filter(t => getExpiryStatus(t.expiresAt).status === 'expired').length;
    const byRole = tokens.reduce((acc, t) => {
      const r = t.role || t.user?.role;
      if (r) acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {});
    return { total: tokens.length, valid, expiring, expired, byRole };
  }, [tokens]);

  const uniqueRoles = useMemo(() => {
    const set = new Set();
    tokens.forEach(t => {
      if (t.role) set.add(t.role);
      if (t.user?.role) set.add(t.user.role);
    });
    return Array.from(set).sort();
  }, [tokens]);

  const hasActiveFilters = !!searchTerm || filterRole !== 'all';

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleCopyToken = async (token, tokenId) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedTokenId(tokenId);
      setTimeout(() => setCopiedTokenId(null), 2000);
    } catch (err) {
      console.error("Failed to copy token:", err);
    }
  };

  const handleToggleTokenVisibility = (tokenId) => {
    setShowToken(prev => ({ ...prev, [tokenId]: !prev[tokenId] }));
  };

  const handleDeleteToken = async (tokenId) => {
    if (!tokenId) return;
    if (!window.confirm("Are you sure you want to revoke this token? This action cannot be undone.")) return;
    try {
      const result = await TokensApi.deleteToken(tokenId);
      if (result.success) {
        setTokens(prev => prev.filter(t => t._id !== tokenId));
        showSuccess("Token revoked successfully");
      } else {
        setError(result.message || "Failed to delete token");
      }
    } catch (err) {
      console.error("Failed to delete token:", err);
      setError("Failed to delete token");
    }
  };

  // ─── Guards ───────────────────────────────────────────────────────────────
  if (adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={30} />
      </div>
    );
  }

  if (!admin || !admin.role) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: "center", border: "0.5px solid #f3f4f6", maxWidth: 340 }}>
          <IconChip tone="red" size={44}>
            <Icon d={Icons.alert} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const metrics = [
    { label: 'Total tokens', value: stats.total, icon: Icons.shield, tone: 'blue', sub: 'All issued tokens' },
    { label: 'Valid', value: stats.valid, icon: Icons.check, tone: 'green', sub: 'Ready to use' },
    { label: 'Expiring soon', value: stats.expiring, icon: Icons.clock, tone: 'amber', sub: 'Within 7 days' },
    { label: 'Expired', value: stats.expired, icon: Icons.alert, tone: 'red', sub: 'Needs renewal' },
  ];

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky wrapper — full-width, PAGE_BG so scrolled content is hidden ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: '12px 12px 0',
        }}
      >
        {/* ── Inner rounded card ─────────────────────────────────────────── */}
        <div
          style={{
            background: CARD_BG,
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="blue" size={28}>
                <Icon d={Icons.key} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Tokens dashboard</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Manage authentication tokens and access control</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge tone="blue" dot>{stats.total} tokens</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button
              onClick={handleRefresh}
              className="ds-btn-primary"
              style={{ ...btnPrimary, height: 28, padding: '0 12px', fontSize: 12 }}
            >
              Retry
            </button>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Filters ───────────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Search
              </label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  style={{ ...inputStyle, paddingLeft: 34 }}
                  placeholder="Name, email, token, or role…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Filter by role
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
              >
                <option value="all">All roles</option>
                {uniqueRoles.map(role => (
                  <option key={role} value={role}>
                    {role.charAt(0).toUpperCase() + role.slice(1)} ({stats.byRole[role] || 0})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Sort by
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="expiringSoon">Expiring soon</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div style={{ marginTop: 14 }}>
              <button
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => { setSearchTerm(''); setFilterRole('all'); }}
              >
                Clear filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Summary bar ───────────────────────────────────────────────── */}
        {filteredTokens.length > 0 && (
          <div style={{
            background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
            padding: '10px 16px', borderRadius: 8, marginBottom: 16,
            fontSize: 12.5, color: COLORS.blue.text,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10,
          }}>
            <span>
              Showing <strong>{filteredTokens.length}</strong> of <strong>{tokens.length}</strong> tokens
              {filterRole !== 'all' && ` · filtered by "${filterRole}"`}
            </span>
            <div style={{ display: 'flex', gap: 12, fontSize: 11.5 }}>
              {[
                { tone: 'green', label: 'Valid' },
                { tone: 'amber', label: 'Expiring' },
                { tone: 'red', label: 'Expired' },
              ].map(({ tone, label }) => (
                <span key={tone} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: COLORS[tone].text }} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── Grid ──────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading tokens…</p>
          </Card>
        ) : filteredTokens.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No tokens found
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              {hasActiveFilters ? 'Try adjusting your search or filters.' : 'No authentication tokens available.'}
            </p>
            {hasActiveFilters && (
              <button
                className="ds-btn-primary"
                style={btnPrimary}
                onClick={() => { setSearchTerm(''); setFilterRole('all'); }}
              >
                Clear filters
              </button>
            )}
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
            {filteredTokens.map((tokenItem) => (
              <TokenCard
                key={tokenItem._id}
                tokenItem={tokenItem}
                isShown={!!showToken[tokenItem._id]}
                isCopied={copiedTokenId === tokenItem._id}
                onToggleVisibility={() => handleToggleTokenVisibility(tokenItem._id)}
                onCopy={() => handleCopyToken(tokenItem.token, tokenItem._id)}
                onRevoke={() => handleDeleteToken(tokenItem._id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

// ─── Token Card ─────────────────────────────────────────────────────────────
const TokenCard = ({ tokenItem, isShown, isCopied, onToggleVisibility, onCopy, onRevoke }) => {
  const expiry = getExpiryStatus(tokenItem.expiresAt);
  const role = tokenItem.role || tokenItem.user?.role || 'user';
  const tone = roleTone(role);
  const RoleIcon = roleIcon(role);
  const expiryTone = EXPIRY_TONE[expiry.status];

  return (
    <Card
      style={{
        padding: 20, position: 'relative', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', gap: 14,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(15,23,42,0.08)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 0,
        width: 3, background: COLORS[expiryTone].text,
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <IconChip tone={tone} size={40}>
            <Icon d={RoleIcon} size={18} color={COLORS[tone].text} />
          </IconChip>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 14, fontWeight: 700, color: '#1a1d29',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <Icon d={Icons.user} size={13} color="#9ca3af" />
              {tokenItem.user?.fullName || 'Unknown user'}
            </div>
            <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Icon d={Icons.mail} size={11} color="#9ca3af" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {tokenItem.user?.email || '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Badges row */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Badge tone={tone}>
          <Icon d={RoleIcon} size={10} color={COLORS[tone].text} />
          {role.toUpperCase()}
        </Badge>
        <Badge tone={expiryTone} dot>
          <Icon d={Icons.clock} size={10} color={COLORS[expiryTone].text} />
          {EXPIRY_LABEL[expiry.status]}
        </Badge>
      </div>

      {/* Dates */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
        padding: 12, background: '#f9fafb', borderRadius: 10,
        border: '0.5px solid #f3f4f6',
      }}>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            Issued
          </div>
          <div style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Icon d={Icons.calendar} size={10} color="#9ca3af" />
            {fmtDate(tokenItem.issuedAt)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            Expires
          </div>
          <div style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Icon d={Icons.calendar} size={10} color="#9ca3af" />
            {fmtDate(tokenItem.expiresAt)}
          </div>
        </div>
      </div>

      {/* Token display */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Auth token
          </span>
          <button
            onClick={onToggleVisibility}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: COLORS.blue.text, display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: 11.5, fontWeight: 600, padding: 0,
            }}
          >
            <Icon d={isShown ? Icons.eyeOff : Icons.eye} size={12} color={COLORS.blue.text} />
            {isShown ? 'Hide' : 'Show'}
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          <code style={{
            display: 'block', wordBreak: 'break-all',
            background: '#f9fafb', padding: '10px 36px 10px 12px',
            borderRadius: 8, fontSize: 11, color: '#374151',
            border: '0.5px solid #f3f4f6', maxHeight: 70, overflowY: 'auto',
            fontFamily: mono,
            filter: isShown ? 'none' : 'blur(4px)',
            transition: 'filter 0.25s ease',
            userSelect: isShown ? 'text' : 'none',
          }}>
            {tokenItem.token}
          </code>
          <button
            onClick={onCopy}
            title="Copy token"
            style={{
              position: 'absolute', right: 6, top: '50%',
              transform: 'translateY(-50%)',
              background: isCopied ? COLORS.green.text : COLORS.blue.text,
              color: '#fff', border: 'none', borderRadius: 6,
              width: 26, height: 26, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.15s ease',
            }}
          >
            <Icon d={isCopied ? Icons.check : Icons.copy} size={12} color="#fff" />
          </button>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
        <button
          onClick={onRevoke}
          style={{
            ...btnGhost, flex: 1, justifyContent: 'center',
            color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border,
          }}
        >
          <Icon d={Icons.trash} size={12} color={COLORS.red.text} /> Revoke
        </button>
        <button
          onClick={onCopy}
          style={{
            ...btnGhost, flex: 2, justifyContent: 'center',
            color: isCopied ? COLORS.green.text : COLORS.blue.text,
            background: isCopied ? COLORS.green.bg : COLORS.blue.bg,
            borderColor: isCopied ? COLORS.green.border : COLORS.blue.border,
          }}
        >
          <Icon d={isCopied ? Icons.check : Icons.copy} size={12} color={isCopied ? COLORS.green.text : COLORS.blue.text} />
          {isCopied ? 'Copied!' : 'Copy token'}
        </button>
      </div>
    </Card>
  );
};

export default TokensDashboard;