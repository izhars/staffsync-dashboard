// src/admin/component/HolidayScreen.js
import React, { useState, useEffect, useCallback, useContext, useMemo, useRef } from 'react';
import { format, isAfter, isBefore } from 'date-fns';
import { useSnackbar } from 'notistack';
import { AdminContext } from '../context/AdminContext';
import holidayApi from '../api/HolidayApi';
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
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  event: ["M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z", "M8 14h.01", "M12 14h.01", "M16 14h.01"],
  add: ["M12 5v14", "M5 12h14"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  download: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  upload: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"],
  filter: ["M22 3H2l8 9.46V19l4 2v-8.54L22 3z"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  clipboard: ["M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", "M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"],
  info: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 16v-4", "M12 8h.01"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M9 12l2 2 4-4"],
  sliders: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M1 14h6", "M9 8h6", "M17 16h6"],
  image: ["M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z", "M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z", "M21 15l-5-5L5 21"],
  camera: ["M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z", "M12 17a4 4 0 100-8 4 4 0 000 8z"],
  close: ["M18 6L6 18", "M6 6l12 12"],
  check: "M20 6L9 17l-5-5",
};

// ─── Constants ──────────────────────────────────────────────────────────────
const HOLIDAY_TYPES = ['National', 'Festival', 'Regional', 'Religious'];
const HOLIDAY_CATEGORIES = ['Mandatory', 'Restricted'];

const TYPE_TONE = {
  National: 'blue',
  Festival: 'amber',
  Regional: 'green',
  Religious: 'purple',
};

const CATEGORY_TONE = {
  Mandatory: 'red',
  Restricted: 'amber',
};

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtDate = (d) => {
  if (!d) return '—';
  try { return format(new Date(d), 'MMM dd, yyyy'); } catch { return '—'; }
};

const isUpcoming = (date) => {
  try { return isAfter(new Date(date), new Date()); } catch { return false; }
};

const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

// ─── Main Component ─────────────────────────────────────────────────────────
const HolidayScreen = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const { enqueueSnackbar } = useSnackbar();

  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    month: '',
    type: '',
    category: '',
    search: '',
    page: 1,
    limit: 10,
  });
  const [pagination, setPagination] = useState({});
  const [selectedHoliday, setSelectedHoliday] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    date: null,
    description: '',
    type: 'Festival',
    category: 'Mandatory',
    maxAllowed: null,
    applicableTo: ['all'],
  });
  const [actionType, setActionType] = useState('create');
  const [openModal, setOpenModal] = useState(false);
  const [openConfirm, setOpenConfirm] = useState(false);
  const [dateValue, setDateValue] = useState(null);
  const [openImportModal, setOpenImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  // Image state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageDeleting, setImageDeleting] = useState(false);
  const [openImageViewer, setOpenImageViewer] = useState(false);
  const [viewerImage, setViewerImage] = useState(null);
  const imageInputRef = useRef(null);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const result = await holidayApi.getHolidays(filters);
      if (result.success) {
        setHolidays(result.holidays || []);
        setPagination(result.pagination || {});
      } else {
        enqueueSnackbar(result.message || 'Failed to fetch holidays', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar(error.message, { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters, enqueueSnackbar]);

  useEffect(() => { fetchHolidays(); }, [fetchHolidays]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchHolidays();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Derived stats ────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const now = new Date();
    const total = holidays.length;
    const upcoming = holidays.filter(h => isAfter(new Date(h.date), now)).length;
    const past = holidays.filter(h => isBefore(new Date(h.date), now)).length;
    const mandatory = holidays.filter(h => h.category === 'Mandatory').length;
    const restricted = holidays.filter(h => h.category === 'Restricted').length;
    const withImages = holidays.filter(h => h.image?.url).length;
    return { total, upcoming, past, mandatory, restricted, withImages };
  }, [holidays]);

  // ─── Filter handlers ──────────────────────────────────────────────────────
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({
      year: new Date().getFullYear(),
      month: '',
      type: '',
      category: '',
      search: '',
      page: 1,
      limit: 10,
    });
  };

  const hasActiveFilters = filters.month || filters.type || filters.category || filters.search;

  // ─── Image handlers ───────────────────────────────────────────────────────
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      enqueueSnackbar('Invalid image type. Allowed: JPG, PNG, GIF, WebP, SVG', { variant: 'error' });
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      enqueueSnackbar(`Image too large. Max size: ${formatFileSize(MAX_IMAGE_SIZE)}`, { variant: 'error' });
      return;
    }

    setImageFile(file);

    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const clearImageSelection = () => {
    setImageFile(null);
    setImagePreview(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const handleImageUpload = async (holidayId) => {
    if (!imageFile || !holidayId) return;

    setImageUploading(true);
    try {
      const result = await holidayApi.uploadHolidayImage(holidayId, imageFile);

      if (result.success) {
        enqueueSnackbar('Holiday image uploaded successfully', { variant: 'success' });
        clearImageSelection();
        fetchHolidays();

        if (selectedHoliday?._id === holidayId) {
          const updatedHoliday = result.data?.data?.holiday || result.data?.holiday || result.data;
          setSelectedHoliday(updatedHoliday);
        }
      } else {
        enqueueSnackbar(result.message || 'Failed to upload image', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar(error.message, { variant: 'error' });
    } finally {
      setImageUploading(false);
    }
  };

  const handleImageDelete = async (holidayId) => {
    if (!holidayId) return;

    setImageDeleting(true);
    try {
      const result = await holidayApi.deleteHolidayImage(holidayId);
      if (result.success) {
        enqueueSnackbar('Holiday image deleted successfully', { variant: 'success' });
        fetchHolidays();
        if (selectedHoliday?._id === holidayId) {
          setSelectedHoliday(result.data);
        }
      } else {
        enqueueSnackbar(result.message || 'Failed to delete image', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar(error.message, { variant: 'error' });
    } finally {
      setImageDeleting(false);
    }
  };

  const openImagePreview = (holiday) => {
    if (holiday.image?.url) {
      setViewerImage({ url: holiday.image.url, name: holiday.name });
      setOpenImageViewer(true);
    }
  };

  // ─── CRUD handlers ────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    try {
      const submitData = {
        name: formData.name?.trim(),
        date: dateValue,
        description: formData.description?.trim() || '',
        type: formData.type,
        category: formData.category,
      };

      if (formData.category === 'Restricted') {
        submitData.maxAllowed =
          formData.maxAllowed === '' || formData.maxAllowed === null || formData.maxAllowed === undefined
            ? null
            : Number(formData.maxAllowed);
      } else {
        submitData.maxAllowed = null;
      }

      let result;
      if (actionType === 'create') {
        result = await holidayApi.createHoliday(submitData);
      } else {
        result = await holidayApi.updateHoliday(selectedHoliday._id, submitData);
      }

      if (result.success) {
        let holidayId = null;

        if (actionType === 'create') {
          const rawData = result.data;

          holidayId =
            rawData?.data?.[0]?._id ||
            rawData?.[0]?._id ||
            rawData?._id ||
            rawData?.data?._id ||
            rawData?.holiday?._id ||
            rawData?.data?.holiday?._id;
        } else {
          holidayId = selectedHoliday?._id;
        }

        if (imageFile && holidayId) {
          await handleImageUpload(holidayId);
        } else if (imageFile && !holidayId) {
          console.warn('[HolidayScreen] Could not resolve holiday id for image upload', result);
          enqueueSnackbar('Holiday saved, but image upload failed (ID not found)', { variant: 'warning' });
        }

        enqueueSnackbar(
          `Holiday ${actionType === 'create' ? 'created' : 'updated'} successfully`,
          { variant: 'success' }
        );

        setOpenModal(false);
        fetchHolidays();
        setFormData({
          name: '', date: null, description: '',
          type: 'Festival', category: 'Mandatory',
          maxAllowed: null, applicableTo: ['all'],
        });
        setDateValue(null);
        setSelectedHoliday(null);
        setActionType('create');
        clearImageSelection();
      } else {
        enqueueSnackbar(result.message || 'Failed to save holiday', { variant: 'error' });
      }
    } catch (error) {
      enqueueSnackbar(error.message, { variant: 'error' });
    }
  };

  const openCreateModal = () => {
    setActionType('create');
    setFormData({
      name: '', date: null, description: '',
      type: 'Festival', category: 'Mandatory',
      maxAllowed: null, applicableTo: ['all'],
    });
    setDateValue(null);
    setSelectedHoliday(null);
    clearImageSelection();
    setOpenModal(true);
  };

  const openEditModal = (holiday) => {
    setActionType('update');
    setFormData({
      name: holiday.name,
      date: holiday.date,
      description: holiday.description || '',
      type: holiday.type,
      category: holiday.category || 'Mandatory',
      maxAllowed: holiday.maxAllowed ?? null,
      applicableTo: holiday.applicableTo || ['all'],
    });
    setDateValue(new Date(holiday.date));
    setSelectedHoliday(holiday);
    clearImageSelection();
    setOpenModal(true);
  };

  const handleDelete = async (id) => {
    if (!id) {
      enqueueSnackbar('Holiday ID missing', { variant: 'error' });
      return;
    }

    try {
      const result = await holidayApi.deleteHoliday(id);

      const ok = result.success || result.data?.success;

      if (ok) {
        enqueueSnackbar('Holiday deleted successfully', { variant: 'success' });
        setOpenConfirm(false);
        setSelectedHoliday(null);

        await fetchHolidays();
      } else {
        enqueueSnackbar(
          result.message || result.data?.message || 'Failed to delete holiday',
          { variant: 'error' }
        );
      }
    } catch (error) {
      console.error('Delete error:', error);
      enqueueSnackbar(error.message || 'Failed to delete holiday', { variant: 'error' });
    }
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handleDownloadTemplate = () => {
    const csvContent =
      'name,date,type,category,maxAllowed,description,applicableTo,imageUrl\r\n' +
      '"New Year\'s Day","2026-01-01","National","Mandatory",,"New Year Celebration","all",""\r\n' +
      '"Republic Day","2026-01-26","National","Mandatory",,"National holiday","all",""\r\n' +
      '"Holi","2026-03-04","Festival","Mandatory",,"Festival of Colors","all",""\r\n' +
      '"Independence Day","2026-08-15","National","Mandatory",,"National Holiday","all",""\r\n' +
      '"Onam","2026-08-26","Regional","Restricted",2,"Optional regional festival","all",""\r\n' +
      '"Diwali","2026-11-08","Festival","Mandatory",,"Festival of Lights","all",""\r\n' +
      '"Christmas","2026-12-25","Religious","Mandatory",,"Christmas Celebration","all",""\r\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'holidays_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const res = await holidayApi.exportHolidays({ year: filters.year || new Date().getFullYear(), format: 'csv' });
      if (res && res.success !== false) {
        enqueueSnackbar('Holidays exported successfully', { variant: 'success' });
      } else {
        enqueueSnackbar(res?.message || 'Export failed', { variant: 'error' });
      }
    } catch (err) {
      enqueueSnackbar(err.message || 'Export failed', { variant: 'error' });
    } finally {
      setExportLoading(false);
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      enqueueSnackbar('Please select a CSV, Excel, or JSON file to import', { variant: 'warning' });
      return;
    }

    setImportLoading(true);
    try {
      const response = await holidayApi.bulkImportHolidays(importFile);
      const resData = response?.data || response;
      const importedCount = resData?.imported ?? 0;
      const errorCount = resData?.errors ?? (resData?.failed?.length ?? 0);
      const failedList = resData?.failed || [];

      if (importedCount > 0) {
        enqueueSnackbar(
          `Successfully imported ${importedCount} holiday${importedCount === 1 ? '' : 's'}${errorCount > 0 ? ` (${errorCount} skipped/failed)` : ''}`,
          { variant: errorCount > 0 ? 'warning' : 'success' }
        );
        fetchHolidays();
        setOpenImportModal(false);
        setImportFile(null);
      } else {
        const errorMsg = failedList.length > 0
          ? failedList.slice(0, 3).join('; ')
          : (resData?.message || response?.message || 'Import failed. No holidays were imported.');
        enqueueSnackbar(errorMsg, { variant: 'error' });
      }
    } catch (error) {
      console.error('Import error:', error);
      enqueueSnackbar(error.message || 'Failed to import holidays', { variant: 'error' });
    } finally {
      setImportLoading(false);
    }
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
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const metrics = [
    { label: 'Total holidays', value: stats.total, icon: Icons.calendar, tone: 'blue', sub: 'All records' },
    { label: 'Upcoming', value: stats.upcoming, icon: Icons.event, tone: 'green', sub: 'Ahead of today' },
    { label: 'Mandatory', value: stats.mandatory, icon: Icons.shield, tone: 'red', sub: 'Must be observed' },
    { label: 'Restricted', value: stats.restricted, icon: Icons.sliders, tone: 'amber', sub: 'Optional holidays' },
  ];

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
                <Icon d={Icons.event} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Holiday management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Manage company holidays and observances</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge tone="blue" dot>{stats.upcoming} upcoming</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              <button
                className="ds-btn-primary"
                style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12 }}
                onClick={openCreateModal}
              >
                <Icon d={Icons.add} size={12} color="#fff" /> Add holiday
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Quick Actions ─────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon d={Icons.filter} size={14} color="#9ca3af" />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Quick actions</span>
              {stats.withImages > 0 && (
                <Badge tone="purple" style={{ marginLeft: 8 }}>
                  <Icon d={Icons.image} size={10} color={COLORS.purple?.text} />
                  {stats.withImages} with images
                </Badge>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={() => setOpenImportModal(true)}>
                <Icon d={Icons.upload} size={12} /> Import holidays
              </button>
              <button className="ds-btn-ghost" style={btnGhost} onClick={handleExport} disabled={exportLoading}>
                {exportLoading ? <Spinner size={12} /> : <Icon d={Icons.download} size={12} />} Export holidays
              </button>
              <button className="ds-btn-ghost" style={btnGhost} onClick={resetFilters}>
                <Icon d={Icons.refresh} size={12} /> Reset filters
              </button>
            </div>
          </div>
        </Card>

        {/* ── Filters ──────────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={Icons.filter} size={14} color="#9ca3af" /> Filter holidays
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Year</label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.year}
                onChange={(e) => handleFilterChange('year', e.target.value)}
              >
                {Array.from({ length: 31 }, (_, i) => 2000 + i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Month</label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.month}
                onChange={(e) => handleFilterChange('month', e.target.value)}
              >
                <option value="">All months</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(0, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Type</label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">All types</option>
                {HOLIDAY_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Category</label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
              >
                <option value="">All categories</option>
                {HOLIDAY_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Search</label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  style={{ ...inputStyle, paddingLeft: 34 }}
                  placeholder="Search holidays…"
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                />
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <div style={{ marginTop: 14 }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={resetFilters}>
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Table ────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading holidays…</p>
          </Card>
        ) : holidays.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>No holidays found</h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 360, margin: '0 auto 18px' }}>
              {hasActiveFilters ? 'Try adjusting your search criteria or filters' : 'No holidays have been added yet.'}
            </p>
            {hasActiveFilters ? (
              <button className="ds-btn-primary" style={btnPrimary} onClick={resetFilters}>Clear all filters</button>
            ) : (
              <button className="ds-btn-primary" style={btnPrimary} onClick={openCreateModal}>
                <Icon d={Icons.add} size={12} color="#fff" /> Add first holiday
              </button>
            )}
          </Card>
        ) : (
          <Card style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 1100 }}>
                <thead>
                  <tr style={{ background: '#f9fafb' }}>
                    {['Holiday', 'Date', 'Type', 'Category', 'Description', 'Status', 'Actions'].map((h, idx) => (
                      <th key={idx} style={{
                        padding: '12px 16px', textAlign: idx === 6 ? 'right' : 'left', fontWeight: 600,
                        color: '#9ca3af', fontSize: 11, textTransform: 'uppercase',
                        letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6',
                        whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {holidays.map((holiday) => {
                    const upcoming = isUpcoming(holiday.date);
                    const typeTone = TYPE_TONE[holiday.type] || 'slate';
                    const categoryTone = CATEGORY_TONE[holiday.category] || 'slate';
                    const hasImage = !!holiday.image?.url;

                    return (
                      <tr
                        key={holiday._id}
                        style={{ borderBottom: '0.5px solid #f3f4f6', transition: 'background 0.15s ease' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <td style={{ padding: 14 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {hasImage ? (
                              <div
                                onClick={() => openImagePreview(holiday)}
                                style={{
                                  width: 36, height: 36, borderRadius: 8, overflow: 'hidden',
                                  cursor: 'pointer', flexShrink: 0,
                                  border: '0.5px solid #f3f4f6',
                                  background: '#f9fafb',
                                }}
                                title="Click to view image"
                              >
                                <img
                                  src={holiday.image.url}
                                  alt={holiday.name}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.parentElement.innerHTML = `
                                      <div style="display:flex;align-items:center;justify-content:center;height:100%;color:#9ca3af">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                                          <path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z"/>
                                          <path d="M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                                          <path d="M21 15l-5-5L5 21"/>
                                        </svg>
                                      </div>
                                    `;
                                  }}
                                />
                              </div>
                            ) : (
                              <IconChip tone={typeTone} size={36}>
                                <Icon d={Icons.event} size={14} color={COLORS[typeTone]?.text || PRIMARY} />
                              </IconChip>
                            )}
                            <div>
                              <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13 }}>{holiday.name}</div>
                              {hasImage && (
                                <div style={{ fontSize: 10.5, color: '#9ca3af', marginTop: 2, display: 'flex', alignItems: 'center', gap: 3 }}>
                                  <Icon d={Icons.image} size={9} color="#9ca3af" />
                                  Has image
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: 14 }}>
                          <Badge tone="slate">
                            <Icon d={Icons.calendar} size={10} color={COLORS.slate.text} />
                            {fmtDate(holiday.date)}
                          </Badge>
                        </td>

                        <td style={{ padding: 14 }}>
                          <Badge tone={typeTone}>{holiday.type}</Badge>
                        </td>

                        <td style={{ padding: 14 }}>
                          <Badge tone={categoryTone}>
                            <Icon
                              d={holiday.category === 'Restricted' ? Icons.sliders : Icons.shield}
                              size={10}
                              color={COLORS[categoryTone]?.text}
                            />
                            {holiday.category || 'Mandatory'}
                          </Badge>
                          {holiday.category === 'Restricted' && (
                            <div
                              title="Annual quota: Each employee can pick at most 2 restricted holidays per calendar year (no carry forward)"
                              style={{ fontSize: 10.5, color: '#64748b', marginTop: 3, fontWeight: 500 }}
                            >
                              Quota: {holiday.maxAllowed || 2}/yr
                            </div>
                          )}
                        </td>

                        <td style={{ padding: 14 }}>
                          <div title={holiday.description || '-'} style={{
                            maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap', color: '#6b7280', fontSize: 12.5, cursor: 'help',
                          }}>
                            {holiday.description || '—'}
                          </div>
                        </td>

                        <td style={{ padding: 14 }}>
                          <Badge tone={upcoming ? 'blue' : 'slate'} dot>
                            {upcoming ? 'Upcoming' : 'Past'}
                          </Badge>
                        </td>

                        <td style={{ padding: 14, textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                            {hasImage ? (
                              <button
                                onClick={() => handleImageDelete(holiday._id)}
                                disabled={imageDeleting}
                                style={{
                                  ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5,
                                  color: COLORS.red.text, background: COLORS.red.bg,
                                  borderColor: COLORS.red.border,
                                }}
                                title="Remove image"
                              >
                                <Icon d={Icons.close} size={11} color={COLORS.red.text} />
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  openEditModal(holiday);
                                  setTimeout(() => imageInputRef.current?.click(), 100);
                                }}
                                style={{
                                  ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5,
                                  color: COLORS.purple?.text || '#7c3aed',
                                  background: COLORS.purple?.bg || '#f5f3ff',
                                  borderColor: COLORS.purple?.border || '#ddd6fe',
                                }}
                                title="Add image"
                              >
                                <Icon d={Icons.camera} size={11} color={COLORS.purple?.text || '#7c3aed'} />
                              </button>
                            )}
                            <button
                              onClick={() => openEditModal(holiday)}
                              style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border }}
                            >
                              <Icon d={Icons.edit} size={11} color={COLORS.blue.text} /> Edit
                            </button>
                            <button
                              onClick={() => { setSelectedHoliday(holiday); setOpenConfirm(true); }}
                              style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border }}
                            >
                              <Icon d={Icons.trash} size={11} color={COLORS.red.text} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination.pages > 1 && (
              <div style={{
                padding: '14px 18px', borderTop: '0.5px solid #f3f4f6',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
              }}>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Page {pagination.current} of {pagination.pages} · {pagination.total || holidays.length} records
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => handlePageChange(Math.max(1, pagination.current - 1))}
                    disabled={pagination.current <= 1}
                  >
                    ← Prev
                  </button>
                  {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                    const start = Math.max(1, Math.min(pagination.current - 2, pagination.pages - 4));
                    const page = start + i;
                    const active = page === pagination.current;
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        style={{
                          ...btnGhost,
                          height: 30, minWidth: 30, padding: '0 8px', fontSize: 12,
                          background: active ? PRIMARY : '#fff',
                          color: active ? '#fff' : '#374151',
                          borderColor: active ? PRIMARY : '#e5e7eb',
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 30, padding: '0 12px', fontSize: 12 }}
                    onClick={() => handlePageChange(Math.min(pagination.pages, pagination.current + 1))}
                    disabled={pagination.current >= pagination.pages}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </Card>
        )}
      </main>

      {/* ── Create/Edit Modal ─────────────────────────────────────────────── */}
      {openModal && (
        <DialogShell onClose={() => { setOpenModal(false); clearImageSelection(); }} maxWidth={620}>
          <DialogHeader
            title={actionType === 'create' ? '🎉 Add new holiday' : '✏️ Edit holiday'}
            onClose={() => { setOpenModal(false); clearImageSelection(); }}
          />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>

            {/* Image upload section */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 8 }}>
                Holiday image
              </label>
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{
                  width: 120, height: 120, borderRadius: 10, overflow: 'hidden',
                  border: `2px dashed ${imagePreview ? COLORS.blue.border : '#e5e7eb'}`,
                  background: imagePreview ? '#fff' : '#f9fafb',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, position: 'relative',
                }}>
                  {imagePreview ? (
                    <>
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <button
                        type="button"
                        onClick={clearImageSelection}
                        style={{
                          position: 'absolute', top: 4, right: 4,
                          width: 22, height: 22, borderRadius: '50%',
                          background: 'rgba(15,23,42,0.7)', border: 'none',
                          color: '#fff', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Icon d={Icons.close} size={12} color="#fff" />
                      </button>
                    </>
                  ) : selectedHoliday?.image?.url ? (
                    <img
                      src={selectedHoliday.image.url}
                      alt={selectedHoliday.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: '#9ca3af' }}>
                      <Icon d={Icons.image} size={24} color="#9ca3af" />
                      <div style={{ fontSize: 10, marginTop: 4 }}>No image</div>
                    </div>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    style={{
                      ...btnGhost, width: '100%', height: 36,
                      marginBottom: 8, justifyContent: 'center',
                    }}
                  >
                    <Icon d={Icons.camera} size={13} /> Choose image
                  </button>

                  {selectedHoliday?.image?.url && !imagePreview && (
                    <div style={{
                      padding: 8, background: COLORS.blue.bg,
                      borderRadius: 6, fontSize: 11, color: COLORS.blue.text,
                      marginBottom: 8,
                    }}>
                      <Icon d={Icons.info} size={11} color={COLORS.blue.text} style={{ marginRight: 4 }} />
                      Current image will be replaced
                    </div>
                  )}

                  {imageFile && (
                    <div style={{
                      padding: 8, background: COLORS.green?.bg || '#f0fdf4',
                      borderRadius: 6, fontSize: 11, color: COLORS.green?.text || '#16a34a',
                    }}>
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>Selected: {imageFile.name}</div>
                      <div style={{ opacity: 0.8 }}>{formatFileSize(imageFile.size)}</div>
                    </div>
                  )}

                  <div style={{ fontSize: 10.5, color: '#9ca3af', marginTop: 8, lineHeight: 1.5 }}>
                    JPG, PNG, GIF, WebP, SVG · Max {formatFileSize(MAX_IMAGE_SIZE)}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ height: 1, background: '#f3f4f6', margin: '4px 0 20px' }} />

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Holiday name *
              </label>
              <input
                style={inputStyle}
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Diwali"
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Holiday date *
              </label>
              <input
                type="date"
                style={inputStyle}
                value={dateValue ? format(dateValue, 'yyyy-MM-dd') : ''}
                onChange={(e) => {
                  const d = e.target.value ? new Date(e.target.value) : null;
                  setDateValue(d);
                  setFormData((prev) => ({ ...prev, date: d }));
                }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Holiday type *
              </label>
              <select
                style={{ ...inputStyle, cursor: 'pointer' }}
                value={formData.type}
                onChange={(e) => setFormData((prev) => ({ ...prev, type: e.target.value }))}
              >
                {HOLIDAY_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Holiday category *
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                {HOLIDAY_CATEGORIES.map((cat) => {
                  const active = formData.category === cat;
                  const tone = CATEGORY_TONE[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          category: cat,
                          maxAllowed: cat === 'Mandatory' ? null : (prev.maxAllowed || 2),
                        }))
                      }
                      style={{
                        flex: 1,
                        padding: '12px 14px',
                        borderRadius: 8,
                        border: `1px solid ${active ? COLORS[tone].border : '#e5e7eb'}`,
                        background: active ? COLORS[tone].bg : '#fff',
                        color: active ? COLORS[tone].text : '#374151',
                        fontWeight: active ? 600 : 500,
                        fontSize: 13,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <Icon
                        d={cat === 'Mandatory' ? Icons.shield : Icons.sliders}
                        size={14}
                        color={active ? COLORS[tone].text : '#9ca3af'}
                      />
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 6 }}>
                {formData.category === 'Mandatory'
                  ? 'All employees must observe this holiday.'
                  : 'Employees can choose this from optional holidays.'}
              </div>
            </div>

            {formData.category === 'Restricted' && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#4b5563', marginBottom: 6 }}>
                  Restricted holiday annual quota (max allowed)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  style={inputStyle}
                  value={formData.maxAllowed ?? 2}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const v = raw === '' ? null : parseInt(raw, 10);
                    setFormData((prev) => ({
                      ...prev,
                      maxAllowed: Number.isNaN(v) ? 2 : v,
                    }));
                  }}
                  placeholder="2"
                />
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 6, lineHeight: 1.5 }}>
                  ℹ️ Policy: An employee can take only <strong>two restricted holidays</strong> per calendar year. Unused quota does not carry forward to the next year.
                </div>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Description
              </label>
              <textarea
                rows={3}
                style={{ ...inputStyle, height: 'auto', padding: 12, resize: 'vertical', fontFamily: font }}
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Optional description…"
              />
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => { setOpenModal(false); clearImageSelection(); }}>Cancel</button>
            <button
              className="ds-btn-primary"
              style={btnPrimary}
              onClick={handleSubmit}
              disabled={!formData.name.trim() || !dateValue || imageUploading}
            >
              {imageUploading ? <Spinner size={12} color="#fff" /> : null}
              {imageUploading ? 'Uploading image…' : (actionType === 'create' ? 'Create holiday' : 'Update holiday')}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Image Viewer Modal ────────────────────────────────────────────── */}
      {openImageViewer && viewerImage && (
        <div
          onClick={() => { setOpenImageViewer(false); setViewerImage(null); }}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 2000, padding: 40, cursor: 'zoom-out',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw', maxHeight: '90vh', position: 'relative',
              borderRadius: 12, overflow: 'hidden',
              boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
            }}
          >
            <img
              src={viewerImage.url}
              alt={viewerImage.name}
              style={{ maxWidth: '90vw', maxHeight: '85vh', display: 'block', objectFit: 'contain' }}
            />
            <div style={{
              position: 'absolute', bottom: 0, left: 0, right: 0,
              padding: '12px 16px', background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
              color: '#fff', fontSize: 13, fontWeight: 600,
            }}>
              {viewerImage.name}
            </div>
            <button
              onClick={() => { setOpenImageViewer(false); setViewerImage(null); }}
              style={{
                position: 'absolute', top: 12, right: 12,
                width: 36, height: 36, borderRadius: 8,
                background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
                border: 'none', color: '#fff', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Icon d={Icons.close} size={18} color="#fff" />
            </button>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ─────────────────────────────────────── */}
      {openConfirm && (
        <DialogShell onClose={() => setOpenConfirm(false)} maxWidth={440}>
          <DialogHeader title="🗑️ Confirm delete" onClose={() => setOpenConfirm(false)} />
          <div style={{ padding: 24, textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="red" size={44}>
                <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
              </IconChip>
            </div>
            <p style={{ color: '#6b7280', fontSize: 13, margin: 0, lineHeight: 1.6 }}>
              Are you sure you want to delete
            </p>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29', margin: '8px 0' }}>
              "{selectedHoliday?.name}"
            </div>
            {selectedHoliday?.image?.url && (
              <p style={{ color: COLORS.red.text, fontSize: 12, margin: '8px 0 0' }}>
                ⚠️ This holiday has an image that will also be deleted.
              </p>
            )}
            <p style={{ color: '#9ca3af', fontSize: 12.5, margin: '8px 0 0' }}>
              This action cannot be undone.
            </p>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setOpenConfirm(false)}>Cancel</button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, background: COLORS.red.text }}
              onClick={() => handleDelete(selectedHoliday?._id)}
            >
              Delete holiday
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Import Modal ──────────────────────────────────────────────────── */}
      {openImportModal && (
        <DialogShell onClose={() => { setOpenImportModal(false); setImportFile(null); }} maxWidth={560}>
          <DialogHeader title="📁 Bulk import holidays" onClose={() => { setOpenImportModal(false); setImportFile(null); }} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ display: 'inline-flex', marginBottom: 10 }}>
                <IconChip tone="blue" size={48}>
                  <Icon d={Icons.upload} size={22} color={COLORS.blue.text} />
                </IconChip>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29' }}>Upload holiday file (CSV, Excel, JSON)</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                Quickly import multiple holidays in bulk for your organization
              </div>
            </div>

            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 14px', background: '#f8fafc',
              border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 14,
            }}>
              <div style={{ fontSize: 12, color: '#475569' }}>
                Need the correct format? <strong>Download the starter template</strong>
              </div>
              <button
                type="button"
                className="ds-btn-ghost"
                style={{ ...btnGhost, fontSize: 11.5, padding: '4px 10px', background: '#fff', border: '1px solid #cbd5e1' }}
                onClick={handleDownloadTemplate}
              >
                <Icon d={Icons.download} size={12} color={PRIMARY} /> Download CSV Template
              </button>
            </div>

            <div style={{
              border: `1.5px dashed ${importFile ? (COLORS.green?.border || '#A8E3D0') : COLORS.blue.border}`,
              background: importFile ? (COLORS.green?.bg || '#E1F5EE') : COLORS.blue.bg,
              borderRadius: 8, padding: 16, textAlign: 'center', marginBottom: 16,
              transition: 'all 0.2s ease',
            }}>
              <input
                type="file"
                id="bulk-holiday-file-input"
                accept=".csv,.json,.xlsx,.xls,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                onChange={(e) => setImportFile(e.target.files[0] || null)}
                style={{ display: 'none' }}
              />
              {importFile ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.green?.text || '#0F6E56' }}>
                      ✓ {importFile.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {(importFile.size / 1024).toFixed(1)} KB · Ready to import
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImportFile(null)}
                    style={{
                      background: 'transparent', border: 'none', color: '#ef4444',
                      cursor: 'pointer', fontSize: 12, fontWeight: 600, padding: '4px 8px'
                    }}
                  >
                    Change
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="bulk-holiday-file-input"
                  style={{ cursor: 'pointer', display: 'block', width: '100%' }}
                >
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.blue.text, marginBottom: 4 }}>
                    Choose CSV, Excel (.xlsx/.xls) or JSON file
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>
                    Click here to browse files from your computer
                  </div>
                </label>
              )}
            </div>

            <div style={{
              padding: 14, background: COLORS.blue.bg,
              border: `0.5px solid ${COLORS.blue.border}`,
              borderRadius: 8, marginBottom: 14,
            }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.blue.text, marginBottom: 6 }}>
                Format requirements & guidelines:
              </div>
              <div style={{ fontSize: 11.5, color: COLORS.blue.text, lineHeight: 1.7 }}>
                Required columns: <strong>name, date</strong><br />
                Supported dates: <strong>YYYY-MM-DD</strong> or <strong>DD-MM-YYYY</strong> (e.g. 2026-08-15 or 15-08-2026)<br />
                Optional columns: <strong>type, category, maxAllowed, description, applicableTo, imageUrl</strong><br />
                Allowed Types: {HOLIDAY_TYPES.join(', ')}<br />
                Allowed Categories: {HOLIDAY_CATEGORIES.join(', ')}<br />
                Restricted Policy: <strong>Max 2 per employee / year</strong> (no carry-forward)
              </div>
            </div>

            <div style={{
              padding: 14, background: '#f9fafb',
              border: '0.5px solid #f3f4f6', borderRadius: 8,
            }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                Sample CSV Content
              </div>
              <pre style={{ margin: 0, fontSize: 11, fontFamily: mono, color: '#374151', lineHeight: 1.6, overflowX: 'auto' }}>
                {`name,date,type,category,maxAllowed,description,applicableTo,imageUrl
"Republic Day","2026-01-26","National","Mandatory",,"National holiday","all",""
"Onam","2026-08-26","Regional","Restricted",2,"Optional regional festival","all",""`}
              </pre>
            </div>
          </div>
          <DialogFooter>
            <button
              className="ds-btn-ghost"
              style={btnGhost}
              onClick={() => { setOpenImportModal(false); setImportFile(null); }}
            >
              Cancel
            </button>
            <button
              className="ds-btn-primary"
              style={btnPrimary}
              onClick={handleImport}
              disabled={!importFile || importLoading}
            >
              {importLoading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.upload} size={12} color="#fff" />}
              {importLoading ? 'Importing…' : 'Import holidays'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Dialog Shell Components ────────────────────────────────────────────────
const DialogShell = ({ children, onClose, maxWidth = 560 }) => (
  <div
    onClick={onClose}
    style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20,
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
        maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)',
        animation: 'fadeUp 0.2s ease',
      }}
    >
      {children}
    </div>
  </div>
);

const DialogHeader = ({ title, onClose }) => (
  <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
    <button
      onClick={onClose}
      style={{
        background: '#f3f4f6', border: 'none', color: '#374151', cursor: 'pointer',
        fontSize: 18, width: 32, height: 32, borderRadius: 8,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >×</button>
  </div>
);

const DialogFooter = ({ children }) => (
  <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
    {children}
  </div>
);

export default HolidayScreen;