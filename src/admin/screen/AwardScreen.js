// src/pages/AwardScreen.js
import React, { useEffect, useState, useContext, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import AwardApi from "../api/AwardApi";
import EmployeesApi from "../api/EmployeesApi";
import { AdminContext } from '../context/AdminContext';
import BadgeSelector from '../component/BadgeSelector';
import BadgeManagement from './BadgeManagement';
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
  award: ["M6 9H4.5a2.5 2.5 0 0 1 0-5H6", "M18 9h1.5a2.5 2.5 0 0 0 0-5H18", "M4 22h16", "M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22", "M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22", "M18 2H6v7a6 6 0 0 0 12 0V2Z"],
  trophy: ["M6 9H4.5a2.5 2.5 0 0 1 0-5H6", "M18 9h1.5a2.5 2.5 0 0 0 0-5H18", "M4 22h16", "M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22", "M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22", "M18 2H6v7a6 6 0 0 0 12 0V2Z"],
  check: "M20 6L9 17l-5-5",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  mail: ["M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z", "M22 6l-10 7L2 6"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  plus: ["M12 5v14", "M5 12h14"],
  close: ["M18 6L6 18", "M6 6l12 12"],
  medal: ["M12 15a6 6 0 100-12 6 6 0 000 12z", "M8.5 14.5L7 22l5-3 5 3-1.5-7.5"],
  star: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"],
  filter: ["M22 3H2l8 9.46V19l4 2v-8.54L22 3z"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return '—'; }
};

const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const getAvatarColor = (name) => {
  const colors = [
    { bg: '#dbeafe', text: '#2563eb' },
    { bg: '#dcfce7', text: '#16a34a' },
    { bg: '#fef3c7', text: '#d97706' },
    { bg: '#fce7f3', text: '#db2777' },
    { bg: '#e0e7ff', text: '#4f46e5' },
    { bg: '#ccfbf1', text: '#0d9488' },
    { bg: '#fee2e2', text: '#dc2626' },
    { bg: '#f3e8ff', text: '#9333ea' },
  ];
  if (!name) return colors[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

// ─── Main Component ─────────────────────────────────────────────────────────
const AwardScreen = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const canManageBadges = ['superadmin', 'hr_admin', 'manager', 'team_lead'].includes(admin?.role);
  const activeSection = canManageBadges && searchParams.get('tab') === 'badges' ? 'badges' : 'awards';
  const setActiveSection = (tab) => {
    setSearchParams(tab === 'badges' ? { tab: 'badges' } : {});
  };

  const [awards, setAwards] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    awardedTo: "",
    selectedEmployee: null,
    selectedBadge: null
  });

  const isHRorAbove = ['superadmin', 'hr_admin'].includes(admin?.role);

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3000); };

  // ─── Fetch Employees ─────────────────────────────────────────────────────
  const fetchEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res.success && res.employees) {
        setEmployees(res.employees);
        setFilteredEmployees(res.employees);
      }
    } catch (err) {
      console.error("Error fetching employees:", err);
    }
  };

  useEffect(() => {
    if (isHRorAbove) fetchEmployees();
  }, [isHRorAbove]);

  // ─── Fetch Awards ────────────────────────────────────────────────────────
  const fetchAwards = async () => {
    setError("");
    try {
      const res = isHRorAbove
        ? await AwardApi.getAwards()
        : await AwardApi.getMyAwards();
      const awardData = res.data?.data || [];

      if (res.success && Array.isArray(awardData)) {
        setAwards(awardData);
      } else {
        setAwards([]);
        setError(res.message || "Invalid data received");
      }
    } catch (err) {
      console.error("❌ Error fetching awards:", err);
      setError("Something went wrong");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchAwards(); }, [isHRorAbove]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError("");
    await fetchAwards();
  };

  // ─── Derived ─────────────────────────────────────────────────────────────
  const filteredAwards = useMemo(() => {
    let result = [...awards];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(a =>
        a.name?.toLowerCase().includes(term) ||
        a.description?.toLowerCase().includes(term) ||
        a.awardedTo?.firstName?.toLowerCase().includes(term) ||
        a.awardedTo?.lastName?.toLowerCase().includes(term) ||
        a.awardedTo?.email?.toLowerCase().includes(term) ||
        a.awardedBy?.firstName?.toLowerCase().includes(term) ||
        a.awardedBy?.lastName?.toLowerCase().includes(term)
      );
    }
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.dateAwarded || b.createdAt) - new Date(a.dateAwarded || a.createdAt);
        case 'oldest':
          return new Date(a.dateAwarded || a.createdAt) - new Date(b.dateAwarded || b.createdAt);
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        default:
          return 0;
      }
    });
    return result;
  }, [awards, searchTerm, sortBy]);

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = awards.filter(a => {
      const d = new Date(a.dateAwarded || a.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const withBadges = awards.filter(a => a.badgeUrl).length;
    const uniqueRecipients = new Set(awards.map(a => a.awardedTo?._id)).size;
    return {
      total: awards.length,
      thisMonth,
      withBadges,
      uniqueRecipients,
    };
  }, [awards]);

  const hasActiveFilters = !!searchTerm;

  // ─── Employee Search ─────────────────────────────────────────────────────
  const handleEmployeeSearch = (searchTerm) => {
    setEmployeeSearch(searchTerm);
    if (searchTerm.trim() === "") {
      setFilteredEmployees(employees);
    } else {
      const filtered = employees.filter(emp =>
        emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEmployees(filtered);
    }
  };

  const handleEmployeeSelect = (employee) => {
    setFormData({
      ...formData,
      awardedTo: employee._id,
      selectedEmployee: employee
    });
    setEmployeeSearch(employee.fullName);
    setShowEmployeeDropdown(false);
  };

  const clearEmployeeSelection = () => {
    setFormData({
      ...formData,
      awardedTo: "",
      selectedEmployee: null
    });
    setEmployeeSearch("");
    setFilteredEmployees(employees);
  };

  // ─── Create Award ────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        awardedTo: formData.awardedTo,
        badgeUrl: formData.selectedBadge?.imageUrl || ""
      };

      const res = await AwardApi.createAward(payload);
      if (res.success) {
        await fetchAwards();
        setShowCreateForm(false);
        setFormData({
          name: "",
          description: "",
          awardedTo: "",
          selectedEmployee: null,
          selectedBadge: null
        });
        setEmployeeSearch("");
        showSuccess("Award created successfully");
      } else {
        setError(res.message || "Failed to create award");
      }
    } catch (err) {
      console.error("❌ Create award error:", err);
      setError("Failed to create award");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleBadgeSelect = (badge) => {
    setFormData({ ...formData, selectedBadge: badge });
  };

  // ─── Guards ──────────────────────────────────────────────────────────────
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

  // ─── Metrics ─────────────────────────────────────────────────────────────
  const metrics = isHRorAbove ? [
    { label: 'Total awards', value: stats.total, icon: Icons.trophy, tone: 'blue', trend: 'All time', sub: 'All awards created' },
    { label: 'This month', value: stats.thisMonth, icon: Icons.calendar, tone: 'green', trend: '+8%', sub: 'Awards given' },
    { label: 'Unique recipients', value: stats.uniqueRecipients, icon: Icons.user, tone: 'purple', trend: `${stats.total > 0 ? Math.round((stats.uniqueRecipients / stats.total) * 100) : 0}%`, sub: 'Employees recognized' },
    { label: 'With badges', value: stats.withBadges, icon: Icons.star, tone: 'amber', trend: `${stats.total > 0 ? Math.round((stats.withBadges / stats.total) * 100) : 0}%`, sub: 'Badge attached' },
  ] : [
    { label: 'My awards', value: stats.total, icon: Icons.trophy, tone: 'blue', trend: 'Total', sub: 'Total received' },
    { label: 'This month', value: stats.thisMonth, icon: Icons.calendar, tone: 'green', trend: 'Recent', sub: 'Recently awarded' },
    { label: 'With badges', value: stats.withBadges, icon: Icons.star, tone: 'amber', trend: 'Badge', sub: 'Badge attached' },
  ];

  // ─── Render ──────────────────────────────────────────────────────────────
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
        {/* Inner rounded card */}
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
                <Icon d={Icons.trophy} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>
                  {isHRorAbove ? "Manage awards" : "My awards"}
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  {isHRorAbove ? "Recognize outstanding performance" : "Your recognition and achievements"}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {canManageBadges && (
                <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 3, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                  {[
                    { id: 'awards', label: 'Awards' },
                    { id: 'badges', label: 'Badges' },
                  ].map((sec) => {
                    const isActive = activeSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveSection(sec.id)}
                        style={{
                          border: 'none',
                          background: isActive ? '#ffffff' : 'transparent',
                          color: isActive ? '#0f172a' : '#64748b',
                          fontWeight: isActive ? 700 : 500,
                          fontSize: 12,
                          padding: '6px 12px',
                          borderRadius: 7,
                          cursor: 'pointer',
                          boxShadow: isActive ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                        }}
                      >
                        {sec.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {activeSection === 'awards' && (
                <>
                  <Badge tone="blue" dot>{stats.total} awards</Badge>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={handleRefresh}
                    disabled={refreshing || loading}
                  >
                    {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                    {refreshing ? "Refreshing…" : "Refresh"}
                  </button>
                  {isHRorAbove && (
                    <button
                      className="ds-btn-primary"
                      style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      onClick={() => setShowCreateForm(true)}
                    >
                      <Icon d={Icons.plus} size={12} color="#fff" />
                      New award
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>
        {activeSection === 'badges' ? (
          <BadgeManagement embedded />
        ) : (
          <>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={() => setError("")} style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess("")} style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}>×</button>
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
                {m.trend && <Badge tone={m.tone}>{m.trend}</Badge>}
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Search
              </label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  style={{ ...inputStyle, paddingLeft: 34 }}
                  placeholder="Award name, recipient, or giver…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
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
                <option value="name">Award name (A-Z)</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div style={{ marginTop: 14 }}>
              <button
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => setSearchTerm('')}
              >
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Summary bar ───────────────────────────────────────────────── */}
        {hasActiveFilters && (
          <div style={{
            background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
            padding: '10px 16px', borderRadius: 8, marginBottom: 16,
            fontSize: 12.5, color: COLORS.blue.text,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10,
          }}>
            <span>
              Showing <strong>{filteredAwards.length}</strong> of <strong>{awards.length}</strong> awards
              {searchTerm && ` matching "${searchTerm}"`}
            </span>
          </div>
        )}

        {/* ── Grid ──────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading awards…</p>
          </Card>
        ) : filteredAwards.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.trophy} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              {isHRorAbove ? "No awards created yet" : "No awards received"}
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              {isHRorAbove
                ? 'Start recognizing outstanding performance by creating your first award.'
                : 'Awards will appear here when you receive recognition for your work.'}
            </p>
            {hasActiveFilters ? (
              <button
                className="ds-btn-primary"
                style={btnPrimary}
                onClick={() => setSearchTerm('')}
              >
                Clear filters
              </button>
            ) : isHRorAbove && (
              <button
                className="ds-btn-primary"
                style={btnPrimary}
                onClick={() => setShowCreateForm(true)}
              >
                <Icon d={Icons.plus} size={12} color="#fff" />
                Create first award
              </button>
            )}
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
            {filteredAwards.map((award) => (
              <AwardCard key={award._id} award={award} isHRorAbove={isHRorAbove} />
            ))}
          </div>
        )}
          </>
        )}
      </main>

      {/* ── Create Form Modal ───────────────────────────────────────────── */}
      {showCreateForm && (
        <div
          style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 1000, padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowEmployeeDropdown(false);
              setShowCreateForm(false);
            }
          }}
        >
          <div style={{
            backgroundColor: CARD_BG,
            padding: 24,
            borderRadius: 12,
            width: "100%",
            maxWidth: 520,
            maxHeight: "90vh",
            overflowY: "auto",
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            border: "0.5px solid #f3f4f6",
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconChip tone="blue" size={32}>
                  <Icon d={Icons.trophy} size={16} color={COLORS.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Create new award</div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>Recognize an outstanding employee</div>
                </div>
              </div>
              <button
                onClick={() => { setShowCreateForm(false); clearEmployeeSelection(); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 4 }}
              >
                <Icon d={Icons.close} size={18} color="#9ca3af" />
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Award name *
                </label>
                <input
                  type="text"
                  name="name"
                  placeholder="e.g. Employee of the Month"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Description
                </label>
                <textarea
                  name="description"
                  placeholder="Describe the achievement…"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows="3"
                  style={{ ...inputStyle, resize: "vertical", fontFamily: 'inherit' }}
                />
              </div>

              {/* Employee Selector */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Recipient *
                </label>
                <div style={{ position: "relative" }}>
                  <div style={{ position: "relative" }}>
                    <input
                      type="text"
                      placeholder="Search by name, ID, or email…"
                      value={employeeSearch}
                      onChange={(e) => {
                        handleEmployeeSearch(e.target.value);
                        setShowEmployeeDropdown(true);
                      }}
                      onFocus={() => setShowEmployeeDropdown(true)}
                      required
                      style={{
                        ...inputStyle,
                        paddingRight: formData.selectedEmployee ? "80px" : "40px"
                      }}
                    />

                    <div style={{
                      position: "absolute",
                      right: formData.selectedEmployee ? "40px" : "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: '#9ca3af'
                    }}>
                      <Icon d={Icons.search} size={14} color="#9ca3af" />
                    </div>

                    {formData.selectedEmployee && (
                      <button
                        type="button"
                        onClick={clearEmployeeSelection}
                        style={{
                          position: "absolute", right: "12px", top: "50%",
                          transform: "translateY(-50%)",
                          background: "none", border: "none", cursor: "pointer",
                          color: COLORS.red.text, padding: "2px"
                        }}
                      >
                        <Icon d={Icons.close} size={14} color={COLORS.red.text} />
                      </button>
                    )}
                  </div>

                  {showEmployeeDropdown && filteredEmployees.length > 0 && (
                    <div style={{
                      position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
                      backgroundColor: CARD_BG,
                      border: `0.5px solid #f3f4f6`,
                      borderRadius: 8,
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                      maxHeight: 220, overflowY: "auto", zIndex: 1000,
                    }}>
                      {filteredEmployees.map((employee) => (
                        <div
                          key={employee._id}
                          onClick={() => handleEmployeeSelect(employee)}
                          style={{
                            padding: "10px 12px",
                            cursor: "pointer",
                            borderBottom: `0.5px solid #f3f4f6`,
                            transition: "background-color 0.15s",
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <div style={{ fontWeight: 600, color: '#1a1d29', fontSize: 13, marginBottom: 2 }}>
                            {employee.fullName}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#9ca3af' }}>
                            {employee.employeeId} • {employee.email}
                          </div>
                          {employee.designation && (
                            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                              {employee.designation}{employee.department?.name ? ` • ${employee.department.name}` : ''}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {showEmployeeDropdown && filteredEmployees.length === 0 && employeeSearch && (
                    <div style={{
                      position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0,
                      backgroundColor: CARD_BG,
                      border: `0.5px solid #f3f4f6`,
                      borderRadius: 8, padding: 14, textAlign: "center",
                      color: '#9ca3af', fontSize: 12.5, zIndex: 1000,
                    }}>
                      No employees found
                    </div>
                  )}
                </div>

                {formData.selectedEmployee && (
                  <div style={{
                    marginTop: 8, padding: '8px 12px',
                    background: COLORS.green.bg,
                    border: `0.5px solid ${COLORS.green.border}`,
                    borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8,
                  }}>
                    <Icon d={Icons.check} size={12} color={COLORS.green.text} />
                    <span style={{ fontSize: 11.5, color: COLORS.green.text, fontWeight: 500 }}>
                      Selected: {formData.selectedEmployee.fullName}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Badge
                </label>
                <BadgeSelector
                  selectedBadge={formData.selectedBadge}
                  onBadgeSelect={handleBadgeSelect}
                  isDarkMode={false}
                  disabled={loading}
                />
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <button
                  type="submit"
                  disabled={loading || !formData.selectedEmployee}
                  className="ds-btn-primary"
                  style={{
                    ...btnPrimary,
                    flex: 1,
                    justifyContent: 'center',
                    opacity: (!formData.selectedEmployee || loading) ? 0.5 : 1,
                    cursor: (!formData.selectedEmployee || loading) ? "not-allowed" : "pointer",
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                  }}
                >
                  {loading ? <Spinner size={12} /> : <Icon d={Icons.check} size={12} color="#fff" />}
                  {loading ? "Creating…" : "Create award"}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowCreateForm(false); clearEmployeeSelection(); }}
                  className="ds-btn-ghost"
                  style={{ ...btnGhost, flex: 1, justifyContent: 'center' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Award Card ─────────────────────────────────────────────────────────────
const AwardCard = ({ award, isHRorAbove }) => {
  const recipientName = award.awardedTo
    ? `${award.awardedTo.firstName || ''} ${award.awardedTo.lastName || ''}`.trim()
    : 'Unknown';
  const giverName = award.awardedBy
    ? `${award.awardedBy.firstName || ''} ${award.awardedBy.lastName || ''}`.trim()
    : '—';
  const avatarColor = getAvatarColor(recipientName);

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
        width: 3, background: COLORS.blue.text,
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <IconChip tone="blue" size={40}>
            <Icon d={Icons.trophy} size={18} color={COLORS.blue.text} />
          </IconChip>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 14, fontWeight: 700, color: '#1a1d29',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {award.name || 'Untitled Award'}
            </div>
            {award.description && (
              <div style={{
                fontSize: 11.5, color: '#9ca3af', marginTop: 2,
                overflow: 'hidden', textOverflow: 'ellipsis',
                display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
              }}>
                {award.description}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Badges row */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Badge tone="blue">
          <Icon d={Icons.trophy} size={10} color={COLORS.blue.text} />
          AWARD
        </Badge>
        {award.badgeUrl && (
          <Badge tone="amber">
            <Icon d={Icons.star} size={10} color={COLORS.amber.text} />
            BADGE
          </Badge>
        )}
      </div>

      {/* Recipient */}
      <div style={{
        padding: 12, background: '#f9fafb', borderRadius: 10,
        border: '0.5px solid #f3f4f6',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: avatarColor.bg, color: avatarColor.text,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, fontWeight: 700, flexShrink: 0,
        }}>
          {getInitials(recipientName)}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Icon d={Icons.user} size={11} color="#9ca3af" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {recipientName}
            </span>
          </div>
          {award.awardedTo?.email && (
            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Icon d={Icons.mail} size={10} color="#9ca3af" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {award.awardedTo.email}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Dates + Giver */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
        padding: 12, background: '#f9fafb', borderRadius: 10,
        border: '0.5px solid #f3f4f6',
      }}>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            Date
          </div>
          <div style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Icon d={Icons.calendar} size={10} color="#9ca3af" />
            {fmtDate(award.dateAwarded || award.createdAt)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
            Given by
          </div>
          <div style={{ fontSize: 11.5, color: '#374151', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Icon d={Icons.user} size={10} color="#9ca3af" />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {giverName}
            </span>
          </div>
        </div>
      </div>

      {/* Badge preview */}
      {award.badgeUrl && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
          <img
            src={award.badgeUrl}
            alt="Award badge"
            style={{
              width: 56, height: 56, objectFit: "contain",
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
            }}
          />
        </div>
      )}
    </Card>
  );
};

export default AwardScreen;