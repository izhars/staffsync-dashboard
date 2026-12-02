import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AttendanceApi from '../api/AttendanceApi';
import { AdminContext } from '../context/AdminContext';
import { useTheme } from '../context/ThemeContext';
import {
  BadgeV2,
  CardV2,
  GlobalStyles,
  GlobalStylesV2,
  IconChipV2,
  SectionLabelV2,
  SpinnerV2,
  btnGhostV2,
  btnPrimaryV2,
  font,
  getTheme,
  inputStyleV2,
  mono,
  selectStyleV2,
} from '../designSystem';

const MANAGER_AND_ABOVE = ['platform_superadmin', 'platform_admin', 'superadmin', 'hr_admin', 'manager'];

const statusTone = (status) =>
  ({ pending: 'amber', approved: 'green', rejected: 'red' }[status] || 'slate');

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
};

const formatDateInput = (val) => {
  if (!val) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(val))) return String(val);
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const formatTimeInput = (val, fallback = '09:30') => {
  if (!val) return fallback;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return fallback;
  const parts = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });
  return /^\d{2}:\d{2}$/.test(parts) ? parts : fallback;
};

const formatTimeDisplay = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
};

const calcHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return '—';
  const start = new Date(checkIn).getTime();
  const end = new Date(checkOut).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return '—';
  return `${((end - start) / 3600000).toFixed(2)} hrs`;
};

const unwrapPayload = (res) => (res?.data && res.data.success !== undefined ? res.data : res);

export default function AttendanceRegularizationScreen() {
  const { isDarkMode } = useTheme();
  const t = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const { user } = useContext(AdminContext);
  const canReview = MANAGER_AND_ABOVE.includes(String(user?.role || '').toLowerCase());

  const [activeTab, setActiveTab] = useState(canReview ? 'approvals' : 'my');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const [myRequests, setMyRequests] = useState([]);
  const [teamRequests, setTeamRequests] = useState([]);
  const [missedDays, setMissedDays] = useState([]);

  // Filters
  const [myStatusFilter, setMyStatusFilter] = useState('');
  const [teamStatusFilter, setTeamStatusFilter] = useState('pending');
  const [teamSearch, setTeamSearch] = useState('');

  // Submit Regularization Modal
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    checkInTime: '09:30',
    checkOutTime: '18:30',
    reason: '',
  });

  // Review Modal
  const [reviewTarget, setReviewTarget] = useState(null); // { reg, action: 'approved' | 'rejected' }
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const showToast = useCallback((tone, text) => {
    setToast({ tone, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      try {
        const now = new Date();
        const tasks = [
          AttendanceApi.getMyRegularizations(),
          AttendanceApi.getMyAttendance({ month: now.getMonth() + 1, year: now.getFullYear() }),
        ];
        if (canReview) {
          tasks.push(AttendanceApi.getAllRegularizations());
        }

        const results = await Promise.allSettled(tasks);
        const myRes = results[0].status === 'fulfilled' ? unwrapPayload(results[0].value) : null;
        const attRes = results[1].status === 'fulfilled' ? unwrapPayload(results[1].value) : null;
        const teamRes =
          canReview && results[2]?.status === 'fulfilled'
            ? unwrapPayload(results[2].value)
            : null;

        const myList = myRes?.regularizations || [];
        setMyRequests(myList);

        const attDays = attRes?.attendance || [];
        const pendingOrApprovedDates = new Set(
          myList
            .filter((r) => r.status === 'pending' || r.status === 'approved')
            .map((r) => formatDateInput(r.date))
        );
        const flagged = attDays.filter(
          (d) =>
            (d.missedCheckout || (d.checkIn?.time && !d.checkOut?.time && formatDateInput(d.date) !== formatDateInput(new Date()))) &&
            !pendingOrApprovedDates.has(formatDateInput(d.date))
        );
        setMissedDays(flagged);

        if (canReview) {
          setTeamRequests(teamRes?.regularizations || []);
        }
      } catch (err) {
        showToast('red', err.message || 'Failed to load regularization data');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [canReview, showToast]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const openNewRequest = (prefillDay = null) => {
    setFormError('');
    if (prefillDay) {
      setForm({
        date: formatDateInput(prefillDay.date),
        checkInTime: formatTimeInput(prefillDay.checkIn?.time, '09:30'),
        checkOutTime: '18:30',
        reason: 'Forgot to punch out at end of shift',
      });
    } else {
      setForm({
        date: new Date().toISOString().slice(0, 10),
        checkInTime: '09:30',
        checkOutTime: '18:30',
        reason: '',
      });
    }
    setShowRequestModal(true);
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.date || !form.checkInTime || !form.checkOutTime || !form.reason.trim()) {
      setFormError('Date, check-in time, check-out time, and reason are all required.');
      return;
    }

    setSubmitting(true);
    try {
      const requestedCheckIn = `${form.date}T${form.checkInTime}:00+05:30`;
      const requestedCheckOut = `${form.date}T${form.checkOutTime}:00+05:30`;
      const res = await AttendanceApi.requestRegularization({
        date: form.date,
        requestedCheckIn,
        requestedCheckOut,
        reason: form.reason.trim(),
      });
      const payload = unwrapPayload(res);
      if (!payload?.success) {
        setFormError(payload?.message || 'Failed to submit regularization request');
        setSubmitting(false);
        return;
      }
      setShowRequestModal(false);
      showToast('green', payload.message || 'Regularization request submitted');
      loadData(true);
    } catch (err) {
      setFormError(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewing(true);
    try {
      const res = await AttendanceApi.reviewRegularization(reviewTarget.reg._id, {
        status: reviewTarget.action,
        reviewRemarks: reviewRemarks.trim(),
      });
      const payload = unwrapPayload(res);
      if (!payload?.success) {
        showToast('red', payload?.message || 'Review action failed');
      } else {
        showToast('green', payload.message || `Request ${reviewTarget.action}`);
        setReviewTarget(null);
        setReviewRemarks('');
        loadData(true);
      }
    } catch (err) {
      showToast('red', err.message || 'Review action failed');
    } finally {
      setReviewing(false);
    }
  };

  const filteredMyRequests = useMemo(() => {
    return myRequests.filter((r) => !myStatusFilter || r.status === myStatusFilter);
  }, [myRequests, myStatusFilter]);

  const filteredTeamRequests = useMemo(() => {
    return teamRequests.filter((r) => {
      if (teamStatusFilter && r.status !== teamStatusFilter) return false;
      if (teamSearch.trim()) {
        const q = teamSearch.toLowerCase();
        const emp = r.employee || {};
        const name = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
        const hay = `${name} ${emp.employeeId || ''} ${emp.email || ''} ${r.reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [teamRequests, teamStatusFilter, teamSearch]);

  const stats = useMemo(
    () => ({
      missedCount: missedDays.length,
      myPending: myRequests.filter((r) => r.status === 'pending').length,
      myApproved: myRequests.filter((r) => r.status === 'approved').length,
      teamPending: teamRequests.filter((r) => r.status === 'pending').length,
    }),
    [missedDays, myRequests, teamRequests]
  );

  const thStyle = {
    textAlign: 'left',
    padding: '10px 12px',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: t.textMuted,
    borderBottom: `1px solid ${t.border}`,
    whiteSpace: 'nowrap',
  };

  const tdStyle = {
    padding: '11px 12px',
    fontSize: 13,
    color: t.textPrimary,
    borderBottom: `1px solid ${t.borderLight}`,
    verticalAlign: 'middle',
  };

  if (loading) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: t.pageBg }}>
        <SpinnerV2 size={32} isDark={isDarkMode} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: t.pageBg, color: t.textPrimary, padding: '24px 28px', fontFamily: font }}>
      <GlobalStyles />
      <GlobalStylesV2 />

      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconChipV2 isDark={isDarkMode} tone="blue" size={38}>⏱️</IconChipV2>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: t.textPrimary }}>
                Attendance Regularization
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: t.textSecondary }}>
                Correct missed punch-outs or attendance times and manage approval requests
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            style={{ ...btnGhostV2(isDarkMode), padding: '8px 14px', fontSize: 13 }}
          >
            {refreshing ? 'Refreshing…' : '↻ Refresh'}
          </button>
          <button
            type="button"
            onClick={() => openNewRequest(missedDays[0] || null)}
            style={{ ...btnPrimaryV2(isDarkMode), padding: '8px 16px', fontSize: 13 }}
          >
            + Request Regularization
          </button>
        </div>
      </div>

      {toast && (
        <div style={{ marginBottom: 16 }}>
          <BadgeV2 isDark={isDarkMode} tone={toast.tone} dot>
            {toast.text}
          </BadgeV2>
        </div>
      )}

      {/* Overview KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 20 }}>
        <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
          <SectionLabelV2 isDark={isDarkMode}>Missed Punch-Outs (This Month)</SectionLabelV2>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, marginTop: 6 }}>
            {stats.missedCount}
          </div>
          <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 4 }}>
            {stats.missedCount > 0 ? 'Unclosed shifts needing correction' : 'All shifts closed cleanly'}
          </div>
        </CardV2>

        <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
          <SectionLabelV2 isDark={isDarkMode}>My Pending Requests</SectionLabelV2>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, marginTop: 6 }}>
            {stats.myPending}
          </div>
          <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 4 }}>
            Awaiting manager / HR approval
          </div>
        </CardV2>

        <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
          <SectionLabelV2 isDark={isDarkMode}>My Approved Corrections</SectionLabelV2>
          <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, marginTop: 6 }}>
            {stats.myApproved}
          </div>
          <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 4 }}>
            Applied to attendance log
          </div>
        </CardV2>

        {canReview && (
          <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
            <SectionLabelV2 isDark={isDarkMode}>Team Pending Queue</SectionLabelV2>
            <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, marginTop: 6 }}>
              {stats.teamPending}
            </div>
            <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 4 }}>
              Requests awaiting review
            </div>
          </CardV2>
        )}
      </div>

      {/* Missed Punch-Out Quick Action Banner */}
      {missedDays.length > 0 && (
        <CardV2
          isDark={isDarkMode}
          style={{
            padding: 16,
            marginBottom: 20,
            border: `1px solid ${isDarkMode ? '#92400e' : '#f59e0b'}`,
            background: isDarkMode ? 'rgba(180, 83, 9, 0.14)' : '#fffbeb',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: isDarkMode ? '#fbbf24' : '#92400e' }}>
                ⚠️ You have {missedDays.length} day(s) with a missed punch-out
              </div>
              <div style={{ fontSize: 12.5, color: t.textSecondary, marginTop: 2 }}>
                Submit a regularization request with your actual check-out time to update your working hours.
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {missedDays.slice(0, 3).map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => openNewRequest(day)}
                  style={{
                    ...btnPrimaryV2(isDarkMode),
                    padding: '6px 12px',
                    fontSize: 12,
                  }}
                >
                  Fix {formatDate(day.date)} (In: {day.checkInTimeFormatted || formatTimeDisplay(day.checkIn?.time)})
                </button>
              ))}
            </div>
          </div>
        </CardV2>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, borderBottom: `1px solid ${t.border}`, paddingBottom: 10 }}>
        {canReview && (
          <button
            type="button"
            onClick={() => setActiveTab('approvals')}
            style={{
              ...(activeTab === 'approvals' ? btnPrimaryV2(isDarkMode) : btnGhostV2(isDarkMode)),
              padding: '7px 14px',
              fontSize: 13,
            }}
          >
            Team Approvals {stats.teamPending > 0 ? `(${stats.teamPending})` : ''}
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('my')}
          style={{
            ...(activeTab === 'my' ? btnPrimaryV2(isDarkMode) : btnGhostV2(isDarkMode)),
            padding: '7px 14px',
            fontSize: 13,
          }}
        >
          My Requests ({myRequests.length})
        </button>
      </div>

      {/* Team Approvals Table */}
      {activeTab === 'approvals' && canReview && (
        <CardV2 isDark={isDarkMode} style={{ padding: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <SectionLabelV2 isDark={isDarkMode}>Regularization Review Queue</SectionLabelV2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input
                type="text"
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                placeholder="Search employee name, ID, reason..."
                style={{ ...inputStyleV2(isDarkMode), width: 240, height: 36, fontSize: 13 }}
              />
              <select
                value={teamStatusFilter}
                onChange={(e) => setTeamStatusFilter(e.target.value)}
                style={{ ...selectStyleV2(isDarkMode), width: 150, height: 36, fontSize: 13 }}
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Employee</th>
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Requested Punch</th>
                  <th style={thStyle}>Hours</th>
                  <th style={thStyle}>Reason</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Actions / Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeamRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ ...tdStyle, textAlign: 'center', padding: 32, color: t.textSecondary }}>
                      No regularization requests match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredTeamRequests.map((reg) => {
                    const emp = reg.employee || {};
                    const empName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Employee';
                    return (
                      <tr key={reg._id}>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: 600 }}>{empName}</div>
                          <div style={{ fontSize: 11.5, color: t.textMuted, fontFamily: mono }}>
                            {emp.employeeId || emp.email || '—'}
                          </div>
                        </td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatDate(reg.date)}</td>
                        <td style={{ ...tdStyle, whiteSpace: 'nowrap', fontFamily: mono, fontSize: 12 }}>
                          {formatTimeDisplay(reg.requestedCheckIn)} → {formatTimeDisplay(reg.requestedCheckOut)}
                        </td>
                        <td style={{ ...tdStyle, fontFamily: mono, fontSize: 12 }}>
                          {calcHours(reg.requestedCheckIn, reg.requestedCheckOut)}
                        </td>
                        <td style={{ ...tdStyle, maxWidth: 260 }}>{reg.reason}</td>
                        <td style={tdStyle}>
                          <BadgeV2 isDark={isDarkMode} tone={statusTone(reg.status)} dot>
                            {reg.status}
                          </BadgeV2>
                        </td>
                        <td style={tdStyle}>
                          {reg.status === 'pending' ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewRemarks('');
                                  setReviewTarget({ reg, action: 'approved' });
                                }}
                                style={{
                                  ...btnPrimaryV2(isDarkMode),
                                  padding: '5px 10px',
                                  fontSize: 12,
                                  background: '#16a34a',
                                }}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewRemarks('');
                                  setReviewTarget({ reg, action: 'rejected' });
                                }}
                                style={{
                                  ...btnGhostV2(isDarkMode),
                                  padding: '5px 10px',
                                  fontSize: 12,
                                  color: '#ef4444',
                                  borderColor: '#ef4444',
                                }}
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <div style={{ fontSize: 12, color: t.textSecondary }}>
                              {reg.reviewRemarks || 'Reviewed'}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardV2>
      )}

      {/* My Regularization Requests */}
      {activeTab === 'my' && (
        <CardV2 isDark={isDarkMode} style={{ padding: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <SectionLabelV2 isDark={isDarkMode}>My Regularization History</SectionLabelV2>
            <select
              value={myStatusFilter}
              onChange={(e) => setMyStatusFilter(e.target.value)}
              style={{ ...selectStyleV2(isDarkMode), width: 160, height: 36, fontSize: 13 }}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Check-In</th>
                  <th style={thStyle}>Check-Out</th>
                  <th style={thStyle}>Work Hours</th>
                  <th style={thStyle}>Reason</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Reviewer Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredMyRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ ...tdStyle, textAlign: 'center', padding: 32, color: t.textSecondary }}>
                      No regularization requests found. Click "+ Request Regularization" to correct a missed punch-out.
                    </td>
                  </tr>
                ) : (
                  filteredMyRequests.map((reg) => (
                    <tr key={reg._id}>
                      <td style={{ ...tdStyle, whiteSpace: 'nowrap', fontWeight: 600 }}>{formatDate(reg.date)}</td>
                      <td style={{ ...tdStyle, fontFamily: mono, fontSize: 12 }}>{formatTimeDisplay(reg.requestedCheckIn)}</td>
                      <td style={{ ...tdStyle, fontFamily: mono, fontSize: 12 }}>{formatTimeDisplay(reg.requestedCheckOut)}</td>
                      <td style={{ ...tdStyle, fontFamily: mono, fontSize: 12 }}>
                        {calcHours(reg.requestedCheckIn, reg.requestedCheckOut)}
                      </td>
                      <td style={{ ...tdStyle, maxWidth: 280 }}>{reg.reason}</td>
                      <td style={tdStyle}>
                        <BadgeV2 isDark={isDarkMode} tone={statusTone(reg.status)} dot>
                          {reg.status}
                        </BadgeV2>
                      </td>
                      <td style={{ ...tdStyle, fontSize: 12.5, color: t.textSecondary }}>
                        {reg.reviewRemarks || (reg.reviewedBy ? `Reviewed by ${reg.reviewedBy.firstName || 'Manager'}` : '—')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardV2>
      )}

      {/* Submit Request Modal */}
      {showRequestModal && (
        <div
          onClick={() => !submitting && setShowRequestModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 440,
              background: t.cardBg,
              color: t.textPrimary,
              borderRadius: 16,
              padding: 24,
              border: `1px solid ${t.border}`,
              boxShadow: '0 20px 45px rgba(0,0,0,0.25)',
            }}
          >
            <h2 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700 }}>
              Submit Attendance Regularization
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 12.5, color: t.textSecondary }}>
              Provide your actual check-in and check-out times for approval.
            </p>

            {formError && (
              <div style={{ marginBottom: 12 }}>
                <BadgeV2 isDark={isDarkMode} tone="red">{formError}</BadgeV2>
              </div>
            )}

            <form onSubmit={handleSubmitRequest}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                  Date
                </label>
                <input
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  style={inputStyleV2(isDarkMode)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                    Check-In Time (IST)
                  </label>
                  <input
                    type="time"
                    value={form.checkInTime}
                    onChange={(e) => setForm((f) => ({ ...f, checkInTime: e.target.value }))}
                    style={inputStyleV2(isDarkMode)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                    Check-Out Time (IST)
                  </label>
                  <input
                    type="time"
                    value={form.checkOutTime}
                    onChange={(e) => setForm((f) => ({ ...f, checkOutTime: e.target.value }))}
                    style={inputStyleV2(isDarkMode)}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                  Reason
                </label>
                <textarea
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="e.g. Forgot to punch out after client call at 6:30 PM"
                  style={{ ...inputStyleV2(isDarkMode), height: 'auto', padding: '10px 12px', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  disabled={submitting}
                  style={{ ...btnGhostV2(isDarkMode), padding: '8px 14px', fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ ...btnPrimaryV2(isDarkMode), padding: '8px 16px', fontSize: 13 }}
                >
                  {submitting ? 'Submitting…' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Confirmation Modal */}
      {reviewTarget && (
        <div
          onClick={() => !reviewing && setReviewTarget(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              background: t.cardBg,
              color: t.textPrimary,
              borderRadius: 16,
              padding: 24,
              border: `1px solid ${t.border}`,
              boxShadow: '0 20px 45px rgba(0,0,0,0.25)',
            }}
          >
            <h2 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 700 }}>
              {reviewTarget.action === 'approved' ? 'Approve Regularization' : 'Reject Regularization'}
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: t.textSecondary }}>
              {formatDate(reviewTarget.reg.date)} · {formatTimeDisplay(reviewTarget.reg.requestedCheckIn)} →{' '}
              {formatTimeDisplay(reviewTarget.reg.requestedCheckOut)}
            </p>

            <form onSubmit={handleConfirmReview}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                  Remarks (Optional)
                </label>
                <textarea
                  rows={3}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder="Optional note for employee..."
                  style={{ ...inputStyleV2(isDarkMode), height: 'auto', padding: '10px 12px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  disabled={reviewing}
                  style={{ ...btnGhostV2(isDarkMode), padding: '8px 14px', fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewing}
                  style={{
                    ...btnPrimaryV2(isDarkMode),
                    padding: '8px 16px',
                    fontSize: 13,
                    background: reviewTarget.action === 'approved' ? '#16a34a' : '#dc2626',
                  }}
                >
                  {reviewing ? 'Saving…' : reviewTarget.action === 'approved' ? 'Confirm Approve' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
