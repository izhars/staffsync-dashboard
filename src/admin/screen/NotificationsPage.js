// src/pages/AdminNotifications.jsx
import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Select,
  MenuItem,
  Button,
  Pagination,
  Stack,
  Skeleton,
  Fade,
  Divider,
  Chip,
  Alert,
  Snackbar,
  Grid,
  Paper,
  IconButton,
  Tooltip,
  Badge,
  ToggleButton,
  ToggleButtonGroup,
  useTheme,
  alpha,
} from '@mui/material';
import NotificationCard from '../component/NotificationCard';
import NotificationApi from '../api/NotificationApi';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { BASE_URL } from '../api/config';
import {
  FilterList,
  NotificationsActive,
  NotificationsNone,
  Refresh,
  DeleteSweep,
  MarkEmailRead,
  ClearAll,
  ViewModule,
  ViewList,
} from '@mui/icons-material';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [filter, setFilter] = useState({ type: '', read: '' });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newHighlightId, setNewHighlightId] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'grid'
  const [selectedNotifications, setSelectedNotifications] = useState([]);
  
  const navigate = useNavigate();
  const socketRef = useRef(null);
  const highlightTimeoutRef = useRef(null);
  const theme = useTheme();

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const res = await NotificationApi.getMyNotifications({
        page,
        limit,
        type: filter.type,
        read: filter.read,
      });

      const array = Array.isArray(res.data?.data) 
        ? res.data.data 
        : Array.isArray(res.data) 
        ? res.data 
        : [];
      
      setNotifications(array);
      setTotalPages(res.data?.pagination?.pages || 1);
      setTotalItems(res.data?.pagination?.total || 0);
      
      // Clear selection when data changes
      setSelectedNotifications([]);
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Failed to load notifications. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, limit, filter]);

  const handleRefresh = () => {
    setRefreshing(true);
    // fetchNotifications();
  };

  // useEffect(() => {
  //   fetchNotifications();
  // }, [fetchNotifications]);

  // Socket.IO connection
  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) return;

    socketRef.current = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketRef.current.emit('register', userId);

    socketRef.current.on('notification:new', (newNotification) => {
      setNotifications((prev) => {
        if (prev.some(n => n._id === newNotification._id)) {
          return prev;
        }
        return [newNotification, ...prev];
      });
      
      setNewHighlightId(newNotification._id);
      
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
      
      highlightTimeoutRef.current = setTimeout(() => {
        setNewHighlightId(null);
      }, 4000);
      
      // Play notification sound
      playNotificationSound();
    });

    socketRef.current.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
    });

    return () => {
      if (highlightTimeoutRef.current) {
        clearTimeout(highlightTimeoutRef.current);
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const playNotificationSound = () => {
    try {
      const audio = new Audio('/notification.mp3');
      audio.volume = 0.3;
      audio.play().catch(e => console.log('Audio play failed:', e));
    } catch (e) {
      console.log('Sound error:', e);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await NotificationApi.markAsRead(id);
      
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      
      // Remove from selection if selected
      setSelectedNotifications(prev => prev.filter(nId => nId !== id));
      
      setSuccessMessage('Notification marked as read');
    } catch (err) {
      console.error('Mark as read error:', err);
      setError('Failed to mark notification as read');
    }
  };

  const handleMarkSelectedAsRead = async () => {
    if (selectedNotifications.length === 0) return;
    
    try {
      await Promise.all(selectedNotifications.map(id => 
        NotificationApi.markAsRead(id)
      ));
      
      setNotifications((prev) =>
        prev.map((n) => 
          selectedNotifications.includes(n._id) ? { ...n, read: true } : n
        )
      );
      
      setSelectedNotifications([]);
      setSuccessMessage(`${selectedNotifications.length} notification(s) marked as read`);
    } catch (err) {
      console.error('Mark selected as read error:', err);
      setError('Failed to mark notifications as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await NotificationApi.markAllAsRead();
      
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true }))
      );
      
      setSelectedNotifications([]);
      setSuccessMessage('All notifications marked as read');
    } catch (err) {
      console.error('Mark all as read error:', err);
      setError('Failed to mark all notifications as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      await NotificationApi.deleteNotification(id);
      
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      
      // Remove from selection if selected
      setSelectedNotifications(prev => prev.filter(nId => nId !== id));
      
      setSuccessMessage('Notification deleted');
    } catch (err) {
      console.error('Delete error:', err);
      setError('Failed to delete notification');
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedNotifications.length === 0) return;
    
    try {
      await NotificationApi.deleteMultiple(selectedNotifications);
      
      setNotifications((prev) =>
        prev.filter((n) => !selectedNotifications.includes(n._id))
      );
      
      setSelectedNotifications([]);
      setSuccessMessage(`${selectedNotifications.length} notification(s) deleted`);
    } catch (err) {
      console.error('Delete selected error:', err);
      setError('Failed to delete notifications');
    }
  };

  const handleDeleteAll = async () => {
    if (!window.confirm('Are you sure you want to delete all notifications?')) return;
    
    try {
      const allIds = notifications.map(n => n._id);
      await NotificationApi.deleteMultiple(allIds);
      
      setNotifications([]);
      setSelectedNotifications([]);
      setSuccessMessage('All notifications deleted');
    } catch (err) {
      console.error('Delete all error:', err);
      setError('Failed to delete all notifications');
    }
  };

  const handleClick = (notification) => {
    const { _id, read, meta } = notification;
    
    // Mark as read when clicked if not already read
    if (!read) {
      handleMarkAsRead(_id);
    }
    
    // Navigate based on notification type and meta data
    if (meta?.leaveId) {
      navigate(`/admin/leaves/${meta.leaveId}`);
    } else if (meta?.applicantId) {
      navigate(`/admin/employee/${meta.applicantId}`);
    }
  };

  const handleSelectNotification = (id) => {
    setSelectedNotifications(prev => 
      prev.includes(id) 
        ? prev.filter(nId => nId !== id)
        : [...prev, id]
    );
  };

  const handleFilterChange = (key, value) => {
    setFilter((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilter({ type: '', read: '' });
    setPage(1);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasFilters = filter.type || filter.read;

  // Group notifications by date
  const groupByDate = (notifs) => {
    const groups = {};
    notifs.forEach(notification => {
      const date = new Date(notification.createdAt).toLocaleDateString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(notification);
    });
    return groups;
  };

  const groupedNotifications = groupByDate(notifications);

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, mx: 'auto', minHeight: '80vh' }}>
      {/* Header */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          mb: 3, 
          borderRadius: 3,
          background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${alpha(theme.palette.primary.main, 0.05)} 100%)`,
          border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        }}
      >
        <Stack 
          direction={{ xs: 'column', md: 'row' }} 
          justifyContent="space-between" 
          alignItems={{ xs: 'flex-start', md: 'center' }} 
          gap={3}
        >
          <Stack direction="row" alignItems="center" gap={2}>
            <Badge 
              badgeContent={unreadCount} 
              color="error" 
              max={99}
              sx={{
                '& .MuiBadge-badge': {
                  fontSize: '0.75rem',
                  height: 22,
                  minWidth: 22,
                }
              }}
            >
              <NotificationsActive sx={{ fontSize: 32, color: 'primary.main' }} />
            </Badge>
            <Box>
              <Typography variant="h4" fontWeight={700} gutterBottom>
                Notifications
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {totalItems} total • {unreadCount} unread • {selectedNotifications.length} selected
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" gap={1} flexWrap="wrap">
            <Tooltip title="Refresh">
              <IconButton onClick={handleRefresh} disabled={refreshing}>
                <Refresh sx={{ 
                  animation: refreshing ? 'spin 1s linear infinite' : 'none',
                  '@keyframes spin': {
                    '0%': { transform: 'rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg)' },
                  }
                }} />
              </IconButton>
            </Tooltip>
            
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(e, val) => val && setViewMode(val)}
              size="small"
            >
              <ToggleButton value="list">
                <ViewList />
              </ToggleButton>
              <ToggleButton value="grid">
                <ViewModule />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Stack>

        {/* Filters */}
        <Box sx={{ mt: 3 }}>
          <Stack direction="row" alignItems="center" gap={1} mb={2}>
            <FilterList fontSize="small" color="action" />
            <Typography variant="subtitle2" color="text.secondary">
              FILTERS
            </Typography>
          </Stack>
          
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={4}>
              <Select
                fullWidth
                value={filter.type}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                displayEmpty
                size="small"
                sx={{ 
                  backgroundColor: 'background.paper',
                  '& .MuiSelect-select': { py: 1.25 }
                }}
              >
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="info">ℹ️ Info</MenuItem>
                <MenuItem value="success">✅ Success</MenuItem>
                <MenuItem value="warning">⚠️ Warning</MenuItem>
                <MenuItem value="error">❌ Error</MenuItem>
                <MenuItem value="system">⚙️ System</MenuItem>
              </Select>
            </Grid>
            
            <Grid item xs={12} sm={6} md={4}>
              <Select
                fullWidth
                value={filter.read}
                onChange={(e) => handleFilterChange('read', e.target.value)}
                displayEmpty
                size="small"
                sx={{ 
                  backgroundColor: 'background.paper',
                  '& .MuiSelect-select': { py: 1.25 }
                }}
              >
                <MenuItem value="">All Status</MenuItem>
                <MenuItem value="false">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      bgcolor: 'primary.main' 
                    }} />
                    Unread
                  </Box>
                </MenuItem>
                <MenuItem value="true">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ 
                      width: 8, 
                      height: 8, 
                      borderRadius: '50%', 
                      bgcolor: 'text.disabled' 
                    }} />
                    Read
                  </Box>
                </MenuItem>
              </Select>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Stack direction="row" gap={1}>
                <Button
                  fullWidth
                  variant="outlined"
                  size="small"
                  onClick={handleClearFilters}
                  disabled={!hasFilters}
                  startIcon={<ClearAll />}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  Clear Filters
                </Button>
                
                <Select
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  size="small"
                  sx={{ minWidth: 80 }}
                >
                  <MenuItem value={4}>4 per page</MenuItem>
                  <MenuItem value={8}>8 per page</MenuItem>
                  <MenuItem value={12}>12 per page</MenuItem>
                  <MenuItem value={20}>20 per page</MenuItem>
                </Select>
              </Stack>
            </Grid>
          </Grid>
        </Box>

        {/* Bulk Actions - Only show when items are selected */}
        {selectedNotifications.length > 0 && (
          <Fade in>
            <Paper 
              elevation={2} 
              sx={{ 
                mt: 3, 
                p: 2, 
                borderRadius: 2,
                backgroundColor: alpha(theme.palette.primary.main, 0.05),
                border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Typography variant="body2" fontWeight={600}>
                  {selectedNotifications.length} notification(s) selected
                </Typography>
                <Stack direction="row" gap={1}>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={handleMarkSelectedAsRead}
                    startIcon={<MarkEmailRead />}
                  >
                    Mark Read
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={handleDeleteSelected}
                    startIcon={<DeleteSweep />}
                  >
                    Delete
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          </Fade>
        )}
      </Paper>

      {/* Main Content */}
      <Box sx={{ position: 'relative' }}>
        {loading ? (
          <Grid container spacing={2}>
            {[...Array(limit)].map((_, i) => (
              <Grid item xs={12} key={i}>
                <Skeleton 
                  variant="rounded" 
                  height={120} 
                  sx={{ borderRadius: 3 }} 
                />
              </Grid>
            ))}
          </Grid>
        ) : notifications.length === 0 ? (
          <Paper 
            sx={{ 
              textAlign: 'center', 
              py: 8,
              borderRadius: 3,
              backgroundColor: 'background.default',
            }}
          >
            <NotificationsNone sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No notifications found
            </Typography>
            <Typography variant="body2" color="text.disabled" sx={{ mb: 3 }}>
              {hasFilters 
                ? 'Try adjusting your filters to see more results' 
                : 'You\'re all caught up! New notifications will appear here.'}
            </Typography>
            {hasFilters && (
              <Button
                variant="outlined"
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            )}
          </Paper>
        ) : viewMode === 'list' ? (
          <Stack spacing={3}>
            {Object.entries(groupedNotifications).map(([date, dateNotifications]) => (
              <Box key={date}>
                <Typography 
                  variant="subtitle2" 
                  sx={{ 
                    mb: 2, 
                    px: 1,
                    color: 'text.secondary',
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Box sx={{ 
                    flexGrow: 1, 
                    height: 1, 
                    bgcolor: 'divider' 
                  }} />
                  {date}
                  <Box sx={{ 
                    flexGrow: 1, 
                    height: 1, 
                    bgcolor: 'divider' 
                  }} />
                </Typography>
                <Stack spacing={2}>
                  {dateNotifications.map((notification) => (
                    <Fade key={notification._id} in timeout={400}>
                      <Box>
                        <NotificationCard
                          notification={notification}
                          onRead={() => handleMarkAsRead(notification._id)}
                          onDelete={() => handleDelete(notification._id)}
                          onClick={() => handleClick(notification)}
                          onSelect={() => handleSelectNotification(notification._id)}
                          selected={selectedNotifications.includes(notification._id)}
                          highlight={newHighlightId === notification._id}
                          viewMode={viewMode}
                        />
                      </Box>
                    </Fade>
                  ))}
                </Stack>
              </Box>
            ))}
          </Stack>
        ) : (
          <Grid container spacing={2}>
            {notifications.map((notification) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={notification._id}>
                <Fade in timeout={400}>
                  <Box>
                    <NotificationCard
                      notification={notification}
                      onRead={() => handleMarkAsRead(notification._id)}
                      onDelete={() => handleDelete(notification._id)}
                      onClick={() => handleClick(notification)}
                      onSelect={() => handleSelectNotification(notification._id)}
                      selected={selectedNotifications.includes(notification._id)}
                      highlight={newHighlightId === notification._id}
                      viewMode={viewMode}
                    />
                  </Box>
                </Fade>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Global Actions */}
        {notifications.length > 0 && (
          <Paper 
            elevation={0}
            sx={{ 
              mt: 4, 
              p: 2, 
              borderRadius: 3,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 2,
              border: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Showing {Math.min(limit, notifications.length)} of {totalItems} notifications
            </Typography>
            
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button
                variant="outlined"
                size="small"
                onClick={handleMarkAllAsRead}
                disabled={unreadCount === 0}
                startIcon={<MarkEmailRead />}
              >
                Mark All Read
              </Button>
              <Button
                variant="outlined"
                size="small"
                color="error"
                onClick={handleDeleteAll}
                disabled={notifications.length === 0}
                startIcon={<DeleteSweep />}
              >
                Delete All
              </Button>
            </Stack>
          </Paper>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(e, val) => setPage(val)}
              color="primary"
              shape="rounded"
              showFirstButton
              showLastButton
              siblingCount={1}
              boundaryCount={1}
              sx={{
                '& .MuiPaginationItem-root': {
                  borderRadius: 2,
                }
              }}
            />
          </Box>
        )}
      </Box>

      {/* Success Snackbar */}
      <Snackbar
        open={!!successMessage}
        autoHideDuration={3000}
        onClose={() => setSuccessMessage('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSuccessMessage('')} 
          severity="success" 
          variant="filled"
          sx={{ width: '100%', borderRadius: 2 }}
        >
          {successMessage}
        </Alert>
      </Snackbar>

      {/* Error Snackbar */}
      <Snackbar
        open={!!error}
        autoHideDuration={4000}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setError(null)} 
          severity="error" 
          variant="filled"
          sx={{ width: '100%', borderRadius: 2 }}
        >
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
}