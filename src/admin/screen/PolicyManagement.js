// src/admin/screen/PolicyManagement.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from 'react';
import { AdminContext } from '../context/AdminContext';
import PolicyApi from '../api/PolicyApi';
import DepartmentsApi from '../api/DepartmentsApi';
import {
  GlobalStyles, Card, Spinner,
  PAGE_BG, PRIMARY, COLORS, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = 'currentColor', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}
  >
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  policy: [
    'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z',
    'M14 2v6h6',
    'M16 13H8',
    'M16 17H8',
    'M10 9H8',
  ],
  plus: ['M12 5v14', 'M5 12h14'],
  search: ['M11 19a8 8 0 100-16 8 8 0 000 16z', 'M21 21l-4.35-4.35'],
  refresh: [
    'M23 4v6h-6',
    'M1 20v-6h6',
    'M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15',
  ],
  checkCircle: ['M22 11.08V12a10 10 0 11-5.93-9.14', 'M22 4L12 14.01l-3-3'],
  clock: ['M12 22a10 10 0 100-20 10 10 0 000 20z', 'M12 6v6l4 2'],
  alertCircle: ['M12 22a10 10 0 100-20 10 10 0 000 20z', 'M12 8v4', 'M12 16h.01'],
  fileText: ['M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z', 'M14 2v6h6'],
  download: ['M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  externalLink: ['M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6', 'M15 3h6v6', 'M10 14L21 3'],
  edit: ['M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7', 'M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z'],
  trash: ['M3 6h18', 'M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6', 'M10 11v6M14 11v6'],
  users: ['M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2', 'M9 7a4 4 0 100-8 4 4 0 000 8z', 'M23 21v-2a4 4 0 00-3-3.87', 'M16 3.13a4 4 0 010 7.75'],
  history: ['M1 4v6h6', 'M3.51 15a9 9 0 102.13-9.36L1 10'],
  eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 9a3 3 0 100 6 3 3 0 000-6z'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z',
  tag: ['M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z', 'M7 7h.01'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
};

// ─── Categories & Metadata ──────────────────────────────────────────────────
const CATEGORIES = [
  { key: 'all', label: 'All Categories', tone: 'slate' },
  { key: 'attendance', label: 'Attendance', tone: 'blue' },
  { key: 'leave', label: 'Leave', tone: 'amber' },
  { key: 'payroll', label: 'Payroll', tone: 'green' },
  { key: 'reimbursement', label: 'Reimbursement', tone: 'purple' },
  { key: 'code_of_conduct', label: 'Code of Conduct', tone: 'red' },
  { key: 'it_security', label: 'IT Security', tone: 'blue' },
  { key: 'employment', label: 'Employment', tone: 'green' },
  { key: 'wfh', label: 'WFH', tone: 'amber' },
  { key: 'general', label: 'General', tone: 'slate' },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

const ROLES_LIST = [
  { key: 'employee', label: 'Employee' },
  { key: 'team_lead', label: 'Team Lead' },
  { key: 'manager', label: 'Manager' },
  { key: 'finance', label: 'Finance' },
  { key: 'hr_admin', label: 'HR Admin' },
  { key: 'superadmin', label: 'Super Admin' },
];

export default function PolicyManagement() {
  const { admin, user: contextUser } = useContext(AdminContext) || {};
  const currentUser = useMemo(() => {
    if (admin) return admin;
    if (contextUser) return contextUser;
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, [admin, contextUser]);

  const isAdmin = useMemo(() => {
    const r = (currentUser?.role || '').toLowerCase().replace(/[\s_-]+/g, '_');
    return (
      r === 'superadmin' ||
      r === 'super_admin' ||
      r === 'admin' ||
      r === 'hr_admin' ||
      r === 'hr' ||
      r === 'hradmin'
    );
  }, [currentUser]);

  // Data state
  const [policies, setPolicies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [mandatoryFilter, setMandatoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editPolicy, setEditPolicy] = useState(null);
  const [versionPolicy, setVersionPolicy] = useState(null);
  const [reportPolicy, setReportPolicy] = useState(null);
  const [previewPolicy, setPreviewPolicy] = useState(null);

  // Form states
  const [formState, setFormState] = useState({
    title: '',
    category: 'attendance',
    description: '',
    version: '1.0',
    effectiveDate: new Date().toISOString().split('T')[0],
    isMandatory: true,
    status: 'published',
    visibilityAll: true,
    selectedDepartments: [],
    selectedRoles: [],
    documentUrl: '',
    documentName: '',
    fileSize: 0,
    mimeType: 'application/pdf',
  });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileUploadError, setFileUploadError] = useState('');

  // Version form
  const [versionForm, setVersionForm] = useState({
    newVersion: '',
    summaryOfChanges: '',
    effectiveDate: new Date().toISOString().split('T')[0],
    notifyAudience: true,
    documentUrl: '',
    documentName: '',
    fileSize: 0,
    mimeType: 'application/pdf',
  });

  // Acknowledgement report data
  const [reportData, setReportData] = useState(null);
  const [reportTab, setReportTab] = useState('all'); // all, acknowledged, pending
  const [reportSearch, setReportSearch] = useState('');
  const [reportLoading, setReportLoading] = useState(false);

  // Employee acknowledgement agreement checkbox
  const [agreeChecked, setAgreeChecked] = useState(false);
  const [ackComments, setAckComments] = useState('');

  // Load Policies & Stats
  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = {};
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (mandatoryFilter === 'mandatory') params.mandatory = 'true';
      if (mandatoryFilter === 'optional') params.mandatory = 'false';
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const [policiesRes, deptsRes, statsRes] = await Promise.all([
        PolicyApi.getPolicies(params).catch((err) => {
          console.error('Failed to get policies:', err);
          return { success: false, data: [] };
        }),
        DepartmentsApi.getAll().catch(() => ({ departments: [], data: [] })),
        isAdmin
          ? PolicyApi.getStatsOverview().catch((err) => {
              console.error('Failed to get stats overview:', err);
              return null;
            })
          : Promise.resolve(null),
      ]);

      const policyList = Array.isArray(policiesRes?.data)
        ? policiesRes.data
        : Array.isArray(policiesRes?.policies)
        ? policiesRes.policies
        : Array.isArray(policiesRes?.data?.data)
        ? policiesRes.data.data
        : Array.isArray(policiesRes)
        ? policiesRes
        : [];
      setPolicies(policyList);

      const deptList = Array.isArray(deptsRes?.departments)
        ? deptsRes.departments
        : Array.isArray(deptsRes?.data?.departments)
        ? deptsRes.data.departments
        : Array.isArray(deptsRes?.data)
        ? deptsRes.data
        : [];
      setDepartments(deptList);

      const statsData = statsRes?.data?.data || statsRes?.data || null;
      if (statsData) {
        setStats(statsData);
      }
    } catch (err) {
      console.error('Failed to load policies:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, statusFilter, mandatoryFilter, searchQuery, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load Report for a specific policy
  const loadPolicyReport = async (policyId) => {
    setReportLoading(true);
    try {
      const res = await PolicyApi.getAcknowledgements(policyId, { search: reportSearch });
      const report = res?.data?.data || res?.data || null;
      if (report) {
        setReportData(report);
      }
    } catch (err) {
      console.error('Failed to load acknowledgement report:', err);
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    if (reportPolicy) {
      loadPolicyReport(reportPolicy._id);
    }
  }, [reportPolicy, reportSearch]);

  // Document Upload Handler
  const handleFileUpload = async (e, targetForm = 'create') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    setFileUploadError('');

    try {
      const res = await PolicyApi.uploadDocument(file);
      const docData = res?.data?.data || res?.data;
      if (res?.success && docData) {
        if (targetForm === 'create' || targetForm === 'edit') {
          setFormState((prev) => ({
            ...prev,
            documentUrl: docData.documentUrl || prev.documentUrl,
            documentName: docData.documentName || prev.documentName,
            fileSize: docData.fileSize || prev.fileSize,
            mimeType: docData.mimeType || prev.mimeType,
          }));
        } else if (targetForm === 'version') {
          setVersionForm((prev) => ({
            ...prev,
            documentUrl: docData.documentUrl || prev.documentUrl,
            documentName: docData.documentName || prev.documentName,
            fileSize: docData.fileSize || prev.fileSize,
            mimeType: docData.mimeType || prev.mimeType,
          }));
        }
      } else {
        setFileUploadError(res?.message || 'Upload failed');
      }
    } catch (err) {
      setFileUploadError(err.message || 'File upload failed');
    } finally {
      setUploadingFile(false);
    }
  };

  // Create Policy Submission
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formState.title.trim()) return alert('Please enter policy title');

    setActionLoading(true);
    try {
      const payload = {
        title: formState.title,
        category: formState.category,
        description: formState.description,
        version: formState.version || '1.0',
        effectiveDate: formState.effectiveDate,
        isMandatory: formState.isMandatory,
        status: formState.status,
        documentUrl: formState.documentUrl,
        documentName: formState.documentName,
        fileSize: formState.fileSize,
        mimeType: formState.mimeType,
        visibility: {
          all: formState.visibilityAll,
          departments: formState.selectedDepartments,
          roles: formState.selectedRoles,
        },
      };

      const res = await PolicyApi.create(payload);
      if (res?.success) {
        setCreateModalOpen(false);
        resetForm();
        loadData();
      } else {
        alert(res?.message || 'Failed to create policy');
      }
    } catch (err) {
      alert(err.message || 'Error creating policy');
    } finally {
      setActionLoading(false);
    }
  };

  // Edit Policy Submission
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editPolicy) return;

    setActionLoading(true);
    try {
      const payload = {
        title: formState.title,
        category: formState.category,
        description: formState.description,
        effectiveDate: formState.effectiveDate,
        isMandatory: formState.isMandatory,
        status: formState.status,
        documentUrl: formState.documentUrl,
        documentName: formState.documentName,
        fileSize: formState.fileSize,
        mimeType: formState.mimeType,
        visibility: {
          all: formState.visibilityAll,
          departments: formState.selectedDepartments,
          roles: formState.selectedRoles,
        },
      };

      const res = await PolicyApi.update(editPolicy._id, payload);
      if (res?.success) {
        setEditPolicy(null);
        resetForm();
        loadData();
      } else {
        alert(res?.message || 'Failed to update policy');
      }
    } catch (err) {
      alert(err.message || 'Error updating policy');
    } finally {
      setActionLoading(false);
    }
  };

  // Publish New Version Submission
  const handleVersionSubmit = async (e) => {
    e.preventDefault();
    if (!versionPolicy || !versionForm.newVersion.trim()) {
      return alert('Please enter new version (e.g. 1.1 or 2.0)');
    }

    setActionLoading(true);
    try {
      const payload = {
        newVersion: versionForm.newVersion.trim(),
        summaryOfChanges: versionForm.summaryOfChanges,
        effectiveDate: versionForm.effectiveDate,
        notifyAudience: versionForm.notifyAudience,
        documentUrl: versionForm.documentUrl || versionPolicy.documentUrl,
        documentName: versionForm.documentName || versionPolicy.documentName,
        fileSize: versionForm.fileSize || versionPolicy.fileSize,
        mimeType: versionForm.mimeType || versionPolicy.mimeType,
      };

      const res = await PolicyApi.publishNewVersion(versionPolicy._id, payload);
      if (res?.success) {
        setVersionPolicy(null);
        loadData();
      } else {
        alert(res?.message || 'Failed to publish new version');
      }
    } catch (err) {
      alert(err.message || 'Error publishing version');
    } finally {
      setActionLoading(false);
    }
  };

  // Status Change (Publish / Archive / Draft)
  const handleStatusChange = async (policyId, newStatus) => {
    try {
      const res = await PolicyApi.updateStatus(policyId, newStatus);
      if (res?.success) {
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Status update failed');
    }
  };

  // Delete Policy
  const handleDelete = async (policyId) => {
    if (!window.confirm('Are you sure you want to delete this company policy?')) return;
    try {
      const res = await PolicyApi.delete(policyId);
      if (res?.success) {
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Delete failed');
    }
  };

  // Employee Acknowledge Policy
  const handleAcknowledge = async (policyId) => {
    if (!agreeChecked) {
      return alert('Please check the confirmation box to acknowledge this policy.');
    }

    setActionLoading(true);
    try {
      const res = await PolicyApi.acknowledge(policyId, ackComments);
      if (res?.success) {
        alert(res.message || 'Policy acknowledged successfully!');
        setPreviewPolicy(null);
        setAgreeChecked(false);
        setAckComments('');
        loadData();
      } else {
        alert(res?.message || 'Failed to acknowledge policy');
      }
    } catch (err) {
      alert(err.message || 'Acknowledgement failed');
    } finally {
      setActionLoading(false);
    }
  };

  const resetForm = () => {
    setFormState({
      title: '',
      category: 'attendance',
      description: '',
      version: '1.0',
      effectiveDate: new Date().toISOString().split('T')[0],
      isMandatory: true,
      status: 'published',
      visibilityAll: true,
      selectedDepartments: [],
      selectedRoles: [],
      documentUrl: '',
      documentName: '',
      fileSize: 0,
      mimeType: 'application/pdf',
    });
    setFileUploadError('');
  };

  const openEditModal = (p) => {
    setEditPolicy(p);
    setFormState({
      title: p.title || '',
      category: p.category || 'attendance',
      description: p.description || '',
      version: p.version || '1.0',
      effectiveDate: p.effectiveDate ? new Date(p.effectiveDate).toISOString().split('T')[0] : '',
      isMandatory: p.isMandatory ?? true,
      status: p.status || 'published',
      visibilityAll: p.visibility?.all ?? true,
      selectedDepartments: p.visibility?.departments?.map((d) => (d._id || d).toString()) || [],
      selectedRoles: p.visibility?.roles || [],
      documentUrl: p.documentUrl || '',
      documentName: p.documentName || '',
      fileSize: p.fileSize || 0,
      mimeType: p.mimeType || 'application/pdf',
    });
  };

  const openVersionModal = (p) => {
    setVersionPolicy(p);
    // suggest next version e.g. 1.0 -> 1.1
    let nextV = '2.0';
    try {
      const num = parseFloat(p.version);
      if (!isNaN(num)) nextV = (num + 0.1).toFixed(1);
    } catch (_) {}

    setVersionForm({
      newVersion: nextV,
      summaryOfChanges: '',
      effectiveDate: new Date().toISOString().split('T')[0],
      notifyAudience: true,
      documentUrl: '',
      documentName: '',
      fileSize: 0,
      mimeType: 'application/pdf',
    });
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return dateStr;
    }
  };

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, padding: '28px 32px' }}>
      <GlobalStyles />

      {/* ─── Header ─── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: COLORS.blue.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: COLORS.blue.text,
              }}
            >
              <Icon d={Icons.policy} size={20} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#111827', letterSpacing: '-0.02em' }}>
                Company Policy Management
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
                Review guidelines, versioning, mandatory policies, and employee compliance acknowledgements.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="ds-btn-ghost"
            style={{
              ...btnGhost,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <Icon d={Icons.refresh} size={15} style={refreshing ? { animation: 'spin 1s linear infinite' } : {}} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => {
                resetForm();
                setCreateModalOpen(true);
              }}
              className="ds-btn-primary"
              style={{
                ...btnPrimary,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                background: PRIMARY,
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Icon d={Icons.plus} size={15} />
              <span>Create Policy</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── Metric Cards (Admin Overview) ─── */}
      {isAdmin && stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
          <Card style={{ padding: '16px 20px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Total Policies
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: '#111827' }}>{stats.totalPolicies || policies.length}</span>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>({stats.publishedPolicies || policies.filter((p) => p.status === 'published').length} active)</span>
            </div>
          </Card>

          <Card style={{ padding: '16px 20px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Mandatory Policies
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: COLORS.red.text }}>{stats.mandatoryPolicies || policies.filter((p) => p.isMandatory).length}</span>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>Require employee sign-off</span>
            </div>
          </Card>

          <Card style={{ padding: '16px 20px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Total Sign-offs
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: COLORS.green.text }}>{stats.totalAcknowledgements || 0}</span>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>from {stats.totalActiveEmployees || 'all'} employees</span>
            </div>
          </Card>

          <Card style={{ padding: '16px 20px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Compliance Rate
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: PRIMARY }}>{stats.overallComplianceRate ?? 100}%</span>
              <div style={{ flex: 1, height: 6, background: '#e5e7eb', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${stats.overallComplianceRate ?? 100}%`, height: '100%', background: PRIMARY, borderRadius: 999 }} />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ─── Category Filter Tabs ─── */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 20 }}>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 20,
                fontSize: 12.5,
                fontWeight: active ? 600 : 500,
                border: active ? `1.5px solid ${PRIMARY}` : '1px solid #e5e7eb',
                background: active ? '#EBF5FF' : '#fff',
                color: active ? PRIMARY : '#4b5563',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{cat.label}</span>
              {active && (
                <span
                  style={{
                    background: PRIMARY,
                    color: '#fff',
                    borderRadius: 999,
                    padding: '1px 6px',
                    fontSize: 10,
                    fontWeight: 700,
                  }}
                >
                  {cat.key === 'all'
                    ? policies.length
                    : policies.filter((p) => p.category === cat.key).length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Search & Secondary Filters Bar ─── */}
      <Card style={{ padding: '12px 18px', marginBottom: 20, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}>
            <Icon d={Icons.search} size={15} />
          </div>
          <input
            type="text"
            placeholder="Search policies by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              ...inputStyle,
              paddingLeft: 32,
              fontSize: 13,
              width: '100%',
              borderRadius: 8,
              border: '1px solid #e5e7eb',
            }}
          />
        </div>

        {/* Mandatory Filter */}
        <select
          value={mandatoryFilter}
          onChange={(e) => setMandatoryFilter(e.target.value)}
          style={{ ...selectStyle, fontSize: 13, padding: '7px 12px', borderRadius: 8, border: '1px solid #e5e7eb' }}
        >
          <option value="all">Mandatory & Optional</option>
          <option value="mandatory">Mandatory Only</option>
          <option value="optional">Optional Only</option>
        </select>

        {/* Status Filter (Admin) */}
        {isAdmin && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...selectStyle, fontSize: 13, padding: '7px 12px', borderRadius: 8, border: '1px solid #e5e7eb' }}
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        )}
      </Card>

      {/* ─── Policy List / Grid ─── */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Spinner />
          <div style={{ marginTop: 12, fontSize: 13, color: '#6b7280' }}>Loading policies...</div>
        </div>
      ) : policies.length === 0 ? (
        <Card style={{ padding: '60px 24px', textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, borderRadius: 24, background: '#f3f4f6', margin: '0 auto 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
            <Icon d={Icons.fileText} size={24} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111827', margin: '0 0 6px' }}>No policies found</h3>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '0 0 16px' }}>
            {searchQuery || selectedCategory !== 'all'
              ? 'Try adjusting your search criteria or category filter.'
              : 'No company policies have been published yet.'}
          </p>
          {isAdmin && (
            <button
              onClick={() => {
                resetForm();
                setCreateModalOpen(true);
              }}
              style={{ ...btnPrimary, padding: '8px 18px', fontSize: 13, borderRadius: 8 }}
            >
              Create First Policy
            </button>
          )}
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 20 }}>
          {policies.map((p) => {
            const catMeta = CATEGORY_MAP[p.category] || { label: p.category, tone: 'slate' };
            const toneObj = COLORS[catMeta.tone] || COLORS.slate;

            return (
              <Card
                key={p._id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: 20,
                  borderRadius: 12,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                {/* Top Badges */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        background: toneObj.bg,
                        color: toneObj.text,
                        border: `1px solid ${toneObj.border}`,
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {catMeta.label}
                    </span>

                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        background: '#f3f4f6',
                        color: '#374151',
                        fontFamily: mono,
                      }}
                    >
                      v{p.version}
                    </span>

                    {p.isMandatory ? (
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background: COLORS.red.bg,
                          color: COLORS.red.text,
                          border: `1px solid ${COLORS.red.border}`,
                        }}
                      >
                        Mandatory
                      </span>
                    ) : (
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          background: '#f9fafb',
                          color: '#6b7280',
                          border: '1px solid #e5e7eb',
                        }}
                      >
                        Optional
                      </span>
                    )}
                  </div>

                  {/* Status badge */}
                  {isAdmin && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        textTransform: 'capitalize',
                        color:
                          p.status === 'published'
                            ? COLORS.green.text
                            : p.status === 'archived'
                            ? '#9ca3af'
                            : COLORS.amber.text,
                      }}
                    >
                      ● {p.status}
                    </span>
                  )}
                </div>

                {/* Title & Description */}
                <h3
                  onClick={() => setPreviewPolicy(p)}
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#111827',
                    margin: '0 0 6px',
                    cursor: 'pointer',
                    lineHeight: 1.35,
                  }}
                >
                  {p.title}
                </h3>
                <p
                  style={{
                    fontSize: 13,
                    color: '#4b5563',
                    margin: '0 0 14px',
                    lineHeight: 1.5,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {p.description || 'No description provided.'}
                </p>

                {/* Document Pill & Meta */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: '#f9fafb',
                    border: '1px solid #f3f4f6',
                    marginBottom: 14,
                    fontSize: 12,
                    color: '#6b7280',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                    <Icon d={Icons.fileText} size={15} color={PRIMARY} />
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontWeight: 500,
                        color: '#1f2937',
                      }}
                    >
                      {p.documentName || 'Policy_Document.pdf'}
                    </span>
                    {p.fileSize > 0 && <span style={{ color: '#9ca3af' }}>({formatFileSize(p.fileSize)})</span>}
                  </div>

                  <span style={{ fontSize: 11, color: '#9ca3af', flexShrink: 0 }}>
                    Eff: {formatDate(p.effectiveDate)}
                  </span>
                </div>

                {/* Acknowledgement Status / Progress */}
                <div style={{ marginTop: 'auto', marginBottom: 14 }}>
                  {isAdmin && p.acknowledgementStats ? (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 500, color: '#4b5563', marginBottom: 5 }}>
                        <span>Acknowledgements</span>
                        <span style={{ fontWeight: 700, color: p.acknowledgementStats.complianceRate >= 80 ? COLORS.green.text : PRIMARY }}>
                          {p.acknowledgementStats.acknowledgedCount} / {p.acknowledgementStats.targetCount} ({p.acknowledgementStats.complianceRate}%)
                        </span>
                      </div>
                      <div style={{ height: 6, background: '#f3f4f6', borderRadius: 999, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${p.acknowledgementStats.complianceRate}%`,
                            height: '100%',
                            background: p.acknowledgementStats.complianceRate >= 80 ? '#10B981' : PRIMARY,
                            borderRadius: 999,
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      {p.isAcknowledged ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.green.text, fontSize: 12, fontWeight: 600 }}>
                          <Icon d={Icons.checkCircle} size={15} color={COLORS.green.text} />
                          <span>Acknowledged on {formatDate(p.userAcknowledgement?.acknowledgedAt)} (v{p.userAcknowledgement?.policyVersion})</span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.amber.text, fontSize: 12, fontWeight: 600 }}>
                          <Icon d={Icons.alertCircle} size={15} color={COLORS.amber.text} />
                          <span>{p.isMandatory ? 'Sign-off Required' : 'Optional Read'}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Buttons Bar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f3f4f6', paddingTop: 12 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      onClick={() => setPreviewPolicy(p)}
                      style={{
                        ...btnGhost,
                        padding: '6px 10px',
                        fontSize: 12,
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        color: PRIMARY,
                        fontWeight: 600,
                      }}
                    >
                      <Icon d={Icons.eye} size={14} />
                      <span>Read</span>
                    </button>

                    {p.documentUrl && (
                      <a
                        href={p.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          ...btnGhost,
                          padding: '6px 10px',
                          fontSize: 12,
                          borderRadius: 6,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          color: '#4b5563',
                          textDecoration: 'none',
                        }}
                      >
                        <Icon d={Icons.download} size={14} />
                        <span>PDF</span>
                      </a>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 4 }}>
                    {isAdmin ? (
                      <>
                        <button
                          onClick={() => setReportPolicy(p)}
                          title="View compliance & acknowledgement report"
                          style={{ ...btnGhost, padding: '6px 8px', borderRadius: 6, color: '#374151' }}
                        >
                          <Icon d={Icons.users} size={15} />
                        </button>
                        <button
                          onClick={() => handleStatusChange(p._id, p.status === 'published' ? 'archived' : 'published')}
                          title={p.status === 'published' ? 'Archive policy' : 'Publish policy'}
                          style={{ ...btnGhost, padding: '6px 8px', borderRadius: 6, color: '#4b5563' }}
                        >
                          <Icon d={Icons.shield} size={15} />
                        </button>
                        <button
                          onClick={() => openVersionModal(p)}
                          title="Publish new version"
                          style={{ ...btnGhost, padding: '6px 8px', borderRadius: 6, color: PRIMARY }}
                        >
                          <Icon d={Icons.history} size={15} />
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          title="Edit policy"
                          style={{ ...btnGhost, padding: '6px 8px', borderRadius: 6, color: '#4b5563' }}
                        >
                          <Icon d={Icons.edit} size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(p._id)}
                          title="Delete policy"
                          style={{ ...btnGhost, padding: '6px 8px', borderRadius: 6, color: COLORS.red.text }}
                        >
                          <Icon d={Icons.trash} size={15} />
                        </button>
                      </>
                    ) : (
                      !p.isAcknowledged && (
                        <button
                          onClick={() => setPreviewPolicy(p)}
                          style={{
                            ...btnPrimary,
                            padding: '6px 12px',
                            fontSize: 12,
                            borderRadius: 6,
                            background: PRIMARY,
                            color: '#fff',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          Acknowledge
                        </button>
                      )
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: Create Policy Modal
      ───────────────────────────────────────────────────────────── */}
      {createModalOpen && (
        <div style={modalBackdropStyle}>
          <div style={modalContainerStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#111827' }}>Create New Company Policy</h2>
                <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>
                  Define guidelines, versioning, audience visibility, and upload documentation.
                </p>
              </div>
              <button onClick={() => setCreateModalOpen(false)} style={closeBtnStyle}>
                <Icon d={Icons.x} size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 14 }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>Policy Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Remote Work and Attendance Policy 2026"
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Category *</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    style={{ ...selectStyle, width: '100%', borderRadius: 8 }}
                  >
                    {CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Initial Version</label>
                  <input
                    type="text"
                    placeholder="1.0"
                    value={formState.version}
                    onChange={(e) => setFormState({ ...formState, version: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Effective Date</label>
                  <input
                    type="date"
                    value={formState.effectiveDate}
                    onChange={(e) => setFormState({ ...formState, effectiveDate: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Initial Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                    style={{ ...selectStyle, width: '100%', borderRadius: 8 }}
                  >
                    <option value="published">Published (Live to Employees)</option>
                    <option value="draft">Draft (Hidden from Employees)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>Summary / Purpose</label>
                <textarea
                  rows={3}
                  placeholder="Outline the core objective and scope of this policy..."
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  style={{ ...inputStyle, width: '100%', borderRadius: 8, resize: 'vertical' }}
                />
              </div>

              {/* Document File Upload */}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Upload Policy Document (PDF / DOC)</label>
                <div
                  style={{
                    border: '1.5px dashed #d1d5db',
                    borderRadius: 10,
                    padding: 18,
                    textAlign: 'center',
                    background: '#f9fafb',
                  }}
                >
                  <input
                    type="file"
                    id="policyDocInput"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => handleFileUpload(e, 'create')}
                    style={{ display: 'none' }}
                  />
                  <label
                    htmlFor="policyDocInput"
                    style={{
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      color: PRIMARY,
                      fontWeight: 600,
                      fontSize: 13,
                    }}
                  >
                    <Icon d={Icons.fileText} size={18} />
                    <span>{uploadingFile ? 'Uploading file...' : 'Choose PDF/DOC file'}</span>
                  </label>
                  {formState.documentName && (
                    <div style={{ marginTop: 8, fontSize: 12, color: '#374151', fontWeight: 500 }}>
                      ✓ Selected: {formState.documentName} ({formatFileSize(formState.fileSize)})
                    </div>
                  )}
                  {fileUploadError && <div style={{ color: COLORS.red.text, fontSize: 12, marginTop: 4 }}>{fileUploadError}</div>}
                </div>
              </div>

              {/* Mandatory & Visibility settings */}
              <div style={{ padding: 14, background: '#f9fafb', borderRadius: 8, marginBottom: 18, border: '1px solid #f3f4f6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <input
                    type="checkbox"
                    id="mandatoryCheck"
                    checked={formState.isMandatory}
                    onChange={(e) => setFormState({ ...formState, isMandatory: e.target.checked })}
                    style={{ width: 16, height: 16 }}
                  />
                  <label htmlFor="mandatoryCheck" style={{ fontSize: 13, fontWeight: 600, color: '#111827', cursor: 'pointer' }}>
                    Mandatory Policy (All targeted employees must review and acknowledge)
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="checkbox"
                    id="visAllCheck"
                    checked={formState.visibilityAll}
                    onChange={(e) => setFormState({ ...formState, visibilityAll: e.target.checked })}
                    style={{ width: 16, height: 16 }}
                  />
                  <label htmlFor="visAllCheck" style={{ fontSize: 13, fontWeight: 500, color: '#374151', cursor: 'pointer' }}>
                    Visible to all company employees
                  </label>
                </div>

                {!formState.visibilityAll && (
                  <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#4b5563', display: 'block', marginBottom: 4 }}>
                        Limit to Departments:
                      </label>
                      <select
                        multiple
                        value={formState.selectedDepartments}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            selectedDepartments: Array.from(e.target.selectedOptions, (o) => o.value),
                          })
                        }
                        style={{ ...selectStyle, width: '100%', height: 75, fontSize: 12 }}
                      >
                        {departments.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#4b5563', display: 'block', marginBottom: 4 }}>
                        Limit to Roles:
                      </label>
                      <select
                        multiple
                        value={formState.selectedRoles}
                        onChange={(e) =>
                          setFormState({
                            ...formState,
                            selectedRoles: Array.from(e.target.selectedOptions, (o) => o.value),
                          })
                        }
                        style={{ ...selectStyle, width: '100%', height: 75, fontSize: 12 }}
                      >
                        {ROLES_LIST.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  style={{ ...btnGhost, padding: '9px 16px', borderRadius: 8, fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || uploadingFile}
                  style={{
                    ...btnPrimary,
                    padding: '9px 20px',
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 600,
                    background: PRIMARY,
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {actionLoading ? 'Creating...' : 'Create & Publish Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: Edit Policy Modal
      ───────────────────────────────────────────────────────────── */}
      {editPolicy && (
        <div style={modalBackdropStyle}>
          <div style={modalContainerStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#111827' }}>Edit Policy: {editPolicy.title}</h2>
                <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>
                  Update metadata, effective date, and target audience.
                </p>
              </div>
              <button onClick={() => setEditPolicy(null)} style={closeBtnStyle}>
                <Icon d={Icons.x} size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} style={{ padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 14 }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={labelStyle}>Policy Title *</label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Category *</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    style={{ ...selectStyle, width: '100%', borderRadius: 8 }}
                  >
                    {CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Effective Date</label>
                  <input
                    type="date"
                    value={formState.effectiveDate}
                    onChange={(e) => setFormState({ ...formState, effectiveDate: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                    style={{ ...selectStyle, width: '100%', borderRadius: 8 }}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>Summary / Purpose</label>
                <textarea
                  rows={3}
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  style={{ ...inputStyle, width: '100%', borderRadius: 8, resize: 'vertical' }}
                />
              </div>

              {/* Update Document if needed */}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Replace Document File (Optional)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <input
                    type="file"
                    id="editPolicyDocInput"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => handleFileUpload(e, 'edit')}
                    style={{ display: 'none' }}
                  />
                  <label
                    htmlFor="editPolicyDocInput"
                    style={{
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      color: PRIMARY,
                      fontWeight: 600,
                      fontSize: 12.5,
                      padding: '7px 14px',
                      background: '#f3f4f6',
                      borderRadius: 6,
                    }}
                  >
                    <Icon d={Icons.fileText} size={16} />
                    <span>{uploadingFile ? 'Uploading...' : 'Choose new file'}</span>
                  </label>
                  <span style={{ fontSize: 12, color: '#4b5563' }}>
                    {formState.documentName ? formState.documentName : 'Current document retained'}
                  </span>
                </div>
              </div>

              {/* Mandatory switch */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <input
                  type="checkbox"
                  id="editMandatoryCheck"
                  checked={formState.isMandatory}
                  onChange={(e) => setFormState({ ...formState, isMandatory: e.target.checked })}
                  style={{ width: 16, height: 16 }}
                />
                <label htmlFor="editMandatoryCheck" style={{ fontSize: 13, fontWeight: 600, color: '#111827', cursor: 'pointer' }}>
                  Mandatory Policy Sign-off
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setEditPolicy(null)}
                  style={{ ...btnGhost, padding: '9px 16px', borderRadius: 8, fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{ ...btnPrimary, padding: '9px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, background: PRIMARY }}
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: Publish New Version Modal
      ───────────────────────────────────────────────────────────── */}
      {versionPolicy && (
        <div style={modalBackdropStyle}>
          <div style={modalContainerStyle}>
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#111827' }}>
                  Publish New Version (Current: v{versionPolicy.version})
                </h2>
                <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>
                  Previous versions will be archived in the revision history.
                </p>
              </div>
              <button onClick={() => setVersionPolicy(null)} style={closeBtnStyle}>
                <Icon d={Icons.x} size={18} />
              </button>
            </div>

            <form onSubmit={handleVersionSubmit} style={{ padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 14 }}>
                <div>
                  <label style={labelStyle}>New Version Tag *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1.1 or 2.0"
                    value={versionForm.newVersion}
                    onChange={(e) => setVersionForm({ ...versionForm, newVersion: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Effective Date</label>
                  <input
                    type="date"
                    value={versionForm.effectiveDate}
                    onChange={(e) => setVersionForm({ ...versionForm, effectiveDate: e.target.value })}
                    style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>Summary of Changes (Release Notes)</label>
                <textarea
                  rows={3}
                  placeholder="Describe what was updated or added in this version..."
                  value={versionForm.summaryOfChanges}
                  onChange={(e) => setVersionForm({ ...versionForm, summaryOfChanges: e.target.value })}
                  style={{ ...inputStyle, width: '100%', borderRadius: 8 }}
                />
              </div>

              {/* Document upload for new version */}
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Upload New Document Version (PDF/DOC)</label>
                <div style={{ border: '1.5px dashed #d1d5db', borderRadius: 10, padding: 18, textAlign: 'center', background: '#f9fafb' }}>
                  <input
                    type="file"
                    id="versionDocInput"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => handleFileUpload(e, 'version')}
                    style={{ display: 'none' }}
                  />
                  <label
                    htmlFor="versionDocInput"
                    style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, color: PRIMARY, fontWeight: 600, fontSize: 13 }}
                  >
                    <Icon d={Icons.fileText} size={18} />
                    <span>{uploadingFile ? 'Uploading new PDF...' : 'Choose updated PDF'}</span>
                  </label>
                  {versionForm.documentName && (
                    <div style={{ marginTop: 8, fontSize: 12, color: '#374151', fontWeight: 500 }}>
                      ✓ Selected: {versionForm.documentName} ({formatFileSize(versionForm.fileSize)})
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <input
                  type="checkbox"
                  id="notifyAudienceCheck"
                  checked={versionForm.notifyAudience}
                  onChange={(e) => setVersionForm({ ...versionForm, notifyAudience: e.target.checked })}
                  style={{ width: 16, height: 16 }}
                />
                <label htmlFor="notifyAudienceCheck" style={{ fontSize: 13, fontWeight: 600, color: '#111827', cursor: 'pointer' }}>
                  Notify all employees via push notification for re-acknowledgement
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setVersionPolicy(null)}
                  style={{ ...btnGhost, padding: '9px 16px', borderRadius: 8, fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || uploadingFile}
                  style={{ ...btnPrimary, padding: '9px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, background: PRIMARY }}
                >
                  {actionLoading ? 'Publishing...' : 'Publish & Broadcast Version'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 4: Acknowledgements & Compliance Report Modal
      ───────────────────────────────────────────────────────────── */}
      {reportPolicy && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalContainerStyle, maxWidth: 840 }}>
            <div style={modalHeaderStyle}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#111827' }}>
                  Compliance & Acknowledgement Report
                </h2>
                <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>
                  {reportPolicy.title} (v{reportPolicy.version}) • {reportPolicy.isMandatory ? 'Mandatory' : 'Optional'}
                </p>
              </div>
              <button onClick={() => setReportPolicy(null)} style={closeBtnStyle}>
                <Icon d={Icons.x} size={18} />
              </button>
            </div>

            <div style={{ padding: '20px 24px' }}>
              {/* Summary Stats Banner */}
              {reportData?.stats && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 18 }}>
                  <div style={{ padding: '12px 16px', background: '#f9fafb', borderRadius: 8, border: '1px solid #f3f4f6' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Target Employees</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#111827', marginTop: 4 }}>{reportData.stats.totalTarget}</div>
                  </div>
                  <div style={{ padding: '12px 16px', background: COLORS.green.bg, borderRadius: 8, border: `1px solid ${COLORS.green.border}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: COLORS.green.text, textTransform: 'uppercase' }}>Acknowledged</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.green.text, marginTop: 4 }}>{reportData.stats.acknowledgedCount}</div>
                  </div>
                  <div style={{ padding: '12px 16px', background: COLORS.amber.bg, borderRadius: 8, border: `1px solid ${COLORS.amber.border}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: COLORS.amber.text, textTransform: 'uppercase' }}>Pending</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.amber.text, marginTop: 4 }}>{reportData.stats.pendingCount}</div>
                  </div>
                  <div style={{ padding: '12px 16px', background: '#EBF5FF', borderRadius: 8, border: '1px solid #BFDBFE' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: PRIMARY, textTransform: 'uppercase' }}>Compliance Rate</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: PRIMARY, marginTop: 4 }}>{reportData.stats.complianceRate}%</div>
                  </div>
                </div>
              )}

              {/* Search & Tabs */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {['all', 'acknowledged', 'pending'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setReportTab(t)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: reportTab === t ? 700 : 500,
                        border: 'none',
                        cursor: 'pointer',
                        background: reportTab === t ? PRIMARY : '#f3f4f6',
                        color: reportTab === t ? '#fff' : '#4b5563',
                        textTransform: 'capitalize',
                      }}
                    >
                      {t}
                      {reportData && (
                        <span style={{ marginLeft: 6, opacity: 0.85 }}>
                          (
                          {t === 'all'
                            ? reportData.stats?.totalTarget
                            : t === 'acknowledged'
                            ? reportData.stats?.acknowledgedCount
                            : reportData.stats?.pendingCount}
                          )
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                <div style={{ position: 'relative', width: 220 }}>
                  <input
                    type="text"
                    placeholder="Search employee..."
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    style={{ ...inputStyle, padding: '6px 10px', fontSize: 12, width: '100%', borderRadius: 6 }}
                  />
                </div>
              </div>

              {/* Employees Table */}
              <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                {reportLoading ? (
                  <div style={{ textAlign: 'center', padding: 30 }}>
                    <Spinner />
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', color: '#6b7280', fontSize: 11, textTransform: 'uppercase' }}>
                        <th style={{ padding: '10px 14px' }}>Employee</th>
                        <th style={{ padding: '10px 14px' }}>Department</th>
                        <th style={{ padding: '10px 14px' }}>Role</th>
                        <th style={{ padding: '10px 14px' }}>Status</th>
                        <th style={{ padding: '10px 14px' }}>Date & Version</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        let list = [];
                        if (reportTab === 'acknowledged') list = reportData?.acknowledged || [];
                        else if (reportTab === 'pending') list = reportData?.pending || [];
                        else list = [...(reportData?.acknowledged || []), ...(reportData?.pending || [])];

                        if (list.length === 0) {
                          return (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: '#9ca3af' }}>
                                No employee records found for this view.
                              </td>
                            </tr>
                          );
                        }

                        return list.map((emp) => (
                          <tr key={emp._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '10px 14px' }}>
                              <div style={{ fontWeight: 600, color: '#111827' }}>{emp.name}</div>
                              <div style={{ fontSize: 11, color: '#6b7280' }}>
                                {emp.email} • ID: {emp.employeeId}
                              </div>
                            </td>
                            <td style={{ padding: '10px 14px', color: '#4b5563' }}>{emp.department}</td>
                            <td style={{ padding: '10px 14px', color: '#4b5563', textTransform: 'capitalize' }}>{emp.role}</td>
                            <td style={{ padding: '10px 14px' }}>
                              {emp.acknowledged ? (
                                <span style={{ padding: '3px 8px', borderRadius: 4, background: COLORS.green.bg, color: COLORS.green.text, fontSize: 11, fontWeight: 700 }}>
                                  Acknowledged
                                </span>
                              ) : (
                                <span style={{ padding: '3px 8px', borderRadius: 4, background: COLORS.amber.bg, color: COLORS.amber.text, fontSize: 11, fontWeight: 700 }}>
                                  Pending
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '10px 14px', color: '#6b7280' }}>
                              {emp.acknowledged ? (
                                <div>
                                  <div>{formatDate(emp.acknowledgedAt)}</div>
                                  <div style={{ fontSize: 10, color: '#9ca3af' }}>v{emp.policyVersion}</div>
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 5: Policy Reader & Employee Sign-off Modal
      ───────────────────────────────────────────────────────────── */}
      {previewPolicy && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalContainerStyle, maxWidth: 760 }}>
            <div style={modalHeaderStyle}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: '#f3f4f6', textTransform: 'uppercase' }}>
                    {previewPolicy.category.replace(/_/g, ' ')}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: '#f3f4f6' }}>
                    v{previewPolicy.version}
                  </span>
                  {previewPolicy.isMandatory && (
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: COLORS.red.bg, color: COLORS.red.text }}>
                      Mandatory
                    </span>
                  )}
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#111827' }}>{previewPolicy.title}</h2>
              </div>
              <button onClick={() => setPreviewPolicy(null)} style={closeBtnStyle}>
                <Icon d={Icons.x} size={18} />
              </button>
            </div>

            <div style={{ padding: '20px 24px', maxHeight: 'calc(85vh - 160px)', overflowY: 'auto' }}>
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 6px', textTransform: 'uppercase' }}>
                  Policy Overview
                </h4>
                <p style={{ fontSize: 14, color: '#4b5563', lineHeight: 1.6, margin: 0 }}>
                  {previewPolicy.description || 'No detailed text available.'}
                </p>
              </div>

              {/* Document Link Banner */}
              {previewPolicy.documentUrl && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 8,
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb',
                    marginBottom: 20,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 6, background: COLORS.blue.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: PRIMARY }}>
                      <Icon d={Icons.fileText} size={18} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
                        {previewPolicy.documentName || 'Official_Policy_Document.pdf'}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#6b7280' }}>
                        Version {previewPolicy.version} • Effective {formatDate(previewPolicy.effectiveDate)}
                      </div>
                    </div>
                  </div>

                  <a
                    href={previewPolicy.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      ...btnPrimary,
                      padding: '7px 14px',
                      fontSize: 12.5,
                      borderRadius: 6,
                      background: PRIMARY,
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      textDecoration: 'none',
                    }}
                  >
                    <Icon d={Icons.externalLink} size={14} />
                    <span>Open / Download PDF</span>
                  </a>
                </div>
              )}

              {/* Revision History */}
              {previewPolicy.versionHistory?.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700, color: '#374151', margin: '0 0 8px', textTransform: 'uppercase' }}>
                    Revision History
                  </h4>
                  <div style={{ border: '1px solid #f3f4f6', borderRadius: 8, overflow: 'hidden' }}>
                    {previewPolicy.versionHistory.map((vh, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #f3f4f6', fontSize: 12 }}>
                        <div>
                          <span style={{ fontWeight: 700, fontFamily: mono, marginRight: 8 }}>v{vh.version}</span>
                          <span style={{ color: '#4b5563' }}>{vh.summaryOfChanges || 'Revision'}</span>
                        </div>
                        <span style={{ color: '#9ca3af' }}>{formatDate(vh.effectiveDate)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Employee Acknowledgement Card */}
              {previewPolicy.isAcknowledged ? (
                <div style={{ padding: 16, background: COLORS.green.bg, borderRadius: 8, border: `1px solid ${COLORS.green.border}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: COLORS.green.text, fontWeight: 700, fontSize: 14 }}>
                    <Icon d={Icons.checkCircle} size={18} color={COLORS.green.text} />
                    <span>Policy Acknowledged</span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#0F6E56' }}>
                    You officially acknowledged this policy (v{previewPolicy.userAcknowledgement?.policyVersion}) on{' '}
                    {formatDate(previewPolicy.userAcknowledgement?.acknowledgedAt)}.
                  </p>
                </div>
              ) : (
                <div style={{ padding: 18, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                  <h4 style={{ fontSize: 13.5, fontWeight: 700, color: '#111827', margin: '0 0 8px' }}>
                    Employee Sign-off & Confirmation
                  </h4>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 12 }}>
                    <input
                      type="checkbox"
                      id="ackAgreeCheck"
                      checked={agreeChecked}
                      onChange={(e) => setAgreeChecked(e.target.checked)}
                      style={{ marginTop: 2, width: 16, height: 16 }}
                    />
                    <label htmlFor="ackAgreeCheck" style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.5, cursor: 'pointer' }}>
                      I confirm that I have accessed, read, understood, and agree to adhere to the provisions and responsibilities outlined in this company policy.
                    </label>
                  </div>

                  <input
                    type="text"
                    placeholder="Optional notes or questions regarding this policy..."
                    value={ackComments}
                    onChange={(e) => setAckComments(e.target.value)}
                    style={{ ...inputStyle, width: '100%', fontSize: 12, marginBottom: 12, borderRadius: 6 }}
                  />

                  <button
                    onClick={() => handleAcknowledge(previewPolicy._id)}
                    disabled={!agreeChecked || actionLoading}
                    style={{
                      ...btnPrimary,
                      padding: '8px 18px',
                      fontSize: 13,
                      borderRadius: 6,
                      background: agreeChecked ? '#10B981' : '#9ca3af',
                      color: '#fff',
                      border: 'none',
                      cursor: agreeChecked ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {actionLoading ? 'Submitting...' : 'Sign and Acknowledge Policy'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Shared Modal Styles ─────────────────────────────────────────────────────
const modalBackdropStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(17, 24, 39, 0.45)',
  backdropFilter: 'blur(3px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  padding: 16,
};

const modalContainerStyle = {
  background: '#fff',
  borderRadius: 14,
  width: '100%',
  maxWidth: 620,
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  overflow: 'hidden',
  animation: 'fadeUp 0.2s ease',
};

const modalHeaderStyle = {
  padding: '16px 24px',
  borderBottom: '1px solid #f3f4f6',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const closeBtnStyle = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: '#6b7280',
  padding: 4,
  borderRadius: 6,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const labelStyle = {
  fontSize: 12,
  fontWeight: 600,
  color: '#374151',
  display: 'block',
  marginBottom: 4,
};
