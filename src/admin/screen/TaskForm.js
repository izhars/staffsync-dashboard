// src/pages/TaskForm.js
import React, { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import { useTheme } from '../context/ThemeContext';
import taskApi from '../api/TaskApi';
import EmployeesApi from '../api/EmployeesApi';
import {
  GlobalStyles, GlobalStylesV2, getTheme, font,
  CardV2, BadgeV2, IconChipV2,
  btnGhostV2, btnPrimaryV2, inputStyleV2,
  SpinnerV2,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = 'currentColor', style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  arrowLeft: ['M19 12H5', 'M12 19l-7-7 7-7'],
  plus: ['M12 5v14', 'M5 12h14'],
  check: 'M20 6L9 17l-5-5',
  warning: ['M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z', 'M12 9v4', 'M12 17h.01'],
  edit: ['M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7', 'M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z'],
  search: ['M21 21l-4.35-4.35', 'M11 19a8 8 0 100-16 8 8 0 000 16z'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
};

// ─── Component ───────────────────────────────────────────────────────────────
const TaskForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const { isDarkMode } = useTheme();
  const t = getTheme(isDarkMode);
  const { loading: adminLoading } = useContext(AdminContext) || {};

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [employees, setEmployees] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assigneeId: '',
    category: 'general',
    dueDate: '',
  });
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // ─── Data fetching ────────────────────────────────────────────────────────
  const fetchEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res.success) setEmployees(res.employees || []);
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    }
  };

  const fetchTask = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await taskApi.getTask(id);
      let taskData = null;
      if (res?.data?.data?.data) taskData = res.data.data.data;
      else if (res?.data?.data) taskData = res.data.data;
      else if (res?.data) taskData = res.data;

      if (taskData) {
        setFormData({
          title: taskData.title || '',
          description: taskData.description || '',
          assigneeId: taskData.assignee?._id || '',
          category: taskData.category || 'general',
          dueDate: taskData.dueDate ? taskData.dueDate.slice(0, 10) : '',
        });
        if (taskData.assignee) {
          setAssigneeSearch(
            `${taskData.assignee.firstName || ''} ${taskData.assignee.lastName || ''}`.trim()
          );
        }
      }
    } catch (err) {
      setError('Failed to load task');
    } finally {
      setLoading(false);
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    fetchEmployees();
    if (isEditMode) fetchTask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ─── Derived ──────────────────────────────────────────────────────────────
  const filteredEmployees = employees.filter((emp) => {
    if (!emp) return false;
    const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase();
    const email = emp.email?.toLowerCase() || '';
    const searchTerm = assigneeSearch.toLowerCase();
    return fullName.includes(searchTerm) || email.includes(searchTerm);
  });

  const selectedEmployee = employees.find((e) => e._id === formData.assigneeId);
  const initials = (p) =>
    `${p?.firstName?.[0] || ''}${p?.lastName?.[0] || ''}`.toUpperCase() || '?';

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleEmployeeSelect = (emp) => {
    setFormData({ ...formData, assigneeId: emp._id });
    setAssigneeSearch(`${emp.firstName} ${emp.lastName}`);
    setShowDropdown(false);
  };

  const handleAssigneeSearchChange = (e) => {
    const value = e.target.value;
    setAssigneeSearch(value);
    if (value.trim() && !formData.assigneeId) setShowDropdown(true);
    else setShowDropdown(false);
    if (!value.trim()) setFormData({ ...formData, assigneeId: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return alert('Please enter a task title');
    if (!formData.assigneeId) return alert('Please select an assignee');

    setSubmitting(true);
    try {
      if (isEditMode) {
        await taskApi.updateTask(id, formData);
        alert('Task updated successfully');
      } else {
        await taskApi.createTask(formData);
        alert('Task created successfully');
      }
      navigate('/admin/tasks');
    } catch (err) {
      alert(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Guard ────────────────────────────────────────────────────────────────
  if (adminLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: t.pageBg }}>
        <GlobalStyles />
        <GlobalStylesV2 />
        <SpinnerV2 size={30} isDark={isDarkMode} />
      </div>
    );
  }

  // ─── Shared styles ────────────────────────────────────────────────────────
  const labelStyle = {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 600,
    color: t.textMuted,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  const fieldStyle = {
    ...inputStyleV2(isDarkMode),
    height: 40,
    fontSize: 13.5,
  };

  // ─── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: t.pageBg, fontFamily: font, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <GlobalStyles />
        <GlobalStylesV2 />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <SpinnerV2 size={34} isDark={isDarkMode} />
          <p style={{ color: t.textSecondary, fontSize: 13 }}>Loading task data…</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: t.pageBg, fontFamily: font }}>
      <GlobalStyles />
      <GlobalStylesV2 />

      <main style={{ padding: '24px 24px 48px' }}>
        <div style={{ maxWidth: 780, margin: '0 auto' }}>

          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 16, marginBottom: 22, flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                onClick={() => navigate('/admin/tasks')}
                style={{ ...btnGhostV2(isDarkMode), height: 34, padding: '0 12px', fontSize: 12.5 }}
              >
                <Icon d={Icons.arrowLeft} size={13} />
                Back
              </button>
              <IconChipV2 tone="blue" size={38} isDark={isDarkMode}>
                <Icon d={isEditMode ? Icons.edit : Icons.plus} size={17} color={t.colors.blue.text} />
              </IconChipV2>
              <div>
                <h1 style={{ fontSize: 18, fontWeight: 700, color: t.textPrimary, margin: 0, lineHeight: 1.2 }}>
                  {isEditMode ? 'Edit task' : 'Create new task'}
                </h1>
                <p style={{ fontSize: 12, color: t.textMuted, margin: '2px 0 0' }}>
                  {isEditMode ? 'Update the details below' : 'Assign a task to an employee'}
                </p>
              </div>
            </div>
            <BadgeV2 tone={isEditMode ? 'amber' : 'green'} dot isDark={isDarkMode}>
              {isEditMode ? 'Editing' : 'New'}
            </BadgeV2>
          </div>

          {/* Error banner */}
          {error && (
            <CardV2
              isDark={isDarkMode}
              style={{
                padding: 14,
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                borderColor: t.colors.red.border,
                background: t.colors.red.bg,
              }}
            >
              <Icon d={Icons.warning} size={16} color={t.colors.red.text} />
              <span style={{ color: t.colors.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            </CardV2>
          )}

          {/* Form card */}
          <CardV2 isDark={isDarkMode} style={{ padding: 26 }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Title */}
              <div>
                <label style={labelStyle}>Title *</label>
                <input
                  type="text"
                  placeholder="Enter task title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={fieldStyle}
                  required
                  disabled={submitting}
                />
              </div>

              {/* Description */}
              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  placeholder="Task description (optional)"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{
                    ...fieldStyle,
                    height: 'auto',
                    minHeight: 110,
                    padding: '10px 12px',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    lineHeight: 1.5,
                  }}
                  rows={5}
                  disabled={submitting}
                />
              </div>

              {/* Assignee */}
              <div>
                <label style={labelStyle}>Assignee *</label>
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <div style={{ position: 'relative' }}>
                    <Icon
                      d={Icons.search}
                      size={14}
                      color={t.textMuted}
                      style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                    />
                    <input
                      type="text"
                      placeholder="Search by name or email…"
                      value={assigneeSearch}
                      onChange={handleAssigneeSearchChange}
                      onFocus={() => filteredEmployees.length > 0 && setShowDropdown(true)}
                      style={{ ...fieldStyle, paddingLeft: 34 }}
                      disabled={submitting}
                    />
                  </div>

                  {showDropdown && filteredEmployees.length > 0 && (
                    <div
                      className="ds-scroll"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        right: 0,
                        background: t.cardBg,
                        border: `0.5px solid ${t.border}`,
                        borderRadius: 10,
                        maxHeight: 280,
                        overflowY: 'auto',
                        zIndex: 1000,
                        boxShadow: isDarkMode
                          ? '0 10px 25px rgba(0,0,0,0.5)'
                          : '0 10px 25px rgba(0,0,0,0.08)',
                      }}
                    >
                      {filteredEmployees.slice(0, 20).map((emp) => (
                        <div
                          key={emp._id}
                          onClick={() => handleEmployeeSelect(emp)}
                          style={{
                            padding: '10px 14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            borderBottom: `0.5px solid ${t.borderLight}`,
                            transition: 'background 0.15s',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = t.hoverBg; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                        >
                          <IconChipV2 tone="blue" size={32} isDark={isDarkMode}>
                            {initials(emp)}
                          </IconChipV2>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: t.textPrimary }}>
                              {emp.firstName} {emp.lastName}
                            </div>
                            <div style={{
                              fontSize: 11, color: t.textMuted,
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {emp.email}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected assignee chip */}
                {selectedEmployee && (
                  <div style={{
                    marginTop: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px 6px 6px',
                    background: t.colors.green.bg,
                    border: `0.5px solid ${t.colors.green.border}`,
                    borderRadius: 999,
                  }}>
                    <IconChipV2 tone="green" size={22} isDark={isDarkMode}>
                      <Icon d={Icons.check} size={12} color={t.colors.green.text} />
                    </IconChipV2>
                    <span style={{ fontSize: 12, color: t.colors.green.text, fontWeight: 600 }}>
                      {selectedEmployee.firstName} {selectedEmployee.lastName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, assigneeId: '' });
                        setAssigneeSearch('');
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        padding: 2,
                        color: t.colors.green.text,
                      }}
                      aria-label="Clear assignee"
                    >
                      <Icon d={Icons.x} size={12} />
                    </button>
                  </div>
                )}
              </div>

              {/* Category + Due date */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 20,
              }}>
                <div>
                  <label style={labelStyle}>Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ ...fieldStyle, cursor: 'pointer' }}
                    disabled={submitting}
                  >
                    {['general', 'onboarding', 'offboarding', 'training', 'performance', 'compliance'].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Due date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    style={fieldStyle}
                    min={new Date().toISOString().split('T')[0]}
                    disabled={submitting}
                  />
                </div>
              </div>

              {/* Footer actions */}
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 8,
                paddingTop: 20,
                borderTop: `0.5px solid ${t.borderLight}`,
              }}>
                <button
                  type="button"
                  onClick={() => navigate('/admin/tasks')}
                  style={{ ...btnGhostV2(isDarkMode), height: 38, padding: '0 18px', fontSize: 13 }}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ds-btn-primary"
                  style={{
                    ...btnPrimaryV2(isDarkMode),
                    height: 38,
                    padding: '0 18px',
                    fontSize: 13,
                    opacity: submitting ? 0.6 : 1,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <SpinnerV2 size={12} isDark={isDarkMode} color="rgba(255,255,255,0.4)" accent="#fff" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Icon d={isEditMode ? Icons.check : Icons.plus} size={13} color="#fff" />
                      {isEditMode ? 'Update task' : 'Create task'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </CardV2>
        </div>
      </main>
    </div>
  );
};

export default TaskForm;