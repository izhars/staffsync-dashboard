// src/admin/screen/PolicyManagement.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from 'react';
import { AdminContext } from '../context/AdminContext';
import PolicyApi from '../api/PolicyApi';
import {
  GlobalStyles, Card, Badge, Spinner,
  PAGE_BG, PRIMARY, COLORS, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from '../designSystem';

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

const fmtDate = (raw) => {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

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
    return ['superadmin', 'super_admin', 'admin', 'hr_admin', 'hr', 'hradmin'].includes(r);
  }, [currentUser]);

  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  // Simple Post Policy modal state
  const [postOpen, setPostOpen] = useState(false);
  const [posting, setPosting] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('general');
  const [description, setDescription] = useState('');
  const [docFile, setDocFile] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadPolicies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await PolicyApi.getPolicies({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery.trim() || undefined,
      });
      const list = res?.policies || res?.data?.policies || res?.data || [];
      setPolicies(Array.isArray(list) ? list : []);
    } catch (err) {
      showToast(err.message || 'Failed to load policies', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    loadPolicies();
  }, [loadPolicies]);

  const resetForm = () => {
    setTitle('');
    setCategory('general');
    setDescription('');
    setDocFile(null);
  };

  const handlePostPolicy = async (e) => {
    e.preventDefault();
    if (!title.trim()) return showToast('Policy title is required', 'error');
    if (!docFile) return showToast('Please attach a PDF or document file', 'error');

    setPosting(true);
    try {
      const uploadRes = await PolicyApi.uploadDocument(docFile);
      const docUrl = uploadRes?.documentUrl || uploadRes?.url || uploadRes?.data?.documentUrl;
      if (!docUrl) throw new Error('Document upload did not return a URL');

      await PolicyApi.create({
        title: title.trim(),
        category,
        description: description.trim(),
        documentUrl: docUrl,
        documentPublicId: uploadRes?.documentPublicId || uploadRes?.publicId || '',
        documentName: uploadRes?.documentName || docFile.name,
        fileSize: uploadRes?.fileSize || docFile.size,
        mimeType: uploadRes?.mimeType || docFile.type || 'application/pdf',
        version: '1.0',
        effectiveDate: new Date().toISOString().split('T')[0],
        isMandatory: false,
        status: 'published',
        visibility: { all: true, departments: [], roles: [] },
      });

      showToast('Policy posted successfully');
      resetForm();
      setPostOpen(false);
      await loadPolicies();
    } catch (err) {
      showToast(err.message || 'Failed to post policy', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (policy) => {
    if (!window.confirm(`Delete policy "${policy.title}"?`)) return;
    try {
      await PolicyApi.delete(policy._id);
      showToast('Policy deleted');
      setPolicies((prev) => prev.filter((p) => p._id !== policy._id));
    } catch (err) {
      showToast(err.message || 'Failed to delete policy', 'error');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: PAGE_BG, padding: '24px 28px', maxWidth: 1180, margin: '0 auto' }}>
      <GlobalStyles />

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9999,
            padding: '12px 18px',
            borderRadius: 12,
            background: toast.type === 'error' ? '#DC2626' : '#0F172A',
            color: '#fff',
            fontSize: 13.5,
            fontWeight: 600,
            boxShadow: '0 10px 25px rgba(15,23,42,0.2)',
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0F172A' }}>Company Policies</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>
            Post company policies for employees to view across the app.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={loadPolicies} disabled={loading} style={btnGhost}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          {isAdmin && (
            <button onClick={() => { resetForm(); setPostOpen(true); }} style={btnPrimary}>
              + Post Policy
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card style={{ padding: 14, marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            style={{ ...inputStyle, flex: 1, minWidth: 220 }}
            placeholder="Search policies by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select
            style={{ ...selectStyle, minWidth: 180 }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>{c.label}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Policy List */}
      {loading ? (
        <Card style={{ padding: 60, display: 'flex', justifyContent: 'center' }}>
          <Spinner />
        </Card>
      ) : policies.length === 0 ? (
        <Card style={{ padding: 48, textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>No policies posted yet</div>
          <div style={{ fontSize: 13, color: '#64748B', marginTop: 6 }}>
            {isAdmin ? 'Click "+ Post Policy" to publish your first company policy.' : 'No company policies available.'}
          </div>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {policies.map((p) => {
            const cat = CATEGORY_MAP[p.category] || { label: p.category || 'General', tone: 'slate' };
            return (
              <Card key={p._id} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <Badge tone={cat.tone}>{cat.label}</Badge>
                  <span style={{ fontSize: 11.5, color: '#64748B', fontFamily: mono }}>
                    {fmtDate(p.effectiveDate || p.createdAt)}
                  </span>
                </div>

                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0F172A' }}>{p.title}</h3>
                  {p.description && (
                    <p style={{ margin: '6px 0 0', fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                      {p.description}
                    </p>
                  )}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  {p.documentUrl ? (
                    <a
                      href={p.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ ...btnGhost, textDecoration: 'none', fontSize: 12.5, padding: '6px 12px', color: PRIMARY, borderColor: '#BFDBFE', background: '#EFF6FF' }}
                    >
                      View Document
                    </a>
                  ) : (
                    <span style={{ fontSize: 12, color: '#94A3B8' }}>No document</span>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      style={{ ...btnGhost, fontSize: 12, padding: '6px 10px', color: COLORS.red.text, borderColor: COLORS.red.border, background: COLORS.red.bg }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Simple Post Policy Modal */}
      {postOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div style={{ width: '100%', maxWidth: 520, background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 20px 50px rgba(15,23,42,0.22)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0F172A' }}>Post Company Policy</h2>
              <button onClick={() => setPostOpen(false)} style={{ ...btnGhost, padding: '4px 10px' }}>Close</button>
            </div>

            <form onSubmit={handlePostPolicy} style={{ padding: 20, display: 'grid', gap: 14 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>Policy Title *</div>
                <input
                  style={inputStyle}
                  placeholder="e.g. Leave & Attendance Policy"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>Category *</div>
                <select style={selectStyle} value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>Summary (Optional)</div>
                <textarea
                  style={{ ...inputStyle, minHeight: 80, paddingTop: 10, resize: 'vertical' }}
                  placeholder="Brief summary for employees..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>Policy Document (PDF / DOC) *</div>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  style={{ fontSize: 13 }}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" onClick={() => setPostOpen(false)} disabled={posting} style={btnGhost}>
                  Cancel
                </button>
                <button type="submit" disabled={posting} style={btnPrimary}>
                  {posting ? 'Posting...' : 'Post Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
