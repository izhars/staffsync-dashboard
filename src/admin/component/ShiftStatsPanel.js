// src/components/ShiftStatsPanel.jsx
import React, { useState, useEffect } from 'react';
import {
  getTheme,
  CardV2,
  SectionLabelV2,
  BadgeV2,
  IconChipV2,
  StatRowV2,
  SkeletonV2,
  btnGhostV2,
  mono,
} from '../designSystem';
import shiftApi from '../api/ShiftApi';

const ShiftStatsPanel = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const t = getTheme();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await shiftApi.getShiftStats();
      if (result?.success) {
        setStats(result.data);
      } else {
        throw new Error(result?.message || 'Failed to load stats');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <CardV2 style={{ padding: 16 }}>
        <SkeletonV2 width="40%" height={16} style={{ marginBottom: 12 }} />
        <SkeletonV2 width="100%" height={60} style={{ marginBottom: 8 }} />
        <SkeletonV2 width="100%" height={60} />
      </CardV2>
    );
  }

  if (error) {
    return (
      <CardV2 style={{ padding: 16, textAlign: 'center' }}>
        <div style={{ color: t.colors.red?.text, fontSize: 12, marginBottom: 8 }}>
          ⚠️ {error}
        </div>
        <button onClick={fetchStats} style={btnGhostV2()}>
          Retry
        </button>
      </CardV2>
    );
  }

  const totalAssigned = stats?.shifts?.reduce((sum, s) => sum + s.assignedEmployees, 0) || 0;

  return (
    <CardV2 style={{ padding: 16 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <SectionLabelV2 style={{ marginBottom: 0 }}>
          Shift Statistics
        </SectionLabelV2>
        <button onClick={fetchStats} style={{ ...btnGhostV2(), fontSize: 11 }}>
          ↻ Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 8,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            background: t.bgSubtle,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 700, color: t.textPrimary }}>
            {stats?.totalShifts || 0}
          </div>
          <div style={{ fontSize: 10, color: t.textMuted, textTransform: 'uppercase' }}>
            Total Shifts
          </div>
        </div>
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            background: t.bgSubtle,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 700, color: t.textPrimary }}>
            {totalAssigned}
          </div>
          <div style={{ fontSize: 10, color: t.textMuted, textTransform: 'uppercase' }}>
            Assigned
          </div>
        </div>
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            background: stats?.unassignedEmployees > 0 ? t.colors.amber?.bg : t.bgSubtle,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: stats?.unassignedEmployees > 0 ? t.colors.amber?.text : t.textPrimary,
            }}
          >
            {stats?.unassignedEmployees || 0}
          </div>
          <div style={{ fontSize: 10, color: t.textMuted, textTransform: 'uppercase' }}>
            Unassigned
          </div>
        </div>
      </div>

      {/* Shift Breakdown */}
      {stats?.shifts?.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {stats.shifts.map((shift) => (
            <div
              key={shift.shiftId}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: 8,
                background: t.bgSubtle,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconChipV2 tone="blue" size={32}>
                  🕒
                </IconChipV2>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13,
                      fontWeight: 500,
                      color: t.textPrimary,
                    }}
                  >
                    <span>{shift.name}</span>

                    {shift.isDefault && (
                      <BadgeV2 tone="green">
                        Default
                      </BadgeV2>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      color: t.textMuted,
                      fontFamily: mono,
                    }}
                  >
                    {shift.timing} • {shift.code}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: t.textPrimary }}>
                  {shift.assignedEmployees}
                </div>
                <div style={{ fontSize: 10, color: t.textMuted }}>employees</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: 20, color: t.textMuted, fontSize: 12 }}>
          No shift data available
        </div>
      )}
    </CardV2>
  );
};

export default ShiftStatsPanel;