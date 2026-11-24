// src/admin/screen/DepartmentManager.js
import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Stack, Button, TextField, Select, FormControl, InputLabel, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Chip,
  Card, CardContent, Paper, Grid, Tooltip,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Business as BusinessIcon,
  Groups as GroupsIcon, Code as CodeIcon, Description as DescriptionIcon,
  Refresh as RefreshIcon, Search as SearchIcon, CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon, Visibility as VisibilityIcon, SwapHoriz as SwapHorizIcon,
  LocationOn as LocationOnIcon, Email as EmailIcon, AttachMoney as AttachMoneyIcon,
} from '@mui/icons-material';
import { AdminContext } from '../context/AdminContext';
import { DepartmentsApi, EmployeesApi } from '../api';
import { COLORS, PAGE_BG, CARD_BG, PRIMARY, font, mono } from '../designSystem';

// ─── Design tokens (flat/minimal, matches shared design system) ────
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

const badgeSx = (tone) => ({
  borderRadius: '6px',
  fontWeight: 500,
  fontSize: 10.5,
  height: 22,
  background: tone.bg,
  color: tone.text,
  border: `0.5px solid ${tone.border}`,
  '& .MuiChip-icon': { color: tone.text, marginLeft: '6px' },
});

const DepartmentManager = () => {
  const navigate = useNavigate();
  const { admin, loading: adminLoading = false } = useContext(AdminContext) || {};

  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    head: '',
    location: 'Main Office',
    contactEmail: '',
    budget: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, totalStaff: 0 });

  // Transfer modal states
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferSourceDept, setTransferSourceDept] = useState(null);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferring, setTransferring] = useState(false);

  const fetchDepartments = async () => {
    if (!admin) return;
    setLoading(true);
    setError('');
    try {
      const response = await DepartmentsApi.getAll('all');
      const depts = response?.departments || [];
      setDepartments(depts);
      const active = depts.filter((d) => d.isActive).length;
      const inactive = depts.filter((d) => !d.isActive).length;
      const totalStaff = depts.reduce((sum, d) => sum + (d.employeeCount || 0), 0);
      setStats({ total: depts.length, active, inactive, totalStaff });
    } catch (err) {
      setError(err?.message || 'Failed to fetch departments');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res?.success && Array.isArray(res.employees)) {
        setEmployees(res.employees);
      }
    } catch (err) {
      console.error('Failed to fetch employees for department head dropdown:', err);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const response = await DepartmentsApi.create(formData);
      if (response?.data?.department) {
        setSuccessMsg('Department created successfully');
        resetForm();
        setShowForm(false);
        fetchDepartments();
      } else {
        setError(response?.message || 'Failed to create department');
      }
    } catch (err) {
      setError(err?.message || 'Failed to create department');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingDepartment) return;
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const response = await DepartmentsApi.update(editingDepartment._id, formData);
      if (response?.data?.department) {
        setSuccessMsg('Department updated successfully');
        resetForm();
        setEditingDepartment(null);
        setShowForm(false);
        fetchDepartments();
      } else {
        setError(response?.message || 'Failed to update department');
      }
    } catch (err) {
      setError(err?.message || 'Failed to update department');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this department? This action cannot be undone.')) return;
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await DepartmentsApi.delete(id);
      if (res?.success) {
        setSuccessMsg('Department deleted successfully');
        fetchDepartments();
      } else {
        setError(res?.message || 'Failed to delete department');
      }
    } catch (err) {
      setError(err?.message || 'Failed to delete department');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (deptId) => {
    setLoading(true);
    setError('');
    try {
      const response = await DepartmentsApi.toggleStatus(deptId);
      if (response?.data?.department) {
        setSuccessMsg(response?.message || 'Status updated');
        fetchDepartments();
      } else {
        setError(response?.message || 'Failed to toggle status');
      }
    } catch (err) {
      setError(err?.message || 'Failed to change department status');
    } finally {
      setLoading(false);
    }
  };

  const openTransferModal = (dept) => {
    setTransferSourceDept(dept);
    setTransferTargetId('');
    setTransferModalOpen(true);
  };

  const handleTransfer = async () => {
    if (!transferSourceDept || !transferTargetId) return;
    setTransferring(true);
    setError('');
    try {
      const res = await DepartmentsApi.transferEmployees(transferSourceDept._id, transferTargetId);
      if (res?.success) {
        setSuccessMsg(res.message || 'Employees transferred successfully');
        setTransferModalOpen(false);
        fetchDepartments();
      } else {
        setError(res?.message || 'Failed to transfer employees');
      }
    } catch (err) {
      setError(err?.message || 'Error transferring employees');
    } finally {
      setTransferring(false);
    }
  };

  const handleEdit = (department) => {
    if (!department) return;
    setEditingDepartment(department);
    setFormData({
      name: department.name || '',
      code: department.code || '',
      description: department.description || '',
      head: department.head?._id || '',
      location: department.location || 'Main Office',
      contactEmail: department.contactEmail || '',
      budget: department.budget || 0,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      head: '',
      location: 'Main Office',
      contactEmail: '',
      budget: 0,
    });
    setEditingDepartment(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesSearch =
      dept?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dept?.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dept?.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dept?.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (dept?.head && `${dept.head.firstName} ${dept.head.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (statusFilter === 'active') return dept.isActive;
    if (statusFilter === 'inactive') return !dept.isActive;
    return true;
  });

  useEffect(() => {
    if (admin) {
      fetchDepartments();
      fetchEmployees();
    }
  }, [admin]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(''), 3500);
    return () => clearTimeout(timer);
  }, [successMsg]);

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
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ padding: '12px 18px' }}>
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <Box sx={{ width: 32, height: 32, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.blue.bg }}>
                <BusinessIcon sx={{ fontSize: 18, color: COLORS.blue.text }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 15, fontWeight: 700, color: T.textPrimary }}>Department Management</Typography>
                <Typography sx={{ fontSize: 12, color: T.textMuted }}>Structure company units, assign leadership, and manage employee allocations</Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={() => { resetForm(); setShowForm(true); }}
                sx={btnPrimarySx}
              >
                Add Department
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Box>

      <Box component="main" sx={{ padding: '20px 12px 48px' }}>
        {/* Stats Grid */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, padding: '16px 18px' }}>
              <Stack direction="row" alignItems="center" spacing={1.75}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.blue.bg }}>
                  <BusinessIcon sx={{ fontSize: 20, color: COLORS.blue.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.total}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Total Departments</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, padding: '16px 18px' }}>
              <Stack direction="row" alignItems="center" spacing={1.75}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.green.bg }}>
                  <CheckCircleIcon sx={{ fontSize: 20, color: COLORS.green.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.active}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Active Units</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, padding: '16px 18px' }}>
              <Stack direction="row" alignItems="center" spacing={1.75}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.amber.bg }}>
                  <CancelIcon sx={{ fontSize: 20, color: COLORS.amber.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.inactive}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Inactive Units</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ ...cardSx, padding: '16px 18px' }}>
              <Stack direction="row" alignItems="center" spacing={1.75}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.purple.bg }}>
                  <GroupsIcon sx={{ fontSize: 20, color: COLORS.purple.text }} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 22, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>{stats.totalStaff}</Typography>
                  <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.4 }}>Assigned Staff</Typography>
                </Box>
              </Stack>
            </Card>
          </Grid>
        </Grid>

        {/* Toolbar & Filters */}
        <Card sx={{ ...cardSx, mb: 2 }}>
          <CardContent sx={{ padding: '14px 18px !important' }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between">
              <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1 }}>
                <TextField
                  size="small"
                  placeholder="Search by name, code, leader, or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                  sx={{ ...fieldSx, flex: 1, maxWidth: 380 }}
                />

                {/* Status Filter Tabs */}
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
                        py: 0.4,
                        borderRadius: '6px',
                        fontWeight: statusFilter === tab.id ? 600 : 500,
                        background: statusFilter === tab.id ? '#fff' : 'transparent',
                        color: statusFilter === tab.id ? T.primary : T.textSecondary,
                        boxShadow: statusFilter === tab.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        '&:hover': { background: statusFilter === tab.id ? '#fff' : 'rgba(0,0,0,0.03)' },
                      }}
                    >
                      {tab.label}
                    </Button>
                  ))}
                </Stack>
              </Stack>

              <Stack direction="row" spacing={1}>
                <Button variant="outlined" startIcon={<RefreshIcon sx={{ fontSize: 15 }} />} onClick={fetchDepartments} disabled={loading} sx={btnGhostSx}>
                  Refresh
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Alerts */}
        {error && (
          <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2, borderRadius: '8px', background: COLORS.red.bg, color: COLORS.red.text, border: `0.5px solid ${COLORS.red.border}`, fontSize: 13, '& .MuiAlert-icon': { color: COLORS.red.text } }}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 2, borderRadius: '8px', background: COLORS.green.bg, color: COLORS.green.text, border: `0.5px solid ${COLORS.green.border}`, fontSize: 13, '& .MuiAlert-icon': { color: COLORS.green.text } }}>
            {successMsg}
          </Alert>
        )}

        {/* Departments Table */}
        <Card sx={cardSx}>
          <CardContent sx={{ padding: '18px !important' }}>
            {loading ? (
              <Box display="flex" justifyContent="center" alignItems="center" py={6}>
                <CircularProgress size={28} sx={{ color: T.primary }} />
              </Box>
            ) : filteredDepartments.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <BusinessIcon sx={{ fontSize: 40, color: '#d1d5db', mb: 1.5 }} />
                <Typography sx={{ fontSize: 13.5, color: T.textPrimary, mb: 0.5, fontWeight: 600 }}>
                  {searchTerm || statusFilter !== 'all' ? 'No matching departments' : 'No departments yet'}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: T.textMuted, mb: 2.5 }}>
                  {searchTerm || statusFilter !== 'all' ? 'Try adjusting your search or filters.' : 'Get started by creating your first department.'}
                </Typography>
                {!searchTerm && statusFilter === 'all' && (
                  <Button variant="contained" startIcon={<AddIcon sx={{ fontSize: 16 }} />} onClick={() => setShowForm(true)} sx={btnPrimarySx}>
                    Create department
                  </Button>
                )}
              </Box>
            ) : (
              <>
                <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '10px', border: `0.5px solid ${T.borderSoft}`, background: 'transparent', overflow: 'hidden' }}>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ background: T.cardSoft }}>
                        {['Department', 'Code', 'Head of Department', 'Location', 'Staff Count', 'Status', 'Actions'].map((h, i) => (
                          <TableCell
                            key={i}
                            align={i === 6 ? 'right' : 'left'}
                            sx={{ color: T.textMuted, fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: `0.5px solid ${T.borderSoft}`, py: 1.5 }}
                          >
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredDepartments.map((dept) => (
                        <TableRow
                          key={dept._id}
                          hover
                          sx={{
                            '&:hover': { backgroundColor: T.hover },
                            '& td': { borderBottom: `0.5px solid ${T.borderSoft}`, py: 1.5, color: T.textPrimary },
                            '&:last-child td': { borderBottom: 'none' },
                          }}
                        >
                          {/* Department Name & Description */}
                          <TableCell>
                            <Stack
                              direction="row"
                              alignItems="center"
                              spacing={1.25}
                              sx={{ cursor: 'pointer' }}
                              onClick={() => navigate(`/admin/department/${dept._id}`)}
                            >
                              <Box sx={{ width: 34, height: 34, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.blue.bg, flexShrink: 0 }}>
                                <BusinessIcon sx={{ fontSize: 17, color: COLORS.blue.text }} />
                              </Box>
                              <Box>
                                <Typography sx={{ fontWeight: 600, fontSize: 13.5, color: T.primary, '&:hover': { textDecoration: 'underline' } }}>
                                  {dept.name || 'N/A'}
                                </Typography>
                                {dept.description && (
                                  <Typography sx={{ fontSize: 11.5, color: T.textMuted, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {dept.description}
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                          </TableCell>

                          {/* Code */}
                          <TableCell>
                            <Chip icon={<CodeIcon sx={{ fontSize: 13 }} />} label={dept.code || '—'} size="small" sx={{ ...badgeSx(COLORS.blue), fontFamily: mono }} />
                          </TableCell>

                          {/* Department Head */}
                          <TableCell>
                            {dept.head ? (
                              <Stack direction="row" alignItems="center" spacing={1}>
                                <Box
                                  sx={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: '50%',
                                    background: COLORS.purple.bg,
                                    color: COLORS.purple.text,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    fontSize: 11,
                                    fontFamily: mono,
                                  }}
                                >
                                  {dept.head.firstName?.[0] || 'H'}
                                </Box>
                                <Box>
                                  <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: T.textPrimary }}>
                                    {dept.head.firstName} {dept.head.lastName}
                                  </Typography>
                                  {dept.head.designation && (
                                    <Typography sx={{ fontSize: 11, color: T.textMuted }}>
                                      {dept.head.designation}
                                    </Typography>
                                  )}
                                </Box>
                              </Stack>
                            ) : (
                              <Chip label="Unassigned" size="small" sx={{ ...badgeSx(COLORS.slate), fontSize: 10 }} />
                            )}
                          </TableCell>

                          {/* Location */}
                          <TableCell>
                            <Stack direction="row" alignItems="center" spacing={0.5}>
                              <LocationOnIcon sx={{ fontSize: 14, color: T.textMuted }} />
                              <Typography sx={{ fontSize: 12.5, color: T.textSecondary }}>
                                {dept.location || 'Main Office'}
                              </Typography>
                            </Stack>
                          </TableCell>

                          {/* Staff Count */}
                          <TableCell>
                            <Stack direction="row" alignItems="center" spacing={0.75}>
                              <GroupsIcon sx={{ fontSize: 15, color: T.textMuted }} />
                              <Typography sx={{ fontWeight: 600, fontSize: 13, fontFamily: mono }}>
                                {dept.employeeCount || 0}
                              </Typography>
                              {dept.activeEmployeeCount !== undefined && dept.activeEmployeeCount !== dept.employeeCount && (
                                <Typography sx={{ fontSize: 11, color: T.textMuted }}>
                                  ({dept.activeEmployeeCount} active)
                                </Typography>
                              )}
                            </Stack>
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            <Chip
                              label={dept.isActive ? 'Active' : 'Inactive'}
                              size="small"
                              onClick={() => dept._id && handleToggleStatus(dept._id)}
                              sx={{ ...badgeSx(dept.isActive ? COLORS.green : COLORS.red), cursor: 'pointer' }}
                            />
                          </TableCell>

                          {/* Actions */}
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="View department roster">
                                <IconButton
                                  size="small"
                                  onClick={() => navigate(`/admin/department/${dept._id}`)}
                                  sx={{ background: T.cardSoft, color: T.textSecondary, width: 28, height: 28, borderRadius: '7px', '&:hover': { background: T.primary, color: '#fff' } }}
                                >
                                  <VisibilityIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                              </Tooltip>

                              {dept.employeeCount > 0 && (
                                <Tooltip title="Transfer employees to another department">
                                  <IconButton
                                    size="small"
                                    onClick={() => openTransferModal(dept)}
                                    sx={{ background: COLORS.amber.bg, color: COLORS.amber.text, width: 28, height: 28, borderRadius: '7px', '&:hover': { background: COLORS.amber.text, color: '#fff' } }}
                                  >
                                    <SwapHorizIcon sx={{ fontSize: 14 }} />
                                  </IconButton>
                                </Tooltip>
                              )}

                              <Tooltip title="Edit department">
                                <IconButton
                                  size="small"
                                  onClick={() => handleEdit(dept)}
                                  sx={{ background: COLORS.blue.bg, color: COLORS.blue.text, width: 28, height: 28, borderRadius: '7px', '&:hover': { background: COLORS.blue.text, color: '#fff' } }}
                                >
                                  <EditIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                              </Tooltip>

                              <Tooltip title={dept.employeeCount > 0 ? "Transfer staff before deleting" : "Delete department"}>
                                <span>
                                  <IconButton
                                    size="small"
                                    disabled={dept.employeeCount > 0}
                                    onClick={() => dept._id && handleDelete(dept._id)}
                                    sx={{
                                      background: dept.employeeCount > 0 ? T.borderSoft : COLORS.red.bg,
                                      color: dept.employeeCount > 0 ? T.textMuted : COLORS.red.text,
                                      width: 28,
                                      height: 28,
                                      borderRadius: '7px',
                                      '&:hover': { background: COLORS.red.text, color: '#fff' },
                                    }}
                                  >
                                    <DeleteIcon sx={{ fontSize: 14 }} />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
                  <Typography sx={{ color: T.textMuted, fontSize: 12.5 }}>
                    Showing <strong style={{ color: T.textSecondary }}>{filteredDepartments.length}</strong> of {departments.length} departments
                  </Typography>
                  {searchTerm && (
                    <Button size="small" onClick={() => setSearchTerm('')} sx={{ color: T.primary, textTransform: 'none', fontWeight: 600, fontSize: 12.5 }}>
                      Clear search
                    </Button>
                  )}
                </Stack>
              </>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* ── Create / Edit Department Dialog ── */}
      <Dialog
        open={showForm}
        onClose={() => { setShowForm(false); resetForm(); }}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}`, boxShadow: '0 16px 32px rgba(15,23,42,0.12)' } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 16, borderBottom: `0.5px solid ${T.borderSoft}`, pb: 2, display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box sx={{ width: 32, height: 32, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: editingDepartment ? COLORS.blue.bg : COLORS.green.bg }}>
            {editingDepartment ? <EditIcon sx={{ fontSize: 16, color: COLORS.blue.text }} /> : <AddIcon sx={{ fontSize: 16, color: COLORS.green.text }} />}
          </Box>
          {editingDepartment ? 'Edit Department' : 'Add New Department'}
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <Stack spacing={2.25}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={8}>
                <TextField
                  fullWidth
                  size="small"
                  label="Department Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. ENGINEERING"
                  InputProps={{ startAdornment: <BusinessIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Code"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  required
                  placeholder="ENG"
                  InputProps={{ startAdornment: <CodeIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              size="small"
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              multiline
              rows={2.5}
              placeholder="What does this department specialize in?"
              InputProps={{ startAdornment: <DescriptionIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17, alignSelf: 'flex-start', mt: 1.25 }} /> }}
              sx={fieldSx}
            />

            <FormControl fullWidth size="small">
              <InputLabel sx={{ color: T.textSecondary, fontSize: 13 }}>Department Head</InputLabel>
              <Select
                name="head"
                value={formData.head}
                onChange={handleInputChange}
                label="Department Head"
                sx={{
                  borderRadius: '8px', color: T.textPrimary, fontSize: 13,
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: T.border, borderWidth: '0.5px' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: T.primary },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: T.primary },
                }}
              >
                <MenuItem value="">Unassigned (None)</MenuItem>
                {employees.map((emp) => (
                  <MenuItem key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} {emp.designation ? `(${emp.designation})` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Location / Branch"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g. Headquarters, Floor 3"
                  InputProps={{ startAdornment: <LocationOnIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Contact Email"
                  name="contactEmail"
                  value={formData.contactEmail}
                  onChange={handleInputChange}
                  placeholder="dept@company.com"
                  InputProps={{ startAdornment: <EmailIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              size="small"
              type="number"
              label="Annual Budget ($)"
              name="budget"
              value={formData.budget}
              onChange={handleInputChange}
              InputProps={{ startAdornment: <AttachMoneyIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
              sx={fieldSx}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2.25, borderTop: `0.5px solid ${T.borderSoft}`, gap: 1 }}>
          <Button onClick={() => { setShowForm(false); resetForm(); }} sx={{ color: T.textSecondary, borderRadius: '8px', px: 2.5, textTransform: 'none', fontWeight: 500, fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button
            onClick={editingDepartment ? handleUpdate : handleCreate}
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={13} sx={{ color: '#fff' }} /> : null}
            sx={{ ...btnPrimarySx, minWidth: 150 }}
          >
            {loading ? 'Saving...' : editingDepartment ? 'Update Department' : 'Create Department'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Bulk Transfer Employees Dialog ── */}
      <Dialog
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}` } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 16, borderBottom: `0.5px solid ${T.borderSoft}`, pb: 2, display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box sx={{ width: 32, height: 32, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.amber.bg }}>
            <SwapHorizIcon sx={{ fontSize: 16, color: COLORS.amber.text }} />
          </Box>
          Transfer Employees
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          {transferSourceDept && (
            <Stack spacing={2}>
              <Box sx={{ p: 1.75, borderRadius: '8px', background: T.cardSoft, border: `0.5px solid ${T.borderSoft}` }}>
                <Typography sx={{ fontSize: 12, color: T.textMuted }}>Transferring from:</Typography>
                <Typography sx={{ fontSize: 14, fontWeight: 600, color: T.textPrimary, mt: 0.25 }}>
                  {transferSourceDept.name} ({transferSourceDept.code})
                </Typography>
                <Typography sx={{ fontSize: 12, color: T.textSecondary, mt: 0.5 }}>
                  Affects <strong>{transferSourceDept.employeeCount || 0}</strong> assigned employee(s).
                </Typography>
              </Box>

              <FormControl fullWidth size="small">
                <InputLabel sx={{ color: T.textSecondary, fontSize: 13 }}>Destination Department</InputLabel>
                <Select
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  label="Destination Department"
                  sx={{
                    borderRadius: '8px', color: T.textPrimary, fontSize: 13,
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: T.border, borderWidth: '0.5px' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: T.primary },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: T.primary },
                  }}
                >
                  {departments
                    .filter((d) => d.isActive && d._id !== transferSourceDept._id)
                    .map((d) => (
                      <MenuItem key={d._id} value={d._id}>
                        {d.name} ({d.code})
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: `0.5px solid ${T.borderSoft}`, gap: 1 }}>
          <Button onClick={() => setTransferModalOpen(false)} sx={{ color: T.textSecondary, borderRadius: '8px', textTransform: 'none', fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button
            onClick={handleTransfer}
            variant="contained"
            disabled={!transferTargetId || transferring}
            startIcon={transferring ? <CircularProgress size={13} sx={{ color: '#fff' }} /> : <SwapHorizIcon sx={{ fontSize: 15 }} />}
            sx={{ ...btnPrimarySx, background: COLORS.amber.text, '&:hover': { background: '#92400e' } }}
          >
            {transferring ? 'Transferring...' : 'Transfer Staff'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DepartmentManager;
