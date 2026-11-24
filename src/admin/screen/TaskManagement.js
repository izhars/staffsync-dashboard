// src/pages/TaskManagement.js
import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import taskApi from '../api/TaskApi';
import EmployeesApi from '../api/EmployeesApi';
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
  clipboard: ["M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", "M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", "M9 12h6M9 16h6"],
  plus: ["M12 5v14", "M5 12h14"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  check: "M20 6L9 17l-5-5",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
};

// ─── Constants ──────────────────────────────────────────────────────────────
const STATUS_TONE = {
  open: 'amber',
  'in-progress': 'blue',
  inprogress: 'blue',
  completed: 'green',
};

const STATUS_LABEL = {
  open: 'Open',
  'in-progress': 'In Progress',
  inprogress: 'In Progress',
  completed: 'Completed',
};

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

const CATEGORY_OPTIONS = ['onboarding', 'offboarding', 'training', 'performance', 'compliance', 'general'];

// ─── Helpers ────────────────────────────────────────────────────────────────
const statusTone = (s) => STATUS_TONE[s] || 'amber';
const statusLabel = (s) => STATUS_LABEL[s] || s || 'Open';

const fmtDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return '—'; }
};

const isOverdue = (d) => {
  if (!d) return false;
  try { return new Date(d) < new Date(); } catch { return false; }
};

const initials = (person) => {
  const f = person?.firstName?.charAt(0) || '';
  const l = person?.lastName?.charAt(0) || '';
  return (f + l).toUpperCase() || '?';
};

// ─── Main Component ─────────────────────────────────────────────────────────
const TaskManagement = () => {
  const navigate = useNavigate();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ status: '', category: '', assignee: '' });

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchEmployees = useCallback(async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res.success) setEmployees(res.employees || []);
    } catch (err) {
      console.error("Failed to fetch employees:", err);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await taskApi.getTasks({ page, limit: 20, ...filters });

      if (Array.isArray(res?.data?.data)) {
        setTasks(res.data.data);
        setTotal(res.data.pagination?.total || res.data.data.length);
      } else if (Array.isArray(res)) {
        setTasks(res);
        setTotal(res.length);
      } else {
        setTasks([]);
        setTotal(0);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load tasks');
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchTasks();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleComplete = async (id) => {
    if (!window.confirm('Mark this task as completed?')) return;
    try {
      const res = await taskApi.completeTask(id);
      setTasks(tasks.map(t => t._id === id ? res.data : t));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this task? This action cannot be undone.')) return;
    try {
      await taskApi.deleteTask(id);
      setTasks(tasks.filter(t => t._id !== id));
      setTotal(t => Math.max(0, t - 1));
    } catch (err) {
      alert(err.message);
    }
  };

  const resetFilters = () => {
    setFilters({ status: '', category: '', assignee: '' });
    setPage(1);
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const hasActiveFilters = !!filters.status || !!filters.category || !!filters.assignee;
  const totalPages = Math.ceil(total / 20);

  const stats = useMemo(() => {
    const open = tasks.filter(t => t.status === 'open' || !t.status).length;
    const inProgress = tasks.filter(t => t.status === 'in-progress').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    return { total, open, inProgress, completed };
  }, [tasks, total]);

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
    { label: 'Total tasks', value: stats.total, icon: Icons.clipboard, tone: 'blue', trend: 'All', sub: 'All records' },
    { label: 'Open', value: stats.open, icon: Icons.clock, tone: 'amber', trend: 'Pending', sub: 'Awaiting action' },
    { label: 'In progress', value: stats.inProgress, icon: Icons.chart, tone: 'blue', trend: 'Active', sub: 'Being worked on' },
    { label: 'Completed', value: stats.completed, icon: Icons.check, tone: 'green', trend: 'Done', sub: 'Finished tasks' },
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
                <Icon d={Icons.clipboard} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>HR task management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Manage employee tasks efficiently</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone="blue" dot>{total} tasks</Badge>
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
                onClick={() => navigate('/admin/tasks/create')}
              >
                <Icon d={Icons.plus} size={12} color="#fff" />
                Create task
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

        {/* ── Filters ───────────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Status
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.status}
                onChange={(e) => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}
              >
                {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Category
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.category}
                onChange={(e) => { setFilters(f => ({ ...f, category: e.target.value })); setPage(1); }}
              >
                <option value="">All categories</option>
                {CATEGORY_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Assignee
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.assignee}
                onChange={(e) => { setFilters(f => ({ ...f, assignee: e.target.value })); setPage(1); }}
              >
                <option value="">All assignees</option>
                {employees.map(emp => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div style={{ marginTop: 14 }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={resetFilters}>
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button
              onClick={fetchTasks}
              className="ds-btn-primary"
              style={{ ...btnPrimary, height: 28, padding: '0 12px', fontSize: 12 }}
            >
              Retry
            </button>
          </Card>
        )}

        {/* ── Table ─────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading tasks…</p>
          </Card>
        ) : tasks.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No tasks found
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              {hasActiveFilters ? 'Try adjusting your filters.' : 'Create your first task to get started.'}
            </p>
            {hasActiveFilters ? (
              <button className="ds-btn-primary" style={btnPrimary} onClick={resetFilters}>
                Clear all filters
              </button>
            ) : (
              <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => navigate('/admin/tasks/create')}>
                <Icon d={Icons.plus} size={12} color="#fff" /> Create first task
              </button>
            )}
          </Card>
        ) : (
          <Card style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 1000 }}>
                <thead>
                  <tr style={{ background: '#f9fafb' }}>
                    {['Title', 'Assignee', 'Category', 'Status', 'Due date', 'Actions'].map((h, idx) => (
                      <th key={idx} style={{
                        padding: '12px 16px', textAlign: idx === 5 ? 'right' : 'left', fontWeight: 600,
                        color: '#9ca3af', fontSize: 11, textTransform: 'uppercase',
                        letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6',
                        whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => {
                    const tone = statusTone(task.status);
                    const overdue = isOverdue(task.dueDate);
                    return (
                      <tr
                        key={task._id}
                        style={{ borderBottom: '0.5px solid #f3f4f6', transition: 'background 0.15s ease' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        {/* Title */}
                        <td style={{ padding: 14 }}>
                          <div
                            onClick={() => navigate(`/admin/tasks/${task._id}`)}
                            style={{
                              fontSize: 13, fontWeight: 600, color: COLORS.blue.text,
                              cursor: 'pointer', marginBottom: 2,
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
                          >
                            {task.title}
                          </div>
                          {task.description && (
                            <div style={{
                              fontSize: 11.5, color: '#9ca3af', maxWidth: 300,
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {task.description.length > 50
                                ? `${task.description.substring(0, 50)}…`
                                : task.description}
                            </div>
                          )}
                        </td>

                        {/* Assignee */}
                        <td style={{ padding: 14 }}>
                          {task.assignee ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <IconChip tone="blue" size={34}>
                                {initials(task.assignee)}
                              </IconChip>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#1a1d29' }}>
                                  {task.assignee.firstName} {task.assignee.lastName}
                                </div>
                                <div style={{ fontSize: 11, color: '#9ca3af', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
                                  {task.assignee.email}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: '#d1d5db', fontStyle: 'italic' }}>
                              Unassigned
                            </span>
                          )}
                        </td>

                        {/* Category */}
                        <td style={{ padding: 14 }}>
                          <Badge tone="slate">{task.category || 'General'}</Badge>
                        </td>

                        {/* Status */}
                        <td style={{ padding: 14 }}>
                          <Badge tone={tone} dot>{statusLabel(task.status)}</Badge>
                        </td>

                        {/* Due date */}
                        <td style={{ padding: 14 }}>
                          <div style={{
                            fontSize: 12.5,
                            color: overdue ? COLORS.red.text : '#6b7280',
                            fontWeight: overdue ? 600 : 500,
                            display: 'flex', alignItems: 'center', gap: 5,
                          }}>
                            <Icon d={Icons.calendar} size={11} color={overdue ? COLORS.red.text : '#9ca3af'} />
                            {fmtDate(task.dueDate)}
                            {overdue && <Badge tone="red">Overdue</Badge>}
                          </div>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: 14, textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => navigate(`/admin/tasks/${task._id}`)}
                              style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              title="View details"
                            >
                              <Icon d={Icons.eye} size={11} color={COLORS.blue.text} /> View
                            </button>
                            <button
                              onClick={() => navigate(`/admin/tasks/edit/${task._id}`)}
                              style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: '#6b7280', background: '#f3f4f6', borderColor: '#e5e7eb', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              title="Edit task"
                            >
                              <Icon d={Icons.edit} size={11} color="#6b7280" /> Edit
                            </button>
                            {task.status !== 'completed' && (
                              <button
                                onClick={() => handleComplete(task._id)}
                                style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                                title="Mark as completed"
                              >
                                <Icon d={Icons.check} size={11} color={COLORS.green.text} /> Complete
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(task._id)}
                              style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              title="Delete task"
                            >
                              <Icon d={Icons.trash} size={11} color={COLORS.red.text} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                padding: '14px 18px', borderTop: '0.5px solid #f3f4f6',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
              }}>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Page {page} of {totalPages} · {total} records
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    ← Prev
                  </button>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </Card>
        )}
      </main>
    </div>
  );
};

export default TaskManagement;