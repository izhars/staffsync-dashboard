// src/pages/AllEmployees.js
import React, { useEffect, useState, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import { EmployeesApi, AuthApi } from '../api';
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
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [managers, setManagers] = useState([]);
  const [managersLoading, setManagersLoading] = useState(false);

  const fetchEmployees = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (!res.success) throw new Error(res.message || 'Failed to fetch employees');
      setEmployees(res.employees || []);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError(err.message || 'Failed to fetch employees');
    } finally {
      setLoading(false);
    }
  };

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

  useEffect(() => { fetchEmployees(); }, []);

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

  const getStatusTone = (status) => toneFor[status?.toLowerCase()] || 'slate';
  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'Active';
      case 'inactive': return 'Inactive';
      case 'pending': return 'Pending';
      default: return status || 'Unknown';
    }
  };

  const departments = useMemo(() => {
    const deptSet = new Set();
    employees.forEach((emp) => { if (emp.department?.name) deptSet.add(emp.department.name); });
    return Array.from(deptSet);
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchesSearch =
        emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.designation?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'all' || emp.status?.toLowerCase() === filterStatus;
      const matchesDepartment = filterDepartment === 'all' || emp.department?.name === filterDepartment;
      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [employees, searchTerm, filterStatus, filterDepartment]);

  const stats = useMemo(() => {
    const total = employees.length;
    const active = employees.filter((emp) => emp.status?.toLowerCase() === 'active').length;
    const pending = employees.filter((emp) => emp.status?.toLowerCase() === 'pending').length;
    const inactive = employees.filter((emp) => emp.status?.toLowerCase() === 'inactive').length;
    const verified = employees.filter((emp) => emp.isVerified).length;
    return {
      total, active, pending, inactive, verified,
      activePercentage: total > 0 ? Math.round((active / total) * 100) : 0,
      verifiedPercentage: total > 0 ? Math.round((verified / total) * 100) : 0,
    };
  }, [employees]);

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

  const clearFilters = () => { setSearchTerm(''); setFilterStatus('all'); setFilterDepartment('all'); };
  const hasActiveFilters = searchTerm || filterStatus !== 'all' || filterDepartment !== 'all';

  const metrics = [
    { label: 'Total employees', value: stats.total, icon: '👥', tone: 'blue', trend: '+12%', description: 'Registered employees' },
    { label: 'Active', value: stats.active, icon: '✅', tone: 'green', trend: `${stats.activePercentage}%`, description: 'of total' },
    { label: 'Verified', value: stats.verified, icon: '🔒', tone: 'green', trend: `${stats.verifiedPercentage}%`, description: 'Verified accounts' },
    { label: 'Pending', value: stats.pending, icon: '⏳', tone: 'amber', trend: '-2%', description: 'Awaiting activation' },
    { label: 'Inactive', value: stats.inactive, icon: '❌', tone: 'red', trend: '+3%', description: 'Deactivated accounts' },
    { label: 'Filtered', value: filteredEmployees.length, icon: '🔍', tone: 'purple', trend: `${stats.total > 0 ? Math.round((filteredEmployees.length / stats.total) * 100) : 0}%`, description: 'Matching filters' },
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
            <button className="ds-btn-ghost" style={btnGhost} onClick={fetchEmployees}>Refresh</button>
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
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Search employees</label>
              <input
                style={inputStyle}
                type="text"
                placeholder="Name, email, ID, or designation"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Status</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Department</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={filterDepartment} onChange={(e) => setFilterDepartment(e.target.value)}>
                <option value="all">All departments</option>
                {departments.map((dept) => <option key={dept} value={dept}>{dept}</option>)}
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
            Showing <strong>{filteredEmployees.length}</strong> of <strong>{employees.length}</strong> employees
            {searchTerm && ` matching "${searchTerm}"`}
            {filterStatus !== 'all' && ` with status "${filterStatus}"`}
            {filterDepartment !== 'all' && ` in department "${filterDepartment}"`}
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
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
                  {employee.reportingManager?.fullName || 'Not assigned'}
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
                      .map((m) => (
                        <option key={m._id || m.id} value={m.employeeId || m.id}>
                          {m.fullName} · {m.designation || m.role} ({m.employeeId})
                        </option>
                      ))}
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

export default AllEmployees;