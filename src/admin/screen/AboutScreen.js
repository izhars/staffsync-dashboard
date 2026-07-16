import { AdminContext } from "../context/AdminContext";
import React, { useState, useEffect, useContext } from 'react';
import AboutApi from '../api/AboutApi';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import { useTheme } from '../context/ThemeContext';
import {
    Box, Container, Grid, Typography, Avatar, IconButton, Button,
    CircularProgress, Snackbar, Dialog, DialogTitle, DialogContent,
    DialogActions, TextField, Chip, Paper, Tooltip, Stack, Divider,
    Alert, useMediaQuery, List, ListItem, ListItemText, ListItemSecondaryAction,
    FormControl, InputLabel, Select, MenuItem, Tabs, Tab
} from '@mui/material';
import {
    RocketLaunch, Visibility, Refresh, Add, Edit, Delete,
    LinkedIn, Business, TrendingUp, Timeline as TimelineIcon,
    EmojiEvents, Favorite, Diversity3, People,
    Check, Clear, Upload, Image, Numbers, AccessTime,
    Star, History, BarChart, Description
} from '@mui/icons-material';
import { useDropzone } from 'react-dropzone';

const AboutScreen = () => {
    const [aboutData, setAboutData] = useState(null);
    const [loading, setLoading] = useState(true);
    const { admin } = useContext(AdminContext) || {};
    const { isDarkMode } = useTheme();
    const isMobile = useMediaQuery('(max-width: 600px)');

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

    // Separate dialogs for each section
    const [basicDialogOpen, setBasicDialogOpen] = useState(false);
    const [valuesDialogOpen, setValuesDialogOpen] = useState(false);
    const [statsDialogOpen, setStatsDialogOpen] = useState(false);
    const [timelineDialogOpen, setTimelineDialogOpen] = useState(false);
    const [achievementsDialogOpen, setAchievementsDialogOpen] = useState(false);

    const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
    const [editMemberDialogOpen, setEditMemberDialogOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState(null);

    // Main Form States - Basic Info only
    const [basicFormData, setBasicFormData] = useState({
        companyName: '',
        slogan: '',
        description: '',
        mission: '',
        vision: '',
    });

    // Separate states for each section
    const [tempValues, setTempValues] = useState([]);
    const [tempStats, setTempStats] = useState([]);
    const [tempTimeline, setTempTimeline] = useState([]);
    const [tempAchievements, setTempAchievements] = useState([]);

    // Individual section inputs
    const [newValue, setNewValue] = useState('');
    const [newStat, setNewStat] = useState({ label: '', value: '', suffix: '' });
    const [newTimeline, setNewTimeline] = useState({ year: '', title: '', description: '' });
    const [newAchievement, setNewAchievement] = useState('');

    // Editing states
    const [editingValue, setEditingValue] = useState(null);
    const [editingStat, setEditingStat] = useState(null);
    const [editingTimeline, setEditingTimeline] = useState(null);
    const [editingAchievement, setEditingAchievement] = useState(null);

    // Team Member Form
    const [memberData, setMemberData] = useState({
        name: '',
        role: '',
        bio: '',
        linkedin: '',
        order: 1,
        isActive: true
    });
    const [memberImage, setMemberImage] = useState(null);
    const [memberImagePreview, setMemberImagePreview] = useState('');

    const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

    // Fetch Data
    const fetchAboutData = async () => {
        try {
            console.log("📡 Fetching About Info...");
            setLoading(true);

            const res = await AboutApi.getAboutInfo();
            console.log("✅ Raw API Response:", res);

            // 🔥 Fix: unwrap double data
            const actualData = res?.data?.data;

            if (res.success && actualData) {
                console.log("📦 Parsed Actual Data:", actualData);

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

                console.log("👥 Team:", actualData.team);

            } else {
                console.warn("⚠️ API unsuccessful:", res);
                showSnack('Failed to load data: ' + (res.message || 'Unknown error'), 'error');
            }
        } catch (err) {
            console.error("💥 Fetch error:", err);
            setSnackbar({
                open: true,
                message: 'Failed to load data: ' + err.message,
                severity: 'error',
            });
        } finally {
            console.log("⏳ Done. Loading -> false");
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAboutData();
    }, []);

    // Reset form states when dialogs close
    useEffect(() => {
        if (!valuesDialogOpen) {
            setNewValue('');
            setEditingValue(null);
        }
    }, [valuesDialogOpen]);

    useEffect(() => {
        if (!statsDialogOpen) {
            setNewStat({ label: '', value: '', suffix: '' });
            setEditingStat(null);
        }
    }, [statsDialogOpen]);

    useEffect(() => {
        if (!timelineDialogOpen) {
            setNewTimeline({ year: '', title: '', description: '' });
            setEditingTimeline(null);
        }
    }, [timelineDialogOpen]);

    useEffect(() => {
        if (!achievementsDialogOpen) {
            setNewAchievement('');
            setEditingAchievement(null);
        }
    }, [achievementsDialogOpen]);

    useEffect(() => {
        if (!addMemberDialogOpen && !editMemberDialogOpen) {
            resetMemberForm();
        }
    }, [addMemberDialogOpen, editMemberDialogOpen]);

    const showSnack = (msg, sev = 'success') => {
        setSnackbar({ open: true, message: msg, severity: sev });
    };

    const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

    // ==================== BASIC INFO UPDATE ====================
    const handleUpdateBasicInfo = async () => {
        try {
            const payload = { ...basicFormData };
            const res = await AboutApi.updateAboutContent(payload);
            if (res.success) {
                showSnack('Basic information updated successfully!');
                setBasicDialogOpen(false);
                fetchAboutData();
            } else {
                showSnack('Update failed: ' + res.message, 'error');
            }
        } catch (err) {
            showSnack('Update failed: ' + err.message, 'error');
        }
    };

    // ==================== VALUES CRUD ====================
    const handleAddValue = () => {
        if (!newValue.trim()) return;
        const updatedValues = [...tempValues, newValue.trim()];
        setTempValues(updatedValues);
        setNewValue('');
        showSnack('Value added (save to persist)');
    };

    const handleEditValue = (index) => {
        setEditingValue(index);
        setNewValue(tempValues[index]);
    };

    const handleSaveValueEdit = () => {
        if (!newValue.trim() || editingValue === null) return;
        const updatedValues = [...tempValues];
        updatedValues[editingValue] = newValue.trim();
        setTempValues(updatedValues);
        setNewValue('');
        setEditingValue(null);
        showSnack('Value updated (save to persist)');
    };

    const handleDeleteValue = (index) => {
        const updatedValues = tempValues.filter((_, i) => i !== index);
        setTempValues(updatedValues);
        showSnack('Value removed (save to persist)');
    };

    const handleSaveValues = async () => {
        try {
            const payload = { values: tempValues };
            const res = await AboutApi.updateAboutContent(payload);
            if (res.success) {
                showSnack('Core values updated successfully!');
                setValuesDialogOpen(false);
                fetchAboutData();
            } else {
                showSnack('Update failed: ' + res.message, 'error');
            }
        } catch (err) {
            showSnack('Update failed: ' + err.message, 'error');
        }
    };

    // ==================== STATS CRUD ====================
    const handleSaveStat = async () => {
        if (!newStat.label || !newStat.value) {
            showSnack('Label and Value are required', 'error');
            return;
        }
        try {
            let res;
            if (editingStat) {
                res = await AboutApi.updateStatItem(editingStat._id, newStat);
                if (res.success) {
                    showSnack('Stat updated successfully');
                    setNewStat({ label: '', value: '', suffix: '' });
                    setEditingStat(null);
                    fetchAboutData();
                } else {
                    showSnack(res.message || 'Update failed', 'error');
                }
            } else {
                res = await AboutApi.addStatItem(newStat);
                if (res.success) {
                    showSnack('Stat added successfully');
                    setNewStat({ label: '', value: '', suffix: '' });
                    fetchAboutData();
                } else {
                    showSnack(res.message || 'Add failed', 'error');
                }
            }
        } catch (err) {
            showSnack('Operation failed: ' + err.message, 'error');
        }
    };

    const handleEditStat = (stat) => {
        setEditingStat(stat);
        setNewStat({
            label: stat.label,
            value: stat.value,
            suffix: stat.suffix || ''
        });
    };

    const handleDeleteStat = async (id) => {
        if (!window.confirm('Are you sure you want to delete this stat?')) return;
        try {
            const res = await AboutApi.deleteStatItem(id);
            if (res.success) {
                showSnack('Stat deleted');
                fetchAboutData();
            } else {
                showSnack(res.message || 'Delete failed', 'error');
            }
        } catch (err) {
            showSnack('Delete failed: ' + err.message, 'error');
        }
    };

    // ==================== TIMELINE CRUD ====================
    const handleSaveTimeline = async () => {
        if (!newTimeline.year || !newTimeline.title) {
            showSnack('Year and Title are required', 'error');
            return;
        }
        try {
            let res;
            if (editingTimeline) {
                res = await AboutApi.updateTimelineItem(editingTimeline._id, newTimeline);
                if (res.success) {
                    showSnack('Timeline item updated successfully');
                    setTimelineDialogOpen(false);
                    setNewTimeline({ year: '', title: '', description: '' });
                    setEditingTimeline(null);
                    fetchAboutData();
                } else {
                    showSnack(res.message || 'Update failed', 'error');
                }
            } else {
                res = await AboutApi.addTimelineItem(newTimeline);
                if (res.success) {
                    showSnack('Timeline item added successfully');
                    setTimelineDialogOpen(false);
                    setNewTimeline({ year: '', title: '', description: '' });
                    fetchAboutData();
                } else {
                    showSnack(res.message || 'Add failed', 'error');
                }
            }
        } catch (err) {
            showSnack('Operation failed: ' + err.message, 'error');
        }
    };

    const handleEditTimeline = (item) => {
        setEditingTimeline(item);
        setNewTimeline({
            year: item.year,
            title: item.title,
            description: item.description || ''
        });
    };

    const handleDeleteTimeline = async (id) => {
        if (!window.confirm('Are you sure you want to delete this timeline item?')) return;
        try {
            const res = await AboutApi.deleteTimelineItem(id);
            if (res.success) {
                showSnack('Timeline item deleted');
                fetchAboutData();
            } else {
                showSnack(res.message || 'Delete failed', 'error');
            }
        } catch (err) {
            showSnack('Delete failed: ' + err.message, 'error');
        }
    };

    // ==================== ACHIEVEMENTS CRUD ====================
    const handleAddAchievement = () => {
        if (!newAchievement.trim()) return;
        const updatedAchievements = [...tempAchievements, newAchievement.trim()];
        setTempAchievements(updatedAchievements);
        setNewAchievement('');
        showSnack('Achievement added (save to persist)');
    };

    const handleEditAchievement = (index) => {
        setEditingAchievement(index);
        setNewAchievement(tempAchievements[index]);
    };

    const handleSaveAchievementEdit = () => {
        if (!newAchievement.trim() || editingAchievement === null) return;
        const updatedAchievements = [...tempAchievements];
        updatedAchievements[editingAchievement] = newAchievement.trim();
        setTempAchievements(updatedAchievements);
        setNewAchievement('');
        setEditingAchievement(null);
        showSnack('Achievement updated (save to persist)');
    };

    const handleDeleteAchievement = (index) => {
        const updatedAchievements = tempAchievements.filter((_, i) => i !== index);
        setTempAchievements(updatedAchievements);
        showSnack('Achievement removed (save to persist)');
    };

    const handleSaveAchievements = async () => {
        try {
            const payload = { achievements: tempAchievements };
            const res = await AboutApi.updateAboutContent(payload);
            if (res.success) {
                showSnack('Achievements updated successfully!');
                setAchievementsDialogOpen(false);
                fetchAboutData();
            } else {
                showSnack('Update failed: ' + res.message, 'error');
            }
        } catch (err) {
            showSnack('Update failed: ' + err.message, 'error');
        }
    };

    // ==================== TEAM MEMBER CRUD ====================
    const handleAddTeamMember = async () => {
        if (!memberData.name || !memberData.role) {
            showSnack('Name and Role are required', 'error');
            return;
        }
        try {
            const res = await AboutApi.addTeamMember(memberData, memberImage);
            if (res.success) {
                showSnack('Team member added successfully!');
                setAddMemberDialogOpen(false);
                resetMemberForm();
                fetchAboutData();
            } else {
                showSnack(res.message || 'Failed to add member', 'error');
            }
        } catch (err) {
            showSnack('Failed to add member: ' + err.message, 'error');
        }
    };

    const handleEditTeamMember = async () => {
        if (!selectedMember || !memberData.name || !memberData.role) {
            showSnack('Name and Role are required', 'error');
            return;
        }
        try {
            const res = await AboutApi.updateTeamMember(selectedMember._id, memberData, memberImage);
            if (res.success) {
                showSnack('Team member updated successfully!');
                setEditMemberDialogOpen(false);
                resetMemberForm();
                fetchAboutData();
            } else {
                showSnack(res.message || 'Failed to update member', 'error');
            }
        } catch (err) {
            showSnack('Failed to update member: ' + err.message, 'error');
        }
    };

    const handleDeleteTeamMember = async (id) => {
        if (!window.confirm('Are you sure you want to delete this team member?')) return;
        try {
            const res = await AboutApi.deleteTeamMember(id);
            if (res.success) {
                showSnack('Team member removed successfully');
                fetchAboutData();
            } else {
                showSnack(res.message || 'Delete failed', 'error');
            }
        } catch (err) {
            showSnack('Delete failed: ' + err.message, 'error');
        }
    };

    const handleEditMemberClick = (member) => {
        setSelectedMember(member);
        setMemberData({
            name: member.name || '',
            role: member.role || '',
            bio: member.bio || '',
            linkedin: member.linkedin || '',
            order: member.order || 1,
            isActive: member.isActive !== false
        });
        setMemberImagePreview(member.imageUrl || '');
        setEditMemberDialogOpen(true);
    };

    const resetMemberForm = () => {
        setMemberData({
            name: '',
            role: '',
            bio: '',
            linkedin: '',
            order: 1,
            isActive: true
        });
        setMemberImage(null);
        setMemberImagePreview('');
        setSelectedMember(null);
    };

    // Image Dropzone
    const { getRootProps: getImageRootProps, getInputProps: getImageInputProps } = useDropzone({
        accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'] },
        maxFiles: 1,
        onDrop: (acceptedFiles) => {
            if (acceptedFiles[0]) {
                setMemberImage(acceptedFiles[0]);
                const preview = URL.createObjectURL(acceptedFiles[0]);
                setMemberImagePreview(preview);
            }
        }
    });

    const isAdmin = admin && (admin.role === 'hr' || admin.role === 'superadmin');

    return (
        <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: isDarkMode ? '#121212' : '#f5f5f5' }}>
            <Sidebar isCollapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

            <div style={{ flex: 1, marginLeft: isMobile ? 0 : sidebarWidth, transition: 'margin 0.3s' }}>
                <Navbar onMenuClick={() => setSidebarCollapsed(!sidebarCollapsed)} isCollapsed={sidebarCollapsed} />

                <div style={{ padding: '16px', paddingTop: '90px' }}>
                    {loading ? (
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                            <CircularProgress size={60} thickness={4} />
                        </div>
                    ) : (
                        <Container
                            maxWidth={false}
                            sx={{
                                maxWidth: '1250px',
                                width: '100%',
                                mx: 'auto',
                                overflowX: 'hidden'
                            }}
                        >
                            {/* Header */}
                            <div style={{ marginBottom: '48px', textAlign: 'center' }}>
                                <Typography
                                    variant="h3"
                                    style={{
                                        fontWeight: 800,
                                        background: 'linear-gradient(45deg, #3b82f6, #8b5cf6)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        marginBottom: '16px'
                                    }}
                                >
                                    {aboutData?.companyName || 'Company Name'}
                                </Typography>
                                <Typography variant="h5" style={{ color: isDarkMode ? '#b0b0b0' : '#666', marginBottom: '32px' }}>
                                    {aboutData?.slogan || 'Your company slogan here'}
                                </Typography>

                                {isAdmin && (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'center', marginTop: '24px' }}>
                                        <Button
                                            variant="contained"
                                            startIcon={<Description />}
                                            onClick={() => setBasicDialogOpen(true)}
                                            style={{ backgroundColor: '#3b82f6', color: 'white' }}
                                        >
                                            Edit Basic Info
                                        </Button>
                                        <Button
                                            variant="contained"
                                            startIcon={<Star />}
                                            onClick={() => setValuesDialogOpen(true)}
                                            style={{ backgroundColor: '#10b981', color: 'white' }}
                                        >
                                            Manage Core Values
                                        </Button>
                                        <Button
                                            variant="contained"
                                            startIcon={<BarChart />}
                                            onClick={() => setStatsDialogOpen(true)}
                                            style={{ backgroundColor: '#f59e0b', color: 'white' }}
                                        >
                                            Manage Stats
                                        </Button>
                                        <Button
                                            variant="contained"
                                            startIcon={<TimelineIcon />}
                                            onClick={() => setTimelineDialogOpen(true)}
                                            style={{ backgroundColor: '#8b5cf6', color: 'white' }}
                                        >
                                            Manage Timeline
                                        </Button>
                                        <Button
                                            variant="contained"
                                            startIcon={<EmojiEvents />}
                                            onClick={() => setAchievementsDialogOpen(true)}
                                            style={{ backgroundColor: '#ef4444', color: 'white' }}
                                        >
                                            Manage Achievements
                                        </Button>
                                        <Button
                                            variant="outlined"
                                            startIcon={<Add />}
                                            onClick={() => setAddMemberDialogOpen(true)}
                                        >
                                            Add Team Member
                                        </Button>
                                        <Button
                                            startIcon={<Refresh />}
                                            onClick={fetchAboutData}
                                            variant="outlined"
                                        >
                                            Refresh
                                        </Button>
                                    </div>
                                )}
                            </div>

                            {/* Description Section */}
                            <div style={{
                                backdropFilter: 'blur(20px) saturate(180%)',
                                background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                border: '1px solid rgba(0,0,0,0.05)',
                                borderRadius: '24px',
                                padding: '24px',
                                boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                marginBottom: '32px'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center' }}>
                                        <Description style={{ marginRight: '8px', color: '#1976d2', fontSize: '28px' }} />
                                        <Typography variant="h5" style={{ fontWeight: 600 }}>About Us</Typography>
                                    </div>
                                    {isAdmin && (
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            onClick={() => setBasicDialogOpen(true)}
                                            style={{ color: '#1976d2' }}
                                        >
                                            Edit
                                        </Button>
                                    )}
                                </div>
                                <div dangerouslySetInnerHTML={{ __html: aboutData?.description || 'No description available' }} />
                            </div>

                            {/* Mission & Vision */}
                            <Grid container spacing={3} style={{ marginBottom: '32px' }}>
                                <Grid item xs={12} md={6}>
                                    <div style={{
                                        backdropFilter: 'blur(20px) saturate(180%)',
                                        background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                        border: '1px solid rgba(0,0,0,0.05)',
                                        borderRadius: '24px',
                                        padding: '24px',
                                        boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                        height: '100%'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                <RocketLaunch style={{ marginRight: '8px', color: '#1976d2', fontSize: '28px' }} />
                                                <Typography variant="h5" style={{ fontWeight: 600 }}>Our Mission</Typography>
                                            </div>
                                            {isAdmin && (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    onClick={() => setBasicDialogOpen(true)}
                                                    style={{ color: '#1976d2' }}
                                                >
                                                    Edit
                                                </Button>
                                            )}
                                        </div>
                                        <Typography variant="body1" style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>
                                            {aboutData?.mission || 'No mission statement available'}
                                        </Typography>
                                    </div>
                                </Grid>
                                <Grid item xs={12} md={6}>
                                    <div style={{
                                        backdropFilter: 'blur(20px) saturate(180%)',
                                        background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                        border: '1px solid rgba(0,0,0,0.05)',
                                        borderRadius: '24px',
                                        padding: '24px',
                                        boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                        height: '100%'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                <Visibility style={{ marginRight: '8px', color: '#1976d2', fontSize: '28px' }} />
                                                <Typography variant="h5" style={{ fontWeight: 600 }}>Our Vision</Typography>
                                            </div>
                                            {isAdmin && (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    onClick={() => setBasicDialogOpen(true)}
                                                    style={{ color: '#1976d2' }}
                                                >
                                                    Edit
                                                </Button>
                                            )}
                                        </div>
                                        <Typography variant="body1" style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>
                                            {aboutData?.vision || 'No vision statement available'}
                                        </Typography>
                                    </div>
                                </Grid>
                            </Grid>

                            {/* Core Values */}
                            {tempValues.length > 0 && (
                                <div style={{
                                    backdropFilter: 'blur(20px) saturate(180%)',
                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                    border: '1px solid rgba(0,0,0,0.05)',
                                    borderRadius: '24px',
                                    padding: '24px',
                                    boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                    marginBottom: '32px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                            <Star style={{ marginRight: '8px', color: '#10b981', fontSize: '28px' }} />
                                            <Typography variant="h5" style={{ fontWeight: 600 }}>Our Core Values</Typography>
                                        </div>
                                        {isAdmin && (
                                            <Button
                                                variant="contained"
                                                size="small"
                                                onClick={() => setValuesDialogOpen(true)}
                                                style={{ backgroundColor: '#10b981', color: 'white' }}
                                            >
                                                Manage
                                            </Button>
                                        )}
                                    </div>
                                    <Grid container spacing={2}>
                                        {tempValues.map((value, index) => (
                                            <Grid item xs={12} sm={6} md={4} key={index}>
                                                <Chip
                                                    label={value}
                                                    style={{
                                                        padding: '16px',
                                                        fontSize: '1rem',
                                                        width: '100%',
                                                        justifyContent: 'center',
                                                        borderColor: '#10b981',
                                                        color: '#10b981',
                                                        borderWidth: '2px'
                                                    }}
                                                />
                                            </Grid>
                                        ))}
                                    </Grid>
                                </div>
                            )}

                            {/* Stats */}
                            {tempStats.length > 0 && (
                                <div style={{
                                    backdropFilter: 'blur(20px) saturate(180%)',
                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                    border: '1px solid rgba(0,0,0,0.05)',
                                    borderRadius: '24px',
                                    padding: '24px',
                                    boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                    marginBottom: '32px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                            <BarChart style={{ marginRight: '8px', color: '#f59e0b', fontSize: '28px' }} />
                                            <Typography variant="h5" style={{ fontWeight: 600 }}>Our Achievements in Numbers</Typography>
                                        </div>
                                        {isAdmin && (
                                            <Button
                                                variant="contained"
                                                size="small"
                                                onClick={() => setStatsDialogOpen(true)}
                                                style={{ backgroundColor: '#f59e0b', color: 'white' }}
                                            >
                                                Manage
                                            </Button>
                                        )}
                                    </div>
                                    <Grid container spacing={3}>
                                        {tempStats.map((stat) => (
                                            <Grid item xs={6} md={3} key={stat._id}>
                                                <div style={{
                                                    textAlign: 'center',
                                                    padding: '24px',
                                                    minHeight: '140px',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    justifyContent: 'center',
                                                    alignItems: 'center',
                                                    backdropFilter: 'blur(20px) saturate(180%)',
                                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.9), rgba(18,18,18,0.7))' : 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))',
                                                    border: '1px solid rgba(0,0,0,0.05)',
                                                    borderRadius: '20px',
                                                    boxShadow: '0 15px 40px rgba(0,0,0,0.1)'
                                                }}>
                                                    <Typography variant="h2" style={{ fontWeight: 800, color: '#f59e0b', marginBottom: '8px' }}>
                                                        {stat.value}
                                                        {stat.suffix && <span style={{ fontSize: '1.5rem', marginLeft: '4px' }}>{stat.suffix}</span>}
                                                    </Typography>
                                                    <Typography style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>
                                                        {stat.label}
                                                    </Typography>
                                                </div>
                                            </Grid>
                                        ))}
                                    </Grid>
                                </div>
                            )}

                            {/* Timeline */}
                            {tempTimeline.length > 0 && (
                                <div style={{
                                    backdropFilter: 'blur(20px) saturate(180%)',
                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                    border: '1px solid rgba(0,0,0,0.05)',
                                    borderRadius: '24px',
                                    padding: '24px',
                                    boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                    marginBottom: '32px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                            <History style={{ marginRight: '8px', color: '#8b5cf6', fontSize: '28px' }} />
                                            <Typography variant="h5" style={{ fontWeight: 600 }}>Our Journey</Typography>
                                        </div>
                                        {isAdmin && (
                                            <Button
                                                variant="contained"
                                                size="small"
                                                onClick={() => setTimelineDialogOpen(true)}
                                                style={{ backgroundColor: '#8b5cf6', color: 'white' }}
                                            >
                                                Manage
                                            </Button>
                                        )}
                                    </div>
                                    <div style={{ position: 'relative', paddingLeft: isMobile ? '16px' : '32px' }}>
                                        {tempTimeline.map((item, index) => (
                                            <div key={item._id} style={{ position: 'relative', marginBottom: '24px' }}>
                                                <div style={{
                                                    position: 'absolute',
                                                    left: isMobile ? '-12px' : '-20px',
                                                    top: 0,
                                                    width: isMobile ? '8px' : '12px',
                                                    height: isMobile ? '8px' : '12px',
                                                    borderRadius: '50%',
                                                    backgroundColor: '#8b5cf6',
                                                    border: '2px solid white',
                                                    zIndex: 2
                                                }} />
                                                <div style={{
                                                    padding: '16px',
                                                    marginBottom: '16px',
                                                    backgroundColor: 'rgba(139, 92, 246, 0.05)',
                                                    borderLeft: '4px solid #8b5cf6',
                                                    borderRadius: '0 12px 12px 0',
                                                    paddingLeft: '20px'
                                                }}>
                                                    <Typography variant="h6" style={{ color: '#8b5cf6', marginBottom: '8px' }}>
                                                        {item.year}
                                                    </Typography>
                                                    <Typography variant="h6" style={{ marginBottom: '8px' }}>
                                                        {item.title}
                                                    </Typography>
                                                    {item.description && (
                                                        <Typography style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>
                                                            {item.description}
                                                        </Typography>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Achievements */}
                            {tempAchievements.length > 0 && (
                                <div style={{
                                    backdropFilter: 'blur(20px) saturate(180%)',
                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                    border: '1px solid rgba(0,0,0,0.05)',
                                    borderRadius: '24px',
                                    padding: '24px',
                                    boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                                    marginBottom: '32px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                            <EmojiEvents style={{ marginRight: '8px', color: '#ef4444', fontSize: '28px' }} />
                                            <Typography variant="h5" style={{ fontWeight: 600 }}>Our Achievements</Typography>
                                        </div>
                                        {isAdmin && (
                                            <Button
                                                variant="contained"
                                                size="small"
                                                onClick={() => setAchievementsDialogOpen(true)}
                                                style={{ backgroundColor: '#ef4444', color: 'white' }}
                                            >
                                                Manage
                                            </Button>
                                        )}
                                    </div>
                                    <Grid container spacing={2}>
                                        {tempAchievements.map((achievement, index) => (
                                            <Grid item xs={12} sm={6} key={index}>
                                                <Chip
                                                    icon={<Check style={{ color: '#4caf50' }} />}
                                                    label={achievement}
                                                    style={{
                                                        padding: '12px',
                                                        fontSize: '1rem',
                                                        width: '100%',
                                                        justifyContent: 'flex-start',
                                                        borderColor: '#ef4444',
                                                        color: '#ef4444',
                                                        borderWidth: '2px'
                                                    }}
                                                />
                                            </Grid>
                                        ))}
                                    </Grid>
                                </div>
                            )}

                            {/* Team Section */}
                            {aboutData?.team && aboutData.team.length > 0 && (
                                <div style={{
                                    backdropFilter: 'blur(20px) saturate(180%)',
                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.85), rgba(18,18,18,0.65))' : 'linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.65))',
                                    border: '1px solid rgba(0,0,0,0.05)',
                                    borderRadius: '24px',
                                    padding: '24px',
                                    boxShadow: '0 20px 60px rgba(0,0,0,0.08)'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                            <People style={{ marginRight: '8px', color: '#1976d2', fontSize: '28px' }} />
                                            <Typography variant="h5" style={{ fontWeight: 600 }}>Meet Our Team</Typography>
                                        </div>
                                        <Typography style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>
                                            {aboutData.team.length} Members
                                        </Typography>
                                    </div>
                                    <Grid container spacing={3}>
                                        {aboutData.team.map((member) => (
                                            <Grid item xs={12} sm={6} md={4} lg={3} key={member._id}>
                                                <div style={{
                                                    width: '280px',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    gap: '16px',
                                                    padding: '20px',
                                                    textAlign: 'center',
                                                    position: 'relative',
                                                    backdropFilter: 'blur(20px) saturate(180%)',
                                                    background: isDarkMode ? 'linear-gradient(135deg, rgba(18,18,18,0.9), rgba(18,18,18,0.7))' : 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))',
                                                    border: '1px solid rgba(0,0,0,0.05)',
                                                    borderRadius: '20px',
                                                    boxShadow: '0 15px 40px rgba(0,0,0,0.1)'
                                                }}>
                                                    {isAdmin && (
                                                        <div style={{ position: 'absolute', top: '8px', right: '8px', display: 'flex', gap: '4px' }}>
                                                            <IconButton size="small" style={{ color: '#1976d2' }} onClick={() => handleEditMemberClick(member)}>
                                                                <Edit fontSize="small" />
                                                            </IconButton>
                                                            <IconButton size="small" style={{ color: '#f44336' }} onClick={() => handleDeleteTeamMember(member._id)}>
                                                                <Delete fontSize="small" />
                                                            </IconButton>
                                                        </div>
                                                    )}
                                                    <Avatar src={member.imageUrl} style={{ width: '120px', height: '120px', marginBottom: '16px' }} />
                                                    <Typography variant="h6" style={{ fontWeight: 600 }}>{member.name}</Typography>
                                                    <Typography variant="subtitle1" style={{ color: '#1976d2', marginBottom: '8px' }}>{member.role}</Typography>
                                                    <Typography variant="body2" style={{ color: isDarkMode ? '#b0b0b0' : '#666', marginBottom: '16px' }}>
                                                        {member.bio}
                                                    </Typography>
                                                    {member.linkedin && (
                                                        <Tooltip title="View LinkedIn Profile">
                                                            <IconButton style={{ color: '#1976d2' }} onClick={() => window.open(member.linkedin, '_blank')}>
                                                                <LinkedIn />
                                                            </IconButton>
                                                        </Tooltip>
                                                    )}
                                                </div>
                                            </Grid>
                                        ))}
                                    </Grid>
                                </div>
                            )}
                        </Container>
                    )}
                </div>
            </div>

            {/* ==================== BASIC INFO DIALOG ==================== */}
            <Dialog open={basicDialogOpen} onClose={() => setBasicDialogOpen(false)} maxWidth="lg" fullWidth style={{ '& .MuiDialog-paper': { borderRadius: '24px' } }}>
                <DialogTitle>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <Description style={{ marginRight: '8px', color: '#1976d2' }} />
                        Basic Information
                    </div>
                </DialogTitle>
                <DialogContent style={{ padding: '32px' }}>
                    <Grid container spacing={3}>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Company Name"
                                fullWidth
                                value={basicFormData.companyName}
                                onChange={(e) => setBasicFormData({ ...basicFormData, companyName: e.target.value })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Slogan"
                                fullWidth
                                value={basicFormData.slogan}
                                onChange={(e) => setBasicFormData({ ...basicFormData, slogan: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                label="Description"
                                multiline
                                rows={6}
                                fullWidth
                                value={basicFormData.description}
                                onChange={(e) => setBasicFormData({ ...basicFormData, description: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Mission"
                                multiline
                                rows={4}
                                fullWidth
                                value={basicFormData.mission}
                                onChange={(e) => setBasicFormData({ ...basicFormData, mission: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Vision"
                                multiline
                                rows={4}
                                fullWidth
                                value={basicFormData.vision}
                                onChange={(e) => setBasicFormData({ ...basicFormData, vision: e.target.value })}
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions style={{ padding: '24px 32px' }}>
                    <Button onClick={() => setBasicDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleUpdateBasicInfo} style={{ backgroundColor: '#3b82f6', color: 'white' }}>
                        Save Basic Info
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ==================== CORE VALUES DIALOG ==================== */}
            <Dialog open={valuesDialogOpen} onClose={() => {
                setValuesDialogOpen(false);
                setNewValue('');
                setEditingValue(null);
            }} maxWidth="md" fullWidth style={{ '& .MuiDialog-paper': { borderRadius: '24px' } }}>
                <DialogTitle>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <Star style={{ marginRight: '8px', color: '#10b981' }} />
                        Core Values
                    </div>
                </DialogTitle>
                <DialogContent style={{ padding: '32px' }}>
                    <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
                        <TextField
                            label="Add New Value"
                            fullWidth
                            value={newValue}
                            onChange={(e) => setNewValue(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleAddValue()}
                        />
                        <Button
                            variant="contained"
                            onClick={editingValue !== null ? handleSaveValueEdit : handleAddValue}
                            disabled={!newValue.trim()}
                            style={{ backgroundColor: '#10b981', minWidth: '120px' }}
                        >
                            {editingValue !== null ? 'Update' : 'Add'}
                        </Button>
                        {editingValue !== null && (
                            <Button variant="outlined" onClick={() => { setNewValue(''); setEditingValue(null); }}>
                                Cancel
                            </Button>
                        )}
                    </div>
                    <List style={{ padding: 0 }}>
                        {tempValues.map((value, index) => (
                            <ListItem key={index} style={{ padding: '8px 0' }}>
                                <ListItemText primary={value} />
                                <ListItemSecondaryAction>
                                    <IconButton edge="end" size="small" onClick={() => handleEditValue(index)} style={{ color: '#10b981' }}>
                                        <Edit />
                                    </IconButton>
                                    <IconButton edge="end" size="small" onClick={() => handleDeleteValue(index)} style={{ color: '#f44336' }}>
                                        <Delete />
                                    </IconButton>
                                </ListItemSecondaryAction>
                            </ListItem>
                        ))}
                    </List>
                </DialogContent>
                <DialogActions style={{ padding: '24px 32px' }}>
                    <Button onClick={() => setValuesDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSaveValues} style={{ backgroundColor: '#10b981', color: 'white' }}>
                        Save Core Values
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ==================== STATS DIALOG ==================== */}
            <Dialog open={statsDialogOpen} onClose={() => {
                setStatsDialogOpen(false);
                setNewStat({ label: '', value: '', suffix: '' });
                setEditingStat(null);
            }} maxWidth="md" fullWidth style={{ '& .MuiDialog-paper': { borderRadius: '24px' } }}>
                <DialogTitle>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <BarChart style={{ marginRight: '8px', color: '#f59e0b' }} />
                        Statistics
                    </div>
                </DialogTitle>
                <DialogContent style={{ padding: '32px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '16px', marginBottom: '24px' }}>
                        <TextField label="Label" fullWidth value={newStat.label} onChange={(e) => setNewStat({ ...newStat, label: e.target.value })} />
                        <TextField label="Value" fullWidth value={newStat.value} onChange={(e) => setNewStat({ ...newStat, value: e.target.value })} />
                        <TextField label="Suffix" fullWidth value={newStat.suffix} onChange={(e) => setNewStat({ ...newStat, suffix: e.target.value })} />
                        <Button variant="contained" onClick={handleSaveStat} disabled={!newStat.label || !newStat.value} style={{ height: '56px', backgroundColor: '#f59e0b' }}>
                            {editingStat ? 'Update' : 'Add'}
                        </Button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                        {tempStats.map((stat) => (
                            <div key={stat._id} style={{ padding: '16px', backgroundColor: isDarkMode ? '#1e1e1e' : '#fafafa' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <Typography variant="h6">{stat.value}{stat.suffix}</Typography>
                                        <Typography style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>{stat.label}</Typography>
                                    </div>
                                    <div>
                                        <IconButton size="small" onClick={() => handleEditStat(stat)} style={{ color: '#f59e0b' }}>
                                            <Edit />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleDeleteStat(stat._id)} style={{ color: '#f44336' }}>
                                            <Delete />
                                        </IconButton>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </DialogContent>
                <DialogActions style={{ padding: '24px 32px' }}>
                    <Button onClick={() => setStatsDialogOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* ==================== TIMELINE DIALOG ==================== */}
            <Dialog open={timelineDialogOpen} onClose={() => {
                setTimelineDialogOpen(false);
                setNewTimeline({ year: '', title: '', description: '' });
                setEditingTimeline(null);
            }} maxWidth="md" fullWidth style={{ '& .MuiDialog-paper': { borderRadius: '24px' } }}>
                <DialogTitle>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <TimelineIcon style={{ marginRight: '8px', color: '#8b5cf6' }} />
                        Timeline
                    </div>
                </DialogTitle>
                <DialogContent style={{ padding: '32px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr auto', gap: '16px', marginBottom: '24px' }}>
                        <TextField label="Year" fullWidth value={newTimeline.year} onChange={(e) => setNewTimeline({ ...newTimeline, year: e.target.value })} />
                        <TextField label="Title" fullWidth value={newTimeline.title} onChange={(e) => setNewTimeline({ ...newTimeline, title: e.target.value })} />
                        <TextField label="Description" fullWidth value={newTimeline.description} onChange={(e) => setNewTimeline({ ...newTimeline, description: e.target.value })} />
                        <Button variant="contained" onClick={handleSaveTimeline} disabled={!newTimeline.year || !newTimeline.title} style={{ height: '56px', backgroundColor: '#8b5cf6' }}>
                            {editingTimeline ? 'Update' : 'Add'}
                        </Button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {tempTimeline.map((item) => (
                            <div key={item._id} style={{ padding: '16px', backgroundColor: isDarkMode ? '#1e1e1e' : '#fafafa' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <Typography variant="h6" style={{ color: '#8b5cf6' }}>{item.year}</Typography>
                                        <Typography variant="subtitle1">{item.title}</Typography>
                                        {item.description && (
                                            <Typography style={{ color: isDarkMode ? '#b0b0b0' : '#666' }}>{item.description}</Typography>
                                        )}
                                    </div>
                                    <div>
                                        <IconButton size="small" onClick={() => handleEditTimeline(item)} style={{ color: '#8b5cf6' }}>
                                            <Edit />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleDeleteTimeline(item._id)} style={{ color: '#f44336' }}>
                                            <Delete />
                                        </IconButton>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </DialogContent>
                <DialogActions style={{ padding: '24px 32px' }}>
                    <Button onClick={() => setTimelineDialogOpen(false)}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* ==================== ACHIEVEMENTS DIALOG ==================== */}
            <Dialog open={achievementsDialogOpen} onClose={() => {
                setAchievementsDialogOpen(false);
                setNewAchievement('');
                setEditingAchievement(null);
            }} maxWidth="md" fullWidth style={{ '& .MuiDialog-paper': { borderRadius: '24px' } }}>
                <DialogTitle>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <EmojiEvents style={{ marginRight: '8px', color: '#ef4444' }} />
                        Achievements
                    </div>
                </DialogTitle>
                <DialogContent style={{ padding: '32px' }}>
                    <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
                        <TextField
                            label="Add New Achievement"
                            fullWidth
                            value={newAchievement}
                            onChange={(e) => setNewAchievement(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleAddAchievement()}
                        />
                        <Button
                            variant="contained"
                            onClick={editingAchievement !== null ? handleSaveAchievementEdit : handleAddAchievement}
                            disabled={!newAchievement.trim()}
                            style={{ backgroundColor: '#ef4444', minWidth: '120px' }}
                        >
                            {editingAchievement !== null ? 'Update' : 'Add'}
                        </Button>
                        {editingAchievement !== null && (
                            <Button variant="outlined" onClick={() => { setNewAchievement(''); setEditingAchievement(null); }}>
                                Cancel
                            </Button>
                        )}
                    </div>
                    <List style={{ padding: 0 }}>
                        {tempAchievements.map((achievement, index) => (
                            <ListItem key={index} style={{ padding: '8px 0' }}>
                                <ListItemText primary={achievement} />
                                <ListItemSecondaryAction>
                                    <IconButton edge="end" size="small" onClick={() => handleEditAchievement(index)} style={{ color: '#ef4444' }}>
                                        <Edit />
                                    </IconButton>
                                    <IconButton edge="end" size="small" onClick={() => handleDeleteAchievement(index)} style={{ color: '#f44336' }}>
                                        <Delete />
                                    </IconButton>
                                </ListItemSecondaryAction>
                            </ListItem>
                        ))}
                    </List>
                </DialogContent>
                <DialogActions style={{ padding: '24px 32px' }}>
                    <Button onClick={() => setAchievementsDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSaveAchievements} style={{ backgroundColor: '#ef4444', color: 'white' }}>
                        Save Achievements
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ==================== ADD TEAM MEMBER DIALOG ==================== */}
            <Dialog open={addMemberDialogOpen} onClose={() => setAddMemberDialogOpen(false)} maxWidth="md" fullWidth style={{ '& .MuiDialog-paper': { borderRadius: '24px' } }}>
                <DialogTitle>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                        <Add style={{ marginRight: '8px', color: '#1976d2' }} />
                        Add Team Member
                    </div>
                </DialogTitle>
                <DialogContent style={{ padding: '32px' }}>
                    <Grid container spacing={3}>
                        <Grid item xs={12}>
                            <div {...getImageRootProps()} style={{
                                border: '2px dashed #ccc',
                                borderRadius: '12px',
                                padding: '32px',
                                textAlign: 'center',
                                cursor: 'pointer',
                                backgroundColor: isDarkMode ? '#1e1e1e' : '#fafafa'
                            }}>
                                <input {...getImageInputProps()} />
                                {memberImagePreview ? (
                                    <Avatar src={memberImagePreview} style={{ width: '120px', height: '120px', margin: '0 auto 16px' }} />
                                ) : (
                                    <Image style={{ fontSize: '48px', color: '#ccc', marginBottom: '16px' }} />
                                )}
                                <Typography>Drag & drop an image here, or click to select</Typography>
                                <Typography variant="caption" style={{ color: '#666' }}>Recommended: 400x400px</Typography>
                            </div>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Name"
                                fullWidth
                                value={memberData.name}
                                onChange={(e) => setMemberData({ ...memberData, name: e.target.value })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Role"
                                fullWidth
                                value={memberData.role}
                                onChange={(e) => setMemberData({ ...memberData, role: e.target.value })}
                                required
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                label="Bio"
                                multiline
                                rows={3}
                                fullWidth
                                value={memberData.bio}
                                onChange={(e) => setMemberData({ ...memberData, bio: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                label="LinkedIn URL"
                                fullWidth
                                value={memberData.linkedin}
                                onChange={(e) => setMemberData({ ...memberData, linkedin: e.target.value })}
                                placeholder="https://linkedin.com/in/username"
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Order"
                                type="number"
                                fullWidth
                                value={memberData.order}
                                onChange={(e) => setMemberData({ ...memberData, order: parseInt(e.target.value) || 1 })}
                            />
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={memberData.isActive}
                                    onChange={(e) => setMemberData({ ...memberData, isActive: e.target.value })}
                                    label="Status"
                                >
                                    <MenuItem value={true}>Active</MenuItem>
                                    <MenuItem value={false}>Inactive</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions style={{ padding: '24px 32px' }}>
                    <Button onClick={() => setAddMemberDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleAddTeamMember} style={{ backgroundColor: '#1976d2', color: 'white' }}>
                        Add Member
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ==================== EDIT TEAM MEMBER DIALOG ==================== */}
            <Dialog
                open={editMemberDialogOpen}
                onClose={() => setEditMemberDialogOpen(false)}
                maxWidth="md"
                fullWidth
                sx={{
                    "& .MuiDialog-paper": {
                        borderRadius: "24px",
                        padding: "8px",
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        fontWeight: 700,
                        fontSize: "1.3rem",
                    }}
                >
                    <Edit sx={{ color: "#1976d2" }} />
                    Edit Team Member
                </DialogTitle>

                <DialogContent sx={{ padding: "28px" }}>
                    <Grid container spacing={3}>
                        {/* IMAGE UPLOAD */}
                        <Grid item xs={12}>
                            <div
                                {...getImageRootProps()}
                                style={{
                                    border: "2px dashed #B0B0B0",
                                    borderRadius: "16px",
                                    padding: "32px",
                                    textAlign: "center",
                                    cursor: "pointer",
                                    transition: "0.3s",
                                    backgroundColor: isDarkMode ? "#1d1d1d" : "#f5f5f5",
                                }}
                            >
                                <input {...getImageInputProps()} />
                                {memberImagePreview ? (
                                    <Avatar
                                        src={memberImagePreview}
                                        sx={{ width: 120, height: 120, margin: "0 auto 12px" }}
                                    />
                                ) : (
                                    <Image
                                        sx={{ fontSize: 48, color: "#A9A9A9", marginBottom: "12px" }}
                                    />
                                )}

                                <Typography sx={{ fontWeight: 500 }}>
                                    Drag & drop an image or click to select
                                </Typography>

                                <Typography variant="caption" sx={{ color: "gray" }}>
                                    (Leave empty to keep current image)
                                </Typography>
                            </div>
                        </Grid>

                        {/* TEXT FIELDS */}
                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Name"
                                fullWidth
                                value={memberData.name}
                                onChange={(e) =>
                                    setMemberData({ ...memberData, name: e.target.value })
                                }
                                required
                            />
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Role"
                                fullWidth
                                value={memberData.role}
                                onChange={(e) =>
                                    setMemberData({ ...memberData, role: e.target.value })
                                }
                                required
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <TextField
                                label="Bio"
                                multiline
                                rows={3}
                                fullWidth
                                value={memberData.bio}
                                onChange={(e) =>
                                    setMemberData({ ...memberData, bio: e.target.value })
                                }
                            />
                        </Grid>

                        <Grid item xs={12}>
                            <TextField
                                label="LinkedIn URL"
                                fullWidth
                                value={memberData.linkedin}
                                onChange={(e) =>
                                    setMemberData({ ...memberData, linkedin: e.target.value })
                                }
                            />
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <TextField
                                label="Order"
                                type="number"
                                fullWidth
                                value={memberData.order}
                                onChange={(e) =>
                                    setMemberData({
                                        ...memberData,
                                        order: parseInt(e.target.value) || 1,
                                    })
                                }
                            />
                        </Grid>

                        <Grid item xs={12} md={6}>
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={memberData.isActive}
                                    label="Status"
                                    onChange={(e) =>
                                        setMemberData({ ...memberData, isActive: e.target.value })
                                    }
                                >
                                    <MenuItem value={true}>Active</MenuItem>
                                    <MenuItem value={false}>Inactive</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </DialogContent>

                <DialogActions sx={{ padding: "20px 28px" }}>
                    <Button onClick={() => setEditMemberDialogOpen(false)}>Cancel</Button>

                    <Button
                        variant="contained"
                        onClick={handleEditTeamMember}
                        sx={{
                            backgroundColor: "#1976d2",
                            color: "white",
                            borderRadius: "10px",
                            paddingX: 3,
                            "&:hover": { backgroundColor: "#1158a1" },
                        }}
                    >
                        Update Member
                    </Button>
                </DialogActions>
            </Dialog>

            {/* ==================== SNACKBAR ==================== */}
            <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
                <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} style={{ width: '100%' }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </div>
    );
};

export default AboutScreen;