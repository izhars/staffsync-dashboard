import React, { useState, useEffect, useCallback } from 'react';
import { EmployeesApi } from '../api';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, PRIMARY, font, mono, btnGhost, btnPrimary, inputStyle,
} from '../designSystem';

const FIELD_LABELS = {
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'Email Address',
  phone: 'Phone Number',
  gender: 'Gender',
  dateOfBirth: 'Date of Birth',
  maritalStatus: 'Marital Status',
  marriageAnniversary: 'Marriage Anniversary',
  spouseDetails: 'Spouse Details',
  bloodGroup: 'Blood Group',
  address: 'Address',
  emergencyContact: 'Emergency Contact',
};

const normalizeComparable = (field, val) => {
  if (val === null || val === undefined) return '';
  if ((field === 'dateOfBirth' || field === 'marriageAnniversary') && typeof val === 'string') {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? val.trim() : d.toISOString().slice(0, 10);
  }
  return String(val).trim();
};

const getChangedEntries = (changes = {}, prev = {}) => {
  const rows = [];
  for (const [field, newVal] of Object.entries(changes)) {
    const oldVal = prev[field];
    if (newVal && typeof newVal === 'object' && !Array.isArray(newVal)) {
      const oldObj = oldVal && typeof oldVal === 'object' ? oldVal : {};
      const diffNew = {};
      const diffOld = {};
      for (const [k, v] of Object.entries(newVal)) {
        if (normalizeComparable(k, v) !== normalizeComparable(k, oldObj[k])) {
          diffNew[k] = v;
          diffOld[k] = oldObj[k];
        }
      }
      if (Object.keys(diffNew).length > 0) {
        rows.push([field, diffOld, diffNew]);
      }
    } else if (normalizeComparable(field, newVal) !== normalizeComparable(field, oldVal)) {
      rows.push([field, oldVal, newVal]);
    }
  }
  return rows;
};

const formatDiffValue = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'object') {
    const entries = Object.entries(val).filter(([, v]) => v !== null && v !== undefined && v !== '');
    if (entries.length === 0) return '—';
    return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
  }
  return String(val);
};

const ProfileRequestsScreen = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [pendingCount, setPendingCount] = useState(0);
  const [reviewingId, setReviewingId] = useState(null);
  const [remarksById, setRemarksById] = useState({});

  const fetchRequests = useCallback(async (statusOverride) => {
    setLoading(true);
    setError('');
    try {
      const targetStatus = statusOverride !== undefined ? statusOverride : statusFilter;
      const res = await EmployeesApi.getProfileUpdateRequests({ status: targetStatus });
      if (!res?.success) {
        throw new Error(res?.message || 'Failed to load profile update requests');
      }
      setRequests(res.requests || []);
      if (typeof res.pendingCount === 'number') {
        setPendingCount(res.pendingCount);
      }
    } catch (err) {
      setError(err.message || 'Failed to load profile update requests');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchRequests(statusFilter);
  }, [fetchRequests, statusFilter]);

  const handleReview = async (requestId, action) => {
    setReviewingId(requestId);
    try {
      const remarks = remarksById[requestId] || '';
      const res = await EmployeesApi.reviewProfileUpdateRequest(requestId, { action, remarks });
      if (res?.success) {
        await fetchRequests(statusFilter);
      } else {
        alert(res?.message || `Failed to ${action} request`);
      }
    } catch (err) {
      alert(err.message || `Error trying to ${action} request`);
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: '12px 12px 0',
        }}
      >
        <div
          style={{
            background: '#fff',
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="blue" size={28}>📝</IconChip>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Profile Update Requests</span>
                  {pendingCount > 0 && (
                    <Badge tone="amber">{pendingCount} pending</Badge>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Review and confirm employee basic detail changes submitted from the mobile app
                </div>
              </div>
            </div>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => fetchRequests(statusFilter)}>
              Refresh
            </button>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          {['pending', 'approved', 'rejected', 'all'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '7px 16px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                border: statusFilter === st ? `1px solid ${PRIMARY}` : '1px solid #e5e7eb',
                background: statusFilter === st ? PRIMARY : '#fff',
                color: statusFilter === st ? '#fff' : '#4b5563',
                textTransform: 'capitalize',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        {loading ? (
          <Card style={{ padding: 48, display: 'flex', justifyContent: 'center' }}>
            <Spinner size={26} />
          </Card>
        ) : error ? (
          <Card style={{ padding: 28, textAlign: 'center', color: '#dc2626', fontSize: 13.5 }}>
            {error}
          </Card>
        ) : requests.length === 0 ? (
          <Card style={{ padding: 48, textAlign: 'center', color: '#9ca3af', fontSize: 13.5 }}>
            No {statusFilter === 'all' ? '' : statusFilter} profile update requests found.
          </Card>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {requests.map((req) => {
              const emp = req.employee || {};
              const empName = [emp.firstName, emp.lastName].filter(Boolean).join(' ') || emp.employeeId || 'Employee';
              const changes = req.requestedChanges || {};
              const prev = req.previousValues || {};
              const isBusy = reviewingId === req._id;
              const reviewer = req.reviewedBy
                ? [req.reviewedBy.firstName, req.reviewedBy.lastName].filter(Boolean).join(' ') || req.reviewedBy.employeeId
                : null;

              return (
                <Card key={req._id} style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <IconChip tone="blue" size={36}>{(empName.charAt(0) || 'E').toUpperCase()}</IconChip>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: '#1a1d29' }}>
                          {empName}
                          {emp.employeeId && (
                            <span style={{ marginLeft: 8, fontSize: 12, color: '#6b7280', fontFamily: mono, fontWeight: 500 }}>
                              {emp.employeeId}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>
                          Submitted {req.createdAt ? new Date(req.createdAt).toLocaleString() : '—'}
                          {emp.designation ? ` · ${emp.designation}` : ''}
                        </div>
                      </div>
                    </div>
                    <Badge tone={req.status === 'approved' ? 'green' : req.status === 'rejected' ? 'red' : 'amber'}>
                      {req.status}
                    </Badge>
                  </div>

                  <div style={{ display: 'grid', gap: 8 }}>
                    {getChangedEntries(changes, prev).map(([field, oldVal, newVal]) => (
                      <div
                        key={field}
                        style={{
                          background: '#f9fafb',
                          border: '0.5px solid #e5e7eb',
                          borderRadius: 10,
                          padding: '10px 14px',
                          display: 'grid',
                          gridTemplateColumns: '160px 1fr 1fr',
                          gap: 12,
                          alignItems: 'center',
                          fontSize: 13,
                        }}
                      >
                        <div style={{ fontWeight: 600, color: '#374151' }}>{FIELD_LABELS[field] || field}</div>
                        <div style={{ color: '#6b7280' }}>
                          <span style={{ fontSize: 10.5, textTransform: 'uppercase', color: '#9ca3af', display: 'block', marginBottom: 2 }}>
                            Current
                          </span>
                          {formatDiffValue(oldVal)}
                        </div>
                        <div style={{ color: '#111827', fontWeight: 600 }}>
                          <span style={{ fontSize: 10.5, textTransform: 'uppercase', color: PRIMARY, display: 'block', marginBottom: 2 }}>
                            Requested
                          </span>
                          {formatDiffValue(newVal)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {req.status === 'pending' ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 14 }}>
                      <input
                        type="text"
                        placeholder="Optional HR remarks..."
                        value={remarksById[req._id] || ''}
                        onChange={(e) => setRemarksById((p) => ({ ...p, [req._id]: e.target.value }))}
                        style={{ ...inputStyle, flex: 1, minWidth: 220, padding: '8px 12px', fontSize: 13 }}
                      />
                      <button
                        className="ds-btn-primary"
                        disabled={isBusy}
                        onClick={() => handleReview(req._id, 'approve')}
                        style={{ ...btnPrimary, background: '#16a34a', padding: '8px 16px', fontSize: 13 }}
                      >
                        {isBusy ? 'Processing...' : 'Approve & Apply'}
                      </button>
                      <button
                        className="ds-btn-ghost"
                        disabled={isBusy}
                        onClick={() => handleReview(req._id, 'reject')}
                        style={{ ...btnGhost, color: '#dc2626', borderColor: '#fecaca', padding: '8px 16px', fontSize: 13 }}
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <div style={{ marginTop: 10, fontSize: 12, color: '#6b7280', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      {reviewer && <span>Reviewed by: <strong>{reviewer}</strong></span>}
                      {req.reviewedAt && <span>at {new Date(req.reviewedAt).toLocaleString()}</span>}
                      {req.reviewRemarks && <span>· Remarks: {req.reviewRemarks}</span>}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default ProfileRequestsScreen;
