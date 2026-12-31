// src/pages/AllEmployees.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import { EmployeesApi, AuthApi, DepartmentsApi } from '../api';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner, Skeleton,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono, btnGhost, btnPrimary, inputStyle, selectStyle,
} from '../designSystem';

const toneFor = {
  active: 'green', inactive: 'red', pending: 'amber',
};

const AllEmployees = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterDesignation, setFilterDesignation] = useState('');
  const [debouncedDesignation, setDebouncedDesignation] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [departmentsList, setDepartmentsList] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [serverStats, setServerStats] = useState(null);
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [managers, setManagers] = useState([]);
  const [managersLoading, setManagersLoading] = useState(false);
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const [profileRequests, setProfileRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [requestStatusFilter, setRequestStatusFilter] = useState('pending');
  const [reviewingRequestId, setReviewingRequestId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedDesignation(filterDesignation);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [filterDesignation]);

  useEffect(() => {
    DepartmentsApi.fetchDepartments()
      .then((res) => {
        if (res?.success && Array.isArray(res.departments)) {
          setDepartmentsList(res.departments);
        } else if (Array.isArray(res?.data)) {
          setDepartmentsList(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await EmployeesApi.getAllEmployees({
        page,
        limit,
        search: debouncedSearch,
        designation: debouncedDesignation,
        status: filterStatus,
        department: filterDepartment,
      });
      if (!res.success) throw new Error(res.message || 'Failed to fetch employees');
      setEmployees(res.employees || []);
      setTotalPages(Math.max(1, res.totalPages || 1));
      setTotalEmployees(res.totalEmployees ?? (res.employees?.length || 0));
      if (res.stats) setServerStats(res.stats);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError(err.message || 'Failed to fetch employees');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, debouncedDesignation, filterStatus, filterDepartment]);

  const fetchManagers = async () => {
    setManagersLoading(true);
    try {
      const res = await AuthApi.getManagers();
      if (res.success) {
        // Match HRCreateEmployee: managers come back under `data`
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.managers)   // fallback if backend ever returns this key
            ? res.managers
            : [];
        setManagers(list);
      } else {
        console.error('Failed to load managers:', res.message);
        setManagers([]);
      }
    } catch (err) {
      console.error(err);
      setManagers([]);
    } finally {
      setManagersLoading(false);
    }
  };

  const getEmployeeName = (employee) => {
    if (!employee) return 'N/A';

    return (
      employee.fullName ||
      [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
      employee.name ||
      'N/A'
    );
  };

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const fetchProfileRequests = useCallback(async (statusOverride) => {
    setRequestsLoading(true);
    try {
      const statusToFetch = statusOverride !== undefined ? statusOverride : requestStatusFilter;
      const res = await EmployeesApi.getProfileUpdateRequests({ status: statusToFetch });
      if (res?.success) {
        setProfileRequests(res.requests || []);
        if (typeof res.pendingCount === 'number') {
          setPendingRequestsCount(res.pendingCount);
        }
      }
    } catch (err) {
      console.error('Error fetching profile update requests:', err);
    } finally {
      setRequestsLoading(false);
    }
  }, [requestStatusFilter]);

  useEffect(() => {
    fetchProfileRequests('pending');
  }, [fetchProfileRequests]);

  const handleReviewProfileRequest = async (requestId, action, remarks = '') => {
    setReviewingRequestId(requestId);
    try {
      const res = await EmployeesApi.reviewProfileUpdateRequest(requestId, { action, remarks });
      if (res?.success) {
        await fetchProfileRequests(requestStatusFilter);
        if (action === 'approve') {
          fetchEmployees();
        }
      } else {
        alert(res?.message || `Failed to ${action} request`);
      }
    } catch (err) {
      alert(err.message || `Error trying to ${action} request`);
    } finally {
      setReviewingRequestId(null);
    }
  };

  const handleRowClick = (employee) => {
    if (!employee?._id) return;
    navigate(`/admin/employee/${employee._id}`, { state: { employee } });
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedEmployee(null);
  };

  const handleResetDevice = async (e, employeeId, fullName) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to reset ${fullName}'s device?`)) return;
    setActionLoading(`reset-${employeeId}`);
    try {
      const res = await AuthApi.resetDevice(employeeId);
      if (res.success) {
        // Build the patch from what the SERVER says changed.
        // If the API returns the updated employee, prefer that.
        const serverEmployee = res.employee || res.data || null;

        setEmployees((prev) =>
          prev.map((emp) => {
            if (emp._id !== employeeId) return emp;

            if (serverEmployee) {
              // Merge only the fields the server actually returned
              return { ...emp, ...serverEmployee };
            }

            // Fallback: only clear device fields — DO NOT touch isVerified
            // unless you know the backend clears it.
            return { ...emp, deviceId: null, lastLoginDevice: null };
          })
        );

        // Keep modal in sync the same way
        setSelectedEmployee((prev) => {
          if (!prev || prev._id !== employeeId) return prev;
          if (serverEmployee) return { ...prev, ...serverEmployee };
          return { ...prev, deviceId: null, lastLoginDevice: null };
        });

        alert(`${fullName}'s device has been reset.`);
      } else {
        alert(`Failed: ${res.message}`);
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleVerify = async (employee) => {
    const newVerifiedStatus = !employee.isVerified;
    setActionLoading(`verify-${employee._id}`);
    try {
      const result = await AuthApi.toggleVerification(employee._id, newVerifiedStatus);
      if (result.success) {
        setEmployees((prev) => prev.map((emp) => (emp._id === employee._id ? { ...emp, isVerified: newVerifiedStatus } : emp)));
      } else {
        alert(`Failed to update verification: ${result.message}`);
      }
    } catch (error) {
      console.error('Error updating verification:', error);
      alert('Error updating verification status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleAssignManager = async (employeeId, managerEmployeeId) => {
    setActionLoading(`assign-${employeeId}`);
    try {
      const res = await AuthApi.assignManager(employeeId, managerEmployeeId);
      if (res.success) {
        const newManager = {
          _id: res.reportingManager?.id,
          employeeId: res.reportingManager?.employeeId,
          fullName: res.reportingManager?.fullName,
          role: res.reportingManager?.role,
          designation: res.reportingManager?.designation,
        };

        setEmployees((prev) =>
          prev.map((emp) =>
            emp._id === employeeId ? { ...emp, reportingManager: newManager } : emp
          )
        );

        setSelectedEmployee((prev) =>
          prev && prev._id === employeeId
            ? { ...prev, reportingManager: newManager }
            : prev
        );

        alert(res.message || 'Reporting manager assigned successfully');
      } else {
        alert(`Failed: ${res.message}`);
      }
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleWebAccess = async (employee) => {
    const nextAllow = !employee.allowWebLogin;
    setActionLoading(`web-${employee._id}`);
    try {
      const result = await AuthApi.toggleWebAccess(employee._id, nextAllow);
      if (result.success) {
        setEmployees((prev) =>
          prev.map((emp) =>
            emp._id === employee._id ? { ...emp, allowWebLogin: nextAllow } : emp
          )
        );
      } else {
        alert(`Failed to update Web/PWA access: ${result.message}`);
      }
    } catch (error) {
      console.error('Error updating web access:', error);
      alert('Error updating Web/PWA access');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusTone = (status) => toneFor[status?.toLowerCase()] || 'slate';
  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'Active';
      case 'inactive': return 'Inactive';
      case 'pending': return 'Pending';
      default: return status || 'Unknown';
    }
  };

  const filteredEmployees = employees;

  const stats = useMemo(() => {
    const total = serverStats?.total ?? totalEmployees ?? employees.length;
    const active = serverStats?.active ?? employees.filter((emp) => emp.status?.toLowerCase() === 'active').length;
    const pending = serverStats?.pending ?? employees.filter((emp) => emp.status?.toLowerCase() === 'pending').length;
    const inactive = serverStats?.inactive ?? employees.filter((emp) => emp.status?.toLowerCase() === 'inactive').length;
    const verified = serverStats?.verified ?? employees.filter((emp) => emp.isVerified).length;
    return {
      total, active, pending, inactive, verified,
      activePercentage: total > 0 ? Math.round((active / total) * 100) : 0,
      verifiedPercentage: total > 0 ? Math.round((verified / total) * 100) : 0,
    };
  }, [serverStats, totalEmployees, employees]);

  if (adminLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={30} />
      </div>
    );
  }

  if (!admin || !admin.role) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: 'center', border: '0.5px solid #f3f4f6', maxWidth: 340 }}>
          <IconChip tone="red" size={44}>🔒</IconChip>
          <h2 style={{ margin: '16px 0 6px 0', fontSize: 18, fontWeight: 700, color: '#1a1d29' }}>Access denied</h2>
          <p style={{ color: '#6b7280', fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  const clearFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setFilterDesignation('');
    setDebouncedDesignation('');
    setFilterStatus('all');
    setFilterDepartment('all');
    setPage(1);
  };
  const hasActiveFilters = searchTerm || filterDesignation || filterStatus !== 'all' || filterDepartment !== 'all';

  const metrics = [
    { label: 'Total employees', value: stats.total, icon: '👥', tone: 'blue', trend: '+12%', description: 'Registered employees' },
    { label: 'Active', value: stats.active, icon: '✅', tone: 'green', trend: `${stats.activePercentage}%`, description: 'of total' },
    { label: 'Verified', value: stats.verified, icon: '🔒', tone: 'green', trend: `${stats.verifiedPercentage}%`, description: 'Verified accounts' },
    { label: 'Pending', value: stats.pending, icon: '⏳', tone: 'amber', trend: '-2%', description: 'Awaiting activation' },
    { label: 'Inactive', value: stats.inactive, icon: '❌', tone: 'red', trend: '+3%', description: 'Deactivated accounts' },
    { label: 'Matching', value: totalEmployees, icon: '🔍', tone: 'purple', trend: `${stats.total > 0 ? Math.round((totalEmployees / stats.total) * 100) : 0}%`, description: 'Matching filters' },
  ];

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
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
              <IconChip tone="blue" size={28}>👥</IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Employee management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Manage and monitor employee records</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, display: 'inline-flex', alignItems: 'center', gap: 8 }}
                onClick={() => {
                  setShowRequestsModal(true);
                  fetchProfileRequests(requestStatusFilter);
                }}
              >
                <span>Profile Requests</span>
                {pendingRequestsCount > 0 && (
                  <span style={{
                    background: '#f59e0b',
                    color: '#fff',
                    borderRadius: 999,
                    padding: '1px 7px',
                    fontSize: 11,
                    fontWeight: 700,
                    fontFamily: mono,
                  }}>
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
              <button className="ds-btn-ghost" style={btnGhost} onClick={fetchEmployees}>Refresh</button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {loading ? (
            [0, 1, 2, 3, 4, 5].map((i) => (
              <Card key={i} style={{ padding: 18 }}>
                <Skeleton height={34} width={34} style={{ borderRadius: 8, marginBottom: 14 }} />
                <Skeleton height={24} width="50%" style={{ marginBottom: 8 }} />
                <Skeleton height={12} width="40%" />
              </Card>
            ))
          ) : (
            metrics.map((stat, idx) => (
              <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <IconChip tone={stat.tone} size={34}>{stat.icon}</IconChip>
                  <Badge tone={stat.tone}>{stat.trend}</Badge>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>{stat.value}</div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{stat.label}</div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>{stat.description}</div>
              </Card>
            ))
          )}
        </div>

        {/* Search & filters */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Search by name / ID / email / phone</label>
              <input
                style={inputStyle}
                type="text"
                placeholder="Name, employee ID, email, or phone"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Designation</label>
              <input
                style={inputStyle}
                type="text"
                placeholder="e.g. Site Engineer"
                value={filterDesignation}
                onChange={(e) => setFilterDesignation(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Status</label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filterStatus}
                onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Department</label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filterDepartment}
                onChange={(e) => { setFilterDepartment(e.target.value); setPage(1); }}
              >
                <option value="all">All departments</option>
                {departmentsList.map((dept) => (
                  <option key={dept._id} value={dept._id}>{dept.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <button className="ds-btn-ghost" style={btnGhost} onClick={clearFilters}>Clear all filters</button>
          </div>
        </Card>

        {/* Results summary */}
        {hasActiveFilters && (
          <div style={{ background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`, padding: '10px 16px', borderRadius: 8, marginBottom: 16, fontSize: 12.5, color: COLORS.blue.text }}>
            Found <strong>{totalEmployees}</strong> matching employee{totalEmployees === 1 ? '' : 's'}
            {searchTerm && ` matching "${searchTerm}"`}
            {filterDesignation && ` with designation "${filterDesignation}"`}
            {filterStatus !== 'all' && ` with status "${filterStatus}"`}
            {filterDepartment !== 'all' && ` in selected department`}
          </div>
        )}

        {error && (
          <Card style={{ padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14, borderColor: COLORS.red.border }}>
            <Badge tone="red">Error</Badge>
            <p style={{ color: '#6b7280', margin: 0, fontSize: 13, flex: 1 }}>{error}</p>
            <button className="ds-btn-primary" style={btnPrimary} onClick={fetchEmployees}>Retry</button>
          </Card>
        )}

        {!loading && !error && filteredEmployees.length === 0 && (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 14, opacity: 0.4 }}>🔍</div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>No employees found</h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 360, margin: '0 auto 18px' }}>
              {hasActiveFilters ? 'Try adjusting your search criteria or filters' : 'No employees have been registered yet.'}
            </p>
            {hasActiveFilters && (
              <button className="ds-btn-primary" style={btnPrimary} onClick={clearFilters}>Clear all filters</button>
            )}
          </Card>
        )}

        {loading && (
          <Card style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <Spinner size={30} />
              <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading employee records…</p>
            </div>
          </Card>
        )}

        {!loading && !error && filteredEmployees.length > 0 && (
          <Card style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 1100 }}>
                <thead>
                  <tr style={{ background: '#f9fafb' }}>
                    {['Employee', 'Contact', 'Department', 'Designation', 'Role', 'Status', 'Verified', 'Actions'].map((h, idx) => (
                      <th key={idx} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#9ca3af', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr
                      key={emp._id}
                      onClick={() => handleRowClick(emp)}
                      style={{ cursor: 'pointer', borderBottom: '0.5px solid #f3f4f6', transition: 'background 0.15s ease' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <IconChip tone="blue" size={36}>{(getEmployeeName(emp)?.charAt(0) || 'E').toUpperCase()}</IconChip>
                          <div>
                            <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13 }}>{getEmployeeName(emp)}</div>
                            <div style={{ fontSize: 11, color: '#9ca3af', fontFamily: mono, marginTop: 2 }}>{emp.employeeId || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: 14 }}>
                        <div style={{ color: '#374151', fontSize: 12.5, fontWeight: 500, marginBottom: 3 }}>{emp.email || 'N/A'}</div>
                        <div style={{ fontSize: 11.5, color: '#9ca3af' }}>{emp.phone || 'No phone'}</div>
                      </td>
                      <td style={{ padding: 14 }}><Badge tone="slate">{emp.department?.name || 'N/A'}</Badge></td>
                      <td style={{ padding: 14 }}><div style={{ color: '#374151', fontSize: 12.5, fontWeight: 500 }}>{emp.designation || 'N/A'}</div></td>
                      <td style={{ padding: 14 }}><Badge tone="slate">{emp.role || 'N/A'}</Badge></td>
                      <td style={{ padding: 14 }}><Badge tone={getStatusTone(emp.status)} dot>{getStatusText(emp.status)}</Badge></td>
                      <td style={{ padding: 14 }}><Badge tone={emp.isVerified ? 'green' : 'red'}>{emp.isVerified ? 'Yes' : 'No'}</Badge></td>
                      <td style={{ padding: 14 }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            onClick={(e) => handleResetDevice(e, emp._id, emp.fullName)}
                            disabled={actionLoading === `reset-${emp._id}`}
                            style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.amber.text, background: COLORS.amber.bg, borderColor: COLORS.amber.border }}
                          >
                            {actionLoading === `reset-${emp._id}` ? <Spinner size={11} /> : 'Reset'}
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleVerify(emp); }}
                            disabled={actionLoading === `verify-${emp._id}`}
                            style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: emp.isVerified ? COLORS.red.text : COLORS.green.text, background: emp.isVerified ? COLORS.red.bg : COLORS.green.bg, borderColor: emp.isVerified ? COLORS.red.border : COLORS.green.border }}
                          >
                            {actionLoading === `verify-${emp._id}` ? <Spinner size={11} /> : (emp.isVerified ? 'Unverify' : 'Verify')}
                          </button>
                          {emp.role === 'employee' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); handleToggleWebAccess(emp); }}
                              disabled={actionLoading === `web-${emp._id}`}
                              title={emp.allowWebLogin ? 'Click to disable iPhone/Web PWA login' : 'Click to allow iPhone/Web PWA login'}
                              style={{
                                ...btnGhost,
                                height: 28,
                                padding: '0 10px',
                                fontSize: 11.5,
                                color: emp.allowWebLogin ? COLORS.green.text : '#4f46e5',
                                background: emp.allowWebLogin ? COLORS.green.bg : '#eef2ff',
                                borderColor: emp.allowWebLogin ? COLORS.green.border : '#c7d2fe',
                              }}
                            >
                              {actionLoading === `web-${emp._id}` ? <Spinner size={11} /> : (emp.allowWebLogin ? 'PWA: On' : 'Allow PWA')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '14px 18px', borderTop: '0.5px solid #f3f4f6', background: '#fafafa' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#6b7280' }}>
                <span>
                  Showing <strong>{totalEmployees === 0 ? 0 : (page - 1) * limit + 1}</strong>–<strong>{Math.min(page * limit, totalEmployees)}</strong> of <strong>{totalEmployees}</strong>
                </span>
                <select
                  style={{ ...inputStyle, width: 'auto', height: 30, padding: '0 8px', fontSize: 12, cursor: 'pointer' }}
                  value={limit}
                  onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                >
                  {[10, 20, 50, 100].map((n) => (
                    <option key={n} value={n}>{n} / page</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  className="ds-btn-ghost"
                  style={{ ...btnGhost, height: 30, padding: '0 10px', fontSize: 12, opacity: page <= 1 ? 0.5 : 1 }}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', padding: '0 8px', fontFamily: mono }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  className="ds-btn-ghost"
                  style={{ ...btnGhost, height: 30, padding: '0 10px', fontSize: 12, opacity: page >= totalPages ? 0.5 : 1 }}
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </Card>
        )}
      </main>

      {showModal && selectedEmployee && (
        <EmployeeModal
          employee={selectedEmployee}
          onClose={handleCloseModal}
          getStatusTone={getStatusTone}
          getStatusText={getStatusText}
          managers={managers}
          managersLoading={managersLoading}
          onAssignManager={handleAssignManager}
          actionLoading={actionLoading}
        />
      )}

      {showRequestsModal && (
        <ProfileRequestsModal
          requests={profileRequests}
          loading={requestsLoading}
          statusFilter={requestStatusFilter}
          onChangeFilter={(nextStatus) => {
            setRequestStatusFilter(nextStatus);
            fetchProfileRequests(nextStatus);
          }}
          onReview={handleReviewProfileRequest}
          reviewingId={reviewingRequestId}
          onClose={() => setShowRequestsModal(false)}
        />
      )}
    </div>
  );
};

// ─── Modal ───────────────────────────────────────────────────────
const EmployeeModal = ({
  employee,
  onClose,
  getStatusTone,
  getStatusText,
  managers = [],
  managersLoading = false,
  onAssignManager,
  actionLoading,
}) => {
  const [selectedManagerId, setSelectedManagerId] = React.useState(
    employee.reportingManager?.employeeId || ''
  );

  React.useEffect(() => {
    setSelectedManagerId(employee.reportingManager?.employeeId || '');
  }, [employee._id, employee.reportingManager?.employeeId]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const InfoSection = ({ title, children }) => (
    <div style={{ marginBottom: 26 }}>
      <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#9ca3af', marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  );

  const InfoGrid = ({ children }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, background: '#f9fafb', padding: 18, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
      {children}
    </div>
  );

  const InfoItem = ({ label, value, color }) => (
    <div>
      <div style={{ color: '#9ca3af', fontSize: 11, fontWeight: 600, marginBottom: 4 }}>{label}</div>
      <div style={{ color: color || '#1a1d29', fontSize: 13.5, fontWeight: 600 }}>{value}</div>
    </div>
  );

  const isAssigning = actionLoading === `assign-${employee._id}`;
  const currentManagerId = employee.reportingManager?.employeeId || '';
  const canAssign = !!selectedManagerId && selectedManagerId !== currentManagerId && !isAssigning;

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}
      onClick={onClose}
    >
      <div
        style={{ background: CARD_BG, borderRadius: 12, maxWidth: 800, width: '100%', maxHeight: '90vh', overflowY: 'auto', border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)', animation: 'fadeUp 0.2s ease' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: 24, borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
              <IconChip tone="blue" size={52}>{(employee.fullName?.charAt(0) || 'E').toUpperCase()}</IconChip>
              <div>
                <h2 style={{ margin: 0, color: '#1a1d29', fontSize: 20, fontWeight: 700 }}>{employee.fullName}</h2>
                <p style={{ margin: '3px 0 0 0', color: '#9ca3af', fontSize: 12.5, fontFamily: mono }}>
                  {employee.employeeId} · {employee.designation}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Badge tone={getStatusTone(employee.status)} dot>{getStatusText(employee.status)}</Badge>
              <Badge tone={employee.isVerified ? 'green' : 'red'}>{employee.isVerified ? 'Verified' : 'Not verified'}</Badge>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{ background: '#f3f4f6', border: 'none', color: '#374151', cursor: 'pointer', fontSize: 18, width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          >
            ×
          </button>
        </div>

        <div style={{ padding: 24 }}>
          <InfoSection title="Basic information">
            <InfoGrid>
              <InfoItem label="Employee ID" value={employee.employeeId} />
              <InfoItem label="Full name" value={employee.fullName} />
              <InfoItem label="Email" value={employee.email} color={PRIMARY} />
              <InfoItem label="Phone" value={employee.phone} />
              <InfoItem label="Gender" value={employee.gender} />
              <InfoItem label="Date of birth" value={formatDate(employee.dateOfBirth)} />
              <InfoItem label="Marital status" value={employee.maritalStatus} />
              <InfoItem label="Blood group" value={employee.bloodGroup} color={COLORS.red.text} />
            </InfoGrid>
          </InfoSection>

          <InfoSection title="Work information">
            <InfoGrid>
              <InfoItem label="Department" value={employee.department?.name} />
              <InfoItem label="Designation" value={employee.designation} />
              <InfoItem label="Role" value={employee.role} />
              <InfoItem label="Employment type" value={employee.employmentType} />
              <InfoItem label="Work mode" value={employee.workMode ? employee.workMode.toUpperCase() : 'On-site'} />
              {employee.workLocation && <InfoItem label="Work location" value={employee.workLocation} />}
              <InfoItem label="Date of joining" value={formatDate(employee.dateOfJoining)} />
              <InfoItem label="Probation" value={employee.probationPeriodMonths ? `${employee.probationPeriodMonths} months` : 'Completed / None'} />
              <InfoItem label="Notice period" value={employee.noticePeriodDays ? `${employee.noticePeriodDays} days` : '30 days'} />
              {employee.highestQualification && <InfoItem label="Qualification" value={employee.highestQualification} />}
              {employee.totalExperienceYears !== undefined && employee.totalExperienceYears !== null && (
                <InfoItem label="Experience" value={`${employee.totalExperienceYears} years`} />
              )}
              <InfoItem label="Status" value={getStatusText(employee.status)} />
            </InfoGrid>
          </InfoSection>

          {(employee.panNumber || employee.aadhaarNumber || employee.uanNumber || employee.esicNumber || employee.pfNumber) && (
            <InfoSection title="Statutory & Government IDs">
              <InfoGrid>
                {employee.aadhaarNumber && <InfoItem label="Aadhaar Number" value={employee.aadhaarNumber} />}
                {employee.panNumber && <InfoItem label="PAN Number" value={employee.panNumber} />}
                {employee.uanNumber && <InfoItem label="UAN Number" value={employee.uanNumber} />}
                {employee.pfNumber && <InfoItem label="PF Number" value={employee.pfNumber} />}
                {employee.esicNumber && <InfoItem label="ESIC Number" value={employee.esicNumber} />}
              </InfoGrid>
            </InfoSection>
          )}

          {employee.bankDetails && (employee.bankDetails.bankName || employee.bankDetails.accountNumber) && (
            <InfoSection title="Bank details">
              <InfoGrid>
                {employee.bankDetails.bankName && <InfoItem label="Bank Name" value={employee.bankDetails.bankName} />}
                {employee.bankDetails.accountNumber && <InfoItem label="Account Number" value={employee.bankDetails.accountNumber} />}
                {employee.bankDetails.ifscCode && <InfoItem label="IFSC Code" value={employee.bankDetails.ifscCode} />}
                {employee.bankDetails.accountHolderName && <InfoItem label="Account Holder" value={employee.bankDetails.accountHolderName} />}
                {employee.bankDetails.branchName && <InfoItem label="Branch" value={employee.bankDetails.branchName} />}
              </InfoGrid>
            </InfoSection>
          )}

          {/* ─── NEW: Reporting manager section ─── */}
          <InfoSection title="Reporting manager">
            <div style={{ background: '#f9fafb', padding: 18, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
              <div style={{ marginBottom: 14 }}>
                <div style={{ color: '#9ca3af', fontSize: 11, fontWeight: 600, marginBottom: 4 }}>
                  Current manager
                </div>
                <div style={{ color: '#1a1d29', fontSize: 13.5, fontWeight: 600 }}>
                  {employee.reportingManager?.fullName ||
                    [employee.reportingManager?.firstName, employee.reportingManager?.lastName].filter(Boolean).join(' ') ||
                    'Not assigned'}
                  {employee.reportingManager?.designation && (
                    <span style={{ color: '#9ca3af', fontWeight: 500 }}> · {employee.reportingManager.designation}</span>
                  )}
                </div>
                {employee.reportingManager?.employeeId && (
                  <div style={{ fontSize: 11.5, color: '#9ca3af', fontFamily: mono, marginTop: 2 }}>
                    {employee.reportingManager.employeeId}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                    Assign new manager
                  </label>
                  <select
                    style={{ ...inputStyle, cursor: 'pointer' }}
                    value={selectedManagerId}
                    onChange={(e) => setSelectedManagerId(e.target.value)}
                    disabled={managersLoading || isAssigning}
                  >
                    <option value="">
                      {managersLoading ? 'Loading managers…' : 'Select a manager'}
                    </option>
                    {managers
                      .filter((m) => (m._id || m.id) !== employee._id) // can't report to self
                      .map((m) => {
                        const deptName = typeof m.department === 'object' ? m.department?.name : m.department;
                        const labelParts = [
                          `${m.fullName || `${m.firstName || ''} ${m.lastName || ''}`.trim()} (${m.employeeId || 'N/A'})`,
                          m.designation || m.role,
                          deptName,
                        ].filter(Boolean);
                        return (
                          <option key={m._id || m.id} value={m.employeeId || m.id}>
                            {labelParts.join(' · ')}
                          </option>
                        );
                      })}
                  </select>
                </div>

                <button
                  className="ds-btn-primary"
                  style={{
                    ...btnPrimary,
                    opacity: canAssign ? 1 : 0.6,
                    cursor: canAssign ? 'pointer' : 'not-allowed',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    minWidth: 96,
                    justifyContent: 'center',
                  }}
                  disabled={!canAssign}
                  onClick={() => onAssignManager(employee._id, selectedManagerId)}
                >
                  {isAssigning ? <Spinner size={12} /> : 'Assign'}
                </button>
              </div>
            </div>
          </InfoSection>

          <InfoSection title="Device information">
            <InfoGrid>
              <InfoItem label="Registered device ID" value={employee.deviceId || 'Not registered'} />
              <InfoItem label="Last login device" value={employee.lastLoginDevice || '—'} />
              <InfoItem label="Last login" value={employee.lastLogin ? formatDate(employee.lastLogin) : '—'} />
              <InfoItem label="Last seen" value={employee.lastSeen ? formatDate(employee.lastSeen) : '—'} />
              <InfoItem label="Account verified" value={employee.isVerified ? 'Yes' : 'No'} color={employee.isVerified ? COLORS.green.text : COLORS.red.text} />
              <InfoItem label="Account active" value={employee.isActive ? 'Active' : 'Inactive'} color={employee.isActive ? COLORS.green.text : COLORS.red.text} />
            </InfoGrid>
          </InfoSection>
        </div>

        <div style={{ padding: '18px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="ds-btn-primary" style={btnPrimary} onClick={onClose}>Close details</button>
        </div>
      </div>
    </div>
  );
};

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

const formatDiffValue = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'object') {
    const entries = Object.entries(val).filter(([, v]) => v !== null && v !== undefined && v !== '');
    if (entries.length === 0) return '—';
    return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
  }
  return String(val);
};

const ProfileRequestsModal = ({
  requests = [],
  loading = false,
  statusFilter = 'pending',
  onChangeFilter,
  onReview,
  reviewingId,
  onClose,
}) => {
  const [remarksById, setRemarksById] = React.useState({});

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20,
    }}>
      <div style={{
        background: CARD_BG, borderRadius: 16, width: '100%', maxWidth: 860, maxHeight: '88vh',
        display: 'flex', flexDirection: 'column', boxShadow: '0 24px 48px rgba(15,23,42,0.18)',
        border: '0.5px solid #e5e7eb', overflow: 'hidden',
      }}>
        <div style={{
          padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>Profile Update Requests</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Review and confirm employee basic profile changes</div>
          </div>
          <button className="ds-btn-ghost" style={btnGhost} onClick={onClose}>Close</button>
        </div>

        <div style={{ padding: '12px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['pending', 'approved', 'rejected', 'all'].map((st) => (
            <button
              key={st}
              onClick={() => onChangeFilter(st)}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: 12,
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

        <div style={{ padding: 24, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}>
              <Spinner size={24} />
            </div>
          ) : requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 36, color: '#9ca3af', fontSize: 13 }}>
              No {statusFilter === 'all' ? '' : statusFilter} profile update requests found.
            </div>
          ) : (
            requests.map((req) => {
              const emp = req.employee || {};
              const empName = [emp.firstName, emp.lastName].filter(Boolean).join(' ') || emp.employeeId || 'Employee';
              const changes = req.requestedChanges || {};
              const prev = req.previousValues || {};
              const isBusy = reviewingId === req._id;

              return (
                <div
                  key={req._id}
                  style={{
                    border: '1px solid #f3f4f6',
                    borderRadius: 12,
                    padding: 16,
                    background: '#fafafa',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 14, color: '#1a1d29' }}>{empName}</span>
                      {emp.employeeId && (
                        <span style={{ marginLeft: 8, fontSize: 12, color: '#6b7280', fontFamily: mono }}>
                          {emp.employeeId}
                        </span>
                      )}
                      <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>
                        Submitted {req.createdAt ? new Date(req.createdAt).toLocaleString() : '—'}
                      </div>
                    </div>
                    <Badge tone={req.status === 'approved' ? 'green' : req.status === 'rejected' ? 'red' : 'amber'}>
                      {req.status}
                    </Badge>
                  </div>

                  <div style={{ display: 'grid', gap: 8, marginBottom: req.status === 'pending' ? 12 : 0 }}>
                    {Object.entries(changes).map(([field, newVal]) => (
                      <div
                        key={field}
                        style={{
                          background: '#fff',
                          border: '0.5px solid #e5e7eb',
                          borderRadius: 8,
                          padding: '8px 12px',
                          display: 'grid',
                          gridTemplateColumns: '150px 1fr 1fr',
                          gap: 10,
                          alignItems: 'center',
                          fontSize: 12.5,
                        }}
                      >
                        <div style={{ fontWeight: 600, color: '#374151' }}>{FIELD_LABELS[field] || field}</div>
                        <div style={{ color: '#6b7280' }}>
                          <span style={{ fontSize: 10.5, textTransform: 'uppercase', color: '#9ca3af', display: 'block' }}>Current</span>
                          {formatDiffValue(prev[field])}
                        </div>
                        <div style={{ color: '#111827', fontWeight: 600 }}>
                          <span style={{ fontSize: 10.5, textTransform: 'uppercase', color: PRIMARY, display: 'block' }}>Requested</span>
                          {formatDiffValue(newVal)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {req.status === 'pending' ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
                      <input
                        type="text"
                        placeholder="Optional HR remarks..."
                        value={remarksById[req._id] || ''}
                        onChange={(e) => setRemarksById((p) => ({ ...p, [req._id]: e.target.value }))}
                        style={{ ...inputStyle, flex: 1, minWidth: 200, padding: '7px 10px', fontSize: 12.5 }}
                      />
                      <button
                        className="ds-btn-primary"
                        disabled={isBusy}
                        onClick={() => onReview(req._id, 'approve', remarksById[req._id] || '')}
                        style={{ ...btnPrimary, background: '#16a34a', padding: '7px 14px', fontSize: 12.5 }}
                      >
                        {isBusy ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        className="ds-btn-ghost"
                        disabled={isBusy}
                        onClick={() => onReview(req._id, 'reject', remarksById[req._id] || '')}
                        style={{ ...btnGhost, color: '#dc2626', borderColor: '#fecaca', padding: '7px 14px', fontSize: 12.5 }}
                      >
                        Reject
                      </button>
                    </div>
                  ) : req.reviewRemarks ? (
                    <div style={{ marginTop: 8, fontSize: 12, color: '#6b7280' }}>
                      Remarks: {req.reviewRemarks}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default AllEmployees;