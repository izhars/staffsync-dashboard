// src/admin/screen/HelpFaqManagement.js
import React, { useState, useEffect, useCallback, useContext, useMemo } from 'react';
import {
  Box, Typography, Stack, Button, TextField, Select, FormControl, InputLabel, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Chip,
  Card, CardContent, Paper, Grid, Tooltip, Switch, FormControlLabel,
  Accordion, AccordionSummary, AccordionDetails, Tabs, Tab,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Help as HelpIcon,
  QuestionAnswer as QuestionAnswerIcon, Category as CategoryIcon,
  Refresh as RefreshIcon, Search as SearchIcon, CheckCircle as CheckCircleIcon,
  ArrowUpward as ArrowUpwardIcon, ArrowDownward as ArrowDownwardIcon,
  ExpandMore as ExpandMoreIcon, Tag as TagIcon, Translate as TranslateIcon,
  Topic as TopicIcon,
} from '@mui/icons-material';
import { AdminContext } from '../context/AdminContext';
import faqApi from '../api/FAQApi';
import helpApi from '../api/HelpApi';
import { COLORS, PAGE_BG, CARD_BG, PRIMARY, font, mono } from '../designSystem';

// Safe Palette with guaranteed tones (including indigo)
const C = {
  blue: { bg: '#E6F1FB', text: '#185FA5', border: '#85B7EB' },
  green: { bg: '#E1F5EE', text: '#0F6E56', border: '#A8E3D0' },
  amber: { bg: '#FAEEDA', text: '#854F0B', border: '#FAC775' },
  red: { bg: '#FCEBEB', text: '#A32D2D', border: '#F7C1C1' },
  purple: { bg: '#EEEDFE', text: '#3C3489', border: '#C7C4F5' },
  indigo: { bg: '#EEF2FF', text: '#4338CA', border: '#C7D2FE' },
  slate: { bg: '#f3f4f6', text: '#6b7280', border: '#e5e7eb' },
  ...(typeof COLORS === 'object' && COLORS !== null ? COLORS : {}),
};
if (!C.indigo) {
  C.indigo = { bg: '#EEF2FF', text: '#4338CA', border: '#C7D2FE' };
}

// ─── Design Tokens ──────────────────────────────────────────────────────────
const T = {
  bg: PAGE_BG,
  card: CARD_BG,
  cardSoft: '#f9fafb',
  textPrimary: '#1a1d29',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  border: '#e5e7eb',
  borderSoft: '#f3f4f6',
  primary: PRIMARY,
  hover: '#f9fafb',
};

const cardSx = {
  borderRadius: '12px',
  background: T.card,
  border: `0.5px solid ${T.borderSoft}`,
  boxShadow: 'none',
  backgroundImage: 'none',
};

const btnGhostSx = {
  borderRadius: '8px',
  padding: '6px 14px',
  fontWeight: 500,
  textTransform: 'none',
  fontSize: 12.5,
  boxShadow: 'none',
  color: T.textPrimary,
  border: `0.5px solid ${T.border}`,
  background: '#fff',
  '&:hover': { background: T.cardSoft, boxShadow: 'none', borderColor: T.border },
};

const btnPrimarySx = {
  borderRadius: '8px',
  padding: '6px 16px',
  fontWeight: 600,
  textTransform: 'none',
  fontSize: 12.5,
  boxShadow: 'none',
  background: T.primary,
  color: '#fff',
  '&:hover': { background: '#0C447C', boxShadow: 'none' },
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    color: T.textPrimary,
    fontSize: 13,
    '& fieldset': { borderColor: T.border, borderWidth: '0.5px' },
    '&:hover fieldset': { borderColor: T.primary },
    '&.Mui-focused fieldset': { borderColor: T.primary },
  },
  '& .MuiInputLabel-root': { color: T.textSecondary, fontSize: 13 },
};

const badgeSx = (tone) => {
  const t = tone || C.slate;
  return {
    borderRadius: '6px',
    fontWeight: 500,
    fontSize: 10.5,
    height: 22,
    background: t.bg || '#f3f4f6',
    color: t.text || '#6b7280',
    border: `0.5px solid ${t.border || '#e5e7eb'}`,
    '& .MuiChip-icon': { color: t.text || '#6b7280', marginLeft: '6px' },
  };
};

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'hi', label: 'Hindi' },
];

const HelpFaqManagement = () => {
  const { admin, loading: adminLoading = false } = useContext(AdminContext) || {};

  // ── Tab state: 0 = FAQs, 1 = Categories, 2 = Help Topics ──
  const [activeTab, setActiveTab] = useState(0);

  // ── Data states ──
  const [categories, setCategories] = useState([]);
  const [categoriesWithFaqs, setCategoriesWithFaqs] = useState([]);
  const [helpTopics, setHelpTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // ── Search & Filter ──
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'

  // ── FAQ Dialog State ──
  const [faqDialogOpen, setFaqDialogOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    category: '',
    tags: '',
    language: 'en',
    isActive: true,
  });

  // ── Category Dialog State ──
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    order: 0,
  });

  // ── Help Topic Dialog State ──
  const [topicDialogOpen, setTopicDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [topicForm, setTopicForm] = useState({
    title: '',
    icon: 'help',
    description: '',
  });

  // ── Delete confirmation ──
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    type: null, // 'faq' | 'category' | 'topic'
    id: null,
    title: '',
  });

  // ── Feedback notification ──
  const showSuccess = (msg) => {
    setSuccessMsg(msg);
  };

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(''), 3500);
    return () => clearTimeout(t);
  }, [successMsg]);

  // ── Load All Data ──
  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catListRes, faqTreeRes, topicsRes] = await Promise.all([
        faqApi.getAllCategories(),
        faqApi.getAllFaq(true), // includeInactive=true for full admin view
        helpApi.getAllTopics({ limit: 50 }),
      ]);

      setCategories(Array.isArray(catListRes?.data) ? catListRes.data : []);
      setCategoriesWithFaqs(Array.isArray(faqTreeRes?.data) ? faqTreeRes.data : []);
      setHelpTopics(Array.isArray(topicsRes?.data?.data) ? topicsRes.data.data : []);
    } catch (err) {
      console.error('Failed to load help & faq data:', err);
      setError(err?.message || 'Failed to load Help & FAQ data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (admin) {
      loadAllData();
    }
  }, [admin, loadAllData]);

  // ── Derived Flat FAQs list for search/filtering ──
  const allFaqsList = useMemo(() => {
    const list = [];
    categoriesWithFaqs.forEach((cat) => {
      if (Array.isArray(cat.faqs)) {
        cat.faqs.forEach((f) => {
          list.push({
            ...f,
            categoryName: cat.name,
            categoryId: cat._id,
          });
        });
      }
    });
    return list;
  }, [categoriesWithFaqs]);

  // ── Filtered FAQs ──
  const filteredFaqs = useMemo(() => {
    return allFaqsList.filter((f) => {
      // Category filter
      if (selectedCategoryFilter !== 'all' && f.categoryId !== selectedCategoryFilter) {
        return false;
      }
      // Status filter
      if (statusFilter === 'active' && !f.isActive) return false;
      if (statusFilter === 'inactive' && f.isActive) return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesQ = f.question?.toLowerCase().includes(q);
        const matchesA = f.answer?.toLowerCase().includes(q);
        const matchesCat = f.categoryName?.toLowerCase().includes(q);
        const matchesTags = Array.isArray(f.tags) && f.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesQ && !matchesA && !matchesCat && !matchesTags) return false;
      }

      return true;
    });
  }, [allFaqsList, selectedCategoryFilter, statusFilter, searchTerm]);

  // ── Stats computation ──
  const stats = useMemo(() => {
    const totalFaqs = allFaqsList.length;
    const activeFaqs = allFaqsList.filter((f) => f.isActive).length;
    const inactiveFaqs = totalFaqs - activeFaqs;
    const totalCategories = categories.length;
    const totalTopics = helpTopics.length;
    return { totalFaqs, activeFaqs, inactiveFaqs, totalCategories, totalTopics };
  }, [allFaqsList, categories, helpTopics]);

  // ── FAQ Operations ──
  const handleOpenAddFaq = (defaultCatId = '') => {
    setEditingFaq(null);
    setFaqForm({
      question: '',
      answer: '',
      category: defaultCatId || (categories[0]?._id || ''),
      tags: '',
      language: 'en',
      isActive: true,
    });
    setFaqDialogOpen(true);
  };

  const handleOpenEditFaq = (faq) => {
    setEditingFaq(faq);
    setFaqForm({
      question: faq.question || '',
      answer: faq.answer || '',
      category: faq.categoryId || faq.category || '',
      tags: Array.isArray(faq.tags) ? faq.tags.join(', ') : '',
      language: faq.language || 'en',
      isActive: faq.isActive !== false,
    });
    setFaqDialogOpen(true);
  };

  const handleSaveFaq = async (e) => {
    e.preventDefault();
    if (!faqForm.question.trim() || !faqForm.answer.trim()) {
      setError('Question and Answer are required');
      return;
    }
    if (!faqForm.category) {
      setError('Please select a category');
      return;
    }

    const payload = {
      question: faqForm.question.trim(),
      answer: faqForm.answer.trim(),
      language: faqForm.language || 'en',
      tags: faqForm.tags ? faqForm.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    };

    setLoading(true);
    setError('');
    try {
      if (editingFaq) {
        payload.isActive = faqForm.isActive;
        if (faqForm.category !== editingFaq.categoryId) {
          payload.category = faqForm.category;
        }
        await faqApi.updateFaq(editingFaq._id, payload);
        showSuccess('FAQ updated successfully');
      } else {
        await faqApi.addFaq(faqForm.category, payload);
        showSuccess('FAQ created successfully');
      }
      setFaqDialogOpen(false);
      loadAllData();
    } catch (err) {
      setError(err?.message || 'Failed to save FAQ');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFaqStatus = async (faq) => {
    setError('');
    try {
      const newStatus = !faq.isActive;
      await faqApi.toggleFaqStatus(faq._id, newStatus);
      showSuccess(`FAQ marked as ${newStatus ? 'Active' : 'Inactive'}`);
      loadAllData();
    } catch (err) {
      setError(err?.message || 'Failed to update FAQ status');
    }
  };

  const handleMoveFaq = async (category, faqIndex, direction) => {
    const faqs = category.faqs || [];
    const targetIndex = direction === 'up' ? faqIndex - 1 : faqIndex + 1;
    if (targetIndex < 0 || targetIndex >= faqs.length) return;

    const reordered = [...faqs];
    const [moved] = reordered.splice(faqIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const orderPayload = reordered.map((item, idx) => ({
      faqId: item._id,
      order: idx * 10,
    }));

    try {
      await faqApi.reorderFaqs(category._id, orderPayload);
      showSuccess('Order updated successfully');
      loadAllData();
    } catch (err) {
      setError(err?.message || 'Failed to update order');
    }
  };

  // ── Category Operations ──
  const handleOpenAddCat = () => {
    setEditingCat(null);
    setCatForm({ name: '', description: '', order: categories.length * 10 });
    setCatDialogOpen(true);
  };

  const handleOpenEditCat = (cat) => {
    setEditingCat(cat);
    setCatForm({
      name: cat.name || '',
      description: cat.description || '',
      order: cat.order || 0,
    });
    setCatDialogOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      setError('Category name is required');
      return;
    }

    const payload = {
      name: catForm.name.trim(),
      description: catForm.description ? catForm.description.trim() : '',
      order: Number(catForm.order) || 0,
    };

    setLoading(true);
    setError('');
    try {
      if (editingCat) {
        await faqApi.updateCategory(editingCat._id, payload);
        showSuccess('Category updated successfully');
      } else {
        await faqApi.addCategory(payload);
        showSuccess('Category created successfully');
      }
      setCatDialogOpen(false);
      loadAllData();
    } catch (err) {
      setError(err?.message || 'Failed to save category');
    } finally {
      setLoading(false);
    }
  };

  // ── Help Topic Operations ──
  const handleOpenAddTopic = () => {
    setEditingTopic(null);
    setTopicForm({ title: '', icon: 'help', description: '' });
    setTopicDialogOpen(true);
  };

  const handleOpenEditTopic = (topic) => {
    setEditingTopic(topic);
    setTopicForm({
      title: topic.title || '',
      icon: topic.icon || 'help',
      description: topic.description || '',
    });
    setTopicDialogOpen(true);
  };

  const handleSaveTopic = async (e) => {
    e.preventDefault();
    if (!topicForm.title.trim()) {
      setError('Topic title is required');
      return;
    }

    const payload = {
      title: topicForm.title.trim(),
      icon: topicForm.icon ? topicForm.icon.trim() : 'help',
      description: topicForm.description ? topicForm.description.trim() : '',
    };

    setLoading(true);
    setError('');
    try {
      if (editingTopic) {
        await helpApi.updateTopic(editingTopic._id, payload);
        showSuccess('Help topic updated successfully');
      } else {
        await helpApi.addTopic(payload);
        showSuccess('Help topic created successfully');
      }
      setTopicDialogOpen(false);
      loadAllData();
    } catch (err) {
      setError(err?.message || 'Failed to save topic');
    } finally {
      setLoading(false);
    }
  };

  // ── Delete Confirm & Execute ──
  const confirmDelete = (type, id, title) => {
    setDeleteDialog({ open: true, type, id, title });
  };

  const executeDelete = async () => {
    const { type, id } = deleteDialog;
    setLoading(true);
    setError('');
    try {
      if (type === 'faq') {
        await faqApi.deleteFaq(id, true);
        showSuccess('FAQ deleted');
      } else if (type === 'category') {
        await faqApi.deleteCategory(id);
        showSuccess('Category deleted');
      } else if (type === 'topic') {
        await helpApi.deleteTopic(id);
        showSuccess('Help topic deleted');
      }
      setDeleteDialog({ open: false, type: null, id: null, title: '' });
      loadAllData();
    } catch (err) {
      setError(err?.message || 'Failed to delete item');
    } finally {
      setLoading(false);
    }
  };

  if (adminLoading) {
    return (
      <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg }}>
        <CircularProgress size={28} sx={{ color: T.primary }} />
      </Box>
    );
  }

  if (!admin) {
    return (
      <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg, color: T.textPrimary }}>
        <Typography sx={{ fontSize: 14, fontFamily: font }}>You are not authorized to access this page.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', background: T.bg, fontFamily: font }}>
      {/* ── Sticky Top Bar ── */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 10, background: T.bg, padding: '12px 12px 0' }}>
        <Box
          sx={{
            background: T.card,
            border: `0.5px solid ${T.borderSoft}`,
            borderRadius: '14px',
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" sx={{ padding: '12px 18px' }} spacing={1.5}>
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <Box sx={{ width: 34, height: 34, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.indigo.bg }}>
                <HelpIcon sx={{ fontSize: 18, color: C.indigo.text }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 15, fontWeight: 700, color: T.textPrimary }}>
                  Help & FAQ Management
                </Typography>
                <Typography sx={{ fontSize: 12, color: T.textMuted }}>
                  Manage frequently asked questions, help topics, categories, and mobile app support content
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center">
              <Button
                variant="outlined"
                startIcon={<RefreshIcon sx={{ fontSize: 15 }} />}
                onClick={loadAllData}
                disabled={loading}
                sx={btnGhostSx}
              >
                Refresh
              </Button>

              {activeTab === 0 && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                  onClick={() => handleOpenAddFaq()}
                  sx={btnPrimarySx}
                >
                  Add FAQ
                </Button>
              )}
              {activeTab === 1 && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                  onClick={handleOpenAddCat}
                  sx={btnPrimarySx}
                >
                  Add Category
                </Button>
              )}
              {activeTab === 2 && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                  onClick={handleOpenAddTopic}
                  sx={btnPrimarySx}
                >
                  Add Topic
                </Button>
              )}
            </Stack>
          </Stack>

          {/* Navigation Tabs */}
          <Box sx={{ px: 2, borderTop: `0.5px solid ${T.borderSoft}` }}>
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v)}
              sx={{
                minHeight: 44,
                '& .MuiTab-root': {
                  minHeight: 44,
                  fontSize: 13,
                  fontWeight: 600,
                  textTransform: 'none',
                  color: T.textSecondary,
                  '&.Mui-selected': { color: T.primary },
                },
                '& .MuiTabs-indicator': { backgroundColor: T.primary, height: 2 },
              }}
            >
              <Tab icon={<QuestionAnswerIcon sx={{ fontSize: 16, mr: 0.75 }} />} iconPosition="start" label={`FAQs (${stats.totalFaqs})`} />
              <Tab icon={<CategoryIcon sx={{ fontSize: 16, mr: 0.75 }} />} iconPosition="start" label={`Categories (${stats.totalCategories})`} />
              <Tab icon={<TopicIcon sx={{ fontSize: 16, mr: 0.75 }} />} iconPosition="start" label={`Help Topics (${stats.totalTopics})`} />
            </Tabs>
          </Box>
        </Box>
      </Box>

      {/* ── Main Container ── */}
      <Box component="main" sx={{ padding: '20px 12px 48px' }}>
        {/* Alerts */}
        {error && (
          <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2, borderRadius: '8px', background: C.red.bg, color: C.red.text, border: `0.5px solid ${C.red.border}`, fontSize: 13 }}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 2, borderRadius: '8px', background: C.green.bg, color: C.green.text, border: `0.5px solid ${C.green.border}`, fontSize: 13 }}>
            {successMsg}
          </Alert>
        )}

        {/* ── Summary Stats ── */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, p: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.indigo.bg }}>
                  <QuestionAnswerIcon sx={{ fontSize: 20, color: C.indigo.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.totalFaqs}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Total FAQs</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, p: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.green.bg }}>
                  <CheckCircleIcon sx={{ fontSize: 20, color: C.green.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.activeFaqs}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Active in App</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, p: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.amber.bg }}>
                  <CategoryIcon sx={{ fontSize: 20, color: C.amber.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.totalCategories}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>FAQ Categories</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, p: 2 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.purple.bg }}>
                  <TopicIcon sx={{ fontSize: 20, color: C.purple.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.totalTopics}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Help Guides</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>
        </Grid>

        {/* ══════════════════════════════════════════════════════════════════════════
            TAB 0: FAQs & QUESTIONS
        ══════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 0 && (
          <Stack spacing={2}>
            {/* Filter Toolbar */}
            <Card sx={cardSx}>
              <CardContent sx={{ p: '14px 18px !important' }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between">
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ flex: 1 }}>
                    <TextField
                      size="small"
                      placeholder="Search questions, answers, or tags..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                      sx={{ ...fieldSx, flex: 1, maxWidth: 360 }}
                    />

                    {/* Category Filter Select */}
                    <FormControl size="small" sx={{ minWidth: 180, ...fieldSx }}>
                      <InputLabel sx={{ fontSize: 12.5 }}>Filter by Category</InputLabel>
                      <Select
                        value={selectedCategoryFilter}
                        onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                        label="Filter by Category"
                      >
                        <MenuItem value="all">All Categories</MenuItem>
                        {categories.map((c) => (
                          <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Stack>

                  {/* Status Toggle Tabs */}
                  <Stack direction="row" spacing={0.5} sx={{ background: T.cardSoft, p: 0.5, borderRadius: '8px', border: `0.5px solid ${T.borderSoft}` }}>
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'active', label: 'Active' },
                      { id: 'inactive', label: 'Inactive' },
                    ].map((tab) => (
                      <Button
                        key={tab.id}
                        size="small"
                        onClick={() => setStatusFilter(tab.id)}
                        sx={{
                          fontSize: 12,
                          textTransform: 'none',
                          px: 1.5,
                          py: 0.3,
                          borderRadius: '6px',
                          fontWeight: statusFilter === tab.id ? 600 : 500,
                          background: statusFilter === tab.id ? '#fff' : 'transparent',
                          color: statusFilter === tab.id ? T.primary : T.textSecondary,
                          boxShadow: statusFilter === tab.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        }}
                      >
                        {tab.label}
                      </Button>
                    ))}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>

            {/* FAQs List grouped by category */}
            {loading && categoriesWithFaqs.length === 0 ? (
              <Box display="flex" justifyContent="center" py={6}>
                <CircularProgress size={28} sx={{ color: T.primary }} />
              </Box>
            ) : filteredFaqs.length === 0 ? (
              <Card sx={cardSx}>
                <CardContent sx={{ textAlign: 'center', py: 6 }}>
                  <QuestionAnswerIcon sx={{ fontSize: 40, color: '#d1d5db', mb: 1.5 }} />
                  <Typography sx={{ fontSize: 14, fontWeight: 600, color: T.textPrimary, mb: 0.5 }}>
                    {searchTerm || statusFilter !== 'all' || selectedCategoryFilter !== 'all'
                      ? 'No matching questions found'
                      : 'No questions added yet'}
                  </Typography>
                  <Typography sx={{ fontSize: 12.5, color: T.textMuted, mb: 2 }}>
                    {searchTerm ? 'Try adjusting your search criteria.' : 'Create FAQs to help employees find answers quickly.'}
                  </Typography>
                  <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 16 }} />} onClick={() => handleOpenAddFaq()} sx={btnPrimarySx}>
                    Add First Question
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Stack spacing={1.5}>
                {categoriesWithFaqs
                  .filter((cat) => selectedCategoryFilter === 'all' || cat._id === selectedCategoryFilter)
                  .map((cat) => {
                    const catFaqs = (cat.faqs || []).filter((f) => {
                      if (statusFilter === 'active' && !f.isActive) return false;
                      if (statusFilter === 'inactive' && f.isActive) return false;
                      if (searchTerm.trim()) {
                        const q = searchTerm.toLowerCase();
                        return (
                          f.question?.toLowerCase().includes(q) ||
                          f.answer?.toLowerCase().includes(q) ||
                          (Array.isArray(f.tags) && f.tags.some((t) => t.toLowerCase().includes(q)))
                        );
                      }
                      return true;
                    });

                    if (catFaqs.length === 0 && (searchTerm || statusFilter !== 'all' || selectedCategoryFilter !== 'all')) {
                      return null;
                    }

                    return (
                      <Card key={cat._id} sx={cardSx}>
                        {/* Category Section Header */}
                        <Box sx={{ p: '14px 18px', background: T.cardSoft, borderBottom: `0.5px solid ${T.borderSoft}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Stack direction="row" alignItems="center" spacing={1.25}>
                            <Box sx={{ width: 28, height: 28, borderRadius: '6px', background: C.indigo.bg, color: C.indigo.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <CategoryIcon sx={{ fontSize: 15 }} />
                            </Box>
                            <Box>
                              <Typography sx={{ fontSize: 14, fontWeight: 700, color: T.textPrimary }}>
                                {cat.name}
                              </Typography>
                              {cat.description && (
                                <Typography sx={{ fontSize: 11.5, color: T.textMuted }}>
                                  {cat.description}
                                </Typography>
                              )}
                            </Box>
                          </Stack>

                          <Stack direction="row" spacing={1} alignItems="center">
                            <Chip label={`${catFaqs.length} FAQs`} size="small" sx={{ ...badgeSx(C.slate), fontFamily: mono }} />
                            <Button
                              size="small"
                              startIcon={<AddIcon sx={{ fontSize: 14 }} />}
                              onClick={() => handleOpenAddFaq(cat._id)}
                              sx={{ ...btnGhostSx, py: 0.4, px: 1.25, fontSize: 11.5 }}
                            >
                              Add Q&A
                            </Button>
                          </Stack>
                        </Box>

                        {/* Accordion List of FAQs in this Category */}
                        <Box sx={{ p: 1 }}>
                          {catFaqs.length === 0 ? (
                            <Box sx={{ p: 3, textAlign: 'center', color: T.textMuted }}>
                              <Typography sx={{ fontSize: 12.5 }}>No questions in this category yet.</Typography>
                            </Box>
                          ) : (
                            catFaqs.map((faq, idx) => (
                              <Accordion
                                key={faq._id}
                                disableGutters
                                elevation={0}
                                sx={{
                                  border: `0.5px solid ${T.borderSoft}`,
                                  borderRadius: '8px !important',
                                  mb: 1,
                                  '&:before': { display: 'none' },
                                }}
                              >
                                <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ fontSize: 18 }} />}>
                                  <Stack direction="row" alignItems="center" spacing={1.5} sx={{ width: '100%', pr: 1 }}>
                                    <Chip
                                      label={`#${idx + 1}`}
                                      size="small"
                                      sx={{ ...badgeSx(C.slate), fontFamily: mono, fontSize: 10, height: 20 }}
                                    />

                                    <Typography sx={{ flex: 1, fontWeight: 600, fontSize: 13, color: T.textPrimary }}>
                                      {faq.question}
                                    </Typography>

                                    {/* Active Status Badge */}
                                    <Chip
                                      label={faq.isActive ? 'Active' : 'Inactive'}
                                      size="small"
                                      sx={{
                                        ...badgeSx(faq.isActive ? C.green : C.red),
                                        cursor: 'pointer',
                                      }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleFaqStatus(faq);
                                      }}
                                    />

                                    {faq.language && faq.language !== 'en' && (
                                      <Chip
                                        icon={<TranslateIcon sx={{ fontSize: 11 }} />}
                                        label={faq.language.toUpperCase()}
                                        size="small"
                                        sx={{ ...badgeSx(C.blue), fontSize: 10 }}
                                      />
                                    )}
                                  </Stack>
                                </AccordionSummary>

                                <AccordionDetails sx={{ pt: 0, pb: 2, px: 2, borderTop: `0.5px solid ${T.borderSoft}` }}>
                                  <Box sx={{ mt: 1.5, p: 1.5, background: T.cardSoft, borderRadius: '8px', border: `0.5px solid ${T.borderSoft}` }}>
                                    <Typography sx={{ fontSize: 13, color: T.textSecondary, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                      {faq.answer}
                                    </Typography>
                                  </Box>

                                  {/* Tags & Action Buttons */}
                                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.75 }} flexWrap="wrap" gap={1}>
                                    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                                      {Array.isArray(faq.tags) && faq.tags.length > 0 && (
                                        <>
                                          <TagIcon sx={{ fontSize: 13, color: T.textMuted }} />
                                          {faq.tags.map((t, i) => (
                                            <Chip key={i} label={t} size="small" sx={{ ...badgeSx(C.slate), height: 18, fontSize: 10 }} />
                                          ))}
                                        </>
                                      )}
                                    </Stack>

                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                      <Tooltip title="Move Up">
                                        <span>
                                          <IconButton
                                            size="small"
                                            disabled={idx === 0}
                                            onClick={() => handleMoveFaq(cat, idx, 'up')}
                                            sx={{ width: 28, height: 28, borderRadius: '6px' }}
                                          >
                                            <ArrowUpwardIcon sx={{ fontSize: 14 }} />
                                          </IconButton>
                                        </span>
                                      </Tooltip>

                                      <Tooltip title="Move Down">
                                        <span>
                                          <IconButton
                                            size="small"
                                            disabled={idx === catFaqs.length - 1}
                                            onClick={() => handleMoveFaq(cat, idx, 'down')}
                                            sx={{ width: 28, height: 28, borderRadius: '6px' }}
                                          >
                                            <ArrowDownwardIcon sx={{ fontSize: 14 }} />
                                          </IconButton>
                                        </span>
                                      </Tooltip>

                                      <Tooltip title="Edit FAQ">
                                        <IconButton
                                          size="small"
                                          onClick={() => handleOpenEditFaq({ ...faq, categoryId: cat._id })}
                                          sx={{ width: 28, height: 28, borderRadius: '6px', background: C.blue.bg, color: C.blue.text }}
                                        >
                                          <EditIcon sx={{ fontSize: 13 }} />
                                        </IconButton>
                                      </Tooltip>

                                      <Tooltip title="Delete FAQ">
                                        <IconButton
                                          size="small"
                                          onClick={() => confirmDelete('faq', faq._id, faq.question)}
                                          sx={{ width: 28, height: 28, borderRadius: '6px', background: C.red.bg, color: C.red.text }}
                                        >
                                          <DeleteIcon sx={{ fontSize: 13 }} />
                                        </IconButton>
                                      </Tooltip>
                                    </Stack>
                                  </Stack>
                                </AccordionDetails>
                              </Accordion>
                            ))
                          )}
                        </Box>
                      </Card>
                    );
                  })}
              </Stack>
            )}
          </Stack>
        )}

        {/* ══════════════════════════════════════════════════════════════════════════
            TAB 1: CATEGORIES
        ══════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 1 && (
          <Card sx={cardSx}>
            <CardContent sx={{ p: '18px !important' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography sx={{ fontSize: 15, fontWeight: 700, color: T.textPrimary }}>
                    FAQ Categories ({categories.length})
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted }}>
                    Categories organize questions displayed on the mobile FAQ screen
                  </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 16 }} />} onClick={handleOpenAddCat} sx={btnPrimarySx}>
                  Add Category
                </Button>
              </Stack>

              {categories.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <CategoryIcon sx={{ fontSize: 40, color: '#d1d5db', mb: 1.5 }} />
                  <Typography sx={{ fontSize: 13.5, color: T.textPrimary, mb: 0.5, fontWeight: 600 }}>No categories yet</Typography>
                  <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 16 }} />} onClick={handleOpenAddCat} sx={btnPrimarySx}>
                    Create First Category
                  </Button>
                </Box>
              ) : (
                <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '10px', border: `0.5px solid ${T.borderSoft}`, background: 'transparent' }}>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ background: T.cardSoft }}>
                        {['Order', 'Category Name', 'Description', 'Questions Count', 'Actions'].map((h, i) => (
                          <TableCell
                            key={i}
                            align={i === 4 ? 'right' : 'left'}
                            sx={{ color: T.textMuted, fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: `0.5px solid ${T.borderSoft}`, py: 1.5 }}
                          >
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {categories.map((cat, idx) => {
                        const matchedCat = categoriesWithFaqs.find((c) => c._id === cat._id);
                        const count = matchedCat ? (matchedCat.faqs || []).length : 0;
                        return (
                          <TableRow key={cat._id} hover sx={{ '& td': { borderBottom: `0.5px solid ${T.borderSoft}`, py: 1.5 } }}>
                            <TableCell>
                              <Typography sx={{ fontFamily: mono, fontSize: 12, fontWeight: 600, color: T.textSecondary }}>
                                #{cat.order ?? idx}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography sx={{ fontWeight: 600, fontSize: 13.5, color: T.textPrimary }}>
                                {cat.name}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography sx={{ fontSize: 12.5, color: T.textSecondary, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {cat.description || '—'}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip label={`${count} FAQs`} size="small" sx={{ ...badgeSx(count > 0 ? C.indigo : C.slate), fontFamily: mono }} />
                            </TableCell>
                            <TableCell align="right">
                              <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                                <IconButton
                                  size="small"
                                  onClick={() => handleOpenEditCat(cat)}
                                  sx={{ width: 28, height: 28, borderRadius: '6px', background: C.blue.bg, color: C.blue.text }}
                                >
                                  <EditIcon sx={{ fontSize: 13 }} />
                                </IconButton>
                                <IconButton
                                  size="small"
                                  onClick={() => confirmDelete('category', cat._id, cat.name)}
                                  sx={{ width: 28, height: 28, borderRadius: '6px', background: C.red.bg, color: C.red.text }}
                                >
                                  <DeleteIcon sx={{ fontSize: 13 }} />
                                </IconButton>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        )}

        {/* ══════════════════════════════════════════════════════════════════════════
            TAB 2: HELP TOPICS
        ══════════════════════════════════════════════════════════════════════════ */}
        {activeTab === 2 && (
          <Card sx={cardSx}>
            <CardContent sx={{ p: '18px !important' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography sx={{ fontSize: 15, fontWeight: 700, color: T.textPrimary }}>
                    Help Guides & Topics ({helpTopics.length})
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted }}>
                    Popular support topics and guide categories displayed in the employee support center
                  </Typography>
                </Box>
                <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 16 }} />} onClick={handleOpenAddTopic} sx={btnPrimarySx}>
                  Add Topic
                </Button>
              </Stack>

              {helpTopics.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <TopicIcon sx={{ fontSize: 40, color: '#d1d5db', mb: 1.5 }} />
                  <Typography sx={{ fontSize: 13.5, color: T.textPrimary, mb: 0.5, fontWeight: 600 }}>No help topics yet</Typography>
                  <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 16 }} />} onClick={handleOpenAddTopic} sx={btnPrimarySx}>
                    Create First Topic
                  </Button>
                </Box>
              ) : (
                <Grid container spacing={2}>
                  {helpTopics.map((topic) => (
                    <Grid item xs={12} sm={6} md={4} key={topic._id}>
                      <Box sx={{ p: 2, borderRadius: '10px', background: T.cardSoft, border: `0.5px solid ${T.borderSoft}`, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <Box>
                          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                            <Box sx={{ width: 32, height: 32, borderRadius: '8px', background: C.purple.bg, color: C.purple.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <TopicIcon sx={{ fontSize: 16 }} />
                            </Box>
                            <Box>
                              <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: T.textPrimary }}>
                                {topic.title}
                              </Typography>
                              <Typography sx={{ fontSize: 10.5, color: T.textMuted, fontFamily: mono }}>
                                Icon: {topic.icon || 'help'}
                              </Typography>
                            </Box>
                          </Stack>
                          {topic.description && (
                            <Typography sx={{ fontSize: 12, color: T.textSecondary, lineHeight: 1.5, mt: 0.5 }}>
                              {topic.description}
                            </Typography>
                          )}
                        </Box>

                        <Stack direction="row" spacing={0.5} justifyContent="flex-end" sx={{ mt: 1.5, pt: 1, borderTop: `0.5px solid ${T.borderSoft}` }}>
                          <IconButton
                            size="small"
                            onClick={() => handleOpenEditTopic(topic)}
                            sx={{ width: 28, height: 28, borderRadius: '6px', background: C.blue.bg, color: C.blue.text }}
                          >
                            <EditIcon sx={{ fontSize: 13 }} />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => confirmDelete('topic', topic._id, topic.title)}
                            sx={{ width: 28, height: 28, borderRadius: '6px', background: C.red.bg, color: C.red.text }}
                          >
                            <DeleteIcon sx={{ fontSize: 13 }} />
                          </IconButton>
                        </Stack>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              )}
            </CardContent>
          </Card>
        )}
      </Box>

      {/* ── Add / Edit FAQ Dialog ── */}
      <Dialog
        open={faqDialogOpen}
        onClose={() => setFaqDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}` } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 16, borderBottom: `0.5px solid ${T.borderSoft}`, pb: 2 }}>
          {editingFaq ? 'Edit FAQ Question' : 'Add New FAQ Question'}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Stack spacing={2.25}>
            <FormControl fullWidth size="small">
              <InputLabel sx={{ fontSize: 13 }}>Category *</InputLabel>
              <Select
                value={faqForm.category}
                onChange={(e) => setFaqForm((prev) => ({ ...prev, category: e.target.value }))}
                label="Category *"
              >
                {categories.map((c) => (
                  <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              size="small"
              label="Question *"
              value={faqForm.question}
              onChange={(e) => setFaqForm((prev) => ({ ...prev, question: e.target.value }))}
              placeholder="e.g. How do I request a leave of absence?"
              sx={fieldSx}
            />

            <TextField
              fullWidth
              size="small"
              label="Answer *"
              value={faqForm.answer}
              onChange={(e) => setFaqForm((prev) => ({ ...prev, answer: e.target.value }))}
              multiline
              rows={4}
              placeholder="Provide a clear, detailed answer..."
              sx={fieldSx}
            />

            <Grid container spacing={2}>
              <Grid item xs={12} sm={8}>
                <TextField
                  fullWidth
                  size="small"
                  label="Tags (comma-separated)"
                  value={faqForm.tags}
                  onChange={(e) => setFaqForm((prev) => ({ ...prev, tags: e.target.value }))}
                  placeholder="leave, attendance, hr"
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small">
                  <InputLabel sx={{ fontSize: 13 }}>Language</InputLabel>
                  <Select
                    value={faqForm.language}
                    onChange={(e) => setFaqForm((prev) => ({ ...prev, language: e.target.value }))}
                    label="Language"
                  >
                    {LANGUAGES.map((l) => (
                      <MenuItem key={l.value} value={l.value}>{l.label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {editingFaq && (
              <FormControlLabel
                control={
                  <Switch
                    checked={faqForm.isActive}
                    onChange={(e) => setFaqForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                    color="primary"
                  />
                }
                label={<Typography sx={{ fontSize: 13, fontWeight: 500 }}>Active in Mobile App</Typography>}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: `0.5px solid ${T.borderSoft}` }}>
          <Button onClick={() => setFaqDialogOpen(false)} sx={{ color: T.textSecondary, textTransform: 'none', fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button onClick={handleSaveFaq} variant="contained" disabled={loading} sx={btnPrimarySx}>
            {loading ? 'Saving...' : editingFaq ? 'Update FAQ' : 'Create FAQ'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Add / Edit Category Dialog ── */}
      <Dialog
        open={catDialogOpen}
        onClose={() => setCatDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}` } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 16, borderBottom: `0.5px solid ${T.borderSoft}`, pb: 2 }}>
          {editingCat ? 'Edit Category' : 'Add FAQ Category'}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Stack spacing={2.25}>
            <TextField
              fullWidth
              size="small"
              label="Category Name *"
              value={catForm.name}
              onChange={(e) => setCatForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Leave & Attendance"
              sx={fieldSx}
            />
            <TextField
              fullWidth
              size="small"
              label="Description"
              value={catForm.description}
              onChange={(e) => setCatForm((prev) => ({ ...prev, description: e.target.value }))}
              multiline
              rows={2}
              placeholder="Brief description for mobile users"
              sx={fieldSx}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Display Order"
              value={catForm.order}
              onChange={(e) => setCatForm((prev) => ({ ...prev, order: e.target.value }))}
              sx={fieldSx}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: `0.5px solid ${T.borderSoft}` }}>
          <Button onClick={() => setCatDialogOpen(false)} sx={{ color: T.textSecondary, textTransform: 'none', fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button onClick={handleSaveCategory} variant="contained" disabled={loading} sx={btnPrimarySx}>
            {loading ? 'Saving...' : editingCat ? 'Update Category' : 'Create Category'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Add / Edit Help Topic Dialog ── */}
      <Dialog
        open={topicDialogOpen}
        onClose={() => setTopicDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}` } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 16, borderBottom: `0.5px solid ${T.borderSoft}`, pb: 2 }}>
          {editingTopic ? 'Edit Help Topic' : 'Add Help Topic'}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Stack spacing={2.25}>
            <TextField
              fullWidth
              size="small"
              label="Topic Title *"
              value={topicForm.title}
              onChange={(e) => setTopicForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Technical Support"
              sx={fieldSx}
            />
            <TextField
              fullWidth
              size="small"
              label="Icon Identifier"
              value={topicForm.icon}
              onChange={(e) => setTopicForm((prev) => ({ ...prev, icon: e.target.value }))}
              placeholder="help, payment, schedule, computer"
              sx={fieldSx}
            />
            <TextField
              fullWidth
              size="small"
              label="Description"
              value={topicForm.description}
              onChange={(e) => setTopicForm((prev) => ({ ...prev, description: e.target.value }))}
              multiline
              rows={2}
              placeholder="Help topic overview"
              sx={fieldSx}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: `0.5px solid ${T.borderSoft}` }}>
          <Button onClick={() => setTopicDialogOpen(false)} sx={{ color: T.textSecondary, textTransform: 'none', fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button onClick={handleSaveTopic} variant="contained" disabled={loading} sx={btnPrimarySx}>
            {loading ? 'Saving...' : editingTopic ? 'Update Topic' : 'Create Topic'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: null, id: null, title: '' })}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}` } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 15.5 }}>
          Confirm Delete
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13, color: T.textSecondary }}>
            Are you sure you want to delete <strong>"{deleteDialog.title}"</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: `0.5px solid ${T.borderSoft}` }}>
          <Button onClick={() => setDeleteDialog({ open: false, type: null, id: null, title: '' })} sx={{ color: T.textSecondary, textTransform: 'none', fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button
            onClick={executeDelete}
            variant="contained"
            disabled={loading}
            sx={{ ...btnPrimarySx, background: C.red.text, '&:hover': { background: '#991b1b' } }}
          >
            {loading ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default HelpFaqManagement;
