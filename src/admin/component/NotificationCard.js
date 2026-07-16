// src/component/NotificationCard.jsx - Fixed version
import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Chip,
  Checkbox,
  Collapse,
  Menu,
  MenuItem,
  ListItemIcon,
  Stack,
  Paper,
  alpha,
  useTheme,
} from '@mui/material';
import {
  CheckCircleOutline,
  DeleteOutline,
  NotificationsActive,
  WarningAmber,
  ErrorOutline,
  InfoOutlined,
  MoreVert,
  OpenInNew,
  CalendarToday,
  Person,
  AccessTime,
  ExpandMore,
  ExpandLess,
} from '@mui/icons-material';

// Safe color getter function
const getColorFromTheme = (theme, colorPath) => {
  if (!colorPath) return theme.palette.primary.main;
  
  const parts = colorPath.split('.');
  let colorObj = theme.palette;
  
  for (const part of parts) {
    if (colorObj && colorObj[part] !== undefined) {
      colorObj = colorObj[part];
    } else {
      return theme.palette.primary.main;
    }
  }
  
  return colorObj || theme.palette.primary.main;
};

// Default config for unknown types
const defaultConfig = {
  icon: <InfoOutlined color="primary" />,
  color: 'primary.main',
  bgColor: 'primary.50',
  borderColor: 'primary.100',
};

const typeConfig = {
  success: {
    icon: <CheckCircleOutline color="success" />,
    color: 'success.main',
    bgColor: 'success.50',
    borderColor: 'success.100',
  },
  warning: {
    icon: <WarningAmber color="warning" />,
    color: 'warning.main',
    bgColor: 'warning.50',
    borderColor: 'warning.100',
  },
  error: {
    icon: <ErrorOutline color="error" />,
    color: 'error.main',
    bgColor: 'error.50',
    borderColor: 'error.100',
  },
  info: {
    icon: <InfoOutlined color="info" />,
    color: 'info.main',
    bgColor: 'info.50',
    borderColor: 'info.100',
  },
  system: {
    icon: <NotificationsActive color="primary" />,
    color: 'primary.main',
    bgColor: 'primary.50',
    borderColor: 'primary.100',
  },
};

export default function NotificationCard({
  notification,
  onRead,
  onDelete,
  onClick,
  onSelect,
  selected = false,
  highlight = false,
  viewMode = 'list',
}) {
  // Default notification object to prevent undefined errors
  const safeNotification = notification || {};
  
  const {
    _id,
    title = 'Notification',
    message = 'No message available',
    createdAt = new Date().toISOString(),
    type = 'info',
    read = false,
    meta = {},
    user,
    role,
    deleted,
  } = safeNotification;

  const [expanded, setExpanded] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  
  const theme = useTheme();

  // Safely get config based on type
  const config = typeConfig[type] || defaultConfig;
  const hasMeta = meta && Object.keys(meta).length > 0;

  const formatTime = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (error) {
      return '--:--';
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const handleClickCard = (e) => {
    // Don't trigger if clicking checkbox or menu button
    if (
      e.target.closest('.notification-checkbox') ||
      e.target.closest('.notification-menu-button')
    ) {
      return;
    }
    onClick?.(safeNotification);
  };

  const handleMenuClick = (event) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    setMenuOpen(true);
  };

  const handleMenuClose = (event) => {
    event?.stopPropagation();
    setAnchorEl(null);
    setMenuOpen(false);
  };

  const handleMarkAsRead = (event) => {
    event.stopPropagation();
    onRead?.();
    handleMenuClose();
  };

  const handleDelete = (event) => {
    event.stopPropagation();
    onDelete?.();
    handleMenuClose();
  };

  const handleSelect = (event) => {
    event.stopPropagation();
    onSelect?.(_id);
  };

  const handleExpand = (event) => {
    event.stopPropagation();
    setExpanded(!expanded);
  };

  const isGridView = viewMode === 'grid';
  
  // Get colors safely
  const borderColor = getColorFromTheme(theme, config.color);
  const bgColor = getColorFromTheme(theme, config.bgColor);

  return (
    <Card
      onClick={handleClickCard}
      sx={{
        borderRadius: 3,
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        backgroundColor: highlight
          ? 'rgba(34, 197, 94, 0.15)'
          : read
          ? 'background.paper'
          : alpha(bgColor, 0.3),
        border: `1px solid ${
          highlight
            ? theme.palette.success.main
            : selected
            ? theme.palette.primary.main
            : alpha(borderColor, 0.3)
        }`,
        boxShadow: read ? 0 : 2,
        position: 'relative',
        overflow: 'visible',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: 4,
          borderColor: selected
            ? theme.palette.primary.main
            : borderColor,
        },
        ...(isGridView && {
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }),
      }}
    >
      {/* Selection Checkbox */}
      {onSelect && (
        <Checkbox
          className="notification-checkbox"
          checked={selected}
          onChange={handleSelect}
          onClick={(e) => e.stopPropagation()}
          sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            zIndex: 1,
          }}
        />
      )}

      {/* Unread Indicator */}
      {!read && (
        <Box
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: borderColor,
            animation: 'pulse 2s infinite',
            '@keyframes pulse': {
              '0%': { opacity: 1 },
              '50%': { opacity: 0.3 },
              '100%': { opacity: 1 },
            },
          }}
        />
      )}

      {/* Highlight Effect */}
      {highlight && (
        <Box
          sx={{
            position: 'absolute',
            top: -2,
            left: -2,
            right: -2,
            bottom: -2,
            borderRadius: 'inherit',
            border: `2px solid ${theme.palette.success.main}`,
            animation: 'highlight 3s ease-out',
            '@keyframes highlight': {
              '0%': { opacity: 1 },
              '100%': { opacity: 0 },
            },
            pointerEvents: 'none',
          }}
        />
      )}

      <CardContent sx={{ p: isGridView ? 2 : 2.5 }}>
        <Stack
          direction={isGridView ? 'column' : 'row'}
          spacing={isGridView ? 1.5 : 2}
          alignItems={isGridView ? 'flex-start' : 'flex-start'}
        >
          {/* Type Icon */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 40,
              height: 40,
              borderRadius: '50%',
              backgroundColor: alpha(borderColor, 0.1),
              flexShrink: 0,
            }}
          >
            {config.icon}
          </Box>

          {/* Content */}
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            {/* Title and Meta */}
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-start"
              gap={1}
              sx={{ mb: 1 }}
            >
              <Typography
                variant="subtitle1"
                fontWeight={600}
                sx={{
                  color: read ? 'text.primary' : borderColor,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: isGridView ? 2 : 1,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {title}
              </Typography>

              {/* Action Menu */}
              <IconButton
                className="notification-menu-button"
                size="small"
                onClick={handleMenuClick}
                sx={{ mt: -0.5 }}
              >
                <MoreVert fontSize="small" />
              </IconButton>
            </Stack>

            {/* Message */}
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                mb: 1.5,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: isGridView ? 3 : 2,
                WebkitBoxOrient: 'vertical',
              }}
            >
              {message}
            </Typography>

            {/* Meta Information */}
            {hasMeta && !isGridView && (
              <Collapse in={expanded} timeout="auto">
                <Paper
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    mb: 1.5,
                    borderRadius: 2,
                    backgroundColor: 'background.default',
                  }}
                >
                  <Stack spacing={1}>
                    {meta.applicantName && (
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Person fontSize="small" color="action" />
                        <Typography variant="caption">
                          Applicant: {meta.applicantName}
                        </Typography>
                      </Stack>
                    )}
                    {meta.leaveType && (
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <CalendarToday fontSize="small" color="action" />
                        <Typography variant="caption">
                          Type: {meta.leaveType}
                        </Typography>
                      </Stack>
                    )}
                    {meta.totalDays && (
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <AccessTime fontSize="small" color="action" />
                        <Typography variant="caption">
                          Duration: {meta.totalDays} day(s)
                        </Typography>
                      </Stack>
                    )}
                    {meta.startDate && meta.endDate && (
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <CalendarToday fontSize="small" color="action" />
                        <Typography variant="caption">
                          Date: {formatDate(meta.startDate)} - {formatDate(meta.endDate)}
                        </Typography>
                      </Stack>
                    )}
                    {meta.leaveId && (
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                          ID: {meta.leaveId.substring(0, 8)}...
                        </Typography>
                      </Stack>
                    )}
                  </Stack>
                </Paper>
              </Collapse>
            )}

            {/* Footer */}
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mt: isGridView ? 1 : 0 }}
            >
              <Typography variant="caption" color="text.disabled">
                {formatTime(createdAt)} • {formatDate(createdAt)}
              </Typography>

              {hasMeta && !isGridView && (
                <IconButton size="small" onClick={handleExpand}>
                  {expanded ? <ExpandLess /> : <ExpandMore />}
                </IconButton>
              )}
            </Stack>
          </Box>
        </Stack>

        {/* Grid View Specific Content */}
        {isGridView && hasMeta && (
          <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
            <Stack spacing={1}>
              {meta.applicantName && (
                <Typography variant="caption" noWrap>
                  👤 {meta.applicantName}
                </Typography>
              )}
              {meta.leaveType && (
                <Chip
                  label={meta.leaveType}
                  size="small"
                  variant="outlined"
                  sx={{ 
                    height: 20, 
                    fontSize: '0.7rem',
                    borderColor: borderColor,
                    color: borderColor,
                  }}
                />
              )}
              {meta.totalDays && (
                <Typography variant="caption" color="text.secondary">
                  📅 {meta.totalDays} day(s)
                </Typography>
              )}
            </Stack>
          </Box>
        )}
      </CardContent>

      {/* Action Menu */}
      <Menu
        anchorEl={anchorEl}
        open={menuOpen}
        onClose={handleMenuClose}
        onClick={(e) => e.stopPropagation()}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        {!read && (
          <MenuItem onClick={handleMarkAsRead}>
            <ListItemIcon>
              <CheckCircleOutline fontSize="small" />
            </ListItemIcon>
            Mark as read
          </MenuItem>
        )}
        <MenuItem onClick={handleDelete}>
          <ListItemIcon>
            <DeleteOutline fontSize="small" color="error" />
          </ListItemIcon>
          Delete
        </MenuItem>
        <MenuItem onClick={(e) => { e.stopPropagation(); handleMenuClose(); }}>
          <ListItemIcon>
            <OpenInNew fontSize="small" />
          </ListItemIcon>
          Open in new tab
        </MenuItem>
      </Menu>
    </Card>
  );
}