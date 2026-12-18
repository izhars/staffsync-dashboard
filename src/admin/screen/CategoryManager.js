// src/components/CategoryManager.js
import React, { useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import CategoryApiService from '../api/CategoryApiService';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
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
  folder: ["M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"],
  plus: ["M12 5v14", "M5 12h14"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  clipboard: ["M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", "M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtDate = (d) => {
  if (!d) return 'N/A';
  try {
    return new Date(d).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch { return 'N/A'; }
};

const fmtCurrency = (n) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0);
};

// ─── Main Component ─────────────────────────────────────────────────────────
const CategoryManager = ({ embedded = false }) => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterApproval, setFilterApproval] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [formData, setFormData] = useState({
    name: '', description: '', maxAmount: '', requiresApproval: true,
  });

  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);

  const isAdminOrHR = admin && ['admin', 'hr_admin', 'superadmin', 'finance'].includes(admin.role);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = { page: currentPage, limit };
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (filterApproval !== 'all') params.requiresApproval = filterApproval === 'required';

      const response = await CategoryApiService.getExpenseCategories(params);

      let categoriesData = [];
      if (response?.success) {
        if (Array.isArray(response.data)) {
          categoriesData = response.data;
          setTotalItems(categoriesData.length);
          setTotalPages(1);
        } else {
          categoriesData = response.data?.data || response.data || [];
          setTotalItems(response.total || categoriesData.length);
          setTotalPages(Math.ceil((response.total || categoriesData.length) / limit));
        }
      }
      setCategories(categoriesData);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
      setError("Failed to load categories. Please try again.");
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filterApproval, currentPage]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchCategories();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Filters ──────────────────────────────────────────────────────────────
  const handleSearch = () => { setCurrentPage(1); fetchCategories(); };

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterApproval('all');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || filterApproval !== 'all';

  // ─── CRUD ─────────────────────────────────────────────────────────────────
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { alert('Category name is required'); return; }

    setIsCreating(true);
    try {
      const categoryData = { ...formData, maxAmount: parseFloat(formData.maxAmount) || 0 };
      const response = await CategoryApiService.createExpenseCategory(categoryData);

      if (response.success) {
        fetchCategories();
        resetForm();
        setShowModal(false);
        alert('Category created successfully!');
      } else {
        alert('Failed to create category: ' + (response.message || 'Unknown error'));
      }
    } catch (err) {
      console.error("Failed to create category:", err);
      alert('Failed to create category: ' + (err.message || 'Unknown error'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditCategory = async (e) => {
    e.preventDefault();
    if (!selectedCategory) return;

    setIsUpdating(true);
    try {
      const categoryData = { ...formData, maxAmount: parseFloat(formData.maxAmount) || 0 };
      const response = await CategoryApiService.updateExpenseCategory(selectedCategory._id, categoryData);

      if (response.success) {
        fetchCategories();
        setShowEditModal(false);
        setSelectedCategory(null);
        resetForm();
        alert('Category updated successfully!');
      } else {
        alert('Failed to update category: ' + (response.message || 'Unknown error'));
      }
    } catch (err) {
      console.error("Failed to update category:", err);
      alert('Failed to update category: ' + (err.message || 'Unknown error'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!selectedCategory) return;
    setIsDeleting(true);
    try {
      const response = await CategoryApiService.deleteExpenseCategory(selectedCategory._id);
      if (response.success) {
        fetchCategories();
        setShowDeleteModal(false);
        setSelectedCategory(null);
        alert('Category deactivated successfully!');
      } else {
        alert('Failed to deactivate category: ' + (response.message || 'Unknown error'));
      }
    } catch (err) {
      console.error("Failed to deactivate category:", err);
      alert('Failed to deactivate category: ' + (err.message || 'Unknown error'));
    } finally {
      setIsDeleting(false);
    }
  };

  // ─── Modal handlers ───────────────────────────────────────────────────────
  const openEditModal = (category) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      maxAmount: category.maxAmount || '',
      requiresApproval: category.requiresApproval !== false,
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (category) => {
    setSelectedCategory(category);
    setShowDeleteModal(true);
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', maxAmount: '', requiresApproval: true });
  };

  const handleModalClose = () => { setShowModal(false); resetForm(); };
  const handleEditModalClose = () => { setShowEditModal(false); setSelectedCategory(null); resetForm(); };
  const handleDeleteModalClose = () => { setShowDeleteModal(false); setSelectedCategory(null); };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const active = categories.filter(c => c.isActive).length;
    const approvalRequired = categories.filter(c => c.requiresApproval).length;
    return { total: totalItems, active, approvalRequired };
  }, [categories, totalItems]);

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
                  <Icon d={Icons.folder} size={14} color={COLORS.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Expense categories</div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>
                    Manage categories for employee expense claims
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Badge tone="blue" dot>{totalItems} categories</Badge>
                <button
                  className="ds-btn-ghost"
                  style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                >
                  {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                  {refreshing ? "Refreshing…" : "Refresh"}
                </button>
                {isAdminOrHR && (
                  <button
                    className="ds-btn-primary"
                    style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => setShowModal(true)}
                  >
                    <Icon d={Icons.plus} size={12} color="#fff" />
                    Add category
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <Badge tone="blue" dot>{totalItems} categories</Badge>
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
            {isAdminOrHR && (
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setShowModal(true)}
              >
                <Icon d={Icons.plus} size={12} color="#fff" />
                Add category
              </button>
            )}
          </div>
        </div>
      )}

      <main style={{ padding: embedded ? 0 : '20px 12px 48px' }}>

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          <Card delay={0} style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <IconChip tone="blue" size={34}>
                <Icon d={Icons.folder} size={16} color={COLORS.blue.text} />
              </IconChip>
              <Badge tone="blue">All</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
              {stats.total}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>Total categories</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>All records</div>
          </Card>

          <Card delay={25} style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <IconChip tone="green" size={34}>
                <Icon d={Icons.check} size={16} color={COLORS.green.text} />
              </IconChip>
              <Badge tone="green">Active</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
              {stats.active}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>Active</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>Visible to employees</div>
          </Card>

          <Card delay={50} style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <IconChip tone="amber" size={34}>
                <Icon d={Icons.clipboard} size={16} color={COLORS.amber.text} />
              </IconChip>
              <Badge tone="amber">Approval</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
              {stats.approvalRequired}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>Require approval</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>Need manager sign-off</div>
          </Card>
        </div>

        {/* ── Filters ───────────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Search categories
              </label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  style={{ ...inputStyle, paddingLeft: 34 }}
                  placeholder="Search by name…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Approval requirement
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filterApproval}
                onChange={(e) => setFilterApproval(e.target.value)}
              >
                <option value="all">All categories</option>
                <option value="required">Requires approval</option>
                <option value="not-required">No approval required</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div style={{ marginTop: 14 }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={handleResetFilters}>
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button
              onClick={fetchCategories}
              className="ds-btn-primary"
              style={{ ...btnPrimary, height: 28, padding: '0 12px', fontSize: 12 }}
            >
              Retry
            </button>
          </Card>
        )}

        {/* ── Content ───────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading categories…</p>
          </Card>
        ) : categories.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No categories found
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto 18px' }}>
              {hasActiveFilters
                ? 'Try adjusting your search or filters.'
                : isAdminOrHR
                  ? 'Create your first expense category to get started.'
                  : 'No categories available.'}
            </p>
            {hasActiveFilters ? (
              <button className="ds-btn-primary" style={btnPrimary} onClick={handleResetFilters}>
                Clear all filters
              </button>
            ) : isAdminOrHR ? (
              <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setShowModal(true)}>
                <Icon d={Icons.plus} size={12} color="#fff" /> Add first category
              </button>
            ) : null}
          </Card>
        ) : (
          <>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 16,
            }}>
              {categories.map((category) => (
                <CategoryCard
                  key={category._id}
                  category={category}
                  isAdminOrHR={isAdminOrHR}
                  onEdit={() => openEditModal(category)}
                  onDelete={() => openDeleteModal(category)}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <Card style={{ padding: 14, marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Page {currentPage} of {totalPages} · {totalItems} records
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    ← Prev
                  </button>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next →
                  </button>
                </div>
              </Card>
            )}
          </>
        )}
      </main>

      {/* ── Create Modal ──────────────────────────────────────────────────── */}
      {showModal && (
        <DialogShell onClose={handleModalClose} maxWidth={520}>
          <DialogHeader title="Create new category" onClose={handleModalClose} />
          <form onSubmit={handleCreateCategory}>
            <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
              <CategoryFormFields formData={formData} setFormData={setFormData} disabled={isCreating} />
            </div>
            <DialogFooter>
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={handleModalClose}
                disabled={isCreating}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ds-btn-primary"
                style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                disabled={isCreating}
              >
                {isCreating ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.plus} size={12} color="#fff" />}
                {isCreating ? 'Creating…' : 'Create category'}
              </button>
            </DialogFooter>
          </form>
        </DialogShell>
      )}

      {/* ── Edit Modal ────────────────────────────────────────────────────── */}
      {showEditModal && selectedCategory && (
        <DialogShell onClose={handleEditModalClose} maxWidth={520}>
          <DialogHeader title="Edit category" onClose={handleEditModalClose} />
          <form onSubmit={handleEditCategory}>
            <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
              <CategoryFormFields formData={formData} setFormData={setFormData} disabled={isUpdating} />
            </div>
            <DialogFooter>
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={handleEditModalClose}
                disabled={isUpdating}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ds-btn-primary"
                style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                disabled={isUpdating}
              >
                {isUpdating ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.check} size={12} color="#fff" />}
                {isUpdating ? 'Updating…' : 'Update category'}
              </button>
            </DialogFooter>
          </form>
        </DialogShell>
      )}

      {/* ── Delete Modal ──────────────────────────────────────────────────── */}
      {showDeleteModal && selectedCategory && (
        <DialogShell onClose={handleDeleteModalClose} maxWidth={440}>
          <DialogHeader title="Deactivate category" onClose={handleDeleteModalClose} />
          <div style={{ padding: 24, textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="red" size={44}>
                <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
              </IconChip>
            </div>
            <p style={{ color: '#6b7280', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
              Are you sure you want to deactivate
            </p>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29', margin: '8px 0' }}>
              "{selectedCategory.name}"
            </div>
            <p style={{ color: '#9ca3af', fontSize: 12.5, margin: 0 }}>
              This will mark the category as inactive and it won't be available for new expense submissions.
            </p>
          </div>
          <DialogFooter>
            <button
              className="ds-btn-ghost"
              style={btnGhost}
              onClick={handleDeleteModalClose}
              disabled={isDeleting}
            >
              Cancel
            </button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, background: COLORS.red.text, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={handleDeleteCategory}
              disabled={isDeleting}
            >
              {isDeleting ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.trash} size={12} color="#fff" />}
              {isDeleting ? 'Deactivating…' : 'Deactivate'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Category Card ──────────────────────────────────────────────────────────
const CategoryCard = ({ category, isAdminOrHR, onEdit, onDelete }) => {
  const isActive = category.isActive !== false;
  const tone = isActive ? 'green' : 'red';

  return (
    <Card
      style={{
        padding: 20, position: 'relative', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', gap: 14,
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
        width: 3, background: COLORS[tone].text,
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <IconChip tone={tone} size={40}>
            <Icon d={Icons.folder} size={18} color={COLORS[tone].text} />
          </IconChip>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: 14.5, fontWeight: 700, color: '#1a1d29',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {category.name}
            </div>
            <div style={{ marginTop: 4 }}>
              <Badge tone={tone} dot>{isActive ? 'Active' : 'Inactive'}</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      {category.description && (
        <p style={{
          fontSize: 13, color: '#6b7280', margin: 0, lineHeight: 1.5,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {category.description}
        </p>
      )}

      {/* Metrics */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8,
        padding: 12, background: '#f9fafb', borderRadius: 10,
        border: '0.5px solid #f3f4f6',
      }}>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
            Max amount
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1d29', fontFamily: mono }}>
            {fmtCurrency(category.maxAmount)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
            Approval
          </div>
          <Badge tone={category.requiresApproval ? 'blue' : 'slate'}>
            {category.requiresApproval ? 'Required' : 'Not required'}
          </Badge>
        </div>
      </div>

      {/* Footer: created date + actions */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        paddingTop: 12, borderTop: '0.5px solid #f3f4f6', gap: 10, flexWrap: 'wrap',
      }}>
        <span style={{
          fontSize: 11, color: '#9ca3af',
          display: 'inline-flex', alignItems: 'center', gap: 5,
        }}>
          <Icon d={Icons.calendar} size={11} color="#9ca3af" />
          {fmtDate(category.createdAt)}
        </span>

        {isAdminOrHR && (
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={onEdit}
              style={{
                ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5,
                color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border,
                display: 'inline-flex', alignItems: 'center', gap: 5,
              }}
            >
              <Icon d={Icons.edit} size={11} color={COLORS.blue.text} /> Edit
            </button>
            <button
              onClick={onDelete}
              disabled={!isActive}
              style={{
                ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5,
                color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border,
                opacity: isActive ? 1 : 0.5, cursor: isActive ? 'pointer' : 'not-allowed',
                display: 'inline-flex', alignItems: 'center', gap: 5,
              }}
            >
              <Icon d={Icons.trash} size={11} color={COLORS.red.text} />
              {isActive ? 'Deactivate' : 'Inactive'}
            </button>
          </div>
        )}
      </div>
    </Card>
  );
};

// ─── Shared Form Fields ─────────────────────────────────────────────────────
const CategoryFormFields = ({ formData, setFormData, disabled }) => (
  <>
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
        Category name *
      </label>
      <input
        type="text"
        required
        disabled={disabled}
        style={inputStyle}
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        placeholder="Enter category name…"
      />
    </div>

    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
        Description (optional)
      </label>
      <textarea
        rows={3}
        disabled={disabled}
        style={{ ...inputStyle, height: 'auto', padding: 12, resize: 'vertical', fontFamily: font }}
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        placeholder="Enter category description…"
      />
    </div>

    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
        Maximum amount (₹)
      </label>
      <input
        type="number"
        min="0"
        step="0.01"
        disabled={disabled}
        style={{ ...inputStyle, fontFamily: mono }}
        value={formData.maxAmount}
        onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })}
        placeholder="0"
      />
    </div>

    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 14, background: '#f9fafb', borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1d29', marginBottom: 2 }}>
          Requires approval
        </div>
        <div style={{ fontSize: 11.5, color: '#9ca3af' }}>
          Manager must sign off on claims
        </div>
      </div>
      <label style={{ position: 'relative', display: 'inline-block', width: 46, height: 26, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1 }}>
        <input
          type="checkbox"
          checked={formData.requiresApproval}
          onChange={(e) => setFormData({ ...formData, requiresApproval: e.target.checked })}
          disabled={disabled}
          style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
        />
        <span style={{
          position: 'absolute', inset: 0,
          background: formData.requiresApproval ? PRIMARY : '#d1d5db',
          borderRadius: 20, transition: '0.25s',
        }}>
          <span style={{
            position: 'absolute', height: 18, width: 18, left: formData.requiresApproval ? 24 : 4,
            bottom: 4, background: '#fff', borderRadius: '50%', transition: '0.25s',
            boxShadow: '0 1px 3px rgba(15,23,42,0.15)',
          }} />
        </span>
      </label>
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

export default CategoryManager;