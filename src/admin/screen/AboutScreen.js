// src/pages/AboutScreen.js
import React, { useState, useEffect, useContext, useMemo, useCallback } from "react";
import DOMPurify from "dompurify";
import { AdminContext } from "../context/AdminContext";
import AboutApi from "../api/AboutApi";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle,
} from "../designSystem";

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  info: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 16v-4", "M12 8h.01"],
  rocket: ["M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 00-2.91-.09z", "M12 15l-3-3a22 22 0 012-3.95A12.88 12.88 0 0122 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 01-4 2z", "M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0", "M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  star: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  timeline: ["M12 2v20", "M2 12h20"],
  trophy: ["M6 9H4.5a2.5 2.5 0 010-5H6", "M18 9h1.5a2.5 2.5 0 000-5H18", "M4 22h16", "M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22", "M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22", "M18 2H6v7a6 6 0 0012 0V2z"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  plus: ["M12 5v14", "M5 12h14"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  linkedin: ["M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-4 0v7h-4v-7a6 6 0 016-6z", "M2 9h4v12H2z", "M4 4a2 2 0 100 4 2 2 0 000-4z"],
  image: ["M3 3h18v18H3z", "M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z", "M21 15l-5-5L5 21"],
};

// ─── Main Component ─────────────────────────────────────────────────────────
const AboutScreen = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [aboutData, setAboutData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Dialog states
  const [basicDialogOpen, setBasicDialogOpen] = useState(false);
  const [valuesDialogOpen, setValuesDialogOpen] = useState(false);
  const [statsDialogOpen, setStatsDialogOpen] = useState(false);
  const [timelineDialogOpen, setTimelineDialogOpen] = useState(false);
  const [achievementsDialogOpen, setAchievementsDialogOpen] = useState(false);
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [editMemberDialogOpen, setEditMemberDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  // Form state
  const [basicFormData, setBasicFormData] = useState({
    companyName: '', slogan: '', description: '', mission: '', vision: '',
  });
  const [tempValues, setTempValues] = useState([]);
  const [tempStats, setTempStats] = useState([]);
  const [tempTimeline, setTempTimeline] = useState([]);
  const [tempAchievements, setTempAchievements] = useState([]);

  const [newValue, setNewValue] = useState('');
  const [newStat, setNewStat] = useState({ label: '', value: '', suffix: '' });
  const [newTimeline, setNewTimeline] = useState({ year: '', title: '', description: '' });
  const [newAchievement, setNewAchievement] = useState('');

  const [editingValue, setEditingValue] = useState(null);
  const [editingStat, setEditingStat] = useState(null);
  const [editingTimeline, setEditingTimeline] = useState(null);
  const [editingAchievement, setEditingAchievement] = useState(null);

  const [memberData, setMemberData] = useState({
    name: '', role: '', bio: '', linkedin: '', order: 1, isActive: true,
  });
  const [memberImage, setMemberImage] = useState(null);
  const [memberImagePreview, setMemberImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = admin && (admin.role === 'hr_admin' || admin.role === 'superadmin');

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3000); };

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchAboutData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await AboutApi.getAboutInfo();
      const actualData = res?.data?.data;

      if (res.success && actualData) {
        setAboutData(actualData);
        setBasicFormData({
          companyName: actualData.companyName || '',
          slogan: actualData.slogan || '',
          description: actualData.description || '',
          mission: actualData.mission || '',
          vision: actualData.vision || '',
        });
        setTempValues(actualData.values || []);
        setTempStats(actualData.stats || []);
        setTempTimeline(actualData.timeline || []);
        setTempAchievements(actualData.achievements || []);
      } else {
        setError('Failed to load data: ' + (res.message || 'Unknown error'));
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError('Failed to load data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAboutData(); }, [fetchAboutData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAboutData();
    setTimeout(() => setRefreshing(false), 800);
  };

  // Reset sub-forms on dialog close
  useEffect(() => { if (!valuesDialogOpen) { setNewValue(''); setEditingValue(null); } }, [valuesDialogOpen]);
  useEffect(() => { if (!statsDialogOpen) { setNewStat({ label: '', value: '', suffix: '' }); setEditingStat(null); } }, [statsDialogOpen]);
  useEffect(() => { if (!timelineDialogOpen) { setNewTimeline({ year: '', title: '', description: '' }); setEditingTimeline(null); } }, [timelineDialogOpen]);
  useEffect(() => { if (!achievementsDialogOpen) { setNewAchievement(''); setEditingAchievement(null); } }, [achievementsDialogOpen]);
  useEffect(() => { if (!addMemberDialogOpen && !editMemberDialogOpen) resetMemberForm(); }, [addMemberDialogOpen, editMemberDialogOpen]);

  // ─── Basic Info ───────────────────────────────────────────────────────────
  const handleUpdateBasicInfo = async () => {
    try {
      const res = await AboutApi.updateAboutContent({ ...basicFormData });
      if (res.success) {
        showSuccess('Basic information updated');
        setBasicDialogOpen(false);
        fetchAboutData();
      } else setError('Update failed: ' + res.message);
    } catch (err) { setError('Update failed: ' + err.message); }
  };

  // ─── Values CRUD ──────────────────────────────────────────────────────────
  const handleAddValue = () => {
    if (!newValue.trim()) return;
    setTempValues([...tempValues, newValue.trim()]);
    setNewValue('');
  };
  const handleEditValue = (i) => { setEditingValue(i); setNewValue(tempValues[i]); };
  const handleSaveValueEdit = () => {
    if (!newValue.trim() || editingValue === null) return;
    const next = [...tempValues];
    next[editingValue] = newValue.trim();
    setTempValues(next);
    setNewValue(''); setEditingValue(null);
  };
  const handleDeleteValue = (i) => setTempValues(tempValues.filter((_, idx) => idx !== i));
  const handleSaveValues = async () => {
    try {
      const res = await AboutApi.updateAboutContent({ values: tempValues });
      if (res.success) { showSuccess('Core values updated'); setValuesDialogOpen(false); fetchAboutData(); }
      else setError('Update failed: ' + res.message);
    } catch (err) { setError('Update failed: ' + err.message); }
  };

  // ─── Stats CRUD ───────────────────────────────────────────────────────────
  const handleSaveStat = async () => {
    if (!newStat.label || !newStat.value) { setError('Label and Value are required'); return; }
    try {
      const res = editingStat
        ? await AboutApi.updateStatItem(editingStat._id, newStat)
        : await AboutApi.addStatItem(newStat);
      if (res.success) {
        showSuccess(editingStat ? 'Stat updated' : 'Stat added');
        setNewStat({ label: '', value: '', suffix: '' });
        setEditingStat(null);
        fetchAboutData();
      } else setError(res.message || 'Failed');
    } catch (err) { setError('Failed: ' + err.message); }
  };
  const handleEditStat = (s) => {
    setEditingStat(s);
    setNewStat({ label: s.label, value: s.value, suffix: s.suffix || '' });
  };
  const handleDeleteStat = async (id) => {
    if (!window.confirm('Delete this stat?')) return;
    try {
      const res = await AboutApi.deleteStatItem(id);
      if (res.success) { showSuccess('Stat deleted'); fetchAboutData(); }
      else setError(res.message);
    } catch (err) { setError(err.message); }
  };

  // ─── Timeline CRUD ────────────────────────────────────────────────────────
  const handleSaveTimeline = async () => {
    if (!newTimeline.year || !newTimeline.title) { setError('Year and Title are required'); return; }
    try {
      const res = editingTimeline
        ? await AboutApi.updateTimelineItem(editingTimeline._id, newTimeline)
        : await AboutApi.addTimelineItem(newTimeline);
      if (res.success) {
        showSuccess(editingTimeline ? 'Timeline updated' : 'Timeline added');
        setNewTimeline({ year: '', title: '', description: '' });
        setEditingTimeline(null);
        fetchAboutData();
      } else setError(res.message);
    } catch (err) { setError(err.message); }
  };
  const handleEditTimeline = (it) => {
    setEditingTimeline(it);
    setNewTimeline({ year: it.year, title: it.title, description: it.description || '' });
  };
  const handleDeleteTimeline = async (id) => {
    if (!window.confirm('Delete this timeline item?')) return;
    try {
      const res = await AboutApi.deleteTimelineItem(id);
      if (res.success) { showSuccess('Timeline deleted'); fetchAboutData(); }
      else setError(res.message);
    } catch (err) { setError(err.message); }
  };

  // ─── Achievements CRUD ────────────────────────────────────────────────────
  const handleAddAchievement = () => {
    if (!newAchievement.trim()) return;
    setTempAchievements([...tempAchievements, newAchievement.trim()]);
    setNewAchievement('');
  };
  const handleEditAchievement = (i) => { setEditingAchievement(i); setNewAchievement(tempAchievements[i]); };
  const handleSaveAchievementEdit = () => {
    if (!newAchievement.trim() || editingAchievement === null) return;
    const next = [...tempAchievements];
    next[editingAchievement] = newAchievement.trim();
    setTempAchievements(next);
    setNewAchievement(''); setEditingAchievement(null);
  };
  const handleDeleteAchievement = (i) => setTempAchievements(tempAchievements.filter((_, idx) => idx !== i));
  const handleSaveAchievements = async () => {
    try {
      const res = await AboutApi.updateAboutContent({ achievements: tempAchievements });
      if (res.success) { showSuccess('Achievements updated'); setAchievementsDialogOpen(false); fetchAboutData(); }
      else setError(res.message);
    } catch (err) { setError(err.message); }
  };

  // ─── Team CRUD ────────────────────────────────────────────────────────────
  const resetMemberForm = () => {
    setMemberData({ name: '', role: '', bio: '', linkedin: '', order: 1, isActive: true });
    setMemberImage(null);
    setMemberImagePreview('');
    setSelectedMember(null);
  };
  const handleAddTeamMember = async () => {
    if (!memberData.name || !memberData.role) { setError('Name and Role are required'); return; }
    setSubmitting(true);
    try {
      const res = await AboutApi.addTeamMember(memberData, memberImage);
      if (res.success) {
        showSuccess('Team member added');
        setAddMemberDialogOpen(false);
        resetMemberForm();
        fetchAboutData();
      } else setError(res.message);
    } catch (err) { setError(err.message); } finally { setSubmitting(false); }
  };
  const handleEditTeamMember = async () => {
    if (!selectedMember || !memberData.name || !memberData.role) { setError('Name and Role are required'); return; }
    setSubmitting(true);
    try {
      const res = await AboutApi.updateTeamMember(selectedMember._id, memberData, memberImage);
      if (res.success) {
        showSuccess('Team member updated');
        setEditMemberDialogOpen(false);
        resetMemberForm();
        fetchAboutData();
      } else setError(res.message);
    } catch (err) { setError(err.message); } finally { setSubmitting(false); }
  };
  const handleDeleteTeamMember = async (id) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      const res = await AboutApi.deleteTeamMember(id);
      if (res.success) { showSuccess('Team member deleted'); fetchAboutData(); }
      else setError(res.message);
    } catch (err) { setError(err.message); }
  };
  const handleEditMemberClick = (m) => {
    setSelectedMember(m);
    setMemberData({
      name: m.name || '', role: m.role || '', bio: m.bio || '',
      linkedin: m.linkedin || '', order: m.order || 1, isActive: m.isActive !== false,
    });
    setMemberImagePreview(m.imageUrl || '');
    setEditMemberDialogOpen(true);
  };

  // File input (replaces react-dropzone)
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setMemberImage(file);
      setMemberImagePreview(URL.createObjectURL(file));
    }
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    values: tempValues.length,
    stats: tempStats.length,
    timeline: tempTimeline.length,
    achievements: tempAchievements.length,
    team: aboutData?.team?.length || 0,
  }), [tempValues, tempStats, tempTimeline, tempAchievements, aboutData]);

  // ─── Guards ───────────────────────────────────────────────────────────────
  if (adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={30} />
      </div>
    );
  }

  if (!admin || !admin.role) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: "center", border: "0.5px solid #f3f4f6", maxWidth: 340 }}>
          <IconChip tone="red" size={44}>
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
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
              <IconChip tone="blue" size={28}>
                <Icon d={Icons.info} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>About company</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>{aboutData?.companyName || 'Company profile & team'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Badge tone="blue" dot>{stats.team} team members</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              {isAdmin && (
                <button
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setAddMemberDialogOpen(true)}
                >
                  <Icon d={Icons.plus} size={12} color="#fff" /> Add team member
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}

        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading about info…</p>
          </Card>
        ) : (
          <>
            {/* ── Hero header ───────────────────────────────────────────── */}
            <Card style={{ padding: 28, marginBottom: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#1a1d29', marginBottom: 6 }}>
                {aboutData?.companyName || 'Company Name'}
              </div>
              <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 18 }}>
                {aboutData?.slogan || 'Your company slogan here'}
              </div>
              {isAdmin && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  <button className="ds-btn-ghost" style={{ ...btnGhost, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 5 }} onClick={() => setBasicDialogOpen(true)}>
                    <Icon d={Icons.info} size={12} color={COLORS.blue.text} /> Edit basic info
                  </button>
                  <button className="ds-btn-ghost" style={{ ...btnGhost, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border, display: 'inline-flex', alignItems: 'center', gap: 5 }} onClick={() => setValuesDialogOpen(true)}>
                    <Icon d={Icons.star} size={12} color={COLORS.green.text} /> Core values
                  </button>
                  <button className="ds-btn-ghost" style={{ ...btnGhost, color: COLORS.amber.text, background: COLORS.amber.bg, borderColor: COLORS.amber.border, display: 'inline-flex', alignItems: 'center', gap: 5 }} onClick={() => setStatsDialogOpen(true)}>
                    <Icon d={Icons.chart} size={12} color={COLORS.amber.text} /> Stats
                  </button>
                  <button className="ds-btn-ghost" style={{ ...btnGhost, color: COLORS.purple.text, background: COLORS.purple.bg, borderColor: COLORS.purple.border, display: 'inline-flex', alignItems: 'center', gap: 5 }} onClick={() => setTimelineDialogOpen(true)}>
                    <Icon d={Icons.timeline} size={12} color={COLORS.purple.text} /> Timeline
                  </button>
                  <button className="ds-btn-ghost" style={{ ...btnGhost, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border, display: 'inline-flex', alignItems: 'center', gap: 5 }} onClick={() => setAchievementsDialogOpen(true)}>
                    <Icon d={Icons.trophy} size={12} color={COLORS.red.text} /> Achievements
                  </button>
                </div>
              )}
            </Card>

            {/* ── About + Mission + Vision ──────────────────────────────── */}
            <div style={{ display: 'grid', gap: 16, marginBottom: 20 }}>
              <SectionCard
                icon={Icons.info}
                tone="blue"
                title="About us"
                onEdit={isAdmin ? () => setBasicDialogOpen(true) : null}
              >
                <div
                  style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.65 }}
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(
                      aboutData?.description || 'No description available'
                    ),
                  }}
                />
              </SectionCard>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                <SectionCard icon={Icons.rocket} tone="blue" title="Our mission" onEdit={isAdmin ? () => setBasicDialogOpen(true) : null}>
                  <p style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.65, margin: 0 }}>
                    {aboutData?.mission || 'No mission statement available'}
                  </p>
                </SectionCard>
                <SectionCard icon={Icons.eye} tone="blue" title="Our vision" onEdit={isAdmin ? () => setBasicDialogOpen(true) : null}>
                  <p style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.65, margin: 0 }}>
                    {aboutData?.vision || 'No vision statement available'}
                  </p>
                </SectionCard>
              </div>
            </div>

            {/* ── Core Values ───────────────────────────────────────────── */}
            {tempValues.length > 0 && (
              <SectionCard icon={Icons.star} tone="green" title="Core values" onEdit={isAdmin ? () => setValuesDialogOpen(true) : null}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {tempValues.map((v, i) => (
                    <Badge key={i} tone="green">{v}</Badge>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* ── Stats ─────────────────────────────────────────────────── */}
            {tempStats.length > 0 && (
              <SectionCard icon={Icons.chart} tone="amber" title="Achievements in numbers" onEdit={isAdmin ? () => setStatsDialogOpen(true) : null}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                  {tempStats.map((s) => (
                    <div key={s._id} style={{
                      textAlign: 'center', padding: 16, borderRadius: 10,
                      background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}`,
                    }}>
                      <div style={{ fontSize: 26, fontWeight: 800, color: COLORS.amber.text, fontFamily: mono, lineHeight: 1 }}>
                        {s.value}{s.suffix && <span style={{ fontSize: 14, marginLeft: 3 }}>{s.suffix}</span>}
                      </div>
                      <div style={{ fontSize: 12, color: COLORS.amber.text, marginTop: 6, opacity: 0.85 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* ── Timeline ──────────────────────────────────────────────── */}
            {tempTimeline.length > 0 && (
              <SectionCard icon={Icons.timeline} tone="purple" title="Our journey" onEdit={isAdmin ? () => setTimelineDialogOpen(true) : null}>
                <div style={{ position: 'relative', paddingLeft: 20 }}>
                  <div style={{ position: 'absolute', left: 6, top: 4, bottom: 4, width: 2, background: COLORS.purple.border }} />
                  {tempTimeline.map((item) => (
                    <div key={item._id} style={{ position: 'relative', paddingBottom: 16 }}>
                      <div style={{
                        position: 'absolute', left: -20, top: 4,
                        width: 12, height: 12, borderRadius: '50%',
                        background: COLORS.purple.text, border: '2px solid #fff',
                      }} />
                      <div style={{ fontSize: 13, fontWeight: 700, color: COLORS.purple.text, marginBottom: 2, fontFamily: mono }}>
                        {item.year}
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#1a1d29', marginBottom: 4 }}>
                        {item.title}
                      </div>
                      {item.description && (
                        <div style={{ fontSize: 12.5, color: '#6b7280', lineHeight: 1.55 }}>
                          {item.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* ── Achievements ──────────────────────────────────────────── */}
            {tempAchievements.length > 0 && (
              <SectionCard icon={Icons.trophy} tone="red" title="Achievements" onEdit={isAdmin ? () => setAchievementsDialogOpen(true) : null}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
                  {tempAchievements.map((a, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '10px 14px', borderRadius: 10,
                      background: COLORS.red.bg, border: `0.5px solid ${COLORS.red.border}`,
                      fontSize: 12.5, color: COLORS.red.text,
                    }}>
                      <Icon d={Icons.check} size={12} color={COLORS.red.text} />
                      {a}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* ── Team ──────────────────────────────────────────────────── */}
            {aboutData?.team?.length > 0 && (
              <Card style={{ padding: 20, marginTop: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                  <IconChip tone="blue" size={32}>
                    <Icon d={Icons.users} size={15} color={COLORS.blue.text} />
                  </IconChip>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>Meet our team</div>
                    <div style={{ fontSize: 12, color: '#9ca3af' }}>{aboutData.team.length} members</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
                  {aboutData.team.map((m) => (
                    <TeamMemberCard
                      key={m._id}
                      member={m}
                      isAdmin={isAdmin}
                      onEdit={() => handleEditMemberClick(m)}
                      onDelete={() => handleDeleteTeamMember(m._id)}
                    />
                  ))}
                </div>
              </Card>
            )}
          </>
        )}
      </main>

      {/* ── Basic Info Dialog ─────────────────────────────────────────────── */}
      {basicDialogOpen && (
        <DialogShell onClose={() => setBasicDialogOpen(false)} maxWidth={720}>
          <DialogHeader title="Basic information" onClose={() => setBasicDialogOpen(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Company name *</label>
                <input style={inputStyle} value={basicFormData.companyName}
                  onChange={(e) => setBasicFormData({ ...basicFormData, companyName: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Slogan</label>
                <input style={inputStyle} value={basicFormData.slogan}
                  onChange={(e) => setBasicFormData({ ...basicFormData, slogan: e.target.value })} />
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Description</label>
              <textarea rows={5} style={textareaStyle} value={basicFormData.description}
                onChange={(e) => setBasicFormData({ ...basicFormData, description: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={labelStyle}>Mission</label>
                <textarea rows={4} style={textareaStyle} value={basicFormData.mission}
                  onChange={(e) => setBasicFormData({ ...basicFormData, mission: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Vision</label>
                <textarea rows={4} style={textareaStyle} value={basicFormData.vision}
                  onChange={(e) => setBasicFormData({ ...basicFormData, vision: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setBasicDialogOpen(false)}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={handleUpdateBasicInfo}>
              <Icon d={Icons.check} size={12} color="#fff" /> Save basic info
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Core Values Dialog ────────────────────────────────────────────── */}
      {valuesDialogOpen && (
        <DialogShell onClose={() => setValuesDialogOpen(false)} maxWidth={560}>
          <DialogHeader title="Core values" onClose={() => setValuesDialogOpen(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <input
                style={{ ...inputStyle, flex: 1 }}
                placeholder="Add new value…"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); editingValue !== null ? handleSaveValueEdit() : handleAddValue(); } }}
              />
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, background: COLORS.green.text }}
                onClick={editingValue !== null ? handleSaveValueEdit : handleAddValue}
                disabled={!newValue.trim()}
              >
                {editingValue !== null ? 'Update' : 'Add'}
              </button>
              {editingValue !== null && (
                <button className="ds-btn-ghost" style={btnGhost} onClick={() => { setNewValue(''); setEditingValue(null); }}>
                  Cancel
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {tempValues.map((v, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px', borderRadius: 8, background: '#f9fafb',
                  border: '0.5px solid #f3f4f6',
                }}>
                  <span style={{ fontSize: 13, color: '#374151' }}>{v}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => handleEditValue(i)} style={smallIconBtn(COLORS.green)}>
                      <Icon d={Icons.edit} size={11} color={COLORS.green.text} />
                    </button>
                    <button onClick={() => handleDeleteValue(i)} style={smallIconBtn(COLORS.red)}>
                      <Icon d={Icons.trash} size={11} color={COLORS.red.text} />
                    </button>
                  </div>
                </div>
              ))}
              {tempValues.length === 0 && (
                <div style={{ textAlign: 'center', padding: 20, color: '#9ca3af', fontSize: 12.5 }}>
                  No values yet.
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setValuesDialogOpen(false)}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, background: COLORS.green.text }} onClick={handleSaveValues}>
              Save core values
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Stats Dialog ──────────────────────────────────────────────────── */}
      {statsDialogOpen && (
        <DialogShell onClose={() => setStatsDialogOpen(false)} maxWidth={720}>
          <DialogHeader title="Statistics" onClose={() => setStatsDialogOpen(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 10, marginBottom: 18 }}>
              <input style={inputStyle} placeholder="Label" value={newStat.label} onChange={(e) => setNewStat({ ...newStat, label: e.target.value })} />
              <input style={inputStyle} placeholder="Value" value={newStat.value} onChange={(e) => setNewStat({ ...newStat, value: e.target.value })} />
              <input style={inputStyle} placeholder="Suffix" value={newStat.suffix} onChange={(e) => setNewStat({ ...newStat, suffix: e.target.value })} />
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, background: COLORS.amber.text, height: 36 }}
                onClick={handleSaveStat}
                disabled={!newStat.label || !newStat.value}
              >
                {editingStat ? 'Update' : 'Add'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {tempStats.map((s) => (
                <div key={s._id} style={{
                  padding: 14, borderRadius: 10, background: '#f9fafb',
                  border: '0.5px solid #f3f4f6',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29', fontFamily: mono }}>
                      {s.value}{s.suffix}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2 }}>{s.label}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => handleEditStat(s)} style={smallIconBtn(COLORS.amber)}>
                      <Icon d={Icons.edit} size={11} color={COLORS.amber.text} />
                    </button>
                    <button onClick={() => handleDeleteStat(s._id)} style={smallIconBtn(COLORS.red)}>
                      <Icon d={Icons.trash} size={11} color={COLORS.red.text} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setStatsDialogOpen(false)}>Close</button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Timeline Dialog ───────────────────────────────────────────────── */}
      {timelineDialogOpen && (
        <DialogShell onClose={() => setTimelineDialogOpen(false)} maxWidth={720}>
          <DialogHeader title="Timeline" onClose={() => setTimelineDialogOpen(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr auto', gap: 10, marginBottom: 18 }}>
              <input style={inputStyle} placeholder="Year" value={newTimeline.year} onChange={(e) => setNewTimeline({ ...newTimeline, year: e.target.value })} />
              <input style={inputStyle} placeholder="Title" value={newTimeline.title} onChange={(e) => setNewTimeline({ ...newTimeline, title: e.target.value })} />
              <input style={inputStyle} placeholder="Description" value={newTimeline.description} onChange={(e) => setNewTimeline({ ...newTimeline, description: e.target.value })} />
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, background: COLORS.purple.text, height: 36 }}
                onClick={handleSaveTimeline}
                disabled={!newTimeline.year || !newTimeline.title}
              >
                {editingTimeline ? 'Update' : 'Add'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tempTimeline.map((item) => (
                <div key={item._id} style={{
                  padding: 12, borderRadius: 10, background: '#f9fafb',
                  border: '0.5px solid #f3f4f6',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: COLORS.purple.text, fontFamily: mono }}>
                      {item.year}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1d29', marginTop: 2 }}>
                      {item.title}
                    </div>
                    {item.description && (
                      <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                        {item.description}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    <button onClick={() => handleEditTimeline(item)} style={smallIconBtn(COLORS.purple)}>
                      <Icon d={Icons.edit} size={11} color={COLORS.purple.text} />
                    </button>
                    <button onClick={() => handleDeleteTimeline(item._id)} style={smallIconBtn(COLORS.red)}>
                      <Icon d={Icons.trash} size={11} color={COLORS.red.text} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setTimelineDialogOpen(false)}>Close</button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Achievements Dialog ───────────────────────────────────────────── */}
      {achievementsDialogOpen && (
        <DialogShell onClose={() => setAchievementsDialogOpen(false)} maxWidth={560}>
          <DialogHeader title="Achievements" onClose={() => setAchievementsDialogOpen(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <input
                style={{ ...inputStyle, flex: 1 }}
                placeholder="Add new achievement…"
                value={newAchievement}
                onChange={(e) => setNewAchievement(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); editingAchievement !== null ? handleSaveAchievementEdit() : handleAddAchievement(); } }}
              />
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, background: COLORS.red.text }}
                onClick={editingAchievement !== null ? handleSaveAchievementEdit : handleAddAchievement}
                disabled={!newAchievement.trim()}
              >
                {editingAchievement !== null ? 'Update' : 'Add'}
              </button>
              {editingAchievement !== null && (
                <button className="ds-btn-ghost" style={btnGhost} onClick={() => { setNewAchievement(''); setEditingAchievement(null); }}>
                  Cancel
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {tempAchievements.map((a, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px', borderRadius: 8, background: '#f9fafb',
                  border: '0.5px solid #f3f4f6',
                }}>
                  <span style={{ fontSize: 13, color: '#374151' }}>{a}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => handleEditAchievement(i)} style={smallIconBtn(COLORS.red)}>
                      <Icon d={Icons.edit} size={11} color={COLORS.red.text} />
                    </button>
                    <button onClick={() => handleDeleteAchievement(i)} style={smallIconBtn(COLORS.red)}>
                      <Icon d={Icons.trash} size={11} color={COLORS.red.text} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setAchievementsDialogOpen(false)}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, background: COLORS.red.text }} onClick={handleSaveAchievements}>
              Save achievements
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Add / Edit Team Member Dialog ─────────────────────────────────── */}
      {(addMemberDialogOpen || editMemberDialogOpen) && (
        <DialogShell onClose={() => { setAddMemberDialogOpen(false); setEditMemberDialogOpen(false); }} maxWidth={560}>
          <DialogHeader
            title={editMemberDialogOpen ? 'Edit team member' : 'Add team member'}
            onClose={() => { setAddMemberDialogOpen(false); setEditMemberDialogOpen(false); }}
          />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <MemberFormFields
              memberData={memberData}
              setMemberData={setMemberData}
              memberImagePreview={memberImagePreview}
              onImageChange={handleImageChange}
              disabled={submitting}
            />
          </div>
          <DialogFooter>
            <button
              className="ds-btn-ghost"
              style={btnGhost}
              onClick={() => { setAddMemberDialogOpen(false); setEditMemberDialogOpen(false); }}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={editMemberDialogOpen ? handleEditTeamMember : handleAddTeamMember}
              disabled={submitting}
            >
              {submitting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.check} size={12} color="#fff" />}
              {submitting ? 'Saving…' : (editMemberDialogOpen ? 'Update member' : 'Add member')}
            </button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Sub-components ─────────────────────────────────────────────────────────
const labelStyle = {
  display: 'block', fontSize: 11.5, fontWeight: 600,
  color: '#9ca3af', marginBottom: 6,
};

const textareaStyle = {
  ...inputStyle, height: 'auto', padding: 12,
  resize: 'vertical', fontFamily: font, width: '100%',
  boxSizing: 'border-box',
};

const smallIconBtn = (tone) => ({
  ...btnGhost, height: 26, width: 26, padding: 0, justifyContent: 'center',
  color: tone.text, background: tone.bg, borderColor: tone.border,
});

const SectionCard = ({ icon, tone, title, onEdit, children }) => (
  <Card style={{ padding: 20, marginBottom: 16 }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 10, flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <IconChip tone={tone} size={32}>
          <Icon d={icon} size={15} color={COLORS[tone].text} />
        </IconChip>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
      </div>
      {onEdit && (
        <button
          className="ds-btn-ghost"
          style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          onClick={onEdit}
        >
          <Icon d={Icons.edit} size={11} color="#6b7280" /> Manage
        </button>
      )}
    </div>
    {children}
  </Card>
);

const TeamMemberCard = ({ member, isAdmin, onEdit, onDelete }) => (
  <div style={{
    padding: 18, borderRadius: 12, background: '#f9fafb',
    border: '0.5px solid #f3f4f6', textAlign: 'center',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
    position: 'relative',
  }}>
    {isAdmin && (
      <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 4 }}>
        <button onClick={onEdit} style={smallIconBtn(COLORS.blue)}>
          <Icon d={Icons.edit} size={11} color={COLORS.blue.text} />
        </button>
        <button onClick={onDelete} style={smallIconBtn(COLORS.red)}>
          <Icon d={Icons.trash} size={11} color={COLORS.red.text} />
        </button>
      </div>
    )}
    {member.imageUrl ? (
      <img
        src={member.imageUrl}
        alt={member.name}
        style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '2px solid #fff', boxShadow: '0 4px 12px rgba(15,23,42,0.08)' }}
      />
    ) : (
      <IconChip tone="blue" size={80}>
        <span style={{ fontSize: 24, fontWeight: 700, color: COLORS.blue.text }}>
          {(member.name || '?').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()}
        </span>
      </IconChip>
    )}
    <div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1a1d29', marginBottom: 2 }}>{member.name}</div>
      <div style={{ fontSize: 12, color: COLORS.blue.text, fontWeight: 600 }}>{member.role}</div>
    </div>
    {member.bio && (
      <p style={{
        fontSize: 12, color: '#6b7280', margin: 0, lineHeight: 1.5,
        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}>{member.bio}</p>
    )}
    {member.linkedin && (
      <a
        href={member.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 11.5, color: COLORS.blue.text, textDecoration: 'none', fontWeight: 600,
        }}
      >
        <Icon d={Icons.linkedin} size={11} color={COLORS.blue.text} /> LinkedIn
      </a>
    )}
  </div>
);

const MemberFormFields = ({ memberData, setMemberData, memberImagePreview, onImageChange, disabled }) => (
  <>
    <div style={{ marginBottom: 16 }}>
      <div style={{
        border: '1px dashed #e5e7eb', borderRadius: 10, padding: 20,
        textAlign: 'center', background: '#f9fafb',
      }}>
        {memberImagePreview ? (
          <img
            src={memberImagePreview}
            alt="Preview"
            style={{ width: 100, height: 100, borderRadius: '50%', objectFit: 'cover', marginBottom: 10 }}
          />
        ) : (
          <IconChip tone="slate" size={80}>
            <Icon d={Icons.image} size={28} color="#9ca3af" />
          </IconChip>
        )}
        <input
          type="file"
          accept="image/*"
          onChange={onImageChange}
          disabled={disabled}
          style={{ display: 'block', margin: '12px auto 0', fontSize: 12 }}
        />
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 8 }}>
          Recommended: 400×400px · leave empty to keep current image
        </div>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
      <div>
        <label style={labelStyle}>Name *</label>
        <input style={inputStyle} value={memberData.name} disabled={disabled}
          onChange={(e) => setMemberData({ ...memberData, name: e.target.value })} />
      </div>
      <div>
        <label style={labelStyle}>Role *</label>
        <input style={inputStyle} value={memberData.role} disabled={disabled}
          onChange={(e) => setMemberData({ ...memberData, role: e.target.value })} />
      </div>
    </div>

    <div style={{ marginBottom: 16 }}>
      <label style={labelStyle}>Bio</label>
      <textarea rows={3} style={textareaStyle} value={memberData.bio} disabled={disabled}
        onChange={(e) => setMemberData({ ...memberData, bio: e.target.value })} />
    </div>

    <div style={{ marginBottom: 16 }}>
      <label style={labelStyle}>LinkedIn URL</label>
      <input type="url" style={inputStyle} value={memberData.linkedin} disabled={disabled}
        placeholder="https://linkedin.com/in/username"
        onChange={(e) => setMemberData({ ...memberData, linkedin: e.target.value })} />
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
      <div>
        <label style={labelStyle}>Order</label>
        <input type="number" style={{ ...inputStyle, fontFamily: mono }} value={memberData.order} disabled={disabled}
          onChange={(e) => setMemberData({ ...memberData, order: parseInt(e.target.value) || 1 })} />
      </div>
      <div>
        <label style={labelStyle}>Status</label>
        <select style={{ ...inputStyle, cursor: 'pointer' }} value={memberData.isActive} disabled={disabled}
          onChange={(e) => setMemberData({ ...memberData, isActive: e.target.value === 'true' })}>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
    </div>
  </>
);

// ─── Dialog Shell Components ────────────────────────────────────────────────
const DialogShell = ({ children, onClose, maxWidth = 560 }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000, padding: 20,
  }}>
    <div onClick={(e) => e.stopPropagation()} style={{
      background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
      maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)',
      animation: 'fadeUp 0.2s ease',
    }}>
      {children}
    </div>
  </div>
);

const DialogHeader = ({ title, onClose }) => (
  <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
    <button onClick={onClose} style={{
      background: '#f3f4f6', border: 'none', color: '#374151', cursor: 'pointer',
      fontSize: 18, width: 32, height: 32, borderRadius: 8,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>×</button>
  </div>
);

const DialogFooter = ({ children }) => (
  <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
    {children}
  </div>
);

export default AboutScreen;