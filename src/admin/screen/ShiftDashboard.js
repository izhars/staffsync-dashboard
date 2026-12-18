// src/pages/ShiftDashboard.jsx
import React, { useState, useEffect } from 'react';
import shiftApi from '../api/ShiftApi';
import {
  GlobalStyles,
  GlobalStylesV2,
  getTheme,
  CardV2,
  SectionLabelV2,
  BadgeV2,
  IconChipV2,
  InfoRowV2,
  ProgressBarV2,
  SkeletonV2,
  SpinnerV2,
  btnGhostV2,
  btnPrimaryV2,
  inputStyleV2,
  mono,
  font,
} from '../designSystem';
import ShiftAssignmentModal from '../component/ShiftAssignmentModal';
import ShiftEditModal from '../component/ShiftEditModal';
import ShiftStatsPanel from '../component/ShiftStatsPanel';

// ── Utility Functions ──────────────────────────────────────────
const formatTime = (timeStr) => {
  if (!timeStr) return '—';
  const [hour, minute] = timeStr.split(':');
  const h = parseInt(hour, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${minute} ${ampm}`;
};

const getShiftTone = (type) => {
  switch (type) {
    case 'fixed': return 'blue';
    case 'flexible': return 'purple';
    case 'rotational': return 'amber';
    case 'night': return 'indigo';
    default: return 'slate';
  }
};

const ShiftDashboard = () => {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  // Modal states
  const [assignmentModal, setAssignmentModal] = useState({ open: false, shift: null });
  const [editModal, setEditModal] = useState({ open: false, shift: null });
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, shift: null });

  // View state
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [filters, setFilters] = useState({
    isActive: '',
    type: '',
  });

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    startTime: '10:00',
    endTime: '18:00',
    breakDuration: 60,
    gracePeriod: 15,
    halfDayThreshold: 240,
    earlyLeaveGrace: 15,
    type: 'fixed',
    isNightShift: false,
    nightShiftAllowance: 0,
    applicableDepartments: [],
    applicableDesignations: [],
    isDefault: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const t = getTheme();

  // ── Fetch Shifts ──────────────────────────────────────────────
  useEffect(() => {
    fetchShifts();
  }, [filters]);

  const fetchShifts = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (filters.isActive !== '') params.isActive = filters.isActive === 'true';
      if (filters.type) params.type = filters.type;
      params.includeInactive = true;

      const response = await shiftApi.getShifts(params);
      if (response?.success && Array.isArray(response.data)) {
        setShifts(response.data);
      } else {
        setShifts([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load shifts.');
    } finally {
      setLoading(false);
    }
  };

  // ── Form Handlers ─────────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value === '' ? '' : Number(value),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMessage(null);

    try {
      if (!formData.name || !formData.code) {
        throw new Error('Name and Code are required.');
      }

      const payload = {
        ...formData,
        breakDuration: Number(formData.breakDuration) || 0,
        gracePeriod: Number(formData.gracePeriod) || 0,
        halfDayThreshold: Number(formData.halfDayThreshold) || 0,
        earlyLeaveGrace: Number(formData.earlyLeaveGrace) || 0,
        nightShiftAllowance: Number(formData.nightShiftAllowance) || 0,
      };

      const result = await shiftApi.createShift(payload);

      if (result?.success) {
        setFormMessage({ type: 'success', text: result.message || 'Shift created successfully!' });
        setFormData({
          name: '',
          code: '',
          description: '',
          startTime: '10:00',
          endTime: '18:00',
          breakDuration: 60,
          gracePeriod: 15,
          halfDayThreshold: 240,
          earlyLeaveGrace: 15,
          type: 'fixed',
          isNightShift: false,
          nightShiftAllowance: 0,
          applicableDepartments: [],
          applicableDesignations: [],
          isDefault: false,
        });
        fetchShifts();
      } else {
        throw new Error(result?.message || 'Failed to create shift.');
      }
    } catch (err) {
      setFormMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Action Handlers ───────────────────────────────────────────
  const handleDelete = async (shift) => {
    setActionLoading(shift._id);
    setActionMessage(null);

    try {
      const result = await shiftApi.deleteShift(shift._id);
      setActionMessage({
        type: 'success',
        text: result.message || 'Shift deleted successfully',
      });
      fetchShifts();
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    } finally {
      setActionLoading(null);
      setDeleteConfirm({ open: false, shift: null });
    }
  };

  const handleSetDefault = async (shift) => {
    setActionLoading(shift._id);
    setActionMessage(null);

    try {
      const result = await shiftApi.setDefaultShift(shift._id);
      if (!result?.success) {
        throw new Error(result?.message || 'Failed to set default shift');
      }
      setActionMessage({
        type: 'success',
        text: result.message || 'Default shift updated',
      });
      await fetchShifts();
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleActive = async (shift) => {
    setActionLoading(shift._id);
    try {
      const result = await shiftApi.updateShift(shift._id, {
        isActive: !shift.isActive,
      });
      setActionMessage({
        type: 'success',
        text: result.message || `Shift ${shift.isActive ? 'deactivated' : 'activated'}`,
      });
      fetchShifts();
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    } finally {
      setActionLoading(null);
    }
  };

  // ── Render Shift Card ─────────────────────────────────────────
  const renderShiftCard = (shift, index) => {
    const tone = getShiftTone(shift.type);
    const isActionLoading = actionLoading === shift._id;

    return (
      <CardV2
        key={shift._id || index}
        delay={index * 50}
        style={{ padding: 16, position: 'relative', opacity: shift.isActive ? 1 : 0.7 }}
      >
        {/* Action Buttons */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            zIndex: 5,
            display: 'flex',
            gap: 4,
          }}
        >
          <button
            type="button"
            onClick={() => setEditModal({ open: true, shift })}
            title="Edit"
            style={{
              ...btnGhostV2(),
              width: 28,
              height: 28,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
            }}
          >
            ✏️
          </button>
          <button
            type="button"
            onClick={() => setAssignmentModal({ open: true, shift })}
            title="Assign Users"
            style={{
              ...btnGhostV2(),
              width: 28,
              height: 28,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
            }}
          >
            👥
          </button>
          {!shift.isDefault && shift.isActive && (
            <button
              type="button"
              onClick={() => handleSetDefault(shift)}
              disabled={isActionLoading}
              title="Set as Default"
              style={{
                ...btnGhostV2(),
                width: 28,
                height: 28,
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                opacity: isActionLoading ? 0.5 : 1,
              }}
            >
              ⭐
            </button>
          )}
          <button
            onClick={() => setDeleteConfirm({ open: true, shift })}
            disabled={isActionLoading}
            title="Delete"
            style={{
              ...btnGhostV2(),
              width: 28,
              height: 28,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              color: t.colors.red?.text,
              opacity: isActionLoading ? 0.5 : 1,
            }}
          >
            {isActionLoading ? <SpinnerV2 size={12} /> : '🗑️'}
          </button>
        </div>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, paddingRight: 120 }}>
          <IconChipV2 tone={tone} size={40}>
            🕒
          </IconChipV2>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: t.textPrimary }}>
              {shift.name}
            </div>
            <div style={{ fontSize: 12, color: t.textMuted, fontFamily: mono }}>
              {shift.code}
            </div>
          </div>
        </div>

        {/* Status Badges */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          <BadgeV2 tone={tone}>
            {shift.type}
          </BadgeV2>
          {shift.isDefault && (
            <BadgeV2 tone="green" dot>
              Default
            </BadgeV2>
          )}
          <BadgeV2 tone={shift.isActive ? 'green' : 'red'} dot>
            {shift.isActive ? 'Active' : 'Inactive'}
          </BadgeV2>
          {shift.isNightShift && (
            <BadgeV2 tone="indigo">
              🌙 Night
            </BadgeV2>
          )}
        </div>

        {/* Description */}
        {shift.description && (
          <div style={{ fontSize: 12, color: t.textSecondary, marginBottom: 12, lineHeight: 1.5 }}>
            {shift.description}
          </div>
        )}

        {/* Timing */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: t.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
              Start
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: t.textPrimary, fontFamily: mono }}>
              {formatTime(shift.startTime)}
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: t.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
              End
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: t.textPrimary, fontFamily: mono }}>
              {formatTime(shift.endTime)}
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: t.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
              Duration
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: t.textPrimary, fontFamily: mono }}>
              {shift.durationHours || '—'} h
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px', marginBottom: 12 }}>
          <InfoRowV2 label="Break" value={`${shift.breakDuration ?? 0} min`} />
          <InfoRowV2 label="Grace Period" value={`${shift.gracePeriod ?? 0} min`} />
          <InfoRowV2 label="Half-day" value={`${shift.halfDayThreshold ?? 0} min`} />
          <InfoRowV2 label="Early Leave" value={`${shift.earlyLeaveGrace ?? 0} min`} />
        </div>

        {/* Night Shift Allowance */}
        {shift.isNightShift && shift.nightShiftAllowance > 0 && (
          <div style={{ marginBottom: 8 }}>
            <BadgeV2 tone="indigo">
              Allowance: {shift.nightShiftAllowance}%
            </BadgeV2>
          </div>
        )}

        {/* Progress Bar */}
        <div style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: t.textMuted, marginBottom: 4 }}>
            <span>Half-day Threshold</span>
            <span>{shift.halfDayThreshold ?? 0} / {shift.durationMinutes ?? 0} min</span>
          </div>
          <ProgressBarV2
            value={shift.halfDayThreshold ?? 0}
            max={shift.durationMinutes || 1}
            tone={tone}
          />
        </div>
      </CardV2>
    );
  };

  // ── Main Render ───────────────────────────────────────────────
  return (
    <>
      <GlobalStyles />
      <GlobalStylesV2 />
      <div
        className="ds-root"
        style={{
          minHeight: '100vh',
          background: t.pageBg,
          fontFamily: font,
          transition: 'background 0.2s ease',
        }}
      >
        {/* ── Sticky wrapper — full-width, pageBg so scrolled content is hidden ── */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: t.pageBg,
            padding: '12px 12px 0',
          }}
        >
          {/* Inner rounded card */}
          <div
            style={{
              background: t.cardBg,
              border: `0.5px solid ${t.borderSoft || '#f3f4f6'}`,
              borderRadius: 14,
              boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
            }}
          >
            <div
              style={{
                padding: '12px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconChipV2 tone="blue" size={28}>
                  🕒
                </IconChipV2>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: t.textPrimary }}>
                    Shift Management
                  </div>
                  <div style={{ fontSize: 12, color: t.textMuted }}>
                    Create, assign, and manage work shifts
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowForm(!showForm)}
                style={{
                  ...btnPrimaryV2(),
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {showForm ? '✕ Close Form' : '＋ New Shift'}
              </button>
            </div>
          </div>
        </div>

        <main style={{ padding: '20px 12px 48px' }}>

          {/* Action Message */}
          {actionMessage && (
            <div
              style={{
                position: 'sticky',
                top: 12,
                zIndex: 20,
                marginBottom: 16,
                padding: '10px 16px',
                borderRadius: 8,
                fontSize: 13,
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background:
                  actionMessage.type === 'success'
                    ? t.colors.green?.bg
                    : t.colors.red?.bg,
                color:
                  actionMessage.type === 'success'
                    ? t.colors.green?.text
                    : t.colors.red?.text,
              }}
            >
              <span>{actionMessage.text}</span>
              <button
                onClick={() => setActionMessage(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Stats Panel */}
          <div style={{ marginBottom: 20 }}>
            <ShiftStatsPanel />
          </div>

          {/* Main Content */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: showForm ? '380px 1fr' : '1fr',
              gap: 20,
              alignItems: 'start',
            }}
          >
            {/* Create Form */}
            {showForm && (
              <CardV2 style={{ padding: 20 }}>
                <SectionLabelV2>Create New Shift</SectionLabelV2>
                <form onSubmit={handleSubmit}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="General Shift"
                        style={inputStyleV2()}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Code *
                      </label>
                      <input
                        type="text"
                        name="code"
                        value={formData.code}
                        onChange={handleInputChange}
                        placeholder="GEN-01"
                        style={inputStyleV2()}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                      Description
                    </label>
                    <input
                      type="text"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      placeholder="Regular office working shift"
                      style={inputStyleV2()}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Start Time
                      </label>
                      <input
                        type="time"
                        name="startTime"
                        value={formData.startTime}
                        onChange={handleInputChange}
                        style={inputStyleV2()}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        End Time
                      </label>
                      <input
                        type="time"
                        name="endTime"
                        value={formData.endTime}
                        onChange={handleInputChange}
                        style={inputStyleV2()}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Break (min)
                      </label>
                      <input
                        type="number"
                        name="breakDuration"
                        value={formData.breakDuration}
                        onChange={handleNumberChange}
                        style={inputStyleV2()}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Grace Period (min)
                      </label>
                      <input
                        type="number"
                        name="gracePeriod"
                        value={formData.gracePeriod}
                        onChange={handleNumberChange}
                        style={inputStyleV2()}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Half-day Threshold (min)
                      </label>
                      <input
                        type="number"
                        name="halfDayThreshold"
                        value={formData.halfDayThreshold}
                        onChange={handleNumberChange}
                        style={inputStyleV2()}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                        Early Leave Grace (min)
                      </label>
                      <input
                        type="number"
                        name="earlyLeaveGrace"
                        value={formData.earlyLeaveGrace}
                        onChange={handleNumberChange}
                        style={inputStyleV2()}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 11, color: t.textMuted, display: 'block', marginBottom: 4 }}>
                      Type
                    </label>
                    <select
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      style={{ ...inputStyleV2(), cursor: 'pointer' }}
                    >
                      <option value="fixed">Fixed</option>
                      <option value="flexible">Flexible</option>
                      <option value="rotational">Rotational</option>
                      <option value="night">Night</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: t.textSecondary }}>
                      <input
                        type="checkbox"
                        name="isNightShift"
                        checked={formData.isNightShift}
                        onChange={handleInputChange}
                      />
                      Night Shift
                    </label>
                    {formData.isNightShift && (
                      <div style={{ flex: 1 }}>
                        <input
                          type="number"
                          name="nightShiftAllowance"
                          value={formData.nightShiftAllowance}
                          onChange={handleNumberChange}
                          placeholder="Allowance %"
                          style={{ ...inputStyleV2(), height: 32 }}
                        />
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: t.textSecondary }}>
                      <input
                        type="checkbox"
                        name="isDefault"
                        checked={formData.isDefault}
                        onChange={handleInputChange}
                      />
                      Set as Default Shift
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      ...btnPrimaryV2(),
                      width: '100%',
                      height: 38,
                      fontSize: 13,
                      opacity: submitting ? 0.6 : 1,
                    }}
                  >
                    {submitting ? <SpinnerV2 size={14} /> : 'Create Shift'}
                  </button>

                  {formMessage && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: '8px 12px',
                        borderRadius: 8,
                        fontSize: 12,
                        background:
                          formMessage.type === 'success'
                            ? t.colors.green?.bg
                            : t.colors.red?.bg,
                        color:
                          formMessage.type === 'success'
                            ? t.colors.green?.text
                            : t.colors.red?.text,
                      }}
                    >
                      {formMessage.text}
                    </div>
                  )}
                </form>
              </CardV2>
            )}

            {/* Shift List */}
            <div>
              {/* Filters */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <SectionLabelV2 style={{ marginBottom: 0 }}>
                  All Shifts ({shifts.length})
                </SectionLabelV2>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <select
                    value={filters.type}
                    onChange={(e) => setFilters((prev) => ({ ...prev, type: e.target.value }))}
                    style={{ ...inputStyleV2(), width: 120, height: 32, fontSize: 12 }}
                  >
                    <option value="">All Types</option>
                    <option value="fixed">Fixed</option>
                    <option value="flexible">Flexible</option>
                    <option value="rotational">Rotational</option>
                    <option value="night">Night</option>
                  </select>
                  <select
                    value={filters.isActive}
                    onChange={(e) => setFilters((prev) => ({ ...prev, isActive: e.target.value }))}
                    style={{ ...inputStyleV2(), width: 110, height: 32, fontSize: 12 }}
                  >
                    <option value="">All Status</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                  <button onClick={fetchShifts} style={{ ...btnGhostV2(), height: 32 }}>
                    ↻
                  </button>
                </div>
              </div>

              {/* Loading */}
              {loading && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 12 }}>
                  {[1, 2, 3].map((i) => (
                    <CardV2 key={i} style={{ padding: 16 }}>
                      <SkeletonV2 width="60%" height={20} style={{ marginBottom: 10 }} />
                      <SkeletonV2 width="40%" height={14} style={{ marginBottom: 8 }} />
                      <SkeletonV2 width="80%" height={14} style={{ marginBottom: 8 }} />
                      <SkeletonV2 width="50%" height={14} />
                    </CardV2>
                  ))}
                </div>
              )}

              {/* Error */}
              {error && (
                <CardV2 style={{ padding: 20, textAlign: 'center' }}>
                  <div style={{ fontSize: 13, color: t.colors.red?.text, marginBottom: 8 }}>
                    ⚠️ {error}
                  </div>
                  <button onClick={fetchShifts} style={btnGhostV2()}>
                    Try Again
                  </button>
                </CardV2>
              )}

              {/* Empty */}
              {!loading && !error && shifts.length === 0 && (
                <CardV2 style={{ padding: 40, textAlign: 'center' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: t.textPrimary, marginBottom: 4 }}>
                    No shifts found
                  </div>
                  <div style={{ fontSize: 12, color: t.textMuted }}>
                    Create your first shift using the form.
                  </div>
                </CardV2>
              )}

              {/* Shift Grid */}
              {!loading && !error && shifts.length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                    gap: 12,
                  }}
                >
                  {shifts.map((shift, index) => renderShiftCard(shift, index))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Modals */}
      <ShiftAssignmentModal
        isOpen={assignmentModal.open}
        onClose={() => setAssignmentModal({ open: false, shift: null })}
        shift={assignmentModal.shift}
        onSuccess={fetchShifts}
      />

      <ShiftEditModal
        isOpen={editModal.open}
        onClose={() => setEditModal({ open: false, shift: null })}
        shift={editModal.shift}
        onSuccess={fetchShifts}
      />

      {/* Delete Confirmation */}
      {deleteConfirm.open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 16,
          }}
          onClick={() => setDeleteConfirm({ open: false, shift: null })}
        >
          <CardV2
            style={{ width: '100%', maxWidth: 400, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: t.textPrimary, marginBottom: 8 }}>
                Delete Shift?
              </div>
              <div style={{ fontSize: 13, color: t.textSecondary, marginBottom: 20, lineHeight: 1.5 }}>
                Are you sure you want to delete <strong>{deleteConfirm.shift?.name}</strong>?
                If employees are assigned, it will be deactivated instead.
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button
                  onClick={() => setDeleteConfirm({ open: false, shift: null })}
                  style={btnGhostV2()}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm.shift)}
                  disabled={actionLoading === deleteConfirm.shift?._id}
                  style={{
                    ...btnPrimaryV2(),
                    background: t.colors.red?.text || '#ef4444',
                    borderColor: t.colors.red?.text || '#ef4444',
                    opacity: actionLoading === deleteConfirm.shift?._id ? 0.5 : 1,
                  }}
                >
                  {actionLoading === deleteConfirm.shift?._id ? (
                    <SpinnerV2 size={14} />
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </div>
          </CardV2>
        </div>
      )}
    </>
  );
};

export default ShiftDashboard;