import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AttendanceApi from '../api/AttendanceApi';
import EmployeesApi from '../api/EmployeesApi';
import { AdminContext } from '../context/AdminContext';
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
const HR_AND_ABOVE = ['platform_superadmin', 'platform_admin', 'superadmin', 'hr_admin'];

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
  const isDarkMode = false;
  const t = useMemo(() => getTheme(false), []);
  const { user } = useContext(AdminContext);
  const canReview = MANAGER_AND_ABOVE.includes(String(user?.role || '').toLowerCase());
  const canDirectRegularize = HR_AND_ABOVE.includes(String(user?.role || '').toLowerCase());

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

  // Review Modal
  const [reviewTarget, setReviewTarget] = useState(null); // { reg, action: 'approved' | 'rejected' }
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // Direct HR/Admin Regularization Modal (any date)
  const [directOpen, setDirectOpen] = useState(false);
  const [employeesList, setEmployeesList] = useState([]);
  const [empSearch, setEmpSearch] = useState('');
  const [debouncedEmpSearch, setDebouncedEmpSearch] = useState('');
  const [empPage, setEmpPage] = useState(1);
  const [empTotalPages, setEmpTotalPages] = useState(1);
  const [empTotal, setEmpTotal] = useState(0);
  const [empLoading, setEmpLoading] = useState(false);
  const [selectedEmpLabel, setSelectedEmpLabel] = useState('');
  const [directForm, setDirectForm] = useState({
    employeeId: '',
    date: new Date().toISOString().slice(0, 10),
    checkIn: '09:30',
    checkOut: '18:30',
    reason: '',
  });
  const [directSubmitting, setDirectSubmitting] = useState(false);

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

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedEmpSearch(empSearch);
      setEmpPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [empSearch]);

  useEffect(() => {
    if (!canDirectRegularize || !directOpen) return;
    let cancelled = false;
    setEmpLoading(true);
    EmployeesApi.getAllEmployees({
      page: empPage,
      limit: 10,
      search: debouncedEmpSearch,
    })
      .then((res) => {
        if (cancelled) return;
        if (res?.success && Array.isArray(res.employees)) {
          setEmployeesList(res.employees);
          setEmpTotalPages(Math.max(1, res.totalPages || 1));
          setEmpTotal(res.totalEmployees ?? res.employees.length);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setEmpLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canDirectRegularize, directOpen, empPage, debouncedEmpSearch]);

  const handleDirectRegularize = async (e) => {
    e.preventDefault();
    if (!directForm.employeeId || !directForm.date || !directForm.reason.trim()) {
      showToast('red', 'Employee, date, and reason are required');
      return;
    }
    setDirectSubmitting(true);
    try {
      const res = await AttendanceApi.adminRegularize({
        employeeId: directForm.employeeId,
        date: directForm.date,
        requestedCheckIn: directForm.checkIn || undefined,
        requestedCheckOut: directForm.checkOut || undefined,
        reason: directForm.reason.trim(),
      });
      const payload = unwrapPayload(res);
      if (!payload?.success) {
        showToast('red', payload?.message || 'Failed to regularize attendance');
      } else {
        showToast('green', payload.message || 'Attendance regularized');
        setDirectOpen(false);
        setDirectForm((p) => ({ ...p, reason: '' }));
        loadData(true);
      }
    } catch (err) {
      showToast('red', err.message || 'Failed to regularize attendance');
    } finally {
      setDirectSubmitting(false);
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
                Review and approve regularization requests and track history (submitted via SCAIL HRMS mobile app)
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {canDirectRegularize && (
            <button
              type="button"
              onClick={() => setDirectOpen(true)}
              style={{ ...btnPrimaryV2(isDarkMode), padding: '8px 14px', fontSize: 13 }}
            >
              + Regularize Any Date
            </button>
          )}
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            style={{ ...btnGhostV2(isDarkMode), padding: '8px 14px', fontSize: 13 }}
          >
            {refreshing ? 'Refreshing…' : '↻ Refresh'}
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
                Please submit regularization requests from the SCAIL HRMS mobile app to update your working hours.
              </div>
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

      {directOpen && (
        <div
          onClick={() => !directSubmitting && setDirectOpen(false)}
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
              maxWidth: 460,
              background: t.cardBg,
              color: t.textPrimary,
              borderRadius: 16,
              padding: 24,
              border: `1px solid ${t.border}`,
              boxShadow: '0 20px 45px rgba(0,0,0,0.25)',
            }}
          >
            <h2 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700 }}>
              Direct HR / Admin Regularization
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 12.5, color: t.textSecondary }}>
              Regularize absent or missed punches for any past or current date (no 15-day limit).
            </p>
            <form onSubmit={handleDirectRegularize}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 600, color: t.textSecondary }}>
                    Employee * {selectedEmpLabel ? `— Selected: ${selectedEmpLabel}` : ''}
                  </label>
                  <span style={{ fontSize: 11, color: t.textMuted, fontFamily: mono }}>
                    {empTotal} found
                  </span>
                </div>
                <input
                  type="text"
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Search employee by name, ID, or designation..."
                  style={{ ...inputStyleV2(false), marginBottom: 8 }}
                />
                <div
                  style={{
                    maxHeight: 170,
                    overflowY: 'auto',
                    border: `1px solid ${t.border}`,
                    borderRadius: 10,
                    background: '#fafafa',
                  }}
                >
                  {empLoading ? (
                    <div style={{ padding: 14, textAlign: 'center', fontSize: 12, color: t.textSecondary }}>
                      Loading employees…
                    </div>
                  ) : employeesList.length === 0 ? (
                    <div style={{ padding: 14, textAlign: 'center', fontSize: 12, color: t.textSecondary }}>
                      No employees match your search
                    </div>
                  ) : (
                    employeesList.map((emp) => {
                      const isSelected = directForm.employeeId === emp._id;
                      const labelText = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() + ` (${emp.employeeId})`;
                      return (
                        <button
                          key={emp._id}
                          type="button"
                          onClick={() => {
                            setDirectForm((p) => ({ ...p, employeeId: emp._id }));
                            setSelectedEmpLabel(labelText);
                          }}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px 12px',
                            border: 'none',
                            borderBottom: `1px solid ${t.borderLight}`,
                            background: isSelected ? '#eef2ff' : 'transparent',
                            color: isSelected ? '#3730a3' : t.textPrimary,
                            fontWeight: isSelected ? 700 : 500,
                            fontSize: 12.5,
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span>{labelText}</span>
                          <span style={{ fontSize: 11, color: t.textSecondary }}>{emp.designation || ''}</span>
                        </button>
                      );
                    })
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                  <button
                    type="button"
                    disabled={empPage <= 1 || empLoading}
                    onClick={() => setEmpPage((p) => Math.max(1, p - 1))}
                    style={{ ...btnGhostV2(false), padding: '4px 10px', fontSize: 11.5, opacity: empPage <= 1 ? 0.5 : 1 }}
                  >
                    Prev
                  </button>
                  <span style={{ fontSize: 11.5, color: t.textSecondary, fontFamily: mono }}>
                    Page {empPage} of {empTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={empPage >= empTotalPages || empLoading}
                    onClick={() => setEmpPage((p) => Math.min(empTotalPages, p + 1))}
                    style={{ ...btnGhostV2(false), padding: '4px 10px', fontSize: 11.5, opacity: empPage >= empTotalPages ? 0.5 : 1 }}
                  >
                    Next
                  </button>
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                  Date *
                </label>
                <input
                  type="date"
                  required
                  max={new Date().toISOString().slice(0, 10)}
                  value={directForm.date}
                  onChange={(e) => setDirectForm((p) => ({ ...p, date: e.target.value }))}
                  style={inputStyleV2(isDarkMode)}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                    Check-In Time
                  </label>
                  <input
                    type="time"
                    value={directForm.checkIn}
                    onChange={(e) => setDirectForm((p) => ({ ...p, checkIn: e.target.value }))}
                    style={inputStyleV2(isDarkMode)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                    Check-Out Time
                  </label>
                  <input
                    type="time"
                    value={directForm.checkOut}
                    onChange={(e) => setDirectForm((p) => ({ ...p, checkOut: e.target.value }))}
                    style={inputStyleV2(isDarkMode)}
                  />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 5, color: t.textSecondary }}>
                  Reason *
                </label>
                <textarea
                  rows={2}
                  required
                  value={directForm.reason}
                  onChange={(e) => setDirectForm((p) => ({ ...p, reason: e.target.value }))}
                  placeholder="Reason for HR regularization..."
                  style={{ ...inputStyleV2(isDarkMode), height: 'auto', padding: '10px 12px' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setDirectOpen(false)}
                  disabled={directSubmitting}
                  style={{ ...btnGhostV2(isDarkMode), padding: '8px 14px', fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={directSubmitting}
                  style={{ ...btnPrimaryV2(isDarkMode), padding: '8px 16px', fontSize: 13 }}
                >
                  {directSubmitting ? 'Saving…' : 'Regularize Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
