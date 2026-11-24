// src/components/ShiftEditModal.jsx
import React, { useState, useEffect } from 'react';
import {
  getTheme,
  CardV2,
  SectionLabelV2,
  BadgeV2,
  SpinnerV2,
  btnGhostV2,
  btnPrimaryV2,
  inputStyleV2,
  mono,
} from '../designSystem';
import shiftApi from '../api/ShiftApi';

const ShiftEditModal = ({ isOpen, onClose, shift, onSuccess }) => {
  const [formData, setFormData] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [activeSection, setActiveSection] = useState('basic');

  const t = getTheme();

  useEffect(() => {
    if (shift) {
      setFormData({
        name: shift.name || '',
        code: shift.code || '',
        description: shift.description || '',
        startTime: shift.startTime || '09:00',
        endTime: shift.endTime || '18:00',
        breakDuration: shift.breakDuration ?? 60,
        gracePeriod: shift.gracePeriod ?? 15,
        halfDayThreshold: shift.halfDayThreshold ?? 240,
        earlyLeaveGrace: shift.earlyLeaveGrace ?? 15,
        type: shift.type || 'fixed',
        isNightShift: shift.isNightShift || false,
        nightShiftAllowance: shift.nightShiftAllowance ?? 0,
        isActive: shift.isActive !== undefined ? shift.isActive : true,
        isDefault: shift.isDefault || false,
      });
      setMessage(null);
    }
  }, [shift]);

  if (!isOpen || !formData) return null;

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
    setMessage(null);

    try {
      const payload = {
        ...formData,
        breakDuration: Number(formData.breakDuration) || 0,
        gracePeriod: Number(formData.gracePeriod) || 0,
        halfDayThreshold: Number(formData.halfDayThreshold) || 0,
        earlyLeaveGrace: Number(formData.earlyLeaveGrace) || 0,
        nightShiftAllowance: Number(formData.nightShiftAllowance) || 0,
      };

      const result = await shiftApi.updateShift(shift._id, payload);

      if (result?.success) {
        setMessage({ type: 'success', text: result.message || 'Shift updated successfully!' });
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 1000);
      } else {
        throw new Error(result?.message || 'Failed to update shift');
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const sections = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'timing', label: 'Timing' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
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
      onClick={onClose}
    >
      <CardV2
        style={{
          width: '100%',
          maxWidth: 560,
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: `0.5px solid ${t.borderLight}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: t.textPrimary }}>
              Edit Shift
            </div>
            <div style={{ fontSize: 12, color: t.textMuted, marginTop: 2 }}>
              {shift?.name} ({shift?.code})
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              ...btnGhostV2(),
              width: 32,
              height: 32,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 16,
            }}
          >
            ✕
          </button>
        </div>

        {/* Section Tabs */}
        <div
          style={{
            display: 'flex',
            borderBottom: `0.5px solid ${t.borderLight}`,
            padding: '0 20px',
            overflowX: 'auto',
          }}
        >
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              style={{
                padding: '12px 14px',
                background: 'none',
                border: 'none',
                borderBottom:
                  activeSection === section.id
                    ? `2px solid ${t.colors.blue?.text || '#3b82f6'}`
                    : '2px solid transparent',
                color: activeSection === section.id ? t.textPrimary : t.textMuted,
                fontSize: 12,
                fontWeight: activeSection === section.id ? 600 : 400,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              {section.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {activeSection === 'basic' && (
            <>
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
                  style={inputStyleV2()}
                />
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: t.textSecondary }}>
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={handleInputChange}
                  />
                  Active
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: t.textSecondary }}>
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={formData.isDefault}
                    onChange={handleInputChange}
                  />
                  Default Shift
                </label>
              </div>
            </>
          )}

          {activeSection === 'timing' && (
            <>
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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
            </>
          )}

          {activeSection === 'settings' && (
            <div style={{ fontSize: 13, color: t.textMuted }}>
              <p>Department and designation restrictions can be configured here.</p>
              <p style={{ marginTop: 8 }}>
                Currently, this shift is available to all departments and designations.
              </p>
              <p style={{ marginTop: 8 }}>
                Working days and weekend are determined per-employee by their
                profile's <strong>weekend type</strong> (Sunday off, or Saturday + Sunday off).
              </p>
            </div>
          )}

          {/* Message */}
          {message && (
            <div
              style={{
                marginTop: 16,
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: 12,
                background:
                  message.type === 'success'
                    ? t.colors.green?.bg
                    : t.colors.red?.bg,
                color:
                  message.type === 'success'
                    ? t.colors.green?.text
                    : t.colors.red?.text,
              }}
            >
              {message.text}
            </div>
          )}
        </form>

        {/* Footer */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: `0.5px solid ${t.borderLight}`,
            display: 'flex',
            gap: 12,
            justifyContent: 'flex-end',
          }}
        >
          <button onClick={onClose} style={btnGhostV2()}>
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              ...btnPrimaryV2(),
              opacity: submitting ? 0.5 : 1,
            }}
          >
            {submitting ? <SpinnerV2 size={14} /> : 'Save Changes'}
          </button>
        </div>
      </CardV2>
    </div>
  );
};

export default ShiftEditModal;