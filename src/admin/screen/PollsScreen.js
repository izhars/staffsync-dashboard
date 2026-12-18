// src/pages/PollScreen.js
import React, { useEffect, useState, useContext, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import PollApi from "../api/PollApi";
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
  vote: ["M9 12l2 2 4-4", "M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9c1.66 0 3.22.45 4.56 1.24"],
  plus: ["M12 5v14", "M5 12h14"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  tag: ["M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z", "M7 7h.01"],
  lock: ["M5 11h14a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a2 2 0 012-2z", "M7 11V7a5 5 0 0110 0v4"],
  layers: ["M12 2L2 7l10 5 10-5-10-5z", "M2 17l10 5 10-5", "M2 12l10 5 10-5"],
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

const fmtDateTime = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return '—'; }
};

// ─── Main Component ─────────────────────────────────────────────────────────
const PollScreen = () => {
  const navigate = useNavigate();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({ q: "", opts: "", exp: "", multi: false, anon: true });
  const [options, setOptions] = useState([]);
  const [activeTab, setActiveTab] = useState("create");
  const [editingPoll, setEditingPoll] = useState(null);
  const [editingOptionIndex, setEditingOptionIndex] = useState(null);
  const [editOptionText, setEditOptionText] = useState("");

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchPolls = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await PollApi.getAll();
      const pollsData = res?.data?.data?.polls || res?.data?.polls || res?.polls || [];
      setPolls(pollsData);
    } catch (err) {
      console.error("Error fetching polls:", err);
      setError("Failed to fetch polls");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (admin) fetchPolls(); }, [admin, fetchPolls]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPolls();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Options Management ───────────────────────────────────────────────────
  const addOption = () => {
    const trimmed = form.opts.trim();
    if (trimmed && !options.includes(trimmed)) {
      setOptions([...options, trimmed]);
      setForm({ ...form, opts: "" });
    }
  };

  const removeOption = (index) => {
    setOptions(options.filter((_, i) => i !== index));
    if (editingOptionIndex === index) {
      setEditingOptionIndex(null);
      setEditOptionText("");
    }
  };

  const startEditOption = (index, text) => {
    setEditingOptionIndex(index);
    setEditOptionText(text);
  };

  const saveEditedOption = () => {
    if (editOptionText.trim() && editingOptionIndex !== null) {
      const next = [...options];
      next[editingOptionIndex] = editOptionText.trim();
      setOptions(next);
      setEditingOptionIndex(null);
      setEditOptionText("");
    }
  };

  const cancelEditOption = () => {
    setEditingOptionIndex(null);
    setEditOptionText("");
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addOption();
    }
  };

  // ─── Create / Update / Delete ─────────────────────────────────────────────
  const resetForm = () => {
    setForm({ q: "", opts: "", exp: "", multi: false, anon: true });
    setOptions([]);
    setEditingPoll(null);
  };

  const buildPayload = () => ({
    q: form.q,
    opts: options,
    exp: form.exp || undefined,
    multi: form.multi,
    anon: form.anon,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (options.length < 2) {
      setError("Please add at least 2 options for your poll");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await PollApi.create(buildPayload());
      setSuccess(editingPoll ? "Poll updated!" : "Poll created!");
      setTimeout(() => setSuccess(null), 3000);
      resetForm();
      fetchPolls();
      setActiveTab("view");
    } catch (err) {
      console.error("Error creating poll:", err);
      setError("Failed to create poll");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePoll = async (e) => {
    e.preventDefault();
    if (options.length < 2) {
      setError("Please add at least 2 options for your poll");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await PollApi.update(editingPoll._id, buildPayload());
      setSuccess("Poll updated!");
      setTimeout(() => setSuccess(null), 3000);
      resetForm();
      fetchPolls();
      setActiveTab("view");
    } catch (err) {
      console.error("Error updating poll:", err);
      setError("Failed to update poll");
    } finally {
      setSubmitting(false);
    }
  };

  const startEditPoll = (poll) => {
    setEditingPoll(poll);
    setForm({
      q: poll.question,
      opts: "",
      exp: poll.expiresAt ? new Date(poll.expiresAt).toISOString().slice(0, 16) : "",
      multi: poll.allowMultiple,
      anon: poll.isAnonymous,
    });
    setOptions(poll.options.map(opt => opt.text));
    setActiveTab("create");
  };

  const cancelEdit = () => {
    resetForm();
    setActiveTab("view");
  };

  const handleDeletePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to delete this poll? This action cannot be undone.')) return;
    try {
      await PollApi.delete(pollId);
      setPolls(polls.filter(p => p._id !== pollId));
    } catch (err) {
      console.error("Error deleting poll:", err);
      setError("Failed to delete poll");
    }
  };

  const handleViewResults = (pollId) => navigate(`/admin/poll-results/${pollId}`);

  // ─── Derived ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = polls.length;
    const totalVotes = polls.reduce((s, p) => s + (p.totalVotes || 0), 0);
    const active = polls.filter(p => !p.expiresAt || new Date(p.expiresAt) > new Date()).length;
    return { total, totalVotes, active };
  }, [polls]);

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
    { label: 'Total polls', value: stats.total, icon: Icons.vote, tone: 'blue', trend: 'All', sub: 'All records' },
    { label: 'Active polls', value: stats.active, icon: Icons.check, tone: 'green', trend: 'Live', sub: 'Not expired' },
    { label: 'Total votes', value: stats.totalVotes, icon: Icons.users, tone: 'purple', trend: 'Votes', sub: 'Across all polls' },
  ];

  const tabs = [
    { id: 'create', label: editingPoll ? 'Edit poll' : 'Create poll', icon: Icons.edit },
    { id: 'view', label: `View polls (${polls.length})`, icon: Icons.eye },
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
                <Icon d={Icons.vote} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Poll manager</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  {editingPoll ? `Editing: ${editingPoll.question}` : 'Create and manage interactive polls'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone="blue" dot>{stats.total} polls</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              {!editingPoll && activeTab !== 'create' && (
                <button
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setActiveTab('create')}
                >
                  <Icon d={Icons.plus} size={12} color="#fff" /> Create poll
                </button>
              )}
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

        {/* ── Tabs ──────────────────────────────────────────────────────── */}
        {!editingPoll && (
          <Card style={{ padding: 14, marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 4, background: '#f9fafb', padding: 4, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
              {tabs.map(t => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    style={{
                      ...btnGhost,
                      flex: 1,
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
                    {t.label}
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {/* ── Create/Edit Section ───────────────────────────────────────── */}
        {(activeTab === 'create' || editingPoll) && (
          <CreatePollForm
            form={form}
            setForm={setForm}
            options={options}
            onAddOption={addOption}
            onRemoveOption={removeOption}
            onStartEditOption={startEditOption}
            onSaveEditedOption={saveEditedOption}
            onCancelEditOption={cancelEditOption}
            editingOptionIndex={editingOptionIndex}
            editOptionText={editOptionText}
            setEditOptionText={setEditOptionText}
            onKeyDown={handleKeyDown}
            onSubmit={editingPoll ? handleUpdatePoll : handleSubmit}
            onCancelEdit={cancelEdit}
            isEditing={!!editingPoll}
            submitting={submitting}
          />
        )}

        {/* ── View Section ──────────────────────────────────────────────── */}
        {activeTab === 'view' && !editingPoll && (
          loading ? (
            <Card style={{ padding: 60, textAlign: 'center' }}>
              <Spinner size={30} />
              <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading polls…</p>
            </Card>
          ) : polls.length === 0 ? (
            <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
              <div style={{ display: 'inline-flex', marginBottom: 14 }}>
                <IconChip tone="slate" size={48}>
                  <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                </IconChip>
              </div>
              <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
                No polls yet
              </h3>
              <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
                Create your first poll to get started.
              </p>
              <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setActiveTab('create')}>
                <Icon d={Icons.plus} size={12} color="#fff" /> Create poll
              </button>
            </Card>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
              {polls.map((poll) => (
                <PollCard
                  key={poll._id}
                  poll={poll}
                  onViewResults={() => handleViewResults(poll._id)}
                  onEdit={() => startEditPoll(poll)}
                  onDelete={() => handleDeletePoll(poll._id)}
                />
              ))}
            </div>
          )
        )}
      </main>
    </div>
  );
};

// ─── Create/Edit Form ───────────────────────────────────────────────────────
const CreatePollForm = ({
  form, setForm, options,
  onAddOption, onRemoveOption,
  onStartEditOption, onSaveEditedOption, onCancelEditOption,
  editingOptionIndex, editOptionText, setEditOptionText,
  onKeyDown, onSubmit, onCancelEdit, isEditing, submitting,
}) => (
  <Card style={{ padding: 24, marginBottom: 24 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
      <IconChip tone="blue" size={32}>
        <Icon d={isEditing ? Icons.edit : Icons.plus} size={15} color={COLORS.blue.text} />
      </IconChip>
      <div>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>
          {isEditing ? 'Edit poll' : 'Create a new poll'}
        </div>
        <div style={{ fontSize: 12, color: '#9ca3af' }}>
          {isEditing ? 'Update your poll details' : 'Add a question and at least 2 options'}
        </div>
      </div>
    </div>

    <form onSubmit={onSubmit} style={{ display: 'grid', gap: 16 }}>
      {/* Question */}
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Question *
        </label>
        <input
          type="text"
          placeholder="What's your poll question?"
          value={form.q}
          onChange={(e) => setForm({ ...form, q: e.target.value })}
          required
          style={inputStyle}
        />
      </div>

      {/* Options input */}
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Options * (min 2)
        </label>
        <div style={{ display: 'flex', gap: 10 }}>
          <input
            type="text"
            placeholder="Enter an option…"
            value={form.opts}
            onChange={(e) => setForm({ ...form, opts: e.target.value })}
            onKeyDown={onKeyDown}
            style={{ ...inputStyle, flex: 1 }}
          />
          <button
            type="button"
            onClick={onAddOption}
            className="ds-btn-ghost"
            style={{ ...btnGhost, height: 36, padding: '0 14px', fontSize: 12, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon d={Icons.plus} size={12} color={COLORS.green.text} /> Add
          </button>
        </div>
      </div>

      {/* Options list */}
      {options.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {options.map((option, index) => (
            <div key={`option-${index}-${option}`}>
              {editingOptionIndex === index ? (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: '#f9fafb', padding: 6, borderRadius: 10,
                  border: `1px solid ${PRIMARY}`,
                }}>
                  <input
                    type="text"
                    value={editOptionText}
                    onChange={(e) => setEditOptionText(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); onSaveEditedOption(); }
                      if (e.key === 'Escape') onCancelEditOption();
                    }}
                    style={{
                      ...inputStyle, height: 28, padding: '0 8px',
                      fontSize: 12, minWidth: 140,
                    }}
                  />
                  <button
                    type="button"
                    onClick={onSaveEditedOption}
                    style={{ ...btnGhost, height: 26, padding: '0 8px', fontSize: 11, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border }}
                  >
                    <Icon d={Icons.check} size={10} color={COLORS.green.text} />
                  </button>
                  <button
                    type="button"
                    onClick={onCancelEditOption}
                    style={{ ...btnGhost, height: 26, padding: '0 8px', fontSize: 11, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border }}
                  >
                    <Icon d={Icons.cancel} size={10} color={COLORS.red.text} />
                  </button>
                </div>
              ) : (
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  padding: '6px 10px 6px 14px', borderRadius: 20,
                  background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
                  fontSize: 12.5, color: COLORS.blue.text, fontWeight: 500,
                }}>
                  <span>{option}</span>
                  <button
                    type="button"
                    onClick={() => onStartEditOption(index, option)}
                    title="Edit"
                    style={{
                      background: 'rgba(24,95,165,0.15)', border: 'none',
                      color: COLORS.blue.text, cursor: 'pointer',
                      width: 20, height: 20, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <Icon d={Icons.edit} size={10} color={COLORS.blue.text} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveOption(index)}
                    title="Remove"
                    style={{
                      background: 'rgba(24,95,165,0.15)', border: 'none',
                      color: COLORS.blue.text, cursor: 'pointer',
                      width: 20, height: 20, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <Icon d={Icons.cancel} size={10} color={COLORS.blue.text} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Expiry date */}
      <div>
        <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
          Expires at (optional)
        </label>
        <input
          type="datetime-local"
          value={form.exp}
          onChange={(e) => setForm({ ...form, exp: e.target.value })}
          style={inputStyle}
        />
      </div>

      {/* Checkboxes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <label style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: 14, background: '#f9fafb', borderRadius: 10,
          border: '0.5px solid #f3f4f6', cursor: 'pointer',
          fontSize: 13, fontWeight: 500, color: '#374151',
        }}>
          <input
            type="checkbox"
            checked={form.multi}
            onChange={(e) => setForm({ ...form, multi: e.target.checked })}
            style={{ width: 16, height: 16, cursor: 'pointer' }}
          />
          Allow multiple choices
        </label>
        <label style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: 14, background: '#f9fafb', borderRadius: 10,
          border: '0.5px solid #f3f4f6', cursor: 'pointer',
          fontSize: 13, fontWeight: 500, color: '#374151',
        }}>
          <input
            type="checkbox"
            checked={form.anon}
            onChange={(e) => setForm({ ...form, anon: e.target.checked })}
            style={{ width: 16, height: 16, cursor: 'pointer' }}
          />
          Anonymous votes
        </label>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
        {isEditing && (
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onCancelEdit} disabled={submitting}>
            Cancel edit
          </button>
        )}
        <button type="submit" className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} disabled={submitting}>
          {submitting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={isEditing ? Icons.check : Icons.plus} size={12} color="#fff" />}
          {submitting ? (isEditing ? 'Updating…' : 'Creating…') : (isEditing ? 'Update poll' : `Create poll · ${options.length} options`)}
        </button>
      </div>
    </form>
  </Card>
);

// ─── Poll Card ──────────────────────────────────────────────────────────────
const PollCard = ({ poll, onViewResults, onEdit, onDelete }) => {
  const totalVotes = poll.totalVotes || 0;
  const isExpired = poll.expiresAt && new Date(poll.expiresAt) < new Date();
  const tone = isExpired ? 'slate' : 'green';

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
        width: 3, background: COLORS[tone].text,
      }} />

      {/* Question (clickable) */}
      <div
        onClick={onViewResults}
        style={{
          fontSize: 14.5, fontWeight: 700, color: '#1a1d29',
          cursor: 'pointer', lineHeight: 1.4,
          transition: 'color 0.15s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.color = PRIMARY; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = '#1a1d29'; }}
      >
        {poll.question}
      </div>

      {/* Meta badges */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <Badge tone="blue">
          <Icon d={Icons.users} size={10} color={COLORS.blue.text} />
          {totalVotes} votes
        </Badge>
        {poll.expiresAt ? (
          <Badge tone={isExpired ? 'slate' : 'amber'}>
            <Icon d={Icons.calendar} size={10} color={COLORS[isExpired ? 'slate' : 'amber'].text} />
            {isExpired ? 'Expired' : `Ends ${fmtDate(poll.expiresAt)}`}
          </Badge>
        ) : (
          <Badge tone="slate">No expiry</Badge>
        )}
        <Badge tone={poll.allowMultiple ? 'purple' : 'slate'}>
          <Icon d={Icons.layers} size={10} color={COLORS[poll.allowMultiple ? 'purple' : 'slate'].text} />
          {poll.allowMultiple ? 'Multi-choice' : 'Single choice'}
        </Badge>
        <Badge tone={poll.isAnonymous ? 'green' : 'slate'}>
          <Icon d={Icons.lock} size={10} color={COLORS[poll.isAnonymous ? 'green' : 'slate'].text} />
          {poll.isAnonymous ? 'Anonymous' : 'Identified'}
        </Badge>
      </div>

      {/* Options preview */}
      {poll.options?.length > 0 && (
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 6,
          padding: 12, background: '#f9fafb', borderRadius: 10,
          border: '0.5px solid #f3f4f6',
        }}>
          {poll.options.slice(0, 5).map((opt, i) => (
            <div key={opt._id || i} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              fontSize: 12.5, color: '#6b7280',
            }}>
              <span style={{
                width: 18, height: 18, borderRadius: 6,
                background: '#fff', border: '0.5px solid #e5e7eb',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 700, color: '#9ca3af',
                fontFamily: mono, flexShrink: 0,
              }}>
                {i + 1}
              </span>
              <span style={{
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {opt.text}
              </span>
            </div>
          ))}
          {poll.options.length > 5 && (
            <div style={{ fontSize: 11.5, color: '#9ca3af', fontStyle: 'italic', marginTop: 2 }}>
              + {poll.options.length - 5} more option{poll.options.length - 5 > 1 ? 's' : ''}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
        <button
          onClick={onViewResults}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.chart} size={11} color={COLORS.blue.text} /> Results
        </button>
        <button
          onClick={onEdit}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: '#6b7280', background: '#f3f4f6', borderColor: '#e5e7eb', display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.edit} size={11} color="#6b7280" /> Edit
        </button>
        <button
          onClick={onDelete}
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Icon d={Icons.trash} size={11} color={COLORS.red.text} /> Delete
        </button>
      </div>
    </Card>
  );
};

export default PollScreen;