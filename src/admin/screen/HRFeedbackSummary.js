// src/pages/HRFeedbackDashboard.js
import React, { useEffect, useState, useContext, useCallback, useMemo } from 'react';
import FeedbackApi from '../api/FeedbackApi';
import { AdminContext } from '../context/AdminContext';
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
  message: ["M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  clipboard: ["M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", "M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"],
  download: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  tag: ["M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z", "M7 7h.01"],
  send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"],
  smile: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M8 14s1.5 2 4 2 4-2 4-2", "M9 9h.01", "M15 9h.01"],
  frown: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M16 16s-1.5-2-4-2-4 2-4 2", "M9 9h.01", "M15 9h.01"],
  meh: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M8 15h8", "M9 9h.01", "M15 9h.01"],
};

// ─── Constants ──────────────────────────────────────────────────────────────
const SENTIMENT_TONE = { positive: 'green', negative: 'red', neutral: 'amber' };

const SENTIMENT_LABEL = { positive: 'Positive', negative: 'Negative', neutral: 'Neutral' };

const CATEGORY_OPTIONS = [
  { value: 'work_environment', label: 'Work Environment' },
  { value: 'management', label: 'Management' },
  { value: 'benefits', label: 'Benefits' },
  { value: 'other', label: 'Other' },
];

const TABS = [
  { id: 'feedbacks', label: 'Feedbacks', icon: Icons.message },
  { id: 'summary', label: 'Summary', icon: Icons.clipboard },
  { id: 'analytics', label: 'Analytics', icon: Icons.chart },
];

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtDateTime = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return '—'; }
};

const fmtDate = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
    });
  } catch { return '—'; }
};

const categoryLabel = (c) => {
  if (!c) return '—';
  return c.replace('_', ' ').replace(/\b\w/g, ch => ch.toUpperCase());
};

// ─── Main Component ─────────────────────────────────────────────────────────
const HRFeedbackDashboard = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [feedbacks, setFeedbacks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, count: 0 });
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('feedbacks');
  const [filters, setFilters] = useState({ category: '', start: '', end: '', page: 1, limit: 10 });
  const [responseMessage, setResponseMessage] = useState('');
  const [respondingTo, setRespondingTo] = useState(null);
  const [responding, setResponding] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [feedbacksRes, summaryRes, analyticsRes] = await Promise.all([
        FeedbackApi.getAllFeedbacks(filters),
        FeedbackApi.getFeedbackSummary(),
        FeedbackApi.getFeedbackAnalytics({ start: filters.start, end: filters.end }),
      ]);

      const { feedbacks = [], count = 0, total = 0, page = 1, pages = 1 } = feedbacksRes?.data || {};
      setFeedbacks(feedbacks);
      setPagination({ count, total, page, pages });

      const summaryData = summaryRes?.data?.summary || [];
      const totalFeedbacks = summaryRes?.data?.total || 0;
      setSummary({ summaryData, totalFeedbacks });

      const sentimentData = analyticsRes?.data?.sentiment || {};
      const dailyTrendData = analyticsRes?.data?.dailyTrend || [];
      setAnalytics({ sentimentData, dailyTrendData });
    } catch (err) {
      console.error("❌ Error fetching data:", err);
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchAllData(); }, [filters.page, filters.limit]); // eslint-disable-line

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const applyDateFilter = () => { fetchAllData(); };

  const clearFilters = () => {
    setFilters({ category: '', start: '', end: '', page: 1, limit: 10 });
  };

  const handleRespond = async (feedbackId) => {
    if (!responseMessage.trim()) {
      setError('Please enter a response message');
      return;
    }
    setResponding(true);
    setError(null);
    try {
      await FeedbackApi.respondToFeedback(feedbackId, responseMessage);
      setSuccess('Response submitted successfully!');
      setTimeout(() => setSuccess(null), 3000);
      setResponseMessage('');
      setRespondingTo(null);
      fetchAllData();
    } catch (err) {
      console.error('Error responding to feedback:', err);
      setError('Failed to submit response');
    } finally {
      setResponding(false);
    }
  };

  const handleExport = async (format) => {
    try {
      const response = await FeedbackApi.exportFeedbacks(format, {
        category: filters.category, start: filters.start, end: filters.end,
      });
      const blob = new Blob([response.data], {
        type: format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `feedbacks.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      setSuccess(`Exported as ${format.toUpperCase()}`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Export failed:', err);
      setError('Export failed');
    }
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const hasActiveFilters = !!(filters.category || filters.start || filters.end);

  const sentimentCounts = useMemo(() => {
    const counts = { positive: 0, negative: 0, neutral: 0 };
    feedbacks.forEach(f => {
      if (counts[f.sentiment] !== undefined) counts[f.sentiment]++;
    });
    return counts;
  }, [feedbacks]);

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
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const metrics = [
    { label: 'Total feedbacks', value: pagination.total || 0, icon: Icons.message, tone: 'blue', trend: 'All', sub: 'All records' },
    { label: 'Positive', value: sentimentCounts.positive, icon: Icons.smile, tone: 'green', trend: 'Good', sub: 'On this page' },
    { label: 'Negative', value: sentimentCounts.negative, icon: Icons.frown, tone: 'red', trend: 'Alert', sub: 'On this page' },
    { label: 'Neutral', value: sentimentCounts.neutral, icon: Icons.meh, tone: 'amber', trend: 'Mid', sub: 'On this page' },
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
                <Icon d={Icons.message} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>HR feedback dashboard</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Review, respond to, and analyze employee feedback</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone="blue" dot>{pagination.total || 0} total</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => handleExport('csv')}
                disabled={loading}
              >
                <Icon d={Icons.download} size={12} color={COLORS.blue.text} /> CSV
              </button>
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => handleExport('xlsx')}
                disabled={loading}
              >
                <Icon d={Icons.download} size={12} color="#fff" /> Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button
              onClick={() => setError(null)}
              style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}
            >×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button
              onClick={() => setSuccess(null)}
              style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}
            >×</button>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Category
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                disabled={loading}
              >
                <option value="">All categories</option>
                {CATEGORY_OPTIONS.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Start date
              </label>
              <input
                type="date"
                style={inputStyle}
                value={filters.start}
                onChange={(e) => handleFilterChange('start', e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                End date
              </label>
              <input
                type="date"
                style={inputStyle}
                value={filters.end}
                onChange={(e) => handleFilterChange('end', e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Per page
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.limit}
                onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
                disabled={loading}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {hasActiveFilters && (
              <button className="ds-btn-ghost" style={btnGhost} onClick={clearFilters} disabled={loading}>
                Clear filters
              </button>
            )}
            <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={applyDateFilter} disabled={loading}>
              <Icon d={Icons.search} size={12} color="#fff" /> Apply filters
            </button>
          </div>
        </Card>

        {/* ── Tabs ──────────────────────────────────────────────────────── */}
        <Card style={{ padding: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 4, background: '#f9fafb', padding: 4, borderRadius: 10, border: '0.5px solid #f3f4f6', flexWrap: 'wrap' }}>
            {TABS.map(t => {
              const active = activeTab === t.id;
              const label = t.id === 'feedbacks'
                ? `${t.label} (${pagination.total || 0})`
                : t.label;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  disabled={loading}
                  style={{
                    ...btnGhost,
                    flex: 1,
                    minWidth: 130,
                    height: 36,
                    padding: '0 14px',
                    background: active ? PRIMARY : 'transparent',
                    color: active ? '#fff' : '#6b7280',
                    border: active ? `0.5px solid ${PRIMARY}` : '0.5px solid transparent',
                    fontWeight: active ? 600 : 500,
                    justifyContent: 'center',
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                  }}
                >
                  <Icon d={t.icon} size={13} color={active ? '#fff' : '#6b7280'} />
                  {label}
                </button>
              );
            })}
          </div>
        </Card>

        {/* ── Content ───────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading dashboard…</p>
          </Card>
        ) : (
          <>
            {activeTab === 'feedbacks' && (
              <FeedbacksTab
                feedbacks={feedbacks}
                pagination={pagination}
                filters={filters}
                loading={loading}
                respondingTo={respondingTo}
                responding={responding}
                responseMessage={responseMessage}
                onResponseMessageChange={setResponseMessage}
                onToggleRespond={(id) => setRespondingTo(respondingTo === id ? null : id)}
                onSubmitResponse={handleRespond}
                onFilterChange={handleFilterChange}
              />
            )}

            {activeTab === 'summary' && summary && (
              <SummaryTab summary={summary} />
            )}

            {activeTab === 'analytics' && analytics && (
              <AnalyticsTab analytics={analytics} />
            )}
          </>
        )}
      </main>
    </div>
  );
};

// ─── Feedbacks Tab ──────────────────────────────────────────────────────────
const FeedbacksTab = ({
  feedbacks, pagination, filters, loading,
  respondingTo, responding, responseMessage,
  onResponseMessageChange, onToggleRespond, onSubmitResponse, onFilterChange,
}) => {
  if (feedbacks.length === 0) {
    return (
      <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
        <div style={{ display: 'inline-flex', marginBottom: 14 }}>
          <IconChip tone="slate" size={48}>
            <Icon d={Icons.inbox} size={22} color="#9ca3af" />
          </IconChip>
        </div>
        <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
          No feedbacks found
        </h3>
        <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto' }}>
          No feedbacks match the current filters. Try adjusting them.
        </p>
      </Card>
    );
  }

  return (
    <>
      {feedbacks.map((feedback) => {
        const tone = SENTIMENT_TONE[feedback.sentiment] || 'slate';
        const c = COLORS[tone];
        const SentIcon = feedback.sentiment === 'positive' ? Icons.smile
          : feedback.sentiment === 'negative' ? Icons.frown
          : Icons.meh;

        return (
          <Card key={feedback._id} style={{
            padding: 20, marginBottom: 12, position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 3, background: c.text }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 260 }}>
                {/* User + sentiment */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                  <IconChip tone={tone} size={34}>
                    <Icon d={Icons.user} size={16} color={c.text} />
                  </IconChip>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1d29' }}>
                    {feedback.isAnonymous ? 'Anonymous User' : (feedback.userId?.fullName || 'Unknown User')}
                  </div>
                  <Badge tone={tone} dot>
                    <Icon d={SentIcon} size={10} color={c.text} />
                    {SENTIMENT_LABEL[feedback.sentiment] || 'Unknown'}
                  </Badge>
                </div>

                {/* Category */}
                <div style={{ marginBottom: 12 }}>
                  <Badge tone="purple">
                    <Icon d={Icons.tag} size={10} color={COLORS.purple.text} />
                    {categoryLabel(feedback.category)}
                  </Badge>
                </div>

                {/* Message */}
                <div style={{
                  padding: 14, background: '#f9fafb', borderRadius: 10,
                  border: '0.5px solid #f3f4f6', fontSize: 13,
                  lineHeight: 1.6, color: '#374151', marginBottom: 12,
                }}>
                  {feedback.message}
                </div>

                {/* Timestamp */}
                <div style={{ fontSize: 11.5, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Icon d={Icons.calendar} size={11} color="#9ca3af" />
                  Submitted: {fmtDateTime(feedback.createdAt)}
                </div>

                {/* HR response (if present) */}
                {feedback.adminResponse && (
                  <div style={{
                    marginTop: 14, padding: 14,
                    background: COLORS.green.bg, borderRadius: 10,
                    border: `0.5px solid ${COLORS.green.border}`,
                    borderLeft: `3px solid ${COLORS.green.text}`,
                  }}>
                    <div style={{
                      fontSize: 12, fontWeight: 700, color: COLORS.green.text,
                      marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6,
                    }}>
                      <Icon d={Icons.check} size={12} color={COLORS.green.text} />
                      HR response
                    </div>
                    <div style={{ fontSize: 13, color: COLORS.green.text, lineHeight: 1.5 }}>
                      {feedback.adminResponse.message}
                    </div>
                    <div style={{ fontSize: 11, color: COLORS.green.text, opacity: 0.8, marginTop: 8 }}>
                      Responded: {fmtDate(feedback.adminResponse.respondedAt)}
                    </div>
                  </div>
                )}
              </div>

              {/* Respond button (only if no response yet) */}
              {!feedback.adminResponse && (
                <button
                  onClick={() => onToggleRespond(feedback._id)}
                  disabled={loading}
                  style={{
                    ...btnGhost,
                    height: 32, padding: '0 12px', fontSize: 12,
                    color: respondingTo === feedback._id ? COLORS.red.text : COLORS.blue.text,
                    background: respondingTo === feedback._id ? COLORS.red.bg : COLORS.blue.bg,
                    borderColor: respondingTo === feedback._id ? COLORS.red.border : COLORS.blue.border,
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                  }}
                >
                  <Icon
                    d={respondingTo === feedback._id ? Icons.cancel : Icons.send}
                    size={12}
                    color={respondingTo === feedback._id ? COLORS.red.text : COLORS.blue.text}
                  />
                  {respondingTo === feedback._id ? 'Cancel' : 'Respond'}
                </button>
              )}
            </div>

            {/* Response composer */}
            {respondingTo === feedback._id && (
              <div style={{
                marginTop: 16, padding: 16,
                background: '#f9fafb', borderRadius: 10,
                border: '0.5px solid #f3f4f6',
              }}>
                <textarea
                  rows={4}
                  placeholder="Enter your professional response…"
                  value={responseMessage}
                  onChange={(e) => onResponseMessageChange(e.target.value)}
                  disabled={responding}
                  style={{
                    ...inputStyle, width: '100%', height: 'auto',
                    padding: 12, resize: 'vertical', fontFamily: font,
                    marginBottom: 10,
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="ds-btn-primary"
                    style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => onSubmitResponse(feedback._id)}
                    disabled={responding || !responseMessage.trim()}
                  >
                    {responding ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.send} size={12} color="#fff" />}
                    {responding ? 'Submitting…' : 'Submit response'}
                  </button>
                </div>
              </div>
            )}
          </Card>
        );
      })}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <Card style={{ padding: 14, marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            Page {filters.page} of {pagination.pages} · {pagination.total} records
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="ds-btn-ghost"
              style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
              onClick={() => onFilterChange('page', filters.page - 1)}
              disabled={filters.page === 1 || loading}
            >
              ← Prev
            </button>
            <button
              className="ds-btn-ghost"
              style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
              onClick={() => onFilterChange('page', filters.page + 1)}
              disabled={filters.page === pagination.pages || loading}
            >
              Next →
            </button>
          </div>
        </Card>
      )}
    </>
  );
};

// ─── Summary Tab ────────────────────────────────────────────────────────────
const SummaryTab = ({ summary }) => (
  <Card style={{ padding: 24 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
      <IconChip tone="purple" size={32}>
        <Icon d={Icons.clipboard} size={15} color={COLORS.purple.text} />
      </IconChip>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>Feedback summary</div>
        <div style={{ fontSize: 12, color: '#9ca3af' }}>By category</div>
      </div>
    </div>

    <div style={{
      padding: 18, borderRadius: 10, marginBottom: 20,
      background: COLORS.purple.bg, border: `0.5px solid ${COLORS.purple.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    }}>
      <span style={{ fontSize: 13.5, fontWeight: 600, color: COLORS.purple.text }}>
        Total feedbacks received
      </span>
      <span style={{ fontSize: 24, fontWeight: 700, color: COLORS.purple.text, fontFamily: mono }}>
        {summary.totalFeedbacks}
      </span>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
      {summary.summaryData?.map((item) => (
        <div key={item.category} style={{
          padding: 18, borderRadius: 10,
          background: '#f9fafb', border: '0.5px solid #f3f4f6',
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1d29', textTransform: 'capitalize', marginBottom: 12 }}>
            {item.category.replace('_', ' ')}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono }}>
              {item.count}
            </span>
            <Badge tone="blue">{item.percentage}</Badge>
          </div>
        </div>
      ))}
    </div>
  </Card>
);

// ─── Analytics Tab ──────────────────────────────────────────────────────────
const AnalyticsTab = ({ analytics }) => {
  const sentiment = analytics.sentimentData || {};
  const sentimentStats = [
    { label: 'Positive', value: sentiment.positive || 0, icon: Icons.smile, tone: 'green' },
    { label: 'Negative', value: sentiment.negative || 0, icon: Icons.frown, tone: 'red' },
    { label: 'Neutral', value: sentiment.neutral || 0, icon: Icons.meh, tone: 'amber' },
  ];

  const total = sentimentStats.reduce((s, x) => s + x.value, 0);

  return (
    <>
      <Card style={{ padding: 24, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <IconChip tone="blue" size={32}>
            <Icon d={Icons.chart} size={15} color={COLORS.blue.text} />
          </IconChip>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>Sentiment distribution</div>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>Across all feedbacks</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {sentimentStats.map((s) => {
            const pct = total > 0 ? (s.value / total) * 100 : 0;
            return (
              <Card key={s.label} style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <IconChip tone={s.tone} size={34}>
                    <Icon d={s.icon} size={16} color={COLORS[s.tone].text} />
                  </IconChip>
                  <Badge tone={s.tone}>{pct.toFixed(0)}%</Badge>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                  {s.value}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151' }}>{s.label}</div>
              </Card>
            );
          })}
        </div>
      </Card>

      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <IconChip tone="blue" size={32}>
            <Icon d={Icons.calendar} size={15} color={COLORS.blue.text} />
          </IconChip>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>Daily trend</div>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>Last 30 days</div>
          </div>
        </div>

        {analytics.dailyTrendData?.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <IconChip tone="slate" size={48}>
              <Icon d={Icons.chart} size={22} color="#9ca3af" />
            </IconChip>
            <div style={{ marginTop: 14, fontSize: 14, fontWeight: 600, color: '#374151' }}>
              No trend data available
            </div>
            <div style={{ marginTop: 4, fontSize: 12.5, color: '#9ca3af' }}>
              No feedbacks in the selected period.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 500 }}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  {['Date', 'Positive', 'Negative', 'Neutral', 'Total'].map((h, idx) => (
                    <th key={idx} style={{
                      padding: '12px 16px', textAlign: idx === 0 ? 'left' : 'center',
                      fontWeight: 600, color: '#9ca3af', fontSize: 11,
                      textTransform: 'uppercase', letterSpacing: '0.06em',
                      borderBottom: '0.5px solid #f3f4f6', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analytics.dailyTrendData?.map((day) => (
                  <tr key={day._id} style={{ borderBottom: '0.5px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 16px', color: '#1a1d29', fontWeight: 500, fontSize: 12.5 }}>
                      {fmtDate(day._id)}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: COLORS.green.text, fontWeight: 600, fontFamily: mono }}>
                      {day.positive}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: COLORS.red.text, fontWeight: 600, fontFamily: mono }}>
                      {day.negative}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: COLORS.amber.text, fontWeight: 600, fontFamily: mono }}>
                      {day.neutral}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: '#1a1d29', fontWeight: 700, fontFamily: mono }}>
                      {day.positive + day.negative + day.neutral}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
};

export default HRFeedbackDashboard;