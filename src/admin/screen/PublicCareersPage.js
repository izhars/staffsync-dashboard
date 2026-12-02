// src/admin/screen/PublicCareersPage.js
import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import RecruitmentApi from '../api/RecruitmentApi';
import {
  GlobalStyles,
  Card,
  Badge,
  IconChip,
  Spinner,
  PAGE_BG,
  CARD_BG,
  COLORS,
  font,
  mono,
  btnGhost,
  btnPrimary,
  inputStyle,
} from '../designSystem';

const EMPTY_FORM = {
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
  linkedinUrl: '',
  portfolioUrl: '',
  coverLetter: '',
};

function ApplicationFormPanel({
  job,
  orgCode,
  onSuccess,
  submittedRef,
  onResetSubmitted,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!job) return;
    if (!resumeFile) {
      setFormError('Please upload your resume (PDF, DOC, DOCX).');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          fd.append(k, v);
        }
      });
      fd.append('resume', resumeFile);

      const res = orgCode
        ? await RecruitmentApi.submitPublicApplication(orgCode, job._id, fd)
        : await RecruitmentApi.submitPublicApplicationByJobId(job._id, fd);

      setForm(EMPTY_FORM);
      setResumeFile(null);
      onSuccess(res.data);
    } catch (err) {
      setFormError(err.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 12px' }}>
        <div style={{ fontSize: 40, marginBottom: 10 }}>🎉</div>
        <h3 style={{ margin: '0 0 8px', color: COLORS.green.text }}>Application Submitted!</h3>
        <p style={{ fontSize: 13.5, color: '#374151', margin: '0 0 12px' }}>
          Thank you, <strong>{submittedRef.fullName}</strong>. Your application for{' '}
          <strong>{submittedRef.jobTitle}</strong> has been received.
        </p>
        <div
          style={{
            display: 'inline-block',
            padding: '6px 14px',
            borderRadius: 8,
            background: '#f3f4f6',
            fontFamily: mono,
            fontSize: 13,
            marginBottom: 20,
          }}
        >
          Ref: {submittedRef.applicationNumber}
        </div>
        {onResetSubmitted && (
          <div>
            <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={onResetSubmitted}>
              Back to Openings
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
      {formError && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 8,
            background: COLORS.red.bg,
            color: COLORS.red.text,
            fontSize: 12.5,
          }}
        >
          {formError}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            First Name *
          </label>
          <input
            style={inputStyle}
            required
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            placeholder="First name"
          />
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Last Name *
          </label>
          <input
            style={inputStyle}
            required
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            placeholder="Last name"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Email *
          </label>
          <input
            style={inputStyle}
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Phone *
          </label>
          <input
            style={inputStyle}
            type="tel"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 98765 43210"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Experience (Yrs)
          </label>
          <input
            style={inputStyle}
            type="number"
            step="0.5"
            min="0"
            value={form.totalExperienceYears}
            onChange={(e) => setForm({ ...form, totalExperienceYears: e.target.value })}
            placeholder="2.5"
          />
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Highest Qualification
          </label>
          <input
            style={inputStyle}
            value={form.highestQualification}
            onChange={(e) => setForm({ ...form, highestQualification: e.target.value })}
            placeholder="B.Tech / MCA"
          />
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Notice Period (Days)
          </label>
          <input
            style={inputStyle}
            type="number"
            min="0"
            value={form.noticePeriodDays}
            onChange={(e) => setForm({ ...form, noticePeriodDays: e.target.value })}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Current Company
          </label>
          <input
            style={inputStyle}
            value={form.currentCompany}
            onChange={(e) => setForm({ ...form, currentCompany: e.target.value })}
            placeholder="Optional"
          />
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Expected Salary (₹/mo)
          </label>
          <input
            style={inputStyle}
            type="number"
            min="0"
            value={form.expectedCTC}
            onChange={(e) => setForm({ ...form, expectedCTC: e.target.value })}
            placeholder="Optional"
          />
        </div>
      </div>

      <div>
        <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
          Skills (comma-separated)
        </label>
        <input
          style={inputStyle}
          value={form.skills}
          onChange={(e) => setForm({ ...form, skills: e.target.value })}
          placeholder="Flutter, Node.js, React, MongoDB"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            LinkedIn Profile
          </label>
          <input
            style={inputStyle}
            type="url"
            value={form.linkedinUrl}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/in/..."
          />
        </div>
        <div>
          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
            Portfolio / GitHub
          </label>
          <input
            style={inputStyle}
            type="url"
            value={form.portfolioUrl}
            onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
            placeholder="https://github.com/..."
          />
        </div>
      </div>

      <div>
        <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
          Resume (PDF, DOC, DOCX · Max 10MB) *
        </label>
        <input
          type="file"
          accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
          required
          onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
          style={{ ...inputStyle, paddingTop: 6 }}
        />
      </div>

      <div>
        <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>
          Cover Letter / Note
        </label>
        <textarea
          rows={3}
          style={{ ...inputStyle, height: 'auto', padding: '8px 12px' }}
          value={form.coverLetter}
          onChange={(e) => setForm({ ...form, coverLetter: e.target.value })}
          placeholder="Briefly describe your experience and interest..."
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
        <button
          type="submit"
          className="ds-btn-primary"
          style={{ ...btnPrimary, width: '100%', height: 38, fontSize: 13.5 }}
          disabled={submitting}
        >
          {submitting ? 'Submitting Application…' : 'Submit Application'}
        </button>
      </div>
    </form>
  );
}

function hasEligibilityDetails(el = {}) {
  if (!el) return false;
  return Boolean(
    el.minQualification ||
      el.preferredDegrees?.length ||
      el.minPercentageOrCgpa ||
      el.allowedPassoutYears ||
      (el.maxNoticePeriodDays !== null && el.maxNoticePeriodDays !== undefined) ||
      el.requiredCertifications?.length ||
      el.languagesRequired?.length ||
      el.ageLimit?.min ||
      el.ageLimit?.max ||
      el.additionalCriteria?.length
  );
}

function EligibilityBox({ job }) {
  const el = job?.eligibility || {};
  if (!hasEligibilityDetails(el)) return null;

  return (
    <div
      style={{
        marginBottom: 18,
        background: '#f9fafb',
        border: '0.5px solid #e5e7eb',
        borderRadius: 10,
        padding: 14,
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          textTransform: 'uppercase',
          color: '#6b7280',
          marginBottom: 10,
        }}
      >
        🎓 Eligibility Criteria & Required Qualifications
      </div>

      <div style={{ display: 'grid', gap: 6, fontSize: 13, color: '#374151' }}>
        {el.minQualification && (
          <div>
            <strong>Minimum Qualification:</strong> {el.minQualification}
          </div>
        )}
        {el.preferredDegrees?.length > 0 && (
          <div>
            <strong>Preferred Degrees / Streams:</strong> {el.preferredDegrees.join(', ')}
          </div>
        )}
        {el.minPercentageOrCgpa && (
          <div>
            <strong>Minimum Marks / CGPA:</strong> {el.minPercentageOrCgpa}
          </div>
        )}
        {el.allowedPassoutYears && (
          <div>
            <strong>Eligible Passing Years:</strong> {el.allowedPassoutYears}
          </div>
        )}
        {el.maxNoticePeriodDays !== null && el.maxNoticePeriodDays !== undefined && (
          <div>
            <strong>Max Notice Period:</strong>{' '}
            {el.maxNoticePeriodDays === 0 ? 'Immediate Joiner' : `${el.maxNoticePeriodDays} days`}
          </div>
        )}
        {el.requiredCertifications?.length > 0 && (
          <div>
            <strong>Required Certifications:</strong> {el.requiredCertifications.join(', ')}
          </div>
        )}
        {el.languagesRequired?.length > 0 && (
          <div>
            <strong>Languages Required:</strong> {el.languagesRequired.join(', ')}
          </div>
        )}
        {(el.ageLimit?.min || el.ageLimit?.max) && (
          <div>
            <strong>Age Limit:</strong> {el.ageLimit?.min || '18'} – {el.ageLimit?.max || 'Any'} years
          </div>
        )}
        {el.additionalCriteria?.length > 0 && (
          <div style={{ marginTop: 4 }}>
            <strong>Additional Criteria:</strong>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {el.additionalCriteria.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PublicCareersPage() {
  const { orgCode, jobId: routeJobId } = useParams();
  const [searchParams] = useSearchParams();
  const directJobId = routeJobId || searchParams.get('job');

  const [org, setOrg] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [directJob, setDirectJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state for list view
  const [selectedJob, setSelectedJob] = useState(null);
  const [submittedRef, setSubmittedRef] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      setSubmittedRef(null);
      try {
        if (directJobId) {
          const res = await RecruitmentApi.getPublicJobById(directJobId);
          setOrg(res.data?.organization || null);
          setDirectJob(res.data?.job || null);
        } else if (orgCode) {
          const res = await RecruitmentApi.getPublicJobs(orgCode);
          setOrg(res.data?.organization || null);
          setJobs(res.data?.jobs || []);
          setDirectJob(null);
        }
      } catch (err) {
        setError(err.message || 'Unable to load open positions');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orgCode, directJobId]);

  const resolvedOrgCode = org?.companyCode || orgCode || '';

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font, paddingBottom: 60 }}>
      <GlobalStyles />

      {/* Header */}
      <div style={{ background: CARD_BG, borderBottom: '0.5px solid #e5e7eb', padding: '18px 24px' }}>
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <IconChip tone="blue" size={40}>💼</IconChip>
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#1a1d29' }}>
                {org ? `${org.name} · Careers` : 'Careers Portal'}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#6b7280' }}>
                {directJob
                  ? `Apply directly for ${directJob.title}`
                  : 'Explore open opportunities and apply directly'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {directJob && resolvedOrgCode && (
              <Link
                to={`/careers/${resolvedOrgCode}`}
                style={{ ...btnGhost, textDecoration: 'none' }}
              >
                ← View All Openings
              </Link>
            )}
            {!directJob && resolvedOrgCode && (
              <Badge tone="blue">
                {jobs.length} Open Position{jobs.length === 1 ? '' : 's'}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ maxWidth: 1080, margin: '28px auto', padding: '0 20px' }}>
        {loading ? (
          <Card style={{ padding: 48, textAlign: 'center' }}>
            <Spinner size={24} />
            <div style={{ marginTop: 12, fontSize: 13, color: '#6b7280' }}>Loading job details…</div>
          </Card>
        ) : error ? (
          <Card style={{ padding: 36, textAlign: 'center' }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>⚠️</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.red.text }}>{error}</div>
            {resolvedOrgCode && (
              <Link
                to={`/careers/${resolvedOrgCode}`}
                style={{ ...btnPrimary, textDecoration: 'none', marginTop: 16 }}
              >
                Browse Other Openings
              </Link>
            )}
          </Card>
        ) : directJob ? (
          /* ── DIRECT JOB APPLY VIEW (/apply/:jobId or /careers/:orgCode/job/:jobId) ── */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20, alignItems: 'start' }}>
            <Card style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                <Badge tone="blue">{directJob.jobCode}</Badge>
                {directJob.department?.name && <Badge tone="slate">{directJob.department.name}</Badge>}
                <Badge tone="green">{directJob.workMode}</Badge>
                <Badge tone="purple">{directJob.employmentType}</Badge>
              </div>

              <h2 style={{ margin: '6px 0 8px', fontSize: 22, fontWeight: 700, color: '#1a1d29' }}>
                {directJob.title}
              </h2>

              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
                📍 {directJob.location || 'Office'} · {directJob.openingsCount} Opening{directJob.openingsCount > 1 ? 's' : ''}
                {directJob.experienceRange && (directJob.experienceRange.min > 0 || directJob.experienceRange.max > 0) && (
                  <> · {directJob.experienceRange.min}–{directJob.experienceRange.max} yrs exp</>
                )}
                {directJob.salaryRange && directJob.salaryRange.max > 0 && (
                  <> · ₹{directJob.salaryRange.min.toLocaleString()} – ₹{directJob.salaryRange.max.toLocaleString()}/mo</>
                )}
              </div>

              {directJob.description && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: 6 }}>
                    About the Role
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    {directJob.description}
                  </p>
                </div>
              )}

              {directJob.requirements && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: 6 }}>
                    Requirements
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    {directJob.requirements}
                  </p>
                </div>
              )}

              <EligibilityBox job={directJob} />

              {directJob.responsibilities && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: 6 }}>
                    Responsibilities
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                    {directJob.responsibilities}
                  </p>
                </div>
              )}

              {Array.isArray(directJob.skills) && directJob.skills.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#9ca3af', marginBottom: 8 }}>
                    Key Skills
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {directJob.skills.map((s) => (
                      <span
                        key={s}
                        style={{
                          fontSize: 12,
                          padding: '4px 10px',
                          borderRadius: 6,
                          background: '#f3f4f6',
                          color: '#374151',
                          fontWeight: 500,
                        }}
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card style={{ padding: 24 }}>
              <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700, color: '#1a1d29' }}>
                Apply for this Position
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 12.5, color: '#6b7280' }}>
                Complete the form below and attach your latest resume.
              </p>
              <ApplicationFormPanel
                job={directJob}
                orgCode={resolvedOrgCode}
                submittedRef={submittedRef}
                onSuccess={(data) => setSubmittedRef(data)}
              />
            </Card>
          </div>
        ) : jobs.length === 0 ? (
          <Card style={{ padding: 48, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>No open positions right now</div>
            <div style={{ fontSize: 12.5, color: '#6b7280', marginTop: 4 }}>
              Check back soon for new openings at {org?.name || 'this company'}.
            </div>
          </Card>
        ) : (
          /* ── ALL OPEN JOBS LIST (/careers/:orgCode) ── */
          <div style={{ display: 'grid', gap: 16 }}>
            {jobs.map((job) => (
              <Card key={job._id} style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{job.title}</span>
                      <Badge tone="blue">{job.jobCode}</Badge>
                      {job.department?.name && <Badge tone="slate">{job.department.name}</Badge>}
                      <Badge tone="green">{job.workMode}</Badge>
                      <Badge tone="purple">{job.employmentType}</Badge>
                      {job.eligibility?.minQualification && (
                        <Badge tone="amber">🎓 {job.eligibility.minQualification}</Badge>
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#6b7280', marginBottom: 10 }}>
                      {job.location || 'Office'} · {job.openingsCount} Opening{job.openingsCount > 1 ? 's' : ''}
                      {job.experienceRange && (job.experienceRange.min > 0 || job.experienceRange.max > 0) && (
                        <> · {job.experienceRange.min}–{job.experienceRange.max} yrs experience</>
                      )}
                    </div>
                    {job.description && (
                      <p style={{ margin: '0 0 10px', fontSize: 13, color: '#374151', lineHeight: 1.5 }}>
                        {job.description}
                      </p>
                    )}
                    {Array.isArray(job.skills) && job.skills.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {job.skills.map((s) => (
                          <span
                            key={s}
                            style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              borderRadius: 6,
                              background: '#f3f4f6',
                              color: '#374151',
                            }}
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Link
                      to={`/careers/${resolvedOrgCode}/job/${job._id}`}
                      style={{ ...btnGhost, textDecoration: 'none' }}
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      className="ds-btn-primary"
                      style={btnPrimary}
                      onClick={() => {
                        setSelectedJob(job);
                        setSubmittedRef(null);
                      }}
                    >
                      Apply Now
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Application Modal (for list view quick apply) */}
      {selectedJob && !directJob && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.45)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setSelectedJob(null)}
        >
          <div
            style={{
              background: CARD_BG,
              borderRadius: 14,
              maxWidth: 680,
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 24,
              boxShadow: '0 24px 48px rgba(15,23,42,0.18)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#1a1d29' }}>
                  Apply for {selectedJob.title}
                </h2>
                <div style={{ fontSize: 12, color: '#6b7280', fontFamily: mono, marginTop: 2 }}>
                  {selectedJob.jobCode} · {selectedJob.location || selectedJob.workMode}
                </div>
              </div>
              <button
                type="button"
                style={{ ...btnGhost, width: 32, padding: 0 }}
                onClick={() => setSelectedJob(null)}
              >
                ✕
              </button>
            </div>

            <ApplicationFormPanel
              job={selectedJob}
              orgCode={resolvedOrgCode}
              submittedRef={submittedRef}
              onSuccess={(data) => setSubmittedRef(data)}
              onResetSubmitted={() => setSelectedJob(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
