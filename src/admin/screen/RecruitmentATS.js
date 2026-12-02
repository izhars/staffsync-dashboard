// src/admin/screen/RecruitmentATS.js
import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminContext, normalizeRole } from '../context/AdminContext';
import RecruitmentApi from '../api/RecruitmentApi';
import DepartmentsApi from '../api/DepartmentsApi';
import EmployeesApi from '../api/EmployeesApi';
import ShiftApi from '../api/ShiftApi';
import {
  GlobalStyles,
  GlobalStylesV2,
  Card,
  Badge,
  IconChip,
  SectionLabel,
  Spinner,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  COLORS,
  font,
  mono,
  btnGhost,
  btnPrimary,
  inputStyle,
} from '../designSystem';

// ── Constants & Helpers ─────────────────────────────────────────────────────
const STAGES = [
  { key: 'applied', label: 'Applied', tone: 'slate' },
  { key: 'screening', label: 'Screening', tone: 'blue' },
  { key: 'shortlisted', label: 'Shortlisted', tone: 'purple' },
  { key: 'interview', label: 'Interview', tone: 'amber' },
  { key: 'offered', label: 'Offered', tone: 'blue' },
  { key: 'hired', label: 'Hired', tone: 'green' },
  { key: 'rejected', label: 'Rejected', tone: 'red' },
];

const STAGE_MAP = Object.fromEntries(STAGES.map((s) => [s.key, s]));

const JOB_STATUS_TONES = {
  open: 'green',
  draft: 'slate',
  on_hold: 'amber',
  closed: 'red',
};

const INTERVIEW_STATUS_TONES = {
  scheduled: 'blue',
  rescheduled: 'amber',
  completed: 'green',
  cancelled: 'red',
  no_show: 'red',
};

const RECOMMENDATION_LABELS = {
  strong_hire: { label: 'Strong Hire', tone: 'green' },
  hire: { label: 'Hire', tone: 'green' },
  neutral: { label: 'Neutral / Hold', tone: 'amber' },
  no_hire: { label: 'No Hire', tone: 'red' },
  strong_no_hire: { label: 'Strong No Hire', tone: 'red' },
};

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    : '—';

const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    : '—';

const ModalShell = ({ title, subtitle, onClose, maxWidth = 720, children }) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15,23,42,0.45)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: 16,
    }}
    onClick={onClose}
  >
    <div
      style={{
        background: CARD_BG,
        borderRadius: 14,
        maxWidth,
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        border: '0.5px solid #e5e7eb',
        boxShadow: '0 24px 48px rgba(15,23,42,0.18)',
        animation: 'fadeUp 0.2s ease',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        style={{
          padding: '18px 22px',
          borderBottom: '0.5px solid #f3f4f6',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 12,
          position: 'sticky',
          top: 0,
          background: CARD_BG,
          zIndex: 5,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#1a1d29' }}>{title}</h2>
          {subtitle && (
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: '#f3f4f6',
            border: 'none',
            borderRadius: 8,
            width: 30,
            height: 30,
            cursor: 'pointer',
            fontSize: 15,
            color: '#374151',
          }}
        >
          ✕
        </button>
      </div>
      <div style={{ padding: 22 }}>{children}</div>
    </div>
  </div>
);

const RatingSelector = ({ label, value, onChange }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
    <span style={{ fontSize: 12.5, fontWeight: 600, color: '#374151' }}>{label}</span>
    <div style={{ display: 'flex', gap: 6 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value === n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            style={{
              width: 32,
              height: 30,
              borderRadius: 7,
              border: `1px solid ${active ? PRIMARY : '#e5e7eb'}`,
              background: active ? COLORS.blue.bg : '#fff',
              color: active ? PRIMARY : '#6b7280',
              fontWeight: 700,
              fontSize: 12.5,
              cursor: 'pointer',
            }}
          >
            {n}
          </button>
        );
      })}
    </div>
  </div>
);

// ═════════════════════════════════════════════════════════════════════════════
// Main Component
// ═════════════════════════════════════════════════════════════════════════════
export default function RecruitmentATS() {
  const navigate = useNavigate();
  const { admin, organization } = useContext(AdminContext) || {};
  const role = normalizeRole(admin?.role);
  const canManageJobs = ['superadmin', 'hr_admin', 'platform_superadmin', 'platform_admin'].includes(role);
  const canManagePipeline = ['superadmin', 'hr_admin', 'manager', 'platform_superadmin', 'platform_admin'].includes(role);

  // Active tab
  const [activeTab, setActiveTab] = useState(canManagePipeline ? 'jobs' : 'interviews');
  const [pipelineView, setPipelineView] = useState('board'); // 'board' | 'table'

  // Core data
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);

  // Loading & Alerts
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Filters
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('');
  const [appSearch, setAppSearch] = useState('');
  const [appJobFilter, setAppJobFilter] = useState('');
  const [appStageFilter, setAppStageFilter] = useState('');
  const [ivFilterMode, setIvFilterMode] = useState(canManagePipeline ? 'all' : 'mine');
  const [ivStatusFilter, setIvStatusFilter] = useState('');

  // Modals
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [addCandidateOpen, setAddCandidateOpen] = useState(false);
  const [detailCandidateId, setDetailCandidateId] = useState(null);
  const [detailCandidate, setDetailCandidate] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [scheduleModalData, setScheduleModalData] = useState(null); // { application? }
  const [feedbackInterview, setFeedbackInterview] = useState(null);
  const [convertCandidate, setConvertCandidate] = useState(null);
  const [shareJob, setShareJob] = useState(null);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const promises = [
        RecruitmentApi.getInterviews(ivFilterMode === 'mine' ? { myInterviews: true } : {}),
      ];
      if (canManagePipeline) {
        promises.push(
          RecruitmentApi.getStats(),
          RecruitmentApi.getJobs(),
          RecruitmentApi.getApplications(),
          DepartmentsApi.fetchDepartments(),
          EmployeesApi.getAllEmployees(),
          ShiftApi.getShifts({ isActive: true })
        );
      }

      const results = await Promise.allSettled(promises);

      if (results[0].status === 'fulfilled' && results[0].value?.success) {
        setInterviews(results[0].value.data || []);
      }

      if (canManagePipeline) {
        if (results[1]?.status === 'fulfilled' && results[1].value?.success) {
          setStats(results[1].value.data);
        }
        if (results[2]?.status === 'fulfilled' && results[2].value?.success) {
          setJobs(results[2].value.data || []);
        }
        if (results[3]?.status === 'fulfilled' && results[3].value?.success) {
          setApplications(results[3].value.data || []);
        }
        if (results[4]?.status === 'fulfilled' && results[4].value?.success) {
          setDepartments(results[4].value.departments || []);
        }
        if (results[5]?.status === 'fulfilled' && results[5].value?.success) {
          setEmployees(results[5].value.employees || []);
        }
        if (results[6]?.status === 'fulfilled' && results[6].value?.success) {
          setShifts(results[6].value.data || []);
        }
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to load recruitment data');
    } finally {
      setLoading(false);
    }
  }, [canManagePipeline, ivFilterMode, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadCandidateDetail = useCallback(
    async (id) => {
      if (!id) return;
      setDetailCandidateId(id);
      setDetailLoading(true);
      try {
        const res = await RecruitmentApi.getApplicationById(id);
        if (res?.success) setDetailCandidate(res.data);
      } catch (err) {
        showToast('error', err.message || 'Failed to fetch candidate details');
      } finally {
        setDetailLoading(false);
      }
    },
    [showToast]
  );

  const orgCode =
    organization?.companyCode ||
    localStorage.getItem('organizationCode') ||
    '';

  const copyCareersLink = () => {
    if (!orgCode) {
      showToast('error', 'Organization code not available');
      return;
    }
    const url = `${window.location.origin}/careers/${orgCode}`;
    navigator.clipboard?.writeText(url);
    showToast('success', `Copied Careers Portal link: ${url}`);
  };

  // Filtered lists
  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (jobStatusFilter && j.status !== jobStatusFilter) return false;
      if (jobSearch.trim()) {
        const q = jobSearch.toLowerCase();
        const hay = `${j.title} ${j.jobCode} ${j.designation} ${j.location} ${j.department?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, jobStatusFilter, jobSearch]);

  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (appJobFilter && String(a.jobOpening?._id || a.jobOpening) !== appJobFilter) return false;
      if (appStageFilter && a.stage !== appStageFilter) return false;
      if (appSearch.trim()) {
        const q = appSearch.toLowerCase();
        const hay = `${a.fullName} ${a.email} ${a.phone} ${a.applicationNumber} ${a.currentCompany} ${(a.skills || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, appJobFilter, appStageFilter, appSearch]);

  const filteredInterviews = useMemo(() => {
    return interviews.filter((iv) => {
      if (ivStatusFilter && iv.status !== ivStatusFilter) return false;
      return true;
    });
  }, [interviews, ivStatusFilter]);

  const selectedCandidates = useMemo(
    () => applications.filter((a) => ['offered', 'hired'].includes(a.stage)),
    [applications]
  );

  // Quick handlers
  const handleStageChange = async (appId, newStage, extra = {}) => {
    try {
      const res = await RecruitmentApi.updateApplicationStage(appId, { stage: newStage, ...extra });
      if (res?.success) {
        showToast('success', res.message || `Moved to ${newStage}`);
        await loadAll();
        if (detailCandidateId === appId) await loadCandidateDetail(appId);
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to update stage');
    }
  };

  const handleJobStatusChange = async (jobId, status) => {
    try {
      const res = await RecruitmentApi.updateJobStatus(jobId, status);
      if (res?.success) {
        showToast('success', res.message);
        loadAll();
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to update job status');
    }
  };

  const handleDeleteJob = async (job) => {
    const hasApps = (job.applicantStats?.total || 0) > 0;
    const msg = hasApps
      ? `Delete "${job.title}" AND all ${job.applicantStats.total} linked application(s)?`
      : `Delete job opening "${job.title}"?`;
    if (!window.confirm(msg)) return;
    try {
      const res = await RecruitmentApi.deleteJob(job._id, hasApps);
      if (res?.success) {
        showToast('success', res.message);
        loadAll();
      }
    } catch (err) {
      showToast('error', err.message || 'Delete failed');
    }
  };

  const handleInterviewStatusChange = async (ivId, status) => {
    try {
      const res = await RecruitmentApi.updateInterview(ivId, { status });
      if (res?.success) {
        showToast('success', `Interview marked as ${status}`);
        loadAll();
        if (detailCandidateId) loadCandidateDetail(detailCandidateId);
      }
    } catch (err) {
      showToast('error', err.message || 'Failed to update interview');
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  const tabs = canManagePipeline
    ? [
      { id: 'jobs', label: `Job Openings (${jobs.length})` },
      { id: 'candidates', label: `Candidates (${applications.length})` },
      { id: 'interviews', label: `Interviews (${interviews.length})` },
      { id: 'hiring', label: `Offers & Convert (${selectedCandidates.length})` },
    ]
    : [{ id: 'interviews', label: `My Interviews (${interviews.length})` }];

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font, padding: '12px 12px 60px' }}>
      <GlobalStyles />
      <GlobalStylesV2 />

      {/* Sticky Header */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: PAGE_BG, padding: '8px 0 12px' }}>
        <div
          style={{
            background: CARD_BG,
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <IconChip tone="blue" size={34}>🎯</IconChip>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>
                Recruitment & Applicant Tracking (ATS)
              </div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>
                Job openings · Candidate applications · Resumes · Interviews & feedback · Hire conversion
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {orgCode && (
              <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={copyCareersLink}>
                🔗 Copy Careers Link
              </button>
            )}
            {canManagePipeline && (
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => setAddCandidateOpen(true)}
              >
                + Add Candidate
              </button>
            )}
            {canManageJobs && (
              <button
                type="button"
                className="ds-btn-primary"
                style={btnPrimary}
                onClick={() => {
                  setEditingJob(null);
                  setJobModalOpen(true);
                }}
              >
                + Create Job Opening
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1380, margin: '0 auto' }}>
        {/* Toast Alert */}
        {toast && (
          <div
            style={{
              padding: '11px 16px',
              marginBottom: 16,
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: toast.type === 'error' ? COLORS.red.bg : COLORS.green.bg,
              border: `0.5px solid ${toast.type === 'error' ? COLORS.red.border : COLORS.green.border}`,
              color: toast.type === 'error' ? COLORS.red.text : COLORS.green.text,
            }}
          >
            <span>
              {toast.type === 'error' ? '❌ ' : '✅ '}
              {toast.text}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit' }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Metrics Row */}
        {canManagePipeline && stats && (
          <div style={{ marginBottom: 22 }}>
            <SectionLabel>Pipeline Overview</SectionLabel>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
              <Card style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <IconChip tone="blue" size={32}>💼</IconChip>
                  <Badge tone="blue">{stats.totalOpenPositions} seats</Badge>
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, color: '#1a1d29' }}>
                  {stats.openJobs}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginTop: 2 }}>Open Job Openings</div>
              </Card>

              <Card style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <IconChip tone="purple" size={32}>👥</IconChip>
                  <Badge tone="purple">{stats.pipeline?.shortlisted || 0} shortlisted</Badge>
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, color: '#1a1d29' }}>
                  {stats.totalCandidates}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginTop: 2 }}>Total Applications</div>
              </Card>

              <Card style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <IconChip tone="amber" size={32}>🗓️</IconChip>
                  <Badge tone="amber">{stats.totalInterviews} total</Badge>
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, color: '#1a1d29' }}>
                  {stats.upcomingInterviews}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginTop: 2 }}>Upcoming Interviews</div>
              </Card>

              <Card style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <IconChip tone="green" size={32}>🎉</IconChip>
                  <Badge tone="green">{stats.offered} offered</Badge>
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, fontFamily: mono, color: '#1a1d29' }}>
                  {stats.hired}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginTop: 2 }}>Converted / Hired</div>
              </Card>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 18,
            borderBottom: '0.5px solid #e5e7eb',
            paddingBottom: 10,
          }}
        >
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  ...btnGhost,
                  height: 36,
                  padding: '0 16px',
                  fontWeight: active ? 700 : 500,
                  background: active ? COLORS.blue.bg : '#fff',
                  color: active ? PRIMARY : '#4b5563',
                  borderColor: active ? COLORS.blue.border : '#e5e7eb',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <Card style={{ padding: 48, textAlign: 'center' }}>
            <Spinner size={24} />
            <div style={{ marginTop: 10, fontSize: 13, color: '#6b7280' }}>Loading Recruitment & ATS…</div>
          </Card>
        ) : (
          <>
            {/* ═══════════════════════════════════════════════════════════
                TAB 1: JOB OPENINGS
               ═══════════════════════════════════════════════════════════ */}
            {activeTab === 'jobs' && (
              <div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                  <input
                    style={{ ...inputStyle, maxWidth: 320 }}
                    placeholder="Search jobs by title, code, location..."
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                  />
                  <select
                    style={{ ...inputStyle, maxWidth: 180 }}
                    value={jobStatusFilter}
                    onChange={(e) => setJobStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="open">Open</option>
                    <option value="draft">Draft</option>
                    <option value="on_hold">On Hold</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                {filteredJobs.length === 0 ? (
                  <Card style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 28, marginBottom: 8 }}>💼</div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>No job openings found</div>
                    <div style={{ fontSize: 12.5, color: '#6b7280', marginTop: 4 }}>
                      Create your first job opening to start receiving applications.
                    </div>
                  </Card>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 14 }}>
                    {filteredJobs.map((job) => (
                      <Card key={job._id} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <div>
                            <div style={{ fontSize: 11, fontFamily: mono, color: '#6b7280' }}>{job.jobCode}</div>
                            <div style={{ fontSize: 15.5, fontWeight: 700, color: '#1a1d29', marginTop: 2 }}>
                              {job.title}
                            </div>
                          </div>
                          <Badge tone={JOB_STATUS_TONES[job.status] || 'slate'} dot>
                            {job.status.replace('_', ' ')}
                          </Badge>
                        </div>

                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {job.department?.name && <Badge tone="blue">{job.department.name}</Badge>}
                          <Badge tone="slate">{job.employmentType}</Badge>
                          <Badge tone="purple">{job.workMode}</Badge>
                          {job.location && <Badge tone="slate">📍 {job.location}</Badge>}
                          {job.eligibility?.minQualification && (
                            <Badge tone="green">🎓 {job.eligibility.minQualification}</Badge>
                          )}
                          {job.eligibility?.maxNoticePeriodDays !== null &&
                            job.eligibility?.maxNoticePeriodDays !== undefined && (
                              <Badge tone="amber">⏳ Max {job.eligibility.maxNoticePeriodDays}d Notice</Badge>
                            )}
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr 1fr',
                            gap: 8,
                            background: '#f9fafb',
                            padding: 10,
                            borderRadius: 8,
                            fontSize: 12,
                          }}
                        >
                          <div>
                            <div style={{ color: '#9ca3af', fontSize: 10.5 }}>Seats</div>
                            <div style={{ fontWeight: 700, fontFamily: mono }}>
                              {job.filledCount || 0} / {job.openingsCount}
                            </div>
                          </div>
                          <div>
                            <div style={{ color: '#9ca3af', fontSize: 10.5 }}>Applicants</div>
                            <div style={{ fontWeight: 700, fontFamily: mono, color: PRIMARY }}>
                              {job.applicantStats?.total || 0}
                            </div>
                          </div>
                          <div>
                            <div style={{ color: '#9ca3af', fontSize: 10.5 }}>Interviewing</div>
                            <div style={{ fontWeight: 700, fontFamily: mono, color: COLORS.amber.text }}>
                              {job.applicantStats?.interviewing || 0}
                            </div>
                          </div>
                        </div>


                        <div
                          style={{
                            display: 'flex',
                            gap: 6,
                            flexWrap: 'wrap',
                            marginTop: 'auto',
                            paddingTop: 8,
                            alignItems: 'center',
                          }}
                        >
                          <button
                            type="button"
                            className="ds-btn-primary"
                            style={{
                              ...btnPrimary,
                              flex: '1 1 105px',
                              minWidth: 0,
                              height: 30,
                              padding: '0 8px',
                              fontSize: 11.5,
                              whiteSpace: 'nowrap',
                            }}
                            onClick={() => {
                              setAppJobFilter(job._id);
                              setActiveTab('candidates');
                            }}
                          >
                            Candidates ({job.applicantStats?.total || 0})
                          </button>

                          <button
                            type="button"
                            className="ds-btn-ghost"
                            style={{
                              ...btnGhost,
                              height: 30,
                              padding: '0 8px',
                              fontSize: 11,
                              whiteSpace: 'nowrap',
                            }}
                            onClick={() => setShareJob(job)}
                            title="Get shareable apply link"
                          >
                            🔗 Share
                          </button>

                          {canManageJobs && (
                            <>
                              <select
                                style={{
                                  ...inputStyle,
                                  flex: '1 1 85px',
                                  minWidth: 0,
                                  maxWidth: 105,
                                  height: 30,
                                  fontSize: 11,
                                }}
                                value={job.status}
                                onChange={(e) => handleJobStatusChange(job._id, e.target.value)}
                              >
                                <option value="open">Open</option>
                                <option value="draft">Draft</option>
                                <option value="on_hold">On Hold</option>
                                <option value="closed">Closed</option>
                              </select>

                              <button
                                type="button"
                                className="ds-btn-ghost"
                                style={{ ...btnGhost, height: 30, padding: '0 9px', fontSize: 11 }}
                                onClick={() => {
                                  setEditingJob(job);
                                  setJobModalOpen(true);
                                }}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="ds-btn-ghost"
                                style={{
                                  ...btnGhost,
                                  height: 30,
                                  padding: '0 9px',
                                  fontSize: 12,
                                  color: COLORS.red.text,
                                }}
                                onClick={() => handleDeleteJob(job)}
                                title="Delete Job"
                              >
                                🗑
                              </button>
                            </>
                          )}
                        </div>

                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════
                TAB 2: CANDIDATE PIPELINE
               ═══════════════════════════════════════════════════════════ */}
            {activeTab === 'candidates' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
                    <input
                      style={{ ...inputStyle, maxWidth: 260 }}
                      placeholder="Search name, email, skills, app #..."
                      value={appSearch}
                      onChange={(e) => setAppSearch(e.target.value)}
                    />
                    <select
                      style={{ ...inputStyle, maxWidth: 220 }}
                      value={appJobFilter}
                      onChange={(e) => setAppJobFilter(e.target.value)}
                    >
                      <option value="">All Job Openings</option>
                      {jobs.map((j) => (
                        <option key={j._id} value={j._id}>
                          {j.jobCode} · {j.title}
                        </option>
                      ))}
                    </select>
                    <select
                      style={{ ...inputStyle, maxWidth: 160 }}
                      value={appStageFilter}
                      onChange={(e) => setAppStageFilter(e.target.value)}
                    >
                      <option value="">All Stages</option>
                      {STAGES.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      style={{
                        ...btnGhost,
                        background: pipelineView === 'board' ? COLORS.blue.bg : '#fff',
                        color: pipelineView === 'board' ? PRIMARY : '#4b5563',
                      }}
                      onClick={() => setPipelineView('board')}
                    >
                      Kanban Board
                    </button>
                    <button
                      type="button"
                      style={{
                        ...btnGhost,
                        background: pipelineView === 'table' ? COLORS.blue.bg : '#fff',
                        color: pipelineView === 'table' ? PRIMARY : '#4b5563',
                      }}
                      onClick={() => setPipelineView('table')}
                    >
                      Table View
                    </button>
                  </div>
                </div>

                {pipelineView === 'board' ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                      gap: 12,
                      alignItems: 'start',
                    }}
                  >
                    {STAGES.map((stage) => {
                      const stageApps = filteredApplications.filter((a) => a.stage === stage.key);
                      const colTheme = COLORS[stage.tone] || COLORS.slate;
                      return (
                        <div
                          key={stage.key}
                          style={{
                            background: '#f3f4f6',
                            borderRadius: 12,
                            padding: 10,
                            minHeight: 220,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: 10,
                              padding: '4px 6px',
                            }}
                          >
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: colTheme.text }}>
                              {stage.label}
                            </span>
                            <Badge tone={stage.tone}>{stageApps.length}</Badge>
                          </div>

                          <div style={{ display: 'grid', gap: 8 }}>
                            {stageApps.map((app) => (
                              <div
                                key={app._id}
                                style={{
                                  background: CARD_BG,
                                  borderRadius: 10,
                                  padding: 12,
                                  border: '0.5px solid #e5e7eb',
                                  boxShadow: '0 1px 2px rgba(15,23,42,0.03)',
                                  cursor: 'pointer',
                                }}
                                onClick={() => loadCandidateDetail(app._id)}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontSize: 13, fontWeight: 700, color: '#1a1d29' }}>
                                    {app.fullName}
                                  </span>
                                  {app.overallRating > 0 && (
                                    <span style={{ fontSize: 11, fontWeight: 700, color: COLORS.amber.text }}>
                                      ★ {app.overallRating}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: 11.5, color: PRIMARY, fontWeight: 600, marginTop: 2 }}>
                                  {app.jobOpening?.title || 'Job'}
                                </div>
                                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }}>
                                  {app.totalExperienceYears || 0} yrs · {app.email}
                                </div>

                                <div
                                  style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, alignItems: 'center' }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {app.resume?.url && (
                                    <a
                                      href={app.resume.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{
                                        fontSize: 10.5,
                                        padding: '2px 7px',
                                        borderRadius: 5,
                                        background: COLORS.blue.bg,
                                        color: PRIMARY,
                                        textDecoration: 'none',
                                        fontWeight: 600,
                                      }}
                                    >
                                      📄 Resume
                                    </a>
                                  )}

                                  <select
                                    style={{
                                      fontSize: 10.5,
                                      padding: '2px 4px',
                                      borderRadius: 5,
                                      border: '0.5px solid #d1d5db',
                                      background: '#fff',
                                    }}
                                    value={app.stage}
                                    onChange={(e) => handleStageChange(app._id, e.target.value)}
                                  >
                                    {STAGES.map((s) => (
                                      <option key={s.key} value={s.key}>
                                        {s.label}
                                      </option>
                                    ))}
                                  </select>

                                  {canManageJobs &&
                                    !app.convertedEmployee &&
                                    ['shortlisted', 'interview', 'offered'].includes(app.stage) && (
                                      <button
                                        type="button"
                                        style={{
                                          fontSize: 10.5,
                                          padding: '2px 8px',
                                          borderRadius: 5,
                                          border: `0.5px solid ${COLORS.green.border}`,
                                          background: COLORS.green.bg,
                                          color: COLORS.green.text,
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                        onClick={() => setConvertCandidate(app)}
                                      >
                                        Convert
                                      </button>
                                    )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <Card style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                      <thead>
                        <tr style={{ background: '#f9fafb', textAlign: 'left', borderBottom: '0.5px solid #e5e7eb' }}>
                          <th style={{ padding: '12px 14px' }}>Candidate</th>
                          <th style={{ padding: '12px 14px' }}>Job Opening</th>
                          <th style={{ padding: '12px 14px' }}>Exp / CTC</th>
                          <th style={{ padding: '12px 14px' }}>Resume</th>
                          <th style={{ padding: '12px 14px' }}>Stage</th>
                          <th style={{ padding: '12px 14px' }}>Rating</th>
                          <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredApplications.map((app) => {
                          const st = STAGE_MAP[app.stage] || { label: app.stage, tone: 'slate' };
                          return (
                            <tr key={app._id} style={{ borderBottom: '0.5px solid #f3f4f6' }}>
                              <td style={{ padding: '12px 14px' }}>
                                <div style={{ fontWeight: 700, color: '#1a1d29' }}>{app.fullName}</div>
                                <div style={{ fontSize: 11, color: '#6b7280' }}>{app.email} · {app.phone}</div>
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                <div style={{ fontWeight: 600 }}>{app.jobOpening?.title}</div>
                                <div style={{ fontSize: 11, fontFamily: mono, color: '#9ca3af' }}>{app.applicationNumber}</div>
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                {app.totalExperienceYears || 0} yrs
                                {app.expectedCTC > 0 && <div style={{ fontSize: 11, color: '#6b7280' }}>Exp CTC: ₹{app.expectedCTC.toLocaleString()}</div>}
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                {app.resume?.url ? (
                                  <a href={app.resume.url} target="_blank" rel="noreferrer" style={{ color: PRIMARY, fontWeight: 600, textDecoration: 'none' }}>
                                    📄 View PDF
                                  </a>
                                ) : (
                                  <span style={{ color: '#9ca3af' }}>Not uploaded</span>
                                )}
                              </td>
                              <td style={{ padding: '12px 14px' }}>
                                <Badge tone={st.tone} dot>{st.label}</Badge>
                              </td>
                              <td style={{ padding: '12px 14px', fontFamily: mono }}>
                                {app.overallRating > 0 ? `★ ${app.overallRating}/5` : '—'}
                              </td>
                              <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: 6 }}>
                                  <button type="button" className="ds-btn-ghost" style={{ ...btnGhost, height: 28, fontSize: 11.5 }} onClick={() => loadCandidateDetail(app._id)}>
                                    View
                                  </button>
                                  <button type="button" className="ds-btn-ghost" style={{ ...btnGhost, height: 28, fontSize: 11.5 }} onClick={() => setScheduleModalData({ application: app })}>
                                    Interview
                                  </button>
                                  {canManageJobs && !app.convertedEmployee && (
                                    <button
                                      type="button"
                                      className="ds-btn-primary"
                                      style={{ ...btnPrimary, height: 28, fontSize: 11.5 }}
                                      onClick={() => setConvertCandidate(app)}
                                    >
                                      Convert
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </Card>
                )}
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════
                TAB 3: INTERVIEWS & FEEDBACK
               ═══════════════════════════════════════════════════════════ */}
            {activeTab === 'interviews' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {canManagePipeline && (
                      <select
                        style={{ ...inputStyle, maxWidth: 200 }}
                        value={ivFilterMode}
                        onChange={(e) => setIvFilterMode(e.target.value)}
                      >
                        <option value="all">All Organization Interviews</option>
                        <option value="mine">My Assigned Interviews</option>
                      </select>
                    )}
                    <select
                      style={{ ...inputStyle, maxWidth: 180 }}
                      value={ivStatusFilter}
                      onChange={(e) => setIvStatusFilter(e.target.value)}
                    >
                      <option value="">All Statuses</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="rescheduled">Rescheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="no_show">No Show</option>
                    </select>
                  </div>

                  {canManagePipeline && (
                    <button
                      type="button"
                      className="ds-btn-primary"
                      style={btnPrimary}
                      onClick={() => setScheduleModalData({ application: null })}
                    >
                      + Schedule Interview
                    </button>
                  )}
                </div>

                {filteredInterviews.length === 0 ? (
                  <Card style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 28, marginBottom: 8 }}>🗓️</div>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>No interviews scheduled</div>
                  </Card>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {filteredInterviews.map((iv) => (
                      <Card key={iv._id} style={{ padding: 18 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <Badge tone="blue">{iv.roundName}</Badge>
                              <Badge tone={INTERVIEW_STATUS_TONES[iv.status] || 'slate'} dot>{iv.status}</Badge>
                              <Badge tone="slate">{iv.interviewType.replace('_', ' ')}</Badge>
                              <span style={{ fontSize: 12, fontFamily: mono, color: '#6b7280' }}>
                                {fmtDateTime(iv.scheduledAt)} ({iv.durationMinutes} min)
                              </span>
                            </div>

                            <div style={{ fontSize: 15.5, fontWeight: 700, color: '#1a1d29', marginTop: 8 }}>
                              {iv.application?.firstName} {iv.application?.lastName}{' '}
                              <span style={{ fontSize: 12.5, fontWeight: 500, color: PRIMARY }}>
                                · {iv.jobOpening?.title}
                              </span>
                            </div>

                            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                              Interviewers:{' '}
                              {iv.interviewers?.length
                                ? iv.interviewers.map((u) => `${u.firstName} ${u.lastName}`).join(', ')
                                : 'Unassigned'}
                              {iv.meetingLink && (
                                <>
                                  {' · '}
                                  <a href={iv.meetingLink} target="_blank" rel="noreferrer" style={{ color: PRIMARY, fontWeight: 600 }}>
                                    Join Meeting ↗
                                  </a>
                                </>
                              )}
                              {iv.location && <> · 📍 {iv.location}</>}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="ds-btn-primary"
                              style={{ ...btnPrimary, height: 30, fontSize: 12 }}
                              onClick={() => setFeedbackInterview(iv)}
                            >
                              ✍️ Submit Feedback ({iv.feedbacks?.length || 0})
                            </button>
                            {canManagePipeline && iv.application?._id && (
                              <button
                                type="button"
                                className="ds-btn-ghost"
                                style={{ ...btnGhost, height: 30, fontSize: 12 }}
                                onClick={() => loadCandidateDetail(iv.application._id)}
                              >
                                View Candidate
                              </button>
                            )}
                            {canManagePipeline && (
                              <select
                                style={{ ...inputStyle, width: 120, height: 30, fontSize: 11.5 }}
                                value={iv.status}
                                onChange={(e) => handleInterviewStatusChange(iv._id, e.target.value)}
                              >
                                <option value="scheduled">Scheduled</option>
                                <option value="rescheduled">Rescheduled</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="no_show">No Show</option>
                              </select>
                            )}
                          </div>
                        </div>

                        {/* Feedback Cards */}
                        {iv.feedbacks?.length > 0 && (
                          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '0.5px solid #f3f4f6', display: 'grid', gap: 8 }}>
                            {iv.feedbacks.map((fb) => {
                              const rec = RECOMMENDATION_LABELS[fb.recommendation] || { label: fb.recommendation, tone: 'slate' };
                              return (
                                <div key={fb._id} style={{ background: '#f9fafb', padding: 12, borderRadius: 8, fontSize: 12 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                    <div style={{ fontWeight: 700 }}>
                                      {fb.interviewerName || `${fb.interviewer?.firstName || ''} ${fb.interviewer?.lastName || ''}`}
                                      <span style={{ color: COLORS.amber.text, marginLeft: 8 }}>★ {fb.overallRating}/5</span>
                                    </div>
                                    <Badge tone={rec.tone}>{rec.label}</Badge>
                                  </div>
                                  <div style={{ color: '#6b7280', marginTop: 4 }}>
                                    Tech: {fb.technicalRating}/5 · Comm: {fb.communicationRating}/5 · Culture: {fb.cultureFitRating}/5 · Problem Solving: {fb.problemSolvingRating}/5
                                  </div>
                                  {fb.comments && <div style={{ color: '#374151', marginTop: 6 }}>{fb.comments}</div>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════
                TAB 4: OFFERS & CONVERT TO EMPLOYEE
               ═══════════════════════════════════════════════════════════ */}
            {activeTab === 'hiring' && (
              <div>
                {selectedCandidates.length === 0 ? (
                  <Card style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 28, marginBottom: 8 }}>🎉</div>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>No candidates in Offered or Hired stage yet</div>
                    <div style={{ fontSize: 12.5, color: '#6b7280', marginTop: 4 }}>
                      Move selected candidates to the "Offered" stage in Candidate Pipeline to convert them into employees.
                    </div>
                  </Card>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 14 }}>
                    {selectedCandidates.map((app) => (
                      <Card key={app._id} style={{ padding: 18 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <div>
                            <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{app.fullName}</div>
                            <div style={{ fontSize: 12.5, color: PRIMARY, fontWeight: 600 }}>
                              {app.offerDetails?.offeredRole || app.jobOpening?.title}
                            </div>
                          </div>
                          <Badge tone={app.stage === 'hired' ? 'green' : 'blue'} dot>
                            {app.stage === 'hired' ? 'Hired / Converted' : 'Offer Extended'}
                          </Badge>
                        </div>

                        <div style={{ fontSize: 12, color: '#6b7280', marginTop: 8 }}>
                          {app.email} · {app.phone}
                          {app.offerDetails?.offeredSalary > 0 && (
                            <div>Offered Salary: ₹{app.offerDetails.offeredSalary.toLocaleString()}</div>
                          )}
                          {app.offerDetails?.joiningDate && (
                            <div>Target Joining: {fmtDate(app.offerDetails.joiningDate)}</div>
                          )}
                        </div>

                        <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {app.convertedEmployee ? (
                            <>
                              <Badge tone="green">
                                Employee ID: {app.convertedEmployee.employeeId || 'Created'}
                              </Badge>
                              <button
                                type="button"
                                className="ds-btn-ghost"
                                style={{ ...btnGhost, height: 30, fontSize: 12 }}
                                onClick={() => navigate('/admin/all-employee')}
                              >
                                View in Directory →
                              </button>
                            </>
                          ) : (
                            canManageJobs && (
                              <button
                                type="button"
                                className="ds-btn-primary"
                                style={{ ...btnPrimary, flex: 1 }}
                                onClick={() => setConvertCandidate(app)}
                              >
                                ✅ Convert to Employee
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            className="ds-btn-ghost"
                            style={btnGhost}
                            onClick={() => loadCandidateDetail(app._id)}
                          >
                            Details
                          </button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: CREATE / EDIT JOB OPENING
         ═══════════════════════════════════════════════════════════════════ */}
      {jobModalOpen && (
        <JobOpeningModal
          job={editingJob}
          departments={departments}
          employees={employees}
          onClose={() => setJobModalOpen(false)}
          onSaved={(msg, savedJob, wasNew) => {
            setJobModalOpen(false);
            showToast('success', msg);
            loadAll();
            if (wasNew && savedJob) {
              setShareJob(savedJob);
            }
          }}
          onError={(msg) => showToast('error', msg)}
        />
      )}

      {shareJob && (
        <ShareJobLinkModal
          job={shareJob}
          orgCode={orgCode}
          onClose={() => setShareJob(null)}
          onCopied={(msg) => showToast('success', msg)}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: ADD CANDIDATE + RESUME UPLOAD
         ═══════════════════════════════════════════════════════════════════ */}
      {addCandidateOpen && (
        <AddCandidateModal
          jobs={jobs}
          employees={employees}
          defaultJobId={appJobFilter}
          onClose={() => setAddCandidateOpen(false)}
          onSaved={(msg) => {
            setAddCandidateOpen(false);
            showToast('success', msg);
            loadAll();
          }}
          onError={(msg) => showToast('error', msg)}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: CANDIDATE DETAIL DRAWER
         ═══════════════════════════════════════════════════════════════════ */}
      {detailCandidateId && (
        <CandidateDetailModal
          candidate={detailCandidate}
          loading={detailLoading}
          canManageJobs={canManageJobs}
          onClose={() => {
            setDetailCandidateId(null);
            setDetailCandidate(null);
          }}
          onStageChange={handleStageChange}
          onRefresh={() => {
            loadCandidateDetail(detailCandidateId);
            loadAll();
          }}
          onScheduleInterview={(app) => setScheduleModalData({ application: app })}
          onSubmitFeedback={(iv) => setFeedbackInterview(iv)}
          onConvert={(app) => setConvertCandidate(app)}
          onToast={showToast}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: SCHEDULE INTERVIEW
         ═══════════════════════════════════════════════════════════════════ */}
      {scheduleModalData && (
        <ScheduleInterviewModal
          application={scheduleModalData.application}
          applications={applications}
          employees={employees}
          onClose={() => setScheduleModalData(null)}
          onSaved={(msg) => {
            setScheduleModalData(null);
            showToast('success', msg);
            loadAll();
            if (detailCandidateId) loadCandidateDetail(detailCandidateId);
          }}
          onError={(msg) => showToast('error', msg)}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: INTERVIEW FEEDBACK SCORECARD
         ═══════════════════════════════════════════════════════════════════ */}
      {feedbackInterview && (
        <FeedbackModal
          interview={feedbackInterview}
          onClose={() => setFeedbackInterview(null)}
          onSaved={(msg) => {
            setFeedbackInterview(null);
            showToast('success', msg);
            loadAll();
            if (detailCandidateId) loadCandidateDetail(detailCandidateId);
          }}
          onError={(msg) => showToast('error', msg)}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: CONVERT CANDIDATE TO EMPLOYEE
         ═══════════════════════════════════════════════════════════════════ */}
      {convertCandidate && (
        <ConvertEmployeeModal
          candidate={convertCandidate}
          departments={departments}
          employees={employees}
          shifts={shifts}
          onClose={() => setConvertCandidate(null)}
          onConverted={(msg) => {
            setConvertCandidate(null);
            showToast('success', msg);
            loadAll();
            if (detailCandidateId) loadCandidateDetail(detailCandidateId);
          }}
          onError={(msg) => showToast('error', msg)}
        />
      )}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Sub-Modals
// ═════════════════════════════════════════════════════════════════════════════

function JobOpeningModal({ job, departments, employees, onClose, onSaved, onError }) {
  const [form, setForm] = useState({
    title: job?.title || '',
    jobCode: job?.jobCode || '',
    department: job?.department?._id || job?.department || '',
    designation: job?.designation || '',
    employmentType: job?.employmentType || 'full-time',
    workMode: job?.workMode || 'on-site',
    location: job?.location || '',
    openingsCount: job?.openingsCount || 1,
    expMin: job?.experienceRange?.min ?? 0,
    expMax: job?.experienceRange?.max ?? 5,
    salMin: job?.salaryRange?.min ?? 0,
    salMax: job?.salaryRange?.max ?? 0,
    skills: Array.isArray(job?.skills) ? job.skills.join(', ') : '',
    hiringManager: job?.hiringManager?._id || job?.hiringManager || '',
    status: job?.status || 'open',
    applicationDeadline: job?.applicationDeadline ? String(job.applicationDeadline).slice(0, 10) : '',
    isPublic: job?.isPublic !== undefined ? job.isPublic : true,
    description: job?.description || '',
    requirements: job?.requirements || '',
    responsibilities: job?.responsibilities || '',
    minQualification: job?.eligibility?.minQualification || '',
    preferredDegrees: Array.isArray(job?.eligibility?.preferredDegrees)
      ? job.eligibility.preferredDegrees.join(', ')
      : '',
    minPercentageOrCgpa: job?.eligibility?.minPercentageOrCgpa || '',
    allowedPassoutYears: job?.eligibility?.allowedPassoutYears || '',
    maxNoticePeriodDays:
      job?.eligibility?.maxNoticePeriodDays !== null &&
      job?.eligibility?.maxNoticePeriodDays !== undefined
        ? String(job.eligibility.maxNoticePeriodDays)
        : '',
    requiredCertifications: Array.isArray(job?.eligibility?.requiredCertifications)
      ? job.eligibility.requiredCertifications.join(', ')
      : '',
    languagesRequired: Array.isArray(job?.eligibility?.languagesRequired)
      ? job.eligibility.languagesRequired.join(', ')
      : '',
    ageMin: job?.eligibility?.ageLimit?.min ?? '',
    ageMax: job?.eligibility?.ageLimit?.max ?? '',
    additionalCriteria: Array.isArray(job?.eligibility?.additionalCriteria)
      ? job.eligibility.additionalCriteria.join('\n')
      : '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        jobCode: form.jobCode || undefined,
        department: form.department || null,
        designation: form.designation || form.title,
        employmentType: form.employmentType,
        workMode: form.workMode,
        location: form.location,
        openingsCount: Number(form.openingsCount) || 1,
        experienceRange: { min: Number(form.expMin) || 0, max: Number(form.expMax) || 0 },
        salaryRange: { min: Number(form.salMin) || 0, max: Number(form.salMax) || 0, currency: 'INR' },
        skills: form.skills,
        hiringManager: form.hiringManager || null,
        status: form.status,
        applicationDeadline: form.applicationDeadline || null,
        isPublic: form.isPublic,
        description: form.description,
        requirements: form.requirements,
        responsibilities: form.responsibilities,
        eligibility: {
          minQualification: form.minQualification,
          preferredDegrees: form.preferredDegrees,
          minPercentageOrCgpa: form.minPercentageOrCgpa,
          allowedPassoutYears: form.allowedPassoutYears,
          maxNoticePeriodDays: form.maxNoticePeriodDays,
          requiredCertifications: form.requiredCertifications,
          languagesRequired: form.languagesRequired,
          ageLimit: {
            min: form.ageMin,
            max: form.ageMax,
          },
          additionalCriteria: form.additionalCriteria,
        },
      };
      const res = job
        ? await RecruitmentApi.updateJob(job._id, payload)
        : await RecruitmentApi.createJob(payload);
      onSaved(
        res?.message || (job ? 'Job updated' : 'Job opening created'),
        res?.data || null,
        !job
      );
    } catch (err) {
      onError(err.message || 'Failed to save job opening');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={job ? 'Edit Job Opening' : 'Create Job Opening'}
      subtitle="Define role details, headcount, and visibility on the public career portal"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Job Title *</label>
            <input style={inputStyle} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Senior Flutter Developer" />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Job Code (auto if blank)</label>
            <input style={inputStyle} value={form.jobCode} onChange={(e) => setForm({ ...form, jobCode: e.target.value })} placeholder="JOB-2026-001" disabled={!!job} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Department</label>
            <select style={inputStyle} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Designation (on Hire)</label>
            <input style={inputStyle} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="e.g. Software Engineer" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Employment Type</label>
            <select style={inputStyle} value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>
              <option value="full-time">Full Time</option>
              <option value="part-time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Work Mode</label>
            <select style={inputStyle} value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}>
              <option value="on-site">On-site</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Openings Count</label>
            <input style={inputStyle} type="number" min="1" value={form.openingsCount} onChange={(e) => setForm({ ...form, openingsCount: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Location</label>
            <input style={inputStyle} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Pune HQ / Remote" />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Hiring Manager</label>
            <select style={inputStyle} value={form.hiringManager} onChange={(e) => setForm({ ...form, hiringManager: e.target.value })}>
              <option value="">Select manager</option>
              {employees.map((m) => (
                <option key={m._id} value={m._id}>{m.firstName} {m.lastName} ({m.employeeId})</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Status</label>
            <select style={inputStyle} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="open">Open</option>
              <option value="draft">Draft</option>
              <option value="on_hold">On Hold</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Min Exp (Yrs)</label>
            <input style={inputStyle} type="number" min="0" value={form.expMin} onChange={(e) => setForm({ ...form, expMin: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Max Exp (Yrs)</label>
            <input style={inputStyle} type="number" min="0" value={form.expMax} onChange={(e) => setForm({ ...form, expMax: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Min Salary (₹/mo)</label>
            <input style={inputStyle} type="number" min="0" value={form.salMin} onChange={(e) => setForm({ ...form, salMin: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Max Salary (₹/mo)</label>
            <input style={inputStyle} type="number" min="0" value={form.salMax} onChange={(e) => setForm({ ...form, salMax: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Required Skills (comma-separated)</label>
            <input style={inputStyle} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Flutter, Dart, REST APIs, Git" />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Deadline</label>
            <input style={inputStyle} type="date" value={form.applicationDeadline} onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })} />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Job Description</label>
          <textarea rows={3} style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Overview of the role and team..." />
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Requirements & Responsibilities</label>
          <textarea rows={2} style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="General role requirements..." />
        </div>

        {/* Eligibility Criteria / Required Qualifications */}
        <div style={{ background: '#f9fafb', padding: 14, borderRadius: 10, border: '0.5px solid #e5e7eb', display: 'grid', gap: 10 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1a1d29' }}>
            🎓 Eligibility Criteria & Required Qualifications
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Minimum Qualification</label>
              <input
                list="qualification-presets"
                style={inputStyle}
                value={form.minQualification}
                onChange={(e) => setForm({ ...form, minQualification: e.target.value })}
                placeholder="e.g. Any Graduate / B.Tech / MCA"
              />
              <datalist id="qualification-presets">
                <option value="Any Graduate" />
                <option value="12th Pass / HSC" />
                <option value="Diploma" />
                <option value="B.Tech / B.E" />
                <option value="BCA / B.Sc (CS/IT)" />
                <option value="MCA / M.Tech" />
                <option value="MBA / PGDM" />
                <option value="B.Com / M.Com" />
                <option value="PhD" />
              </datalist>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Preferred Degrees / Streams</label>
              <input
                style={inputStyle}
                value={form.preferredDegrees}
                onChange={(e) => setForm({ ...form, preferredDegrees: e.target.value })}
                placeholder="CS, IT, ECE (comma-separated)"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Min Marks / CGPA</label>
              <input
                style={inputStyle}
                value={form.minPercentageOrCgpa}
                onChange={(e) => setForm({ ...form, minPercentageOrCgpa: e.target.value })}
                placeholder="e.g. 60% or 6.5 CGPA"
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Eligible Passing Years</label>
              <input
                style={inputStyle}
                value={form.allowedPassoutYears}
                onChange={(e) => setForm({ ...form, allowedPassoutYears: e.target.value })}
                placeholder="e.g. 2022 - 2026"
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Max Notice Period (Days)</label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                value={form.maxNoticePeriodDays}
                onChange={(e) => setForm({ ...form, maxNoticePeriodDays: e.target.value })}
                placeholder="e.g. 30 (0 = Immediate)"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Required Certifications</label>
              <input
                style={inputStyle}
                value={form.requiredCertifications}
                onChange={(e) => setForm({ ...form, requiredCertifications: e.target.value })}
                placeholder="e.g. AWS SAA, PMP (comma-separated)"
              />
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Languages Required</label>
              <input
                style={inputStyle}
                value={form.languagesRequired}
                onChange={(e) => setForm({ ...form, languagesRequired: e.target.value })}
                placeholder="e.g. English, Hindi"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Min Age</label>
              <input style={inputStyle} type="number" min="14" value={form.ageMin} onChange={(e) => setForm({ ...form, ageMin: e.target.value })} placeholder="18" />
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Max Age</label>
              <input style={inputStyle} type="number" min="14" value={form.ageMax} onChange={(e) => setForm({ ...form, ageMax: e.target.value })} placeholder="35" />
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Additional Criteria (1 per line)</label>
              <textarea
                rows={2}
                style={{ ...inputStyle, height: 'auto', padding: '6px 10px' }}
                value={form.additionalCriteria}
                onChange={(e) => setForm({ ...form, additionalCriteria: e.target.value })}
                placeholder="No active backlogs&#10;Willing to work in shifts / relocate"
              />
            </div>
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
          Publish on public Careers Portal
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ds-btn-primary" style={btnPrimary} disabled={saving}>
            {saving ? 'Saving…' : job ? 'Update Job Opening' : 'Create Job Opening'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function AddCandidateModal({ jobs, employees, defaultJobId, onClose, onSaved, onError }) {
  const openJobs = jobs.filter((j) => j.status === 'open' || j._id === defaultJobId);
  const [form, setForm] = useState({
    jobOpening: defaultJobId || openJobs[0]?._id || jobs[0]?._id || '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    currentCompany: '',
    currentDesignation: '',
    totalExperienceYears: '',
    highestQualification: '',
    currentCTC: '',
    expectedCTC: '',
    noticePeriodDays: '30',
    location: '',
    skills: '',
    source: 'direct',
    referredBy: '',
    linkedinUrl: '',
    coverLetter: '',
  });
  const [resumeFile, setResumeFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, v);
      });
      if (resumeFile) fd.append('resume', resumeFile);
      const res = await RecruitmentApi.createApplication(fd);
      onSaved(res?.message || 'Candidate added successfully');
    } catch (err) {
      onError(err.message || 'Failed to add candidate');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Add Candidate Application" subtitle="Register a candidate manually and upload their resume" onClose={onClose}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Job Opening *</label>
          <select style={inputStyle} required value={form.jobOpening} onChange={(e) => setForm({ ...form, jobOpening: e.target.value })}>
            <option value="">Select job opening</option>
            {jobs.map((j) => (
              <option key={j._id} value={j._id}>{j.jobCode} · {j.title} ({j.status})</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>First Name *</label>
            <input style={inputStyle} required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Last Name *</label>
            <input style={inputStyle} required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Email *</label>
            <input style={inputStyle} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Phone *</label>
            <input style={inputStyle} type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Experience (Yrs)</label>
            <input style={inputStyle} type="number" step="0.5" min="0" value={form.totalExperienceYears} onChange={(e) => setForm({ ...form, totalExperienceYears: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Expected Salary (₹/mo)</label>
            <input style={inputStyle} type="number" min="0" value={form.expectedCTC} onChange={(e) => setForm({ ...form, expectedCTC: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Notice Period (Days)</label>
            <input style={inputStyle} type="number" min="0" value={form.noticePeriodDays} onChange={(e) => setForm({ ...form, noticePeriodDays: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Current Company</label>
            <input style={inputStyle} value={form.currentCompany} onChange={(e) => setForm({ ...form, currentCompany: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Highest Qualification</label>
            <input style={inputStyle} value={form.highestQualification} onChange={(e) => setForm({ ...form, highestQualification: e.target.value })} placeholder="B.Tech / MBA" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Source</label>
            <select style={inputStyle} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              <option value="direct">Direct</option>
              <option value="linkedin">LinkedIn</option>
              <option value="referral">Employee Referral</option>
              <option value="job_board">Job Board</option>
              <option value="agency">Recruitment Agency</option>
            </select>
          </div>
          {form.source === 'referral' ? (
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Referred By</label>
              <select style={inputStyle} value={form.referredBy} onChange={(e) => setForm({ ...form, referredBy: e.target.value })}>
                <option value="">Select employee</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Skills (comma-separated)</label>
              <input style={inputStyle} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="React, Node.js, SQL" />
            </div>
          )}
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Upload Resume (PDF, DOC, DOCX, Image · Max 10MB)</label>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
            onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            style={{ ...inputStyle, paddingTop: 6 }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ds-btn-primary" style={btnPrimary} disabled={saving}>
            {saving ? 'Adding…' : 'Add Candidate'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function CandidateDetailModal({
  candidate,
  loading,
  canManageJobs,
  onClose,
  onStageChange,
  onRefresh,
  onScheduleInterview,
  onSubmitFeedback,
  onConvert,
  onToast,
}) {
  const [noteText, setNoteText] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerSalary, setOfferSalary] = useState('');
  const [offerRole, setOfferRole] = useState('');
  const [joiningDate, setJoiningDate] = useState('');

  useEffect(() => {
    if (candidate) {
      setOfferSalary(candidate.offerDetails?.offeredSalary || candidate.expectedCTC || '');
      setOfferRole(candidate.offerDetails?.offeredRole || candidate.jobOpening?.designation || candidate.jobOpening?.title || '');
      setJoiningDate(candidate.offerDetails?.joiningDate ? String(candidate.offerDetails.joiningDate).slice(0, 10) : '');
    }
  }, [candidate]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !candidate) return;
    setUploadingResume(true);
    try {
      const res = await RecruitmentApi.uploadResume(candidate._id, file);
      if (res?.success) {
        onToast('success', 'Resume uploaded successfully');
        onRefresh();
      }
    } catch (err) {
      onToast('error', err.message || 'Resume upload failed');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !candidate) return;
    try {
      const res = await RecruitmentApi.addNote(candidate._id, noteText.trim());
      if (res?.success) {
        setNoteText('');
        onRefresh();
      }
    } catch (err) {
      onToast('error', err.message || 'Failed to add note');
    }
  };

  const handleSendOffer = async (e) => {
    e.preventDefault();
    await onStageChange(candidate._id, 'offered', {
      note: 'Offer details updated',
      offerDetails: {
        offeredSalary: Number(offerSalary) || 0,
        offeredRole: offerRole,
        joiningDate: joiningDate || null,
        offerStatus: 'sent',
      },
    });
    setOfferOpen(false);
  };

  return (
    <ModalShell
      title={candidate ? candidate.fullName : 'Candidate Profile'}
      subtitle={candidate ? `${candidate.applicationNumber} · ${candidate.jobOpening?.title || ''}` : ''}
      onClose={onClose}
      maxWidth={840}
    >
      {loading || !candidate ? (
        <div style={{ textAlign: 'center', padding: 36 }}>
          <Spinner size={22} />
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {/* Top Action Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, background: '#f9fafb', padding: 14, borderRadius: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Badge tone={(STAGE_MAP[candidate.stage] || { tone: 'slate' }).tone} dot>
                {(STAGE_MAP[candidate.stage] || { label: candidate.stage }).label}
              </Badge>
              {candidate.overallRating > 0 && (
                <Badge tone="amber">★ {candidate.overallRating} / 5 Avg Rating</Badge>
              )}
              {candidate.convertedEmployee && (
                <Badge tone="green">
                  Employee: {candidate.convertedEmployee.employeeId}
                </Badge>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select
                style={{ ...inputStyle, width: 140, height: 32, fontSize: 12 }}
                value={candidate.stage}
                onChange={(e) => onStageChange(candidate._id, e.target.value)}
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>

              <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={() => onScheduleInterview(candidate)}>
                🗓️ Schedule Interview
              </button>

              {!candidate.convertedEmployee && canManageJobs && (
                <>
                  <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={() => setOfferOpen((v) => !v)}>
                    💼 Offer Details
                  </button>
                  <button type="button" className="ds-btn-primary" style={btnPrimary} onClick={() => onConvert(candidate)}>
                    ✅ Convert to Employee
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Inline Offer Form */}
          {offerOpen && (
            <form onSubmit={handleSendOffer} style={{ background: COLORS.blue.bg, padding: 14, borderRadius: 10, border: `0.5px solid ${COLORS.blue.border}`, display: 'grid', gap: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: PRIMARY }}>Extend / Update Offer Details</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600 }}>Offered Role</label>
                  <input style={inputStyle} value={offerRole} onChange={(e) => setOfferRole(e.target.value)} required />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600 }}>Offered Basic/Salary (₹/mo)</label>
                  <input style={inputStyle} type="number" min="0" value={offerSalary} onChange={(e) => setOfferSalary(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600 }}>Target Joining Date</label>
                  <input style={inputStyle} type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={() => setOfferOpen(false)}>Cancel</button>
                <button type="submit" className="ds-btn-primary" style={btnPrimary}>Save & Mark Offered</button>
              </div>
            </form>
          )}

          {/* Eligibility Match Check */}
          {candidate.eligibilityMatch && (
            <div style={{ background: '#f9fafb', padding: 12, borderRadius: 10, border: '0.5px solid #e5e7eb' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1a1d29' }}>
                  🎓 Job Eligibility Match
                </span>
                <Badge tone={candidate.eligibilityMatch.passed === candidate.eligibilityMatch.total ? 'green' : 'amber'}>
                  {candidate.eligibilityMatch.passed} / {candidate.eligibilityMatch.total} Criteria Met
                </Badge>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {candidate.eligibilityMatch.checks.map((chk, idx) => (
                  <Badge key={idx} tone={chk.met ? 'green' : 'red'}>
                    {chk.met ? '✓' : '✕'} {chk.label}: {chk.detail}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Profile & Resume Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 14 }}>
            <div style={{ background: '#f9fafb', padding: 14, borderRadius: 10, fontSize: 12.5, display: 'grid', gap: 6 }}>
              <div style={{ fontWeight: 700, color: '#1a1d29', marginBottom: 4 }}>Candidate Information</div>
              <div><strong>Email:</strong> {candidate.email}</div>
              <div><strong>Phone:</strong> {candidate.phone}</div>
              <div><strong>Experience:</strong> {candidate.totalExperienceYears || 0} years · <strong>Notice:</strong> {candidate.noticePeriodDays} days</div>
              <div><strong>Qualification:</strong> {candidate.highestQualification || '—'}</div>
              <div><strong>Current Company:</strong> {candidate.currentCompany || '—'} ({candidate.currentDesignation || '—'})</div>
              <div><strong>Expected Salary:</strong> {candidate.expectedCTC ? `₹${candidate.expectedCTC.toLocaleString()}` : '—'}</div>
              {candidate.skills?.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  {candidate.skills.map((s) => (
                    <Badge key={s} tone="slate">{s}</Badge>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: '#f9fafb', padding: 14, borderRadius: 10, fontSize: 12.5, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 700, color: '#1a1d29', marginBottom: 8 }}>Resume / CV</div>
                {candidate.resume?.url ? (
                  <div style={{ display: 'grid', gap: 6 }}>
                    <div style={{ fontSize: 12, color: '#374151', wordBreak: 'break-all' }}>
                      📄 {candidate.resume.originalName || 'Uploaded Resume'}
                    </div>
                    <a
                      href={candidate.resume.url}
                      target="_blank"
                      rel="noreferrer"
                      className="ds-btn-primary"
                      style={{ ...btnPrimary, textDecoration: 'none', width: 'fit-content' }}
                    >
                      Open / Download Resume ↗
                    </a>
                  </div>
                ) : (
                  <div style={{ color: '#9ca3af' }}>No resume uploaded yet.</div>
                )}
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', display: 'block', marginBottom: 4 }}>
                  {candidate.resume?.url ? 'Replace Resume' : 'Upload Resume'}
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                  disabled={uploadingResume}
                  onChange={handleResumeUpload}
                  style={{ fontSize: 12 }}
                />
                {uploadingResume && <div style={{ fontSize: 11, color: PRIMARY, marginTop: 4 }}>Uploading…</div>}
              </div>
            </div>
          </div>

          {/* Interviews & Feedbacks */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1a1d29' }}>
                Interviews & Feedback ({candidate.interviews?.length || 0})
              </div>
            </div>
            {candidate.interviews?.length ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {candidate.interviews.map((iv) => (
                  <div key={iv._id} style={{ border: '0.5px solid #e5e7eb', borderRadius: 10, padding: 12, fontSize: 12.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <strong>{iv.roundName}</strong> · {fmtDateTime(iv.scheduledAt)} ·{' '}
                        <Badge tone={INTERVIEW_STATUS_TONES[iv.status] || 'slate'}>{iv.status}</Badge>
                      </div>
                      <button
                        type="button"
                        className="ds-btn-ghost"
                        style={{ ...btnGhost, height: 26, fontSize: 11.5 }}
                        onClick={() => onSubmitFeedback(iv)}
                      >
                        ✍️ Add / Edit Feedback
                      </button>
                    </div>
                    {iv.feedbacks?.map((fb) => (
                      <div key={fb._id} style={{ marginTop: 8, background: '#f9fafb', padding: 8, borderRadius: 6, fontSize: 12 }}>
                        <strong>{fb.interviewerName}</strong>: ★ {fb.overallRating}/5 ·{' '}
                        <strong>{(RECOMMENDATION_LABELS[fb.recommendation] || {}).label || fb.recommendation}</strong>
                        {fb.comments && <div style={{ color: '#4b5563', marginTop: 2 }}>{fb.comments}</div>}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: '#9ca3af' }}>No interviews scheduled yet.</div>
            )}
          </div>

          {/* Recruiter Notes */}
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1a1d29', marginBottom: 8 }}>Internal Notes</div>
            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input
                style={inputStyle}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add internal evaluation note..."
              />
              <button type="submit" className="ds-btn-primary" style={btnPrimary}>Add Note</button>
            </form>
            <div style={{ display: 'grid', gap: 6 }}>
              {(candidate.notes || []).map((n) => (
                <div key={n._id} style={{ background: '#f9fafb', padding: '8px 12px', borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: '#1a1d29' }}>{n.text}</div>
                  <div style={{ fontSize: 10.5, color: '#9ca3af', marginTop: 2 }}>
                    {n.author ? `${n.author.firstName} ${n.author.lastName}` : 'HR'} · {fmtDateTime(n.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

function ScheduleInterviewModal({ application, applications, employees, onClose, onSaved, onError }) {
  const [form, setForm] = useState({
    applicationId: application?._id || applications[0]?._id || '',
    roundName: 'Technical Round 1',
    interviewType: 'video',
    scheduledAt: '',
    durationMinutes: 45,
    meetingLink: '',
    location: '',
    interviewers: [],
    notes: '',
    sendEmailInvite: true,
  });
  const [saving, setSaving] = useState(false);

  const toggleInterviewer = (id) => {
    setForm((prev) => ({
      ...prev,
      interviewers: prev.interviewers.includes(id)
        ? prev.interviewers.filter((x) => x !== id)
        : [...prev.interviewers, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await RecruitmentApi.scheduleInterview(form);
      onSaved(res?.message || 'Interview scheduled successfully');
    } catch (err) {
      onError(err.message || 'Failed to schedule interview');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Schedule Interview"
      subtitle={application ? `Candidate: ${application.fullName}` : 'Assign round, date/time, and interview panel'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        {!application && (
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Candidate *</label>
            <select style={inputStyle} required value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })}>
              <option value="">Select candidate</option>
              {applications.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.fullName} — {a.jobOpening?.title} ({a.stage})
                </option>
              ))}
            </select>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Round Name *</label>
            <input style={inputStyle} required value={form.roundName} onChange={(e) => setForm({ ...form, roundName: e.target.value })} placeholder="e.g. Technical Round 1 / HR Round" />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Interview Type</label>
            <select style={inputStyle} value={form.interviewType} onChange={(e) => setForm({ ...form, interviewType: e.target.value })}>
              <option value="video">Video Call</option>
              <option value="in_person">In Person</option>
              <option value="phone">Phone Screen</option>
              <option value="technical_test">Technical Assessment</option>
              <option value="panel">Panel Interview</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Date & Time *</label>
            <input style={inputStyle} type="datetime-local" required value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Duration (Minutes)</label>
            <input style={inputStyle} type="number" min="15" step="15" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Meeting Link</label>
            <input style={inputStyle} type="url" value={form.meetingLink} onChange={(e) => setForm({ ...form, meetingLink: e.target.value })} placeholder="https://meet.google.com/..." />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Office Location / Room</label>
            <input style={inputStyle} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Conference Room A" />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 6 }}>
            Select Interviewers ({form.interviewers.length} selected)
          </label>
          <div style={{ maxHeight: 150, overflowY: 'auto', border: '0.5px solid #e5e7eb', borderRadius: 8, padding: 8, display: 'grid', gap: 6 }}>
            {employees.map((emp) => (
              <label key={emp._id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.interviewers.includes(emp._id)}
                  onChange={() => toggleInterviewer(emp._id)}
                />
                <span>{emp.firstName} {emp.lastName}</span>
                <span style={{ color: '#9ca3af', fontSize: 11 }}>({emp.designation || emp.role})</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Notes for Candidate / Panel</label>
          <textarea rows={2} style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={form.sendEmailInvite} onChange={(e) => setForm({ ...form, sendEmailInvite: e.target.checked })} />
          Send interview invitation email to candidate
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ds-btn-primary" style={btnPrimary} disabled={saving}>
            {saving ? 'Scheduling…' : 'Schedule Interview'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function FeedbackModal({ interview, onClose, onSaved, onError }) {
  const [form, setForm] = useState({
    technicalRating: 4,
    communicationRating: 4,
    cultureFitRating: 4,
    problemSolvingRating: 4,
    recommendation: 'hire',
    strengths: '',
    weaknesses: '',
    comments: '',
    markCompleted: true,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await RecruitmentApi.submitFeedback(interview._id, form);
      onSaved(res?.message || 'Feedback submitted successfully');
    } catch (err) {
      onError(err.message || 'Failed to submit feedback');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={`Interview Feedback · ${interview.roundName}`}
      subtitle={`${interview.application?.firstName || ''} ${interview.application?.lastName || ''} · ${interview.jobOpening?.title || ''}`}
      onClose={onClose}
      maxWidth={580}
    >
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <div style={{ background: '#f9fafb', padding: 14, borderRadius: 10, display: 'grid', gap: 10 }}>
          <RatingSelector label="Technical / Role Skills" value={form.technicalRating} onChange={(v) => setForm({ ...form, technicalRating: v })} />
          <RatingSelector label="Communication" value={form.communicationRating} onChange={(v) => setForm({ ...form, communicationRating: v })} />
          <RatingSelector label="Problem Solving" value={form.problemSolvingRating} onChange={(v) => setForm({ ...form, problemSolvingRating: v })} />
          <RatingSelector label="Culture Fit" value={form.cultureFitRating} onChange={(v) => setForm({ ...form, cultureFitRating: v })} />
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Hiring Recommendation *</label>
          <select style={inputStyle} value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })}>
            <option value="strong_hire">Strong Hire</option>
            <option value="hire">Hire</option>
            <option value="neutral">Neutral / Hold</option>
            <option value="no_hire">No Hire</option>
            <option value="strong_no_hire">Strong No Hire</option>
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Key Strengths</label>
            <textarea rows={2} style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }} value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} placeholder="Strong system design..." />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Concerns / Gaps</label>
            <textarea rows={2} style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }} value={form.weaknesses} onChange={(e) => setForm({ ...form, weaknesses: e.target.value })} placeholder="Needs mentorship on..." />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Summary Comments</label>
          <textarea rows={3} style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }} value={form.comments} onChange={(e) => setForm({ ...form, comments: e.target.value })} placeholder="Overall assessment and notes..." />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={form.markCompleted} onChange={(e) => setForm({ ...form, markCompleted: e.target.checked })} />
          Mark interview as Completed
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ds-btn-primary" style={btnPrimary} disabled={saving}>
            {saving ? 'Submitting…' : 'Submit Feedback'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ConvertEmployeeModal({ candidate, departments, employees, shifts, onClose, onConverted, onError }) {
  const [form, setForm] = useState({
    employeeId: '',
    password: `Welcome@${Math.floor(1000 + Math.random() * 9000)}`,
    role: 'employee',
    department: candidate.jobOpening?.department?._id || candidate.jobOpening?.department || departments[0]?._id || '',
    designation: candidate.offerDetails?.offeredRole || candidate.jobOpening?.designation || candidate.jobOpening?.title || '',
    dateOfJoining: candidate.offerDetails?.joiningDate
      ? String(candidate.offerDetails.joiningDate).slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    employmentType: candidate.jobOpening?.employmentType || 'full-time',
    workMode: candidate.jobOpening?.workMode || 'on-site',
    workLocation: candidate.jobOpening?.location || '',
    weekendType: 'sunday',
    shift: '',
    reportingManager: candidate.jobOpening?.hiringManager?._id || candidate.jobOpening?.hiringManager || '',
    probationPeriodMonths: 6,
    noticePeriodDays: candidate.noticePeriodDays || 30,
    basicSalary: candidate.offerDetails?.offeredSalary || candidate.expectedCTC || 0,
    hra: 0,
    initiateOnboarding: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    RecruitmentApi.getNextEmployeeId()
      .then((res) => {
        if (res?.success && res.data?.employeeId) {
          setForm((prev) => ({ ...prev, employeeId: res.data.employeeId }));
        }
      })
      .catch(() => { });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.password || form.password.length < 8) {
      onError('Temporary password must be at least 8 characters');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        employeeId: form.employeeId,
        password: form.password,
        role: form.role,
        department: form.department,
        designation: form.designation,
        dateOfJoining: form.dateOfJoining,
        employmentType: form.employmentType,
        workMode: form.workMode,
        workLocation: form.workLocation,
        weekendType: form.weekendType,
        shift: form.shift || null,
        reportingManager: form.reportingManager || null,
        probationPeriodMonths: Number(form.probationPeriodMonths),
        noticePeriodDays: Number(form.noticePeriodDays),
        salary: {
          basic: Number(form.basicSalary) || 0,
          hra: Number(form.hra) || 0,
        },
        initiateOnboarding: form.initiateOnboarding,
      };
      const res = await RecruitmentApi.convertToEmployee(candidate._id, payload);
      onConverted(res?.message || 'Candidate converted to employee!');
    } catch (err) {
      onError(err.message || 'Conversion failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={`Convert to Employee · ${candidate.fullName}`}
      subtitle={`Creates User account, copies resume to employee documents, and optionally starts onboarding`}
      onClose={onClose}
      maxWidth={680}
    >
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <div style={{ background: COLORS.green.bg, padding: '10px 14px', borderRadius: 8, fontSize: 12, color: COLORS.green.text }}>
          Converting <strong>{candidate.fullName}</strong> ({candidate.email}) from <strong>{candidate.jobOpening?.title}</strong>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Employee ID *</label>
            <input style={inputStyle} required value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value.toUpperCase() })} placeholder="SCAIPLE001" />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Temporary Password *</label>
            <input style={inputStyle} required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Department *</label>
            <select style={inputStyle} required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Designation *</label>
            <input style={inputStyle} required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Access Role</label>
            <select style={inputStyle} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="employee">Employee</option>
              <option value="team_lead">Team Lead</option>
              <option value="manager">Manager</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Date of Joining</label>
            <input style={inputStyle} type="date" value={form.dateOfJoining} onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Employment Type</label>
            <select style={inputStyle} value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>
              <option value="full-time">Full Time</option>
              <option value="part-time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Work Mode</label>
            <select style={inputStyle} value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value })}>
              <option value="on-site">On-site</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Shift</label>
            <select style={inputStyle} value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
              <option value="">Default Shift</option>
              {shifts.map((s) => (
                <option key={s._id} value={s._id}>{s.name} ({s.startTime}–{s.endTime})</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Reporting Manager</label>
            <select style={inputStyle} value={form.reportingManager} onChange={(e) => setForm({ ...form, reportingManager: e.target.value })}>
              <option value="">None</option>
              {employees.map((m) => (
                <option key={m._id} value={m._id}>{m.firstName} {m.lastName} ({m.employeeId})</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Probation (Months)</label>
            <select style={inputStyle} value={form.probationPeriodMonths} onChange={(e) => setForm({ ...form, probationPeriodMonths: e.target.value })}>
              <option value={0}>0 (Confirmed)</option>
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={12}>12 Months</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>Basic Salary (₹/mo)</label>
            <input style={inputStyle} type="number" min="0" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>HRA (₹/mo)</label>
            <input style={inputStyle} type="number" min="0" value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} />
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', marginTop: 4 }}>
          <input type="checkbox" checked={form.initiateOnboarding} onChange={(e) => setForm({ ...form, initiateOnboarding: e.target.checked })} />
          Automatically initiate Onboarding checklist & welcome tasks for this new hire
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ds-btn-primary" style={{ ...btnPrimary, minWidth: 160 }} disabled={saving}>
            {saving ? 'Converting…' : 'Create Employee Account'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ShareJobLinkModal({ job, orgCode, onClose, onCopied }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const resolvedOrgCode =
    job.organization?.companyCode || job.organization?.slug || orgCode || '';
  const directApplyUrl = `${origin}/apply/${job._id}`;
  const brandedJobUrl = resolvedOrgCode
    ? `${origin}/careers/${resolvedOrgCode}/job/${job._id}`
    : directApplyUrl;

  const copyLink = (url, label) => {
    navigator.clipboard?.writeText(url);
    onCopied(`${label} copied to clipboard!`);
  };

  const shareText = encodeURIComponent(
    `We're hiring for ${job.title}${job.location ? ` (${job.location})` : ''}! Apply directly here: ${directApplyUrl}`
  );

  return (
    <ModalShell
      title="Share Job Apply Link"
      subtitle={`${job.jobCode} · ${job.title}`}
      onClose={onClose}
      maxWidth={560}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        {!job.isPublic || job.status !== 'open' ? (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: COLORS.amber.bg,
              border: `0.5px solid ${COLORS.amber.border}`,
              color: COLORS.amber.text,
              fontSize: 12.5,
            }}
          >
            Note: This job is currently <strong>{job.status}</strong>
            {!job.isPublic ? ' and marked private' : ''}. Set status to <strong>Open</strong> and enable{' '}
            <strong>Public Career Portal</strong> so external candidates can apply.
          </div>
        ) : (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: COLORS.green.bg,
              border: `0.5px solid ${COLORS.green.border}`,
              color: COLORS.green.text,
              fontSize: 12.5,
            }}
          >
            🎉 Anyone with this link will land directly on the <strong>{job.title}</strong> application page!
          </div>
        )}

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 6 }}>
            Direct Apply Link (Short & Shareable)
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              style={{ ...inputStyle, fontFamily: mono, fontSize: 12, background: '#f9fafb' }}
              readOnly
              value={directApplyUrl}
              onClick={(e) => e.target.select()}
            />
            <button
              type="button"
              className="ds-btn-primary"
              style={btnPrimary}
              onClick={() => copyLink(directApplyUrl, 'Direct apply link')}
            >
              📋 Copy
            </button>
          </div>
        </div>

        {resolvedOrgCode && (
          <div>
            <label style={{ fontSize: 11.5, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 6 }}>
              Company Branded Job URL
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                style={{ ...inputStyle, fontFamily: mono, fontSize: 12, background: '#f9fafb' }}
                readOnly
                value={brandedJobUrl}
                onClick={(e) => e.target.select()}
              />
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={() => copyLink(brandedJobUrl, 'Branded job link')}
              >
                📋 Copy
              </button>
            </div>
          </div>
        )}

        <div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 8 }}>
            Share Anywhere
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a
              href={directApplyUrl}
              target="_blank"
              rel="noreferrer"
              className="ds-btn-primary"
              style={{ ...btnPrimary, textDecoration: 'none' }}
            >
              ↗ Open Apply Page
            </a>
            <a
              href={`https://wa.me/?text=${shareText}`}
              target="_blank"
              rel="noreferrer"
              className="ds-btn-ghost"
              style={{ ...btnGhost, textDecoration: 'none' }}
            >
              WhatsApp
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(directApplyUrl)}`}
              target="_blank"
              rel="noreferrer"
              className="ds-btn-ghost"
              style={{ ...btnGhost, textDecoration: 'none' }}
            >
              LinkedIn
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent(`Hiring: ${job.title}`)}&body=${shareText}`}
              className="ds-btn-ghost"
              style={{ ...btnGhost, textDecoration: 'none' }}
            >
              Email
            </a>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
