// src/pages/BadgeManagement.js
import React, { useEffect, useState, useContext, useCallback } from "react";
import BadgeApi from "../api/BadgeApi";
import { AdminContext } from '../context/AdminContext';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  award: ["M12 15a7 7 0 100-14 7 7 0 000 14z", "M8.21 13.89L7 23l5-3 5 3-1.21-9.12"],
  plus: ["M12 5v14", "M5 12h14"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  image: ["M3 3h18v18H3z", "M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z", "M21 15l-5-5L5 21"],
  check: "M20 6L9 17l-5-5",
  upload: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const FALLBACK_IMG = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="%239ca3af" stroke-width="1.5"%3E%3Crect x="3" y="3" width="18" height="18" rx="2"/%3E%3Ccircle cx="8.5" cy="8.5" r="1.5"/%3E%3Cpath d="M21 15l-5-5L5 21"/%3E%3C/svg%3E';

// ─── Main Component ─────────────────────────────────────────────────────────
const BadgeManagement = ({ embedded = false }) => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingBadge, setEditingBadge] = useState(null); // null = create, object = edit
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);

  const [formData, setFormData] = useState({ name: "", description: "", image: null });
  const [imagePreview, setImagePreview] = useState('');

  const isEditMode = !!editingBadge;

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchBadges = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await BadgeApi.getBadges();
      if (res.success) {
        setBadges(res.data?.data || []);
      } else {
        setError(res.message || "Failed to load badges");
      }
    } catch (err) {
      setError(err.message || "Something went wrong while fetching badges");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBadges(); }, [fetchBadges]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchBadges();
    setTimeout(() => setRefreshing(false), 800);
  };

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3000); };

  // ─── Open Modals ──────────────────────────────────────────────────────────
  const openCreateModal = () => {
    setEditingBadge(null);
    resetForm();
    setError("");
    setShowModal(true);
  };

  const openEditModal = (badge) => {
    setEditingBadge(badge);
    setFormData({
      name: badge.name || "",
      description: badge.description || "",
      image: null,
    });
    setImagePreview(badge.imageUrl || '');
    setError("");
    setShowModal(true);
  };

  // ─── Create / Update ──────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError("");
    try {
      const fd = new FormData();
      if (formData.name) fd.append('name', formData.name);
      if (formData.description !== undefined) fd.append('description', formData.description);
      if (formData.image) fd.append('image', formData.image);

      const res = isEditMode
        ? await BadgeApi.updateBadge(editingBadge._id, fd)
        : await BadgeApi.createBadge(fd);

      if (res.success) {
        setShowModal(false);
        resetForm();
        setEditingBadge(null);
        showSuccess(isEditMode ? "Badge updated successfully" : "Badge created successfully");
        fetchBadges();
      } else {
        setError(res.message || `Failed to ${isEditMode ? 'update' : 'create'} badge`);
      }
    } catch (err) {
      setError(err.message || `Something went wrong while ${isEditMode ? 'updating' : 'creating'} badge`);
    } finally {
      setSubmitLoading(false);
    }
  };

  // ─── Delete ───────────────────────────────────────────────────────────────
  const handleDeleteBadge = async (badgeId) => {
    if (!window.confirm("Are you sure you want to delete this badge?")) return;
    setDeleteLoading(badgeId);
    setError("");
    try {
      const res = await BadgeApi.deleteBadge(badgeId);
      if (res.success) {
        setBadges(prev => prev.filter(b => b._id !== badgeId));
        showSuccess("Badge deleted successfully");
      } else {
        setError(res.message || "Failed to delete badge");
      }
    } catch (err) {
      setError(err.message || "Something went wrong while deleting badge");
    } finally {
      setDeleteLoading(null);
    }
  };

  // ─── File input ───────────────────────────────────────────────────────────
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError("Please upload a valid image file (JPEG, PNG, GIF, WebP)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size should be less than 5MB");
      return;
    }
    setFormData(prev => ({ ...prev, image: file }));
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  const resetForm = () => {
    setFormData({ name: "", description: "", image: null });
    setImagePreview('');
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingBadge(null);
    resetForm();
    setError("");
  };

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
            <Icon d={Icons.alert} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const metrics = [
    { label: 'Total badges', value: badges.length, icon: Icons.award, tone: 'blue', trend: 'All time', sub: 'All created badges' },
  ];

  return (
    <div className={embedded ? undefined : "ds-root"} style={embedded ? { fontFamily: font } : { minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      {!embedded && <GlobalStyles />}

      {!embedded ? (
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
                  <Icon d={Icons.award} size={14} color={COLORS.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Badge management</div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>Create and manage achievement badges</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Badge tone="blue" dot>{badges.length} badges</Badge>
                <button
                  className="ds-btn-ghost"
                  style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                >
                  {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                  {refreshing ? "Refreshing…" : "Refresh"}
                </button>
                <button
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={openCreateModal}
                >
                  <Icon d={Icons.plus} size={12} color="#fff" />
                  Create badge
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <Badge tone="blue" dot>{badges.length} badges</Badge>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="ds-btn-ghost"
              style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={handleRefresh}
              disabled={refreshing || loading}
            >
              {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={openCreateModal}
            >
              <Icon d={Icons.plus} size={12} color="#fff" />
              Create badge
            </button>
          </div>
        </div>
      )}

      <main style={{ padding: embedded ? 0 : '20px 12px 48px' }}>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && !showModal && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={() => setError("")} style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}

        {/* ── Stats Card ────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
                {m.trend && <Badge tone={m.tone}>{m.trend}</Badge>}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Grid / Empty / Loading ────────────────────────────────────── */}
        {loading && badges.length === 0 ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading badges…</p>
          </Card>
        ) : badges.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No badges found
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              Create your first badge to get started.
            </p>
            <button className="ds-btn-primary" style={btnPrimary} onClick={openCreateModal}>
              <Icon d={Icons.plus} size={12} color="#fff" />
              Create first badge
            </button>
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {badges.map(badge => (
              <BadgeCard
                key={badge._id}
                badge={badge}
                isDeleting={deleteLoading === badge._id}
                onEdit={() => openEditModal(badge)}
                onDelete={() => handleDeleteBadge(badge._id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* ── Create / Edit Modal ───────────────────────────────────────────── */}
      {showModal && (
        <DialogShell onClose={closeModal} maxWidth={520}>
          <DialogHeader
            title={isEditMode ? "Edit badge" : "Create new badge"}
            onClose={closeModal}
          />
          <form onSubmit={handleSubmit}>
            <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
              {error && (
                <Card style={{ padding: 12, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
                  <Icon d={Icons.alert} size={14} color={COLORS.red.text} />
                  <span style={{ color: COLORS.red.text, fontSize: 12, flex: 1 }}>{error}</span>
                </Card>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Badge name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  style={inputStyle}
                  placeholder="e.g., Employee of the Month"
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  style={{ ...inputStyle, height: 'auto', padding: 12, resize: 'vertical', fontFamily: font }}
                  placeholder="Optional description…"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                  Badge image {isEditMode ? '(leave blank to keep current)' : '*'}
                </label>
                <div style={{
                  border: '1px dashed #e5e7eb', borderRadius: 10, padding: 20,
                  textAlign: 'center', background: '#f9fafb', cursor: 'pointer',
                }}>
                  <input
                    type="file"
                    accept="image/*"
                    required={!isEditMode && !formData.image}
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                    id="badge-image-upload"
                  />
                  <label htmlFor="badge-image-upload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{ maxWidth: 100, maxHeight: 100, borderRadius: 8, objectFit: 'contain' }}
                      />
                    ) : (
                      <IconChip tone="blue" size={48}>
                        <Icon d={Icons.upload} size={22} color={COLORS.blue.text} />
                      </IconChip>
                    )}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1d29', marginBottom: 3 }}>
                        {formData.image
                          ? formData.image.name
                          : isEditMode && imagePreview
                            ? "Click to replace image"
                            : "Click to upload image"}
                      </div>
                      <div style={{ fontSize: 11, color: '#9ca3af' }}>
                        JPEG, PNG, GIF, WebP · Max 5MB
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <DialogFooter>
              <button type="button" className="ds-btn-ghost" style={btnGhost} onClick={closeModal} disabled={submitLoading}>
                Cancel
              </button>
              <button type="submit" className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} disabled={submitLoading}>
                {submitLoading
                  ? <Spinner size={12} color="#fff" accent="#fff" />
                  : isEditMode
                    ? <Icon d={Icons.edit} size={12} color="#fff" />
                    : <Icon d={Icons.plus} size={12} color="#fff" />}
                {submitLoading
                  ? (isEditMode ? 'Updating…' : 'Creating…')
                  : (isEditMode ? 'Update badge' : 'Create badge')}
              </button>
            </DialogFooter>
          </form>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Badge Card ─────────────────────────────────────────────────────────────
const BadgeCard = ({ badge, isDeleting, onEdit, onDelete }) => (
  <Card
    style={{
      padding: 20, position: 'relative', overflow: 'hidden',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
      textAlign: 'center',
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = 'translateY(-2px)';
      e.currentTarget.style.boxShadow = '0 8px 24px rgba(15,23,42,0.08)';
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = 'translateY(0)';
      e.currentTarget.style.boxShadow = 'none';
    }}
  >
    <div style={{
      position: 'absolute', top: 0, bottom: 0, left: 0,
      width: 3, background: COLORS.blue.text,
    }} />

    {/* Edit button (top-right) */}
    <button
      onClick={onEdit}
      title="Edit badge"
      style={{
        position: 'absolute', top: 10, right: 10,
        width: 28, height: 28, borderRadius: 8,
        background: '#f3f4f6', border: 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', color: '#374151',
      }}
    >
      <Icon d={Icons.edit} size={13} color="#374151" />
    </button>

    <div style={{
      width: 88, height: 88, borderRadius: 14,
      background: '#f9fafb', border: '0.5px solid #f3f4f6',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden', marginTop: 4,
    }}>
      <img
        src={badge.imageUrl}
        alt={badge.name}
        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        onError={(e) => { e.target.onerror = null; e.target.src = FALLBACK_IMG; }}
      />
    </div>

    <div style={{ width: '100%', minWidth: 0 }}>
      <div style={{
        fontSize: 14, fontWeight: 700, color: '#1a1d29',
        marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>
        {badge.name}
      </div>
      <p style={{
        fontSize: 12, color: '#6b7280', margin: 0, lineHeight: 1.5,
        minHeight: 36,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}>
        {badge.description || "No description provided"}
      </p>
    </div>

    <button
      onClick={onDelete}
      disabled={isDeleting}
      style={{
        ...btnGhost, width: '100%', justifyContent: 'center', marginTop: 4,
        color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border,
        opacity: isDeleting ? 0.6 : 1,
        cursor: isDeleting ? 'not-allowed' : 'pointer',
        display: 'inline-flex', alignItems: 'center', gap: 6,
      }}
    >
      {isDeleting
        ? <><Spinner size={12} /> Deleting…</>
        : <><Icon d={Icons.trash} size={12} color={COLORS.red.text} /> Delete badge</>
      }
    </button>
  </Card>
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

export default BadgeManagement;