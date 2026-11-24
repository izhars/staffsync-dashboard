// src/pages/Announcements.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from "react";
import { AdminContext } from '../context/AdminContext';
import AnnouncementApi from "../api/AnnouncementApi";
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
  megaphone: ["M3 11l18-5v12L3 14v-3z", "M11.6 16.8a3 3 0 11-5.8-1.6"],
  plus: ["M12 5v14", "M5 12h14"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  tag: ["M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z", "M7 7h.01"],
};

// ─── Constants ──────────────────────────────────────────────────────────────
const PRIORITY_TONE = {
  high: 'red',
  medium: 'amber',
  low: 'green',
};

const PRIORITY_LABEL = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const TYPE_OPTIONS = [
  { value: 'general', label: 'General' },
  { value: 'event', label: 'Event' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'policy', label: 'Policy' },
  { value: 'urgent', label: 'Urgent' },
];

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

// ─── Helpers ────────────────────────────────────────────────────────────────
const priorityTone = (p) => PRIORITY_TONE[p] || 'slate';
const priorityLabel = (p) => PRIORITY_LABEL[p] || '—';

const fmtDateTime = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return '—'; }
};

// ─── Main Component ─────────────────────────────────────────────────────────
const Announcements = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [announcements, setAnnouncements] = useState([]);
  const [formData, setFormData] = useState({
    title: "", description: "", type: "", priority: "",
  });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchAnnouncements = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await AnnouncementApi.getAll();
      const list = res?.data?.announcements || [];
      const sorted = list.sort(
        (a, b) => new Date(b.publishDate) - new Date(a.publishDate)
      );
      setAnnouncements(sorted);
    } catch (err) {
      console.error("Error fetching announcements:", err);
      setError("Failed to load announcements");
      setAnnouncements([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAnnouncements(); }, [fetchAnnouncements]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnnouncements();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await AnnouncementApi.create(formData);
      setSuccess("Announcement created successfully!");
      setTimeout(() => setSuccess(null), 3000);
      setFormData({ title: "", description: "", type: "", priority: "" });
      setShowCreate(false);
      fetchAnnouncements();
    } catch (err) {
      setError("Failed to create: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      await AnnouncementApi.delete(id);
      setAnnouncements(prev => prev.filter(a => a._id !== id));
      setSuccess("Announcement deleted");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Delete failed: " + err.message);
    }
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = announcements.length;
    const high = announcements.filter(a => a.priority === 'high').length;
    const urgent = announcements.filter(a => a.type === 'urgent').length;
    return { total, high, urgent };
  }, [announcements]);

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
    { label: 'Total announcements', value: stats.total, icon: Icons.megaphone, tone: 'blue', trend: 'All', sub: 'All records' },
    { label: 'High priority', value: stats.high, icon: Icons.warning, tone: 'red', trend: 'Alert', sub: 'Needs attention' },
    { label: 'Urgent type', value: stats.urgent, icon: Icons.plus, tone: 'amber', trend: 'Urgent', sub: 'Time-sensitive' },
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
                <Icon d={Icons.megaphone} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Announcements</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Create and manage announcements for your organization</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone="blue" dot>{stats.total} total</Badge>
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
                className="ds-btn-primary"
                style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setShowCreate(s => !s)}
              >
                <Icon d={Icons.plus} size={12} color="#fff" />
                {showCreate ? 'Hide form' : 'New announcement'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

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
            <Icon d={Icons.megaphone} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button
              onClick={() => setSuccess(null)}
              style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}
            >×</button>
          </Card>
        )}

        {/* ── Create Form ───────────────────────────────────────────────── */}
        {showCreate && (
          <Card style={{ padding: 24, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <IconChip tone="blue" size={32}>
                <Icon d={Icons.plus} size={15} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>New announcement</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Publish an update to your team</div>
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Q4 all-hands meeting"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  required
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Description *
                </label>
                <textarea
                  placeholder="What do you want to announce?"
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  required
                  rows={4}
                  style={{ ...inputStyle, height: 'auto', padding: 12, resize: 'vertical', fontFamily: font }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                    Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                    required
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    <option value="">Select type</option>
                    {TYPE_OPTIONS.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                    Priority *
                  </label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value })}
                    required
                    style={{ ...inputStyle, cursor: 'pointer' }}
                  >
                    <option value="">Select priority</option>
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="ds-btn-ghost"
                  style={btnGhost}
                  onClick={() => setShowCreate(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  disabled={submitting}
                >
                  {submitting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.plus} size={12} color="#fff" />}
                  {submitting ? 'Creating…' : 'Create announcement'}
                </button>
              </div>
            </form>
          </Card>
        )}

        {/* ── List ─────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading announcements…</p>
          </Card>
        ) : announcements.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No announcements yet
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              Publish your first announcement to get started.
            </p>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => setShowCreate(true)}
            >
              <Icon d={Icons.plus} size={12} color="#fff" /> New announcement
            </button>
          </Card>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: 16,
          }}>
            {announcements.map(a => (
              <AnnouncementCard
                key={a._id}
                announcement={a}
                onDelete={() => handleDelete(a._id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

// ─── Announcement Card ──────────────────────────────────────────────────────
const AnnouncementCard = ({ announcement: a, onDelete }) => {
  const pTone = priorityTone(a.priority);
  const pColor = COLORS[pTone]?.text || COLORS.slate.text;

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
        width: 3, background: pColor,
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <IconChip tone={pTone} size={40}>
            <Icon d={Icons.megaphone} size={18} color={pColor} />
          </IconChip>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 14.5, fontWeight: 700, color: '#1a1d29',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {a.title}
            </div>
            <div style={{ marginTop: 4 }}>
              <Badge tone={pTone} dot>{priorityLabel(a.priority)} priority</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      {a.description && (
        <p style={{
          fontSize: 13, color: '#6b7280', margin: 0, lineHeight: 1.55,
          display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {a.description}
        </p>
      )}

      {/* Meta */}
      <div style={{
        display: 'grid', gap: 6, padding: 12, background: '#f9fafb',
        borderRadius: 10, border: '0.5px solid #f3f4f6',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: '#6b7280' }}>
          <Icon d={Icons.calendar} size={11} color="#9ca3af" />
          <span>Published: <strong style={{ color: '#374151' }}>{fmtDateTime(a.publishDate)}</strong></span>
        </div>
        {a.createdBy?.fullName && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: '#6b7280' }}>
            <Icon d={Icons.user} size={11} color="#9ca3af" />
            <span>By: <strong style={{ color: '#374151' }}>{a.createdBy.fullName}</strong></span>
          </div>
        )}
        {a.type && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: '#6b7280' }}>
            <Icon d={Icons.tag} size={11} color="#9ca3af" />
            <span>Type: <strong style={{ color: '#374151', textTransform: 'capitalize' }}>{a.type}</strong></span>
          </div>
        )}
      </div>

      {/* Footer: delete */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={onDelete}
          style={{
            ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5,
            color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border,
            display: 'inline-flex', alignItems: 'center', gap: 5,
          }}
          aria-label={`Delete ${a.title}`}
        >
          <Icon d={Icons.trash} size={11} color={COLORS.red.text} /> Delete
        </button>
      </div>
    </Card>
  );
};

export default Announcements;