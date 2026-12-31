import React, { useState, useEffect, useMemo } from 'react';
import apkApi from '../api/ApkApi';
import {
  GlobalStyles, Card, SectionLabel, Badge, IconChip, StatRow, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle,
} from '../designSystem';

// ====== Small helpers ======

const FieldLabel = ({ children, required }) => (
  <div style={{
    fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
    letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 6,
  }}>
    {children}{required && <span style={{ color: COLORS.red.text }}> *</span>}
  </div>
);

const formatDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const formatBytes = (bytes) => {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// ====== Summary metric card ======

const MetricCard = React.memo(({ stat, delay = 0 }) => (
  <Card delay={delay} style={{ padding: 18 }}>
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 14,
    }}>
      <IconChip tone={stat.tone} size={36}>{stat.icon}</IconChip>
      {stat.badge && <Badge tone={stat.tone}>{stat.badge}</Badge>}
    </div>
    <div style={{
      fontSize: 26, fontWeight: 700, color: '#1a1d29',
      fontFamily: mono, lineHeight: 1, marginBottom: 4,
    }}>
      {typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value ?? '0'}
    </div>
    <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 2 }}>
      {stat.label}
    </div>
    <div style={{ fontSize: 11.5, color: '#9ca3af' }}>{stat.description}</div>
  </Card>
));

// ====== Version row (table-like but card-styled) ======

const VersionRow = React.memo(({ v, onPublish, publishing, onDelete, deleting }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 14,
    padding: '14px 16px',
    borderBottom: '0.5px solid #f3f4f6',
    flexWrap: 'wrap',
  }}>
    <IconChip tone={v.isPublished ? 'green' : 'slate'} size={34}>
      {v.isPublished ? '✅' : '📦'}
    </IconChip>

    <div style={{ flex: 1, minWidth: 160 }}>
      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1d29' }}>
        v{v.versionName}
      </div>
      <div style={{ fontSize: 11.5, color: '#9ca3af' }}>
        Code {v.versionCode}
        {v.fileSize != null && ` · ${formatBytes(v.fileSize)}`}
      </div>
    </div>

    <div style={{ minWidth: 110 }}>
      {v.isMandatory
        ? <Badge tone="amber" dot>Mandatory</Badge>
        : <Badge tone="slate">Optional</Badge>}
    </div>

    <div style={{ minWidth: 100 }}>
      {v.isPublished
        ? <Badge tone="green" dot>Published</Badge>
        : <Badge tone="slate" dot>Draft</Badge>}
    </div>

    <div style={{ fontSize: 11, color: '#9ca3af', minWidth: 130 }}>
      {formatDate(v.createdAt)}
    </div>

    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, minWidth: 160 }}>
      {!v.isPublished && (
        <button
          className="ds-btn-primary"
          style={{ ...btnPrimary, height: 30, padding: '0 12px', fontSize: 12 }}
          onClick={() => onPublish(v._id)}
          disabled={publishing === v._id || deleting === v._id}
        >
          {publishing === v._id ? 'Publishing…' : 'Publish'}
        </button>
      )}
      <button
        type="button"
        className="ds-btn-ghost"
        style={{
          ...btnGhost,
          height: 30,
          padding: '0 12px',
          fontSize: 12,
          color: COLORS.red.text,
          borderColor: COLORS.red.border,
          background: COLORS.red.bg,
        }}
        onClick={() => onDelete(v)}
        disabled={deleting === v._id || publishing === v._id}
      >
        {deleting === v._id ? 'Deleting…' : 'Delete'}
      </button>
    </div>
  </div>
));

// ====== Main page ======

const ApkUploadPage = () => {
  const [file, setFile] = useState(null);
  const [versionName, setVersionName] = useState('');
  const [versionCode, setVersionCode] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [isMandatory, setIsMandatory] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [publishingId, setPublishingId] = useState(null);
  const [message, setMessage] = useState(null);

  const fetchVersions = async () => {
    try {
      const res = await apkApi.getVersions();
      const list = res.data?.data;
      setVersions(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to fetch versions:', err);
      setMessage({ type: 'error', text: 'Could not load version history.' });
    }
  };

  useEffect(() => { fetchVersions(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !versionName || !versionCode) {
      setMessage({ type: 'error', text: 'File, version name and code are required.' });
      return;
    }
    setLoading(true);
    setUploadProgress(0);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append('apk', file);
      formData.append('versionName', versionName);
      formData.append('versionCode', versionCode);
      formData.append('releaseNotes', releaseNotes);
      formData.append('isMandatory', String(isMandatory));

      await apkApi.uploadApk(formData, setUploadProgress);
      setMessage({ type: 'success', text: 'APK uploaded successfully. Publish it below.' });
      setFile(null); setVersionName(''); setVersionCode('');
      setReleaseNotes(''); setIsMandatory(false);
      fetchVersions();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Upload failed.',
      });
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const handlePublish = async (id) => {
    setPublishingId(id);
    setMessage(null);
    try {
      await apkApi.publishApk(id);
      setMessage({ type: 'success', text: 'Version published.' });
      fetchVersions();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Publish failed.',
      });
    } finally {
      setPublishingId(null);
    }
  };

  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (v) => {
    const label = `v${v.versionName} (Code ${v.versionCode})${v.isPublished ? ' [CURRENTLY PUBLISHED]' : ''}`;
    if (!window.confirm(`Delete APK ${label}? This cannot be undone.`)) return;

    setDeletingId(v._id);
    setMessage(null);
    try {
      await apkApi.deleteVersion(v._id);
      setMessage({ type: 'success', text: `Deleted ${label}.` });
      fetchVersions();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.message || err.response?.data?.message || 'Delete failed.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  // ====== Derived metrics ======
  const metrics = useMemo(() => {
    const total = versions.length;
    const published = versions.filter((v) => v.isPublished).length;
    const drafts = total - published;
    const latest = versions[0];

    return [
      {
        label: 'Total versions',
        value: total,
        icon: '📦',
        tone: 'blue',
        badge: 'All time',
        description: 'Uploaded APK builds',
      },
      {
        label: 'Published',
        value: published,
        icon: '✅',
        tone: 'green',
        badge: 'Live',
        description: 'Currently releasable',
      },
      {
        label: 'Drafts',
        value: drafts,
        icon: '📝',
        tone: 'amber',
        badge: drafts > 0 ? 'Pending' : 'None',
        description: 'Awaiting publish',
      },
      {
        label: 'Latest version',
        value: latest ? `v${latest.versionName}` : '—',
        icon: '🚀',
        tone: 'purple',
        badge: latest?.isMandatory ? 'Mandatory' : null,
        description: latest ? `Code ${latest.versionCode}` : 'No uploads yet',
      },
    ];
  }, [versions]);

  const progressPct = Math.min(100, Math.max(0, uploadProgress));

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* Sticky header card (matches dashboard) */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: PAGE_BG, padding: '12px 12px 0' }}>
        <div style={{
          background: CARD_BG,
          border: '0.5px solid #f3f4f6',
          borderRadius: 14,
          boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
        }}>
          <div style={{
            padding: '12px 18px', display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', gap: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="blue" size={28}>📱</IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>
                  APK Management
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Upload, track, and publish app releases
                </div>
              </div>
            </div>
            <Badge tone={loading ? 'amber' : 'green'} dot>
              {loading ? 'Uploading' : 'Ready'}
            </Badge>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>
        {/* Message banner */}
        {message && (
          <div style={{
            padding: '12px 16px', marginBottom: 20, borderRadius: 10,
            fontSize: 13, fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: 8,
            background: message.type === 'error' ? COLORS.red.bg : COLORS.green.bg,
            border: `0.5px solid ${message.type === 'error' ? COLORS.red.border : COLORS.green.border}`,
            color: message.type === 'error' ? COLORS.red.text : COLORS.green.text,
          }}>
            <span>{message.type === 'error' ? '❌' : '✅'}</span>
            <span style={{ flex: 1 }}>{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              style={{
                background: 'transparent', border: 'none', cursor: 'pointer',
                color: 'inherit', fontSize: 14, opacity: 0.7,
              }}
            >✕</button>
          </div>
        )}

        {/* Metric cards */}
        <div style={{ marginBottom: 28 }}>
          <SectionLabel>Release overview</SectionLabel>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16,
          }}>
            {metrics.map((stat, idx) => (
              <MetricCard key={stat.label} stat={stat} delay={idx * 30} />
            ))}
          </div>
        </div>

        {/* Upload + history layout */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 1fr) minmax(320px, 1.3fr)',
          gap: 16,
          alignItems: 'start',
        }}>
          {/* Upload form card */}
          <Card style={{ padding: 20 }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 16,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconChip tone="blue" size={32}>⬆️</IconChip>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29' }}>
                    Upload new APK
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9ca3af' }}>
                    Required fields marked with *
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpload} style={{ display: 'grid', gap: 14 }}>
              <div>
                <FieldLabel required>APK File</FieldLabel>
                <input
                  type="file"
                  accept=".apk"
                  onChange={(e) => setFile(e.target.files[0])}
                  style={{
                    ...inputStyle, height: 38, paddingTop: 6, paddingBottom: 6,
                    cursor: 'pointer', fontSize: 12.5,
                  }}
                />
                {file && (
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 6 }}>
                    Selected: <strong>{file.name}</strong> · {formatBytes(file.size)}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <FieldLabel required>Version Name</FieldLabel>
                  <input
                    style={inputStyle}
                    value={versionName}
                    onChange={(e) => setVersionName(e.target.value)}
                    placeholder="e.g. 1.2.0"
                  />
                </div>
                <div>
                  <FieldLabel required>Version Code</FieldLabel>
                  <input
                    type="number"
                    style={inputStyle}
                    value={versionCode}
                    onChange={(e) => setVersionCode(e.target.value)}
                    placeholder="e.g. 12"
                  />
                </div>
              </div>

              <div>
                <FieldLabel>Release Notes</FieldLabel>
                <textarea
                  style={{ ...inputStyle, height: 'auto', minHeight: 90, padding: '10px 12px', resize: 'vertical' }}
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  placeholder="What's new in this release…"
                  rows={4}
                />
              </div>

              <label style={{
                display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 12.5, color: '#374151', cursor: 'pointer',
              }}>
                <input
                  type="checkbox"
                  checked={isMandatory}
                  onChange={(e) => setIsMandatory(e.target.checked)}
                  style={{ accentColor: PRIMARY, width: 15, height: 15 }}
                />
                Mandatory update
                <Badge tone="amber">Force update</Badge>
              </label>

              {/* Progress bar */}
              {loading && progressPct > 0 && progressPct < 100 && (
                <div>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: 11, color: '#6b7280', marginBottom: 5,
                  }}>
                    <span>Uploading…</span>
                    <span style={{ fontFamily: mono, fontWeight: 600 }}>{progressPct}%</span>
                  </div>
                  <div style={{
                    height: 6, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%', width: `${progressPct}%`,
                      background: PRIMARY, borderRadius: 4,
                      transition: 'width 0.2s ease',
                    }} />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="ds-btn-primary"
                style={{ ...btnPrimary, height: 38, fontSize: 13 }}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Spinner size={12} color="rgba(255,255,255,0.35)" accent="#fff" />
                    Uploading…
                  </>
                ) : (
                  '⬆️ Upload APK'
                )}
              </button>
            </form>
          </Card>

          {/* Version history card */}
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              padding: '16px 20px 14px',
              borderBottom: '0.5px solid #f3f4f6',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IconChip tone="purple" size={32}>🗂️</IconChip>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29' }}>
                    Version history
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9ca3af' }}>
                    {versions.length} build{versions.length === 1 ? '' : 's'} on record
                  </div>
                </div>
              </div>
              <Badge tone="blue">{versions.length} total</Badge>
            </div>

            {versions.length === 0 ? (
              <div style={{
                padding: '48px 20px', textAlign: 'center', color: '#9ca3af',
              }}>
                <div style={{ fontSize: 36, marginBottom: 10, opacity: 0.5 }}>📦</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>
                  No versions yet
                </div>
                <div style={{ fontSize: 11.5, marginTop: 3 }}>
                  Upload your first APK to get started
                </div>
              </div>
            ) : (
              <div>
                {versions.map((v) => (
                  <VersionRow
                    key={v._id}
                    v={v}
                    onPublish={handlePublish}
                    publishing={publishingId}
                    onDelete={handleDelete}
                    deleting={deletingId}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
};

export default ApkUploadPage;