// src/admin/screen/DepartmentDetails.js
import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Stack, Button, TextField, Select, FormControl, InputLabel, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Chip,
  Card, CardContent, Paper, Grid, Tooltip, Avatar,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon, Edit as EditIcon, Business as BusinessIcon,
  Groups as GroupsIcon, Code as CodeIcon, Description as DescriptionIcon,
  Refresh as RefreshIcon, Search as SearchIcon, CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon, Person as PersonIcon, LocationOn as LocationOnIcon,
  Email as EmailIcon, Phone as PhoneIcon, AttachMoney as AttachMoneyIcon,
  Badge as BadgeIcon, CalendarMonth as CalendarMonthIcon,
} from '@mui/icons-material';
import { AdminContext } from '../context/AdminContext';
import { DepartmentsApi, EmployeesApi } from '../api';
import { COLORS, PAGE_BG, CARD_BG, PRIMARY, font, mono } from '../designSystem';

// ─── Design tokens (matches shared design system) ────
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

const DepartmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  // Data states
  const [department, setDepartment] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Search & filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'

  // Edit modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    code: '',
    description: '',
    head: '',
    location: '',
    contactEmail: '',
    budget: 0,
  });
  const [saving, setSaving] = useState(false);

  const fetchDepartmentDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await DepartmentsApi.getById(id);
      if (response?.success && response.department) {
        setDepartment(response.department);
        setEmployees(response.employees || []);
        setStats(response.stats || {});
      } else {
        setError(response?.message || 'Department not found');
      }
    } catch (err) {
      setError(err?.message || 'Failed to fetch department details');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res?.success && Array.isArray(res.employees)) {
        setAllEmployees(res.employees);
      }
    } catch (err) {
      console.error('Failed to fetch employee list:', err);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDepartmentDetails();
      fetchAllEmployees();
    }
  }, [id]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(''), 3500);
    return () => clearTimeout(timer);
  }, [successMsg]);

  const handleOpenEdit = () => {
    if (!department) return;
    setEditFormData({
      name: department.name || '',
      code: department.code || '',
      description: department.description || '',
      head: department.head?._id || '',
      location: department.location || 'Main Office',
      contactEmail: department.contactEmail || '',
      budget: department.budget || 0,
    });
    setEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await DepartmentsApi.update(id, editFormData);
      if (res?.data?.department) {
        setSuccessMsg('Department updated successfully');
        setEditModalOpen(false);
        fetchDepartmentDetails();
      } else {
        setError(res?.message || 'Failed to update department');
      }
    } catch (err) {
      setError(err?.message || 'Failed to update department');
    } finally {
      setSaving(false);
    }
  };

  // Filtered employees list
  const filteredEmployees = employees.filter((emp) => {
    const query = searchTerm.toLowerCase();
    const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase();
    const matchesSearch =
      fullName.includes(query) ||
      (emp.employeeId && emp.employeeId.toLowerCase().includes(query)) ||
      (emp.email && emp.email.toLowerCase().includes(query)) ||
      (emp.designation && emp.designation.toLowerCase().includes(query)) ||
      (emp.role && emp.role.toLowerCase().includes(query));

    if (!matchesSearch) return false;

    if (statusFilter === 'active') return emp.isActive;
    if (statusFilter === 'inactive') return !emp.isActive;
    return true;
  });

  if (adminLoading || (loading && !department)) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg }}>
        <CircularProgress size={30} sx={{ color: T.primary }} />
      </Box>
    );
  }

  if (error && !department) {
    return (
      <Box sx={{ minHeight: '100vh', p: 4, background: T.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <Alert severity="error" sx={{ mb: 2, maxWidth: 500 }}>
          {error}
        </Alert>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin/department')} sx={btnGhostSx}>
          Back to Departments
        </Button>
      </Box>
    );
  }

  if (!department) return null;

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
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <IconButton
                size="small"
                onClick={() => navigate('/admin/department')}
                sx={{
                  border: `0.5px solid ${T.border}`,
                  borderRadius: '8px',
                  width: 32,
                  height: 32,
                  background: '#fff',
                  '&:hover': { background: T.cardSoft },
                }}
              >
                <ArrowBackIcon sx={{ fontSize: 16, color: T.textPrimary }} />
              </IconButton>

              <Box sx={{ width: 34, height: 34, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.blue.bg }}>
                <BusinessIcon sx={{ fontSize: 18, color: COLORS.blue.text }} />
              </Box>

              <Box>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography sx={{ fontSize: 16, fontWeight: 700, color: T.textPrimary }}>
                    {department.name}
                  </Typography>
                  <Chip
                    icon={<CodeIcon sx={{ fontSize: 13 }} />}
                    label={department.code}
                    size="small"
                    sx={{ ...badgeSx(COLORS.blue), fontFamily: mono }}
                  />
                  <Chip
                    label={department.isActive ? 'Active' : 'Inactive'}
                    size="small"
                    sx={badgeSx(department.isActive ? COLORS.green : COLORS.red)}
                  />
                </Stack>
                <Typography sx={{ fontSize: 12, color: T.textMuted }}>
                  Department overview, leadership, and staff directory
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon sx={{ fontSize: 15 }} />}
                onClick={fetchDepartmentDetails}
                disabled={loading}
                sx={btnGhostSx}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                onClick={handleOpenEdit}
                sx={btnPrimarySx}
              >
                Edit Department
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Box>

      {/* ── Main Content Area ── */}
      <Box component="main" sx={{ padding: '20px 12px 48px' }}>
        {error && (
          <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2, borderRadius: '8px', background: COLORS.red.bg, color: COLORS.red.text, border: `0.5px solid ${COLORS.red.border}`, fontSize: 13 }}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 2, borderRadius: '8px', background: COLORS.green.bg, color: COLORS.green.text, border: `0.5px solid ${COLORS.green.border}`, fontSize: 13 }}>
            {successMsg}
          </Alert>
        )}

        {/* ── Top Info & Stat Cards ── */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {/* Leadership & Meta Card */}
          <Grid item xs={12} md={7}>
            <Card sx={{ ...cardSx, height: '100%', padding: '20px' }}>
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: T.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.75 }}>
                Department Leadership & Profile
              </Typography>

              <Grid container spacing={2.5}>
                {/* Department Head */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ p: 2, borderRadius: '10px', background: T.cardSoft, border: `0.5px solid ${T.borderSoft}`, height: '100%' }}>
                    <Typography sx={{ fontSize: 11, color: T.textMuted, fontWeight: 600, mb: 1 }}>
                      HEAD OF DEPARTMENT
                    </Typography>

                    {department.head ? (
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar
                          src={department.head.profilePicture}
                          sx={{
                            width: 44,
                            height: 44,
                            borderRadius: '10px',
                            background: COLORS.purple.bg,
                            color: COLORS.purple.text,
                            fontWeight: 700,
                            fontFamily: mono,
                            fontSize: 14,
                          }}
                        >
                          {department.head.firstName?.[0] || 'H'}
                        </Avatar>
                        <Box sx={{ overflow: 'hidden' }}>
                          <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: T.textPrimary }}>
                            {department.head.firstName} {department.head.lastName}
                          </Typography>
                          <Typography sx={{ fontSize: 12, color: T.textSecondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {department.head.designation || 'Head of Unit'}
                          </Typography>
                          {department.head.email && (
                            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}>
                              <EmailIcon sx={{ fontSize: 12, color: T.textMuted }} />
                              <Typography sx={{ fontSize: 11.5, color: T.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {department.head.email}
                              </Typography>
                            </Stack>
                          )}
                        </Box>
                      </Stack>
                    ) : (
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ py: 1 }}>
                        <PersonIcon sx={{ color: T.textMuted, fontSize: 28 }} />
                        <Typography sx={{ fontSize: 13, color: T.textMuted, fontStyle: 'italic' }}>
                          No department head assigned
                        </Typography>
                      </Stack>
                    )}
                  </Box>
                </Grid>

                {/* Operations & Location */}
                <Grid item xs={12} sm={6}>
                  <Stack spacing={1.5}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LocationOnIcon sx={{ fontSize: 16, color: T.textMuted }} />
                      <Box>
                        <Typography sx={{ fontSize: 11, color: T.textMuted, fontWeight: 500 }}>Location / Office</Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 600, color: T.textPrimary }}>
                          {department.location || 'Headquarters'}
                        </Typography>
                      </Box>
                    </Box>

                    {department.contactEmail && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <EmailIcon sx={{ fontSize: 16, color: T.textMuted }} />
                        <Box>
                          <Typography sx={{ fontSize: 11, color: T.textMuted, fontWeight: 500 }}>Contact Email</Typography>
                          <Typography sx={{ fontSize: 13, fontWeight: 600, color: T.textPrimary }}>
                            {department.contactEmail}
                          </Typography>
                        </Box>
                      </Box>
                    )}

                    {department.budget > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AttachMoneyIcon sx={{ fontSize: 16, color: T.textMuted }} />
                        <Box>
                          <Typography sx={{ fontSize: 11, color: T.textMuted, fontWeight: 500 }}>Annual Budget</Typography>
                          <Typography sx={{ fontSize: 13, fontWeight: 600, color: T.textPrimary, fontFamily: mono }}>
                            ${Number(department.budget).toLocaleString()}
                          </Typography>
                        </Box>
                      </Box>
                    )}
                  </Stack>
                </Grid>
              </Grid>

              {department.description && (
                <Box sx={{ mt: 2, pt: 1.75, borderTop: `0.5px solid ${T.borderSoft}` }}>
                  <Typography sx={{ fontSize: 12.5, color: T.textSecondary, lineHeight: 1.5 }}>
                    {department.description}
                  </Typography>
                </Box>
              )}
            </Card>
          </Grid>

          {/* Quick Metrics */}
          <Grid item xs={12} md={5}>
            <Grid container spacing={2} sx={{ height: '100%' }}>
              <Grid item xs={6}>
                <Card sx={{ ...cardSx, height: '100%', p: 2.25, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{ width: 38, height: 38, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.blue.bg }}>
                      <GroupsIcon sx={{ fontSize: 20, color: COLORS.blue.text }} />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 24, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>
                        {stats.totalStaff ?? employees.length}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.5 }}>Total Staff</Typography>
                    </Box>
                  </Stack>
                </Card>
              </Grid>

              <Grid item xs={6}>
                <Card sx={{ ...cardSx, height: '100%', p: 2.25, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{ width: 38, height: 38, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.green.bg }}>
                      <CheckCircleIcon sx={{ fontSize: 20, color: COLORS.green.text }} />
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 24, fontWeight: 700, color: T.textPrimary, fontFamily: mono, lineHeight: 1 }}>
                        {stats.activeStaff ?? employees.filter((e) => e.isActive).length}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: T.textMuted, mt: 0.5 }}>Active Members</Typography>
                    </Box>
                  </Stack>
                </Card>
              </Grid>

              <Grid item xs={12}>
                <Card sx={{ ...cardSx, p: 2 }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 700, color: T.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.25 }}>
                    Staff Role Distribution
                  </Typography>

                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {stats.roleDistribution && Object.keys(stats.roleDistribution).length > 0 ? (
                      Object.entries(stats.roleDistribution).map(([role, count]) => (
                        <Chip
                          key={role}
                          label={`${role.replace('_', ' ')}: ${count}`}
                          size="small"
                          sx={{ ...badgeSx(COLORS.slate), textTransform: 'capitalize', fontSize: 11 }}
                        />
                      ))
                    ) : (
                      <Typography sx={{ fontSize: 12, color: T.textMuted }}>No role data available</Typography>
                    )}
                  </Stack>
                </Card>
              </Grid>
            </Grid>
          </Grid>
        </Grid>

        {/* ── Employee Roster Table ── */}
        <Card sx={cardSx}>
          <CardContent sx={{ padding: '18px !important' }}>
            {/* Header & Filter Bar */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" sx={{ mb: 2 }}>
              <Box>
                <Typography sx={{ fontSize: 15, fontWeight: 700, color: T.textPrimary }}>
                  Department Staff ({employees.length})
                </Typography>
                <Typography sx={{ fontSize: 12, color: T.textMuted }}>
                  Members currently assigned to {department.name}
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center">
                <TextField
                  size="small"
                  placeholder="Search staff by name, ID, or title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: T.textMuted, fontSize: 17 }} /> }}
                  sx={{ ...fieldSx, minWidth: 260 }}
                />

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
                        px: 1.25,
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
            </Stack>

            {/* Roster Table */}
            {filteredEmployees.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <PersonIcon sx={{ fontSize: 40, color: '#d1d5db', mb: 1.5 }} />
                <Typography sx={{ fontSize: 13.5, color: T.textPrimary, mb: 0.5, fontWeight: 600 }}>
                  {searchTerm || statusFilter !== 'all' ? 'No matching staff members' : 'No staff assigned to this department yet'}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: T.textMuted }}>
                  {searchTerm || statusFilter !== 'all' ? 'Try adjusting your search criteria.' : 'Employees can be assigned when creating or editing employee profiles.'}
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '10px', border: `0.5px solid ${T.borderSoft}`, background: 'transparent', overflow: 'hidden' }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ background: T.cardSoft }}>
                      {['Employee', 'ID', 'Designation', 'Role', 'Email', 'Status'].map((h, i) => (
                        <TableCell
                          key={i}
                          sx={{ color: T.textMuted, fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: `0.5px solid ${T.borderSoft}`, py: 1.5 }}
                        >
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredEmployees.map((emp) => (
                      <TableRow
                        key={emp._id}
                        hover
                        sx={{
                          '&:hover': { backgroundColor: T.hover },
                          '& td': { borderBottom: `0.5px solid ${T.borderSoft}`, py: 1.5, color: T.textPrimary },
                          '&:last-child td': { borderBottom: 'none' },
                        }}
                      >
                        {/* Name & Avatar */}
                        <TableCell>
                          <Stack direction="row" alignItems="center" spacing={1.25}>
                            <Avatar
                              src={emp.profilePicture}
                              sx={{
                                width: 32,
                                height: 32,
                                borderRadius: '8px',
                                background: COLORS.blue.bg,
                                color: COLORS.blue.text,
                                fontSize: 12,
                                fontWeight: 700,
                                fontFamily: mono,
                              }}
                            >
                              {emp.firstName?.[0] || 'E'}
                            </Avatar>
                            <Box>
                              <Typography sx={{ fontWeight: 600, fontSize: 13 }}>
                                {emp.firstName} {emp.lastName}
                              </Typography>
                              {department.head?._id === emp._id && (
                                <Chip label="Department Head" size="small" sx={{ ...badgeSx(COLORS.purple), height: 18, fontSize: 9.5, mt: 0.25 }} />
                              )}
                            </Box>
                          </Stack>
                        </TableCell>

                        {/* Employee ID */}
                        <TableCell>
                          <Typography sx={{ fontFamily: mono, fontSize: 12, fontWeight: 600, color: T.textSecondary }}>
                            {emp.employeeId || '—'}
                          </Typography>
                        </TableCell>

                        {/* Designation */}
                        <TableCell>
                          <Typography sx={{ fontSize: 12.5, color: T.textPrimary }}>
                            {emp.designation || '—'}
                          </Typography>
                        </TableCell>

                        {/* Role */}
                        <TableCell>
                          <Chip
                            label={(emp.role || 'employee').replace('_', ' ')}
                            size="small"
                            sx={{ ...badgeSx(COLORS.slate), textTransform: 'capitalize', fontSize: 10.5 }}
                          />
                        </TableCell>

                        {/* Email */}
                        <TableCell>
                          <Typography sx={{ fontSize: 12, color: T.textSecondary }}>
                            {emp.email || '—'}
                          </Typography>
                        </TableCell>

                        {/* Status */}
                        <TableCell>
                          <Chip
                            label={emp.isActive ? 'Active' : 'Inactive'}
                            size="small"
                            sx={badgeSx(emp.isActive ? COLORS.green : COLORS.red)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* ── Edit Department Dialog ── */}
      <Dialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px', background: T.card, border: `0.5px solid ${T.borderSoft}` } }}
      >
        <DialogTitle sx={{ color: T.textPrimary, fontWeight: 700, fontSize: 16, borderBottom: `0.5px solid ${T.borderSoft}`, pb: 2, display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box sx={{ width: 32, height: 32, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: COLORS.blue.bg }}>
            <EditIcon sx={{ fontSize: 16, color: COLORS.blue.text }} />
          </Box>
          Edit Department Details
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          <Stack spacing={2.25}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={8}>
                <TextField
                  fullWidth
                  size="small"
                  label="Department Name"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, name: e.target.value }))}
                  required
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Code"
                  value={editFormData.code}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, code: e.target.value }))}
                  required
                  sx={fieldSx}
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              size="small"
              label="Description"
              value={editFormData.description}
              onChange={(e) => setEditFormData((prev) => ({ ...prev, description: e.target.value }))}
              multiline
              rows={2.5}
              sx={fieldSx}
            />

            <FormControl fullWidth size="small">
              <InputLabel sx={{ color: T.textSecondary, fontSize: 13 }}>Department Head</InputLabel>
              <Select
                value={editFormData.head}
                onChange={(e) => setEditFormData((prev) => ({ ...prev, head: e.target.value }))}
                label="Department Head"
                sx={{
                  borderRadius: '8px', color: T.textPrimary, fontSize: 13,
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: T.border, borderWidth: '0.5px' },
                }}
              >
                <MenuItem value="">Unassigned (None)</MenuItem>
                {allEmployees.map((emp) => (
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
                  value={editFormData.location}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, location: e.target.value }))}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Contact Email"
                  value={editFormData.contactEmail}
                  onChange={(e) => setEditFormData((prev) => ({ ...prev, contactEmail: e.target.value }))}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>

            <TextField
              fullWidth
              size="small"
              type="number"
              label="Annual Budget ($)"
              value={editFormData.budget}
              onChange={(e) => setEditFormData((prev) => ({ ...prev, budget: e.target.value }))}
              sx={fieldSx}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: `0.5px solid ${T.borderSoft}`, gap: 1 }}>
          <Button onClick={() => setEditModalOpen(false)} sx={{ color: T.textSecondary, borderRadius: '8px', textTransform: 'none', fontSize: 12.5 }}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveEdit}
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={13} sx={{ color: '#fff' }} /> : null}
            sx={{ ...btnPrimarySx, minWidth: 140 }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DepartmentDetails;
