// src/pages/Profile.js
import React, { useEffect, useState, useContext, useMemo, useCallback, useRef } from 'react';
import AuthApi from '../api/AuthApi';
import { AdminContext } from '../context/AdminContext';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner, Skeleton, ProgressBar,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono, btnGhost, btnPrimary,
} from '../designSystem';

/* ---------- helpers ---------- */
const toneFor = { active: 'green', inactive: 'red', pending: 'amber' };

const formatDate = (s) => {
  if (!s) return '—';
  const d = new Date(s);
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatDateTime = (s) => {
  if (!s) return '—';
  const d = new Date(s);
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const formatCurrency = (v, currency = 'INR') => {
  if (v == null) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(v);
  } catch {
    return `${currency} ${v}`;
  }
};

const tenure = (s) => {
  if (!s) return null;
  const start = new Date(s);
  if (isNaN(start.getTime())) return null;
  const months = Math.max(0, (new Date().getFullYear() - start.getFullYear()) * 12 + (new Date().getMonth() - start.getMonth()));
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (!y && !m) return 'Joined this month';
  return [y && `${y} yr`, m && `${m} mo`].filter(Boolean).join(' ') + ' with the company';
};

const MAX_PIC_BYTES = 5 * 1024 * 1024; // 5 MB

/* ---------- small UI pieces ---------- */
const Panel = ({ title, hint, action, children, delay = 0 }) => (
  <Card delay={delay} style={{ padding: 0, overflow: 'hidden' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 20px', borderBottom: '0.5px solid #f3f4f6' }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29' }}>{title}</div>
        {hint && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{hint}</div>}
      </div>
      {action}
    </div>
    <div style={{ padding: '4px 20px 8px' }}>{children}</div>
  </Card>
);

const Row = ({ label, value, color, isMono, copy }) => {
  const [copied, setCopied] = useState(false);
  const display = value === undefined || value === null || value === '' ? '—' : value;
  const canCopy = copy && display !== '—';
  const doCopy = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(String(display)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, padding: '11px 0', borderBottom: '0.5px solid #f3f4f6' }}>
      <span style={{ fontSize: 12.5, color: '#6b7280', flexShrink: 0 }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 13, fontWeight: 500, color: color || '#1a1d29', fontFamily: isMono ? mono : font, textAlign: 'right', wordBreak: 'break-all' }}>
          {display}
        </span>
        {canCopy && (
          <button
            type="button"
            onClick={doCopy}
            aria-label={`Copy ${label}`}
            style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 11, color: copied ? COLORS.green.text : PRIMARY, padding: 0, fontFamily: font }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </span>
    </div>
  );
};

const Status = ({ ok, label, detail }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '0.5px solid #f3f4f6' }}>
    <span style={{
      width: 22, height: 22, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, fontWeight: 700,
      background: ok ? COLORS.green.bg : COLORS.red.bg, color: ok ? COLORS.green.text : COLORS.red.text,
    }}>{ok ? '✓' : '!'}</span>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1d29' }}>{label}</div>
      {detail && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 1, wordBreak: 'break-all' }}>{detail}</div>}
    </div>
  </div>
);

const Pay = ({ label, value, strong, hidden, currency }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '11px 0', borderBottom: '0.5px solid #f3f4f6' }}>
    <span style={{ fontSize: strong ? 13 : 12.5, color: strong ? '#1a1d29' : '#6b7280', fontWeight: strong ? 600 : 400 }}>{label}</span>
    <span style={{ fontFamily: mono, fontSize: strong ? 15 : 13, fontWeight: strong ? 700 : 500, color: strong ? COLORS.green.text : '#1a1d29', letterSpacing: hidden ? 2 : 0 }}>
      {hidden ? '••••••' : formatCurrency(value, currency)}
    </span>
  </div>
);

const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, alignItems: 'start' };

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'work', label: 'Work' },
  { id: 'pay', label: 'Pay & leave' },
  { id: 'security', label: 'Security' },
  { id: 'prefs', label: 'Preferences' },
];

/* ---------- page ---------- */
const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('overview');
  const [showPay, setShowPay] = useState(false);

  // ── profile-picture upload state ──────────────────────────────
  const [uploadingPic, setUploadingPic] = useState(false);
  const [picError, setPicError] = useState('');
  const fileInputRef = useRef(null);
  // ──────────────────────────────────────────────────────────────

  const { admin, refreshAdmin } = useContext(AdminContext) || {};

  const fetchProfile = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await AuthApi.getMe();
      if (!res.success || !res.user) throw new Error(res.message || 'Failed to fetch profile');
      setUser(res.user);
      if (typeof refreshAdmin === 'function') refreshAdmin();
    } catch (err) {
      console.error('Profile fetch error:', err);
      setError(err.message || 'Failed to fetch profile');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  /* ── profile-picture upload handler ─────────────────────────── */
  const triggerFilePicker = useCallback(() => {
    if (uploadingPic) return;
    fileInputRef.current?.click();
  }, [uploadingPic]);

  const handleProfilePicChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // client-side guards
    if (!file.type.startsWith('image/')) {
      setPicError('Please choose an image file.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PIC_BYTES) {
      setPicError('Image must be under 5 MB.');
      e.target.value = '';
      return;
    }

    setPicError('');
    setUploadingPic(true);
    try {
      const res = await AuthApi.uploadProfilePicture(file);
      if (!res.success || !res.profilePicture) {
        throw new Error(res.message || 'Upload failed');
      }
      // optimistic update — the sticky-bar avatar + hero avatar both refresh
      setUser((prev) => (prev ? { ...prev, profilePicture: res.profilePicture } : prev));
      if (typeof refreshAdmin === 'function') refreshAdmin();
    } catch (err) {
      console.error('Profile picture upload error:', err);
      setPicError(err.message || 'Could not upload picture. Try again.');
    } finally {
      setUploadingPic(false);
      e.target.value = ''; // allow re-picking the same file
    }
  }, [refreshAdmin]);
  /* ───────────────────────────────────────────────────────────── */

  const profile = user || admin || null;
  const salary = profile?.salary || {};
  const leave = profile?.leaveBalance || {};

  const stats = useMemo(() => {
    if (!profile) return null;
    const annual = salary.grossSalary
      ? (salary.payFrequency === 'monthly' ? salary.grossSalary * 12 : salary.grossSalary)
      : 0;
    const casual = leave.casual || 0;
    const combo = leave.combo || 0;
    return { casual, combo, totalLeave: casual + combo, annual };
  }, [profile, salary, leave]);

  /* loading */
  if (loading) {
    return (
      <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
        <GlobalStyles />
        <div style={{ width: '100%', padding: '20px 16px' }}>
          <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
            <div style={{ padding: 24, display: 'flex', gap: 16, alignItems: 'center' }}>
              <Skeleton width={80} height={80} style={{ borderRadius: 18 }} />
              <div style={{ flex: 1 }}>
                <Skeleton height={22} width="35%" style={{ marginBottom: 10 }} />
                <Skeleton height={13} width="55%" />
              </div>
            </div>
          </Card>
          <div style={grid}>
            {[0, 1].map((i) => (
              <Card key={i} style={{ padding: 20 }}>
                {[0, 1, 2, 3, 4].map((j) => <Skeleton key={j} height={14} style={{ margin: '16px 0' }} />)}
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* error */
  if (error || !profile) {
    return (
      <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
        <GlobalStyles />
        <div style={{ maxWidth: 480, margin: '80px auto', padding: 20 }}>
          <Card style={{ padding: 36, textAlign: 'center', borderColor: COLORS.red.border }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}><IconChip tone="red" size={48}>⚠️</IconChip></div>
            <h2 style={{ margin: '16px 0 6px', fontSize: 18, fontWeight: 700, color: '#1a1d29' }}>Couldn't load your profile</h2>
            <p style={{ color: '#6b7280', fontSize: 13, margin: '0 0 20px' }}>{error || 'No profile data available.'} Check your connection and try again.</p>
            <button className="ds-btn-primary" style={btnPrimary} onClick={() => fetchProfile()}>Try again</button>
          </Card>
        </div>
      </div>
    );
  }

  const initial = (profile.fullName?.charAt(0) || 'U').toUpperCase();
  const statusTone = toneFor[profile.status?.toLowerCase()] || 'slate';
  const faceOk = !!profile.faceData?.registered;
  const notifOn = !!profile.notificationSettings?.enabled;

  const kpis = [
    { label: 'Employee ID', value: profile.employeeId || '—', note: profile.designation || '', icon: '🪪', tone: 'blue', isMono: true },
    { label: 'Department', value: profile.department?.name || '—', note: profile.department?.code || '', icon: '🏢', tone: 'purple' },
    { label: 'Leave available', value: `${stats.totalLeave} days`, note: `${stats.casual} casual, ${stats.combo} combo`, icon: '🌴', tone: 'green' },
    { label: 'Annual CTC', value: showPay ? (stats.annual ? formatCurrency(stats.annual, salary.currency) : '—') : '••••••', note: salary.payFrequency ? `Paid ${salary.payFrequency}` : '', icon: '💼', tone: 'amber', isMono: true },
  ];

  const leaveMax = Math.max(profile.totalPaidLeave || 0, stats.totalLeave, 1);

  const payToggle = (
    <button className="ds-btn-ghost" style={btnGhost} onClick={() => setShowPay((v) => !v)}>
      {showPay ? 'Hide amounts' : 'Show amounts'}
    </button>
  );

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* Hover-overlay CSS for the avatar */}
      <style>{`.ds-avatar-wrap:hover .ds-avatar-overlay { opacity: 1 !important; }`}</style>

      {/* Hidden file input (shared by both avatars) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleProfilePicChange}
        style={{ display: 'none' }}
      />

      {/* ── Sticky bar (header only) ─────────────── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: '12px 16px 0',
        }}
      >
        <div
          style={{
            background: CARD_BG,
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <div
            style={{
              padding: '12px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              borderRadius: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div
                role="button"
                tabIndex={0}
                className="ds-avatar-wrap"
                aria-label="Change profile picture"
                title="Change profile picture"
                onClick={triggerFilePicker}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerFilePicker(); } }}
                style={{
                  position: 'relative',
                  width: 32, height: 32, borderRadius: 9, flexShrink: 0, overflow: 'hidden',
                  background: COLORS.blue.bg, color: COLORS.blue.text,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, fontWeight: 700,
                  cursor: uploadingPic ? 'progress' : 'pointer', userSelect: 'none',
                }}
              >
                {profile.profilePicture
                  ? <img src={profile.profilePicture} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : initial}
                <div className="ds-avatar-overlay" style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'rgba(15,23,42,0.45)', color: '#fff', fontSize: 12,
                  opacity: uploadingPic ? 1 : 0, transition: 'opacity 0.15s ease',
                }}>
                  {uploadingPic ? <Spinner size={10} /> : '📷'}
                </div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {profile.fullName || 'User'}
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {[profile.designation, profile.department?.name].filter(Boolean).join(', ') || '—'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone={statusTone} dot>{profile.status || 'Unknown'}</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => fetchProfile(true)}
                disabled={refreshing}
              >
                {refreshing ? <Spinner size={12} /> : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ width: '100%', padding: '16px 16px 56px' }}>
        {/* Hero — no colored banner, full width */}
        <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
          <div style={{ padding: '22px 24px', display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Clickable avatar */}
            <div
              role="button"
              tabIndex={0}
              className="ds-avatar-wrap"
              aria-label="Change profile picture"
              title="Change profile picture"
              onClick={triggerFilePicker}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerFilePicker(); } }}
              style={{
                position: 'relative',
                width: 88, height: 88, borderRadius: 20, flexShrink: 0, overflow: 'hidden',
                background: COLORS.blue.bg, color: COLORS.blue.text,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 700,
                boxShadow: '0 4px 14px rgba(15,23,42,0.08)',
                cursor: uploadingPic ? 'progress' : 'pointer',
                userSelect: 'none',
              }}
            >
              {profile.profilePicture
                ? <img src={profile.profilePicture} alt={profile.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : initial}
              <div className="ds-avatar-overlay" style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(15,23,42,0.45)', color: '#fff', fontSize: 22,
                opacity: uploadingPic ? 1 : 0, transition: 'opacity 0.15s ease',
              }}>
                {uploadingPic ? <Spinner size={22} /> : '📷'}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 220 }}>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1a1d29', letterSpacing: '-0.01em' }}>{profile.fullName || 'User'}</h1>
              <p style={{ margin: '4px 0 12px', color: '#6b7280', fontSize: 13.5 }}>
                {[profile.designation, profile.department?.name].filter(Boolean).join(', ') || '—'}
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Badge tone={statusTone} dot>{profile.status || 'Unknown'}</Badge>
                <Badge tone={profile.isVerified ? 'green' : 'red'}>{profile.isVerified ? 'Verified' : 'Not verified'}</Badge>
                {profile.role && <Badge tone="slate">{profile.role}</Badge>}
                <Badge tone={profile.isOnProbation ? 'amber' : 'green'}>{profile.isOnProbation ? 'On probation' : 'Confirmed'}</Badge>
              </div>

              {/* Change photo link + inline error */}
              <button
                type="button"
                onClick={triggerFilePicker}
                disabled={uploadingPic}
                style={{
                  marginTop: 10,
                  border: 'none', background: 'none', padding: 0,
                  color: PRIMARY, fontSize: 12.5, fontWeight: 600,
                  cursor: uploadingPic ? 'progress' : 'pointer', fontFamily: font,
                }}
              >
                {uploadingPic ? 'Uploading…' : 'Change photo'}
              </button>
              {picError && (
                <div style={{ marginTop: 6, fontSize: 12, color: COLORS.red.text }}>{picError}</div>
              )}
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: mono, fontSize: 12, color: PRIMARY, wordBreak: 'break-all' }}>{profile.email}</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                {tenure(profile.dateOfJoining) || `Joined ${formatDate(profile.dateOfJoining)}`}
              </div>
            </div>
          </div>
        </Card>

        {/* Key facts — full width */}
        <Card style={{ padding: 0, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
            {kpis.map((k, i) => (
              <div key={k.label} style={{ padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'center', borderLeft: i ? '0.5px solid #f3f4f6' : 'none', borderTop: '0.5px solid transparent' }}>
                <IconChip tone={k.tone} size={38}>{k.icon}</IconChip>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>{k.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29', fontFamily: k.isMono ? mono : font, wordBreak: 'break-word' }}>{k.value}</div>
                  {k.note && <div style={{ fontSize: 11.5, color: '#6b7280' }}>{k.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* ── Two vertical halves (full width) ─────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
          {/* LEFT HALF — Personal details (always visible) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Panel title="Personal details">
              <Row label="Full name" value={profile.fullName} />
              <Row label="Email" value={profile.email} color={PRIMARY} copy />
              <Row label="Marital status" value={profile.maritalStatus} />
              <Row label="Spouse working" value={profile.spouseDetails ? (profile.spouseDetails.isWorking ? 'Yes' : 'No') : '—'} />
              <Row label="Country" value={profile.address?.country} />
            </Panel>
          </div>

          {/* RIGHT HALF — Tab bar + tab content */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Tab bar card */}
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              <div
                role="tablist"
                style={{
                  padding: '10px 14px',
                  display: 'flex',
                  gap: 4,
                  overflowX: 'auto',
                  background: '#f9fafb',
                }}
              >
                {TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(t.id)}
                      style={{
                        height: 34,
                        padding: '0 16px',
                        borderRadius: 999,
                        fontSize: 13,
                        fontWeight: active ? 600 : 500,
                        fontFamily: font,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.15s ease',
                        background: active ? PRIMARY : 'transparent',
                        color: active ? '#fff' : '#6b7280',
                        border: '0.5px solid transparent',
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Tab content */}
            {tab === 'overview' && (
              <div style={grid}>
                <Panel title="Employment">
                  <Row label="Employee ID" value={profile.employeeId} isMono copy />
                  <Row label="Employment type" value={profile.employmentType} />
                  <Row label="Date of joining" value={formatDate(profile.dateOfJoining)} />
                  <Row
                    label="Reporting manager"
                    value={
                      profile.reportingManager?.fullName ||
                      [profile.reportingManager?.firstName, profile.reportingManager?.lastName].filter(Boolean).join(' ') ||
                      'Not assigned'
                    }
                  />
                  <Row label="Team" value={profile.team?.name} />
                </Panel>
              </div>
            )}

            {tab === 'work' && (
              <div style={grid}>
                <Panel title="Role & team">
                  <Row label="Department" value={profile.department?.name} />
                  <Row label="Department code" value={profile.department?.code} isMono />
                  <Row label="Designation" value={profile.designation} />
                  <Row label="Role" value={profile.role} />
                  <Row
                    label="Reporting manager"
                    value={
                      profile.reportingManager?.fullName ||
                      [profile.reportingManager?.firstName, profile.reportingManager?.lastName].filter(Boolean).join(' ') ||
                      'Not assigned'
                    }
                  />
                  <Row label="Team" value={profile.team?.name} />
                </Panel>
                <Panel title="Schedule & probation">
                  <Row label="Shift" value={profile.shift?.name || 'Not assigned'} />
                  <Row label="Weekend type" value={profile.weekendType} />
                  <Row
                    label="Probation"
                    value={profile.isProbationCompleted ? 'Completed' : 'In progress'}
                    color={profile.isProbationCompleted ? COLORS.green.text : COLORS.amber.text}
                  />
                  {!profile.isProbationCompleted && (
                    <Row label="Days remaining" value={profile.probationDaysRemaining ?? 0} />
                  )}
                  <Row label="Leave credit type" value={profile.leaveCreditType} />
                </Panel>
              </div>
            )}

            {tab === 'pay' && (
              <div style={grid}>
                <Panel title="Salary" hint={salary.payFrequency ? `Paid ${salary.payFrequency}, ${salary.currency || 'INR'}` : undefined} action={payToggle}>
                  <Pay label="Basic" value={salary.basic} hidden={!showPay} currency={salary.currency} />
                  <Pay label="HRA" value={salary.hra} hidden={!showPay} currency={salary.currency} />
                  <Pay label="Conveyance allowance" value={salary.conveyanceAllowance} hidden={!showPay} currency={salary.currency} />
                  <Pay label="Medical conveyance" value={salary.medicalConveyance} hidden={!showPay} currency={salary.currency} />
                  <Pay label="Special allowance" value={salary.specialAllowance} hidden={!showPay} currency={salary.currency} />
                  <Pay label="Gross salary" value={salary.grossSalary} hidden={!showPay} currency={salary.currency} strong />
                  <Pay label="Employee EPF" value={salary.employeeEPF} hidden={!showPay} currency={salary.currency} />
                  <Pay label="Net salary" value={salary.netSalary} hidden={!showPay} currency={salary.currency} strong />
                  <Pay label="Employer EPF" value={salary.employerEPF} hidden={!showPay} currency={salary.currency} />
                  <Pay label="Cost to company" value={salary.costToCompany} hidden={!showPay} currency={salary.currency} />
                </Panel>
                <Panel title="Leave balance" hint={`Last credited ${formatDateTime(profile.leaveCreditedAt)}`}>
                  {[
                    { label: 'Casual leave', value: stats.casual, tone: 'blue' },
                    { label: 'Combo leave', value: stats.combo, tone: 'purple' },
                  ].map((l) => (
                    <div key={l.label} style={{ padding: '14px 0', borderBottom: '0.5px solid #f3f4f6' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 12.5, color: '#6b7280' }}>{l.label}</span>
                        <span style={{ fontFamily: mono, fontSize: 13, fontWeight: 600, color: '#1a1d29' }}>{l.value} days</span>
                      </div>
                      <ProgressBar value={l.value} max={leaveMax} tone={l.tone} />
                    </div>
                  ))}
                  <Row label="Total paid leave" value={`${profile.totalPaidLeave ?? 0} days`} />
                </Panel>
              </div>
            )}

            {tab === 'security' && (
              <div style={grid}>
                <Panel title="Account safety">
                  <Status ok={!!profile.isVerified} label="Account verified" detail={profile.isVerified ? undefined : 'Ask an admin to verify your account.'} />
                  <Status
                    ok={faceOk}
                    label="Face ID registered"
                    detail={faceOk ? `${profile.faceData?.verificationCount ?? 0} successful verifications` : 'Register your face to mark attendance.'}
                  />
                  <Status ok={!!profile.deviceId} label="Device registered" detail={profile.deviceId || 'No device linked yet.'} />
                </Panel>
                <Panel title="Recent activity">
                  <Row label="Last login" value={formatDateTime(profile.lastLogin)} />
                  <Row label="Last seen" value={formatDateTime(profile.lastSeen)} />
                  <Row label="Last login IP" value={profile.lastLoginIp} isMono copy />
                  <Row label="Last login device" value={profile.lastLoginDevice} isMono />
                  <Row label="Session started" value={formatDateTime(profile.sessionStartedAt)} />
                  <Row label="Current device" value={profile.currentSessionDeviceId} isMono />
                  <Row label="Session ID" value={profile.currentSessionId} isMono copy />
                </Panel>
                <Panel title="Access">
                  <Row label="Admin" value={profile.isAdmin ? 'Yes' : 'No'} color={profile.isAdmin ? COLORS.green.text : undefined} />
                  <Row label="Can manage users" value={profile.canManageUsers ? 'Yes' : 'No'} />
                  <Row label="Account created" value={formatDateTime(profile.createdAt)} />
                  <Row label="Last updated" value={formatDateTime(profile.updatedAt)} />
                </Panel>
              </div>
            )}

            {tab === 'prefs' && (
              <div style={grid}>
                <Panel title="Notifications">
                  <Row label="Notifications" value={notifOn ? 'On' : 'Off'} color={notifOn ? COLORS.green.text : COLORS.red.text} />
                  <Row label="Do not disturb" value={profile.notificationSettings?.doNotDisturb?.enabled ? 'On' : 'Off'} />
                  <Row label="Mentions only" value={profile.notificationSettings?.mentionsOnly ? 'Yes' : 'No'} />
                </Panel>
                <Panel title="Chat & availability">
                  <Row label="Theme" value={profile.chatSettings?.theme || 'light'} />
                  <Row label="Sound" value={profile.chatSettings?.soundEnabled ? 'On' : 'Off'} />
                  <Row label="Message preview" value={profile.chatSettings?.messagePreview ? 'On' : 'Off'} />
                  <Row label="Availability" value={profile.availabilityStatus} color={profile.isAvailable ? COLORS.green.text : COLORS.red.text} />
                  <Row label="Changed" value={formatDateTime(profile.availabilityLastChanged)} />
                </Panel>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;