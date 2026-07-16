import React, { useContext, useState, useMemo, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';

const Sidebar = ({
  isCollapsed: externalCollapsed,
  onToggle,
  isDarkMode,
  mobileOpen = false,
  onMobileClose = () => { }
}) => {
  const { admin } = useContext(AdminContext);
  const location = useLocation();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const scrollContainerRef = useRef(null);
  const [hoveredItem, setHoveredItem] = useState(null);

  const hasInitialized = useRef(false);
  const shouldSaveScroll = useRef(true);

  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
  const toggleSidebar = externalCollapsed !== undefined ? onToggle : () => setInternalCollapsed(prev => !prev);
  const isActive = useMemo(() => (path) => location.pathname === path, [location.pathname]);

  const menuItems = [
    {
      path: '/admin/dashboard',
      label: 'Dashboard',
      icon: '📊',
      description: 'Overview of key metrics and insights',
      roles: ['superadmin', 'admin', 'hr'],
      category: 'Overview'
    },
    {
      path: '/admin/token',
      label: 'Token Management',
      icon: '🔑',
      description: 'Manage API tokens and access keys',
      roles: ['superadmin', 'admin', 'hr'],
      category: 'Overview'
    },
    {
      path: '/admin/analytics',
      label: 'Reports & Analytics',
      icon: '📈',
      description: 'Advanced reporting and insights',
      roles: ['superadmin', 'admin'],
      category: 'Overview'
    },
    {
      path: '/admin/create-hr',
      label: 'Add HR Manager',
      icon: '👨‍💼',
      description: 'Create new HR manager accounts',
      roles: ['superadmin', 'admin'],
      category: 'User Management'
    },
    {
      path: '/admin/create-employee',
      label: 'Add Employee',
      icon: '👤',
      description: 'Register new team members',
      roles: ['hr'],
      category: 'User Management'
    },
    {
      path: '/admin/all-employee',
      label: 'Team Directory',
      icon: '👥',
      description: 'Manage all employee records',
      roles: ['hr'],
      category: 'User Management'
    },
    {
      path: '/admin/badges',
      label: 'Badge Management',
      icon: '🏅',
      description: 'Create, edit, and delete employee recognition badges and awards.',
      roles: ['hr', 'admin'],
      category: 'User Management'
    },
    {
      path: '/admin/department',
      label: 'Departments',
      icon: '🏢',
      description: 'Organize company departments',
      roles: ['superadmin', 'hr'],
      category: 'Organization'
    },
    {
      path: '/admin/attendence-today',
      label: "Today's Attendance",
      icon: '✅',
      description: 'View current day attendance status',
      roles: ['hr', 'admin'],
      category: 'Attendance'
    },
    {
      path: '/admin/attendence-all',
      label: 'All Attendance',
      icon: '📋',
      description: 'View all employee attendance records (past and present)',
      roles: ['hr', 'admin'],
      category: 'Attendance'
    },
    {
      path: '/admin/leaves',
      label: 'Leave Management',
      icon: '🗓️',
      description: 'Handle leave requests and approvals',
      roles: ['hr', 'admin'],
      category: 'Attendance'
    },
    {
      path: '/admin/combooff',
      label: 'Combo Review',
      icon: '🗓️',
      description: 'Review and approve employee combo off requests',
      roles: ['hr', 'admin'],
      category: 'Attendance'
    },
    {
      path: '/admin/holiday',
      label: 'Holiday Calendar',
      icon: '📅',
      description: 'Manage company holidays and events',
      roles: ['hr', 'admin'],
      category: 'Calendar'
    },
    {
      path: '/admin/celebrations',
      label: 'Celebrations',
      icon: '🎉',
      description: 'View and manage all company celebrations and special events',
      roles: ['hr', 'admin'],
      category: 'Calendar'
    },
    {
      path: '/admin/payroll',
      label: 'Payroll',
      icon: '💰',
      description: 'Generate, process, and manage employee payroll',
      roles: ['hr', 'superadmin'],
      category: 'Finance'
    },
    {
      path: '/admin/expenses',
      label: 'All Expenses',
      icon: '💸',
      description: 'View all employee expense reports and statuses',
      roles: ['hr', 'admin'],
      category: 'Finance'
    },
    {
      path: '/admin/category-expense',
      label: 'Category-Expense Management',
      icon: '🗂️',
      description: 'Manage expense categories and settings',
      roles: ['hr', 'admin'],
      category: 'Finance'
    },
    {
      path: '/admin/tasks',
      label: 'Tasks',
      icon: '🗂️',
      description: 'Create, assign, and manage tasks',
      roles: ['hr', 'superadmin'],
      category: 'Tasks'
    },
    {
      path: '/admin/announcements',
      label: 'Announcements',
      icon: '📢',
      description: 'Create and manage company announcements',
      roles: ['hr', 'superadmin'],
      category: 'Communication'
    },
    {
      path: '/admin/feedback-summary',
      label: 'Employee Feedback',
      icon: '💬',
      description: 'View employee feedback and analytics',
      roles: ['hr', 'admin'],
      category: 'Communication'
    },
    {
      path: '/admin/polls',
      label: 'Employee Polls',
      icon: '🗳️',
      description: 'Create and view poll analytics',
      roles: ['hr', 'admin'],
      category: 'Communication'
    },
    {
      path: '/admin/assets',
      label: 'Assets',
      icon: '📨',
      description: 'Create and view assets',
      roles: ['hr', 'admin'],
      category: 'Resources'
    },
    {
      path: '/admin/faqs',
      label: 'FAQs',
      icon: '❓',
      description: 'Manage frequently asked questions and categories',
      roles: ['hr', 'admin'],
      category: 'Help'
    },
    {
      path: '/admin/helps',
      label: 'Helps & FAQs',
      icon: '📘',
      description: 'Manage employee help topics, FAQs, and guidance materials',
      roles: ['hr', 'admin'],
      category: 'Help'
    },
    {
      path: '/admin/about',
      label: 'About',
      icon: '📝',
      description: 'Manage company info, employee guides, and internal FAQs',
      roles: ['hr', 'admin'],
      category: 'Help'
    }
  ];

  const filteredMenuItems = useMemo(() => {
    if (!admin?.role) return [];

    let items = menuItems.filter(item => item.roles.includes(admin.role));

    if (searchTerm) {
      items = items.filter(item =>
        item.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return items;
  }, [admin?.role, searchTerm]);

  const groupedItems = useMemo(() => {
    const groups = {};
    filteredMenuItems.forEach(item => {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredMenuItems]);

  useEffect(() => {
    return () => {
      if (scrollContainerRef.current && shouldSaveScroll.current) {
        sessionStorage.setItem('admin-sidebar-scroll', scrollContainerRef.current.scrollTop.toString());
      }
    };
  }, [location.pathname]);

  useEffect(() => {
    const savedPosition = sessionStorage.getItem('admin-sidebar-scroll');

    if (!hasInitialized.current) {
      hasInitialized.current = true;
      return;
    }

    if (savedPosition && scrollContainerRef.current) {
      setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = parseInt(savedPosition, 10);
        }
      }, 10);
    }
  }, [location.pathname]);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      sessionStorage.setItem('admin-sidebar-scroll', scrollContainerRef.current.scrollTop.toString());
    }
  };

  const handleNavClick = () => {
    shouldSaveScroll.current = true;
    if (scrollContainerRef.current) {
      sessionStorage.setItem('admin-sidebar-scroll', scrollContainerRef.current.scrollTop.toString());
    }
  };

  useEffect(() => {
    if (searchTerm) {
      shouldSaveScroll.current = false;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    } else {
      shouldSaveScroll.current = true;
    }
  }, [searchTerm]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const [isMobileView, setIsMobileView] = useState(typeof window !== 'undefined' ? window.innerWidth <= 960 : false);

  useEffect(() => {
    const onResize = () => setIsMobileView(window.innerWidth <= 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Enhanced color palette with better grading
  const tokens = {
    primary: isDarkMode ? '#4FACFE' : '#2563EB',
    primaryLight: isDarkMode ? '#3B82F6' : '#3B82F6',
    primaryDark: isDarkMode ? '#1D4ED8' : '#1E40AF',
    secondary: isDarkMode ? '#A78BFA' : '#7C3AED',
    accent: isDarkMode ? '#F472B6' : '#EC4899',
    success: isDarkMode ? '#34D399' : '#10B981',
    warning: isDarkMode ? '#FBBF24' : '#F59E0B',

    bg: isDarkMode ? '#0F172A' : '#FFFFFF',
    bgGradientStart: isDarkMode ? '#0F172A' : '#F8FAFC',
    bgGradientEnd: isDarkMode ? '#1E293B' : '#F1F5F9',
    bgSoft: isDarkMode ? 'rgba(30, 41, 59, 0.6)' : 'rgba(241, 245, 249, 0.6)',
    bgHover: isDarkMode ? 'rgba(51, 65, 85, 0.4)' : 'rgba(241, 245, 249, 0.8)',

    text: isDarkMode ? '#F1F5F9' : '#0F172A',
    textSecondary: isDarkMode ? '#94A3B8' : '#475569',
    textMuted: isDarkMode ? '#64748B' : '#94A3B8',
    textInverse: isDarkMode ? '#0F172A' : '#FFFFFF',

    border: isDarkMode ? 'rgba(51, 65, 85, 0.3)' : 'rgba(226, 232, 240, 0.8)',
    borderLight: isDarkMode ? 'rgba(51, 65, 85, 0.15)' : 'rgba(226, 232, 240, 0.4)',

    shadow: isDarkMode ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)' : '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
    shadowLight: isDarkMode ? '0 4px 6px -1px rgba(0, 0, 0, 0.3)' : '0 4px 6px -1px rgba(0, 0, 0, 0.05)',

    error: isDarkMode ? '#F87171' : '#DC2626',
    errorBg: isDarkMode ? 'rgba(248, 113, 113, 0.1)' : 'rgba(220, 38, 38, 0.05)',
  };

  // Enhanced styles with better aesthetics
  const styles = {
    sidebar: {
      width: isCollapsed ? '80px' : '280px',
      height: '100vh',
      background: isDarkMode
        ? `linear-gradient(180deg, ${tokens.bgGradientStart} 0%, ${tokens.bgGradientEnd} 55%, ${tokens.bg} 100%)`
        : `linear-gradient(180deg, ${tokens.bgGradientStart} 0%, ${tokens.bgGradientEnd} 55%, ${tokens.bg} 100%)`,
      color: tokens.text,
      padding: '0',
      boxSizing: 'border-box',
      position: 'fixed',
      left: 0,
      top: 0,
      zIndex: 1000,
      transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: isDarkMode
        ? '4px 0 30px rgba(0, 0, 0, 0.4), inset -1px 0 0 rgba(51, 65, 85, 0.2)'
        : '4px 0 30px rgba(15, 23, 42, 0.08), inset -1px 0 0 rgba(226, 232, 240, 0.6)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      backdropFilter: isDarkMode ? 'blur(0)' : 'blur(0)',
      fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif"
    },
    header: {
      padding: isCollapsed ? '20px 16px' : '24px 24px 20px 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: isCollapsed ? 'center' : 'space-between',
      borderBottom: `1px solid ${tokens.borderLight}`,
      flexShrink: 0,
    },
    logoWrapper: {
      display: isCollapsed ? 'none' : 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
    },
    logo: {
      margin: 0,
      fontSize: '22px',
      fontWeight: 800,
      fontFamily: "'Poppins', 'Inter', system-ui, sans-serif",
      display: 'flex',
      alignItems: 'center',
      gap: '2px',
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
      color: isDarkMode ? '#F1F5F9' : '#0F172A',
    },
    logoText: {
      color: isDarkMode ? '#60A5FA' : '#2563EB',
    },
    logoAccent: {
      color: isDarkMode ? '#A78BFA' : '#7C3AED',
    },
    subtitle: {
      fontSize: '10px',
      color: tokens.textMuted,
      fontWeight: '600',
      marginTop: '2px',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      fontFamily: "'Inter', system-ui, sans-serif",
    },
    toggleButton: {
      background: isDarkMode ? 'rgba(51, 65, 85, 0.3)' : 'rgba(241, 245, 249, 0.8)',
      border: `1px solid ${tokens.border}`,
      borderRadius: '10px',
      color: tokens.textSecondary,
      cursor: 'pointer',
      padding: '8px 10px',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: '36px',
      fontSize: '14px',
      backdropFilter: 'blur(8px)',
      flexShrink: 0,
    },
    searchContainer: {
      padding: '0 16px 16px 16px',
      display: isCollapsed ? 'none' : 'block',
      flexShrink: 0,
    },
    searchInput: {
      width: '100%',
      padding: '10px 16px 10px 40px',
      background: isDarkMode ? 'rgba(51, 65, 85, 0.2)' : 'rgba(241, 245, 249, 0.6)',
      border: `1px solid ${tokens.border}`,
      borderRadius: '12px',
      color: tokens.text,
      fontSize: '13px',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      fontFamily: "'Inter', system-ui, sans-serif",
      backdropFilter: 'blur(4px)',
      '&::placeholder': {
        color: tokens.textMuted,
        fontSize: '13px',
      }
    },
    searchIcon: {
      position: 'absolute',
      left: '28px',
      top: '50%',
      transform: 'translateY(-50%)',
      color: tokens.textMuted,
      fontSize: '16px',
      pointerEvents: 'none',
    },
    nav: {
      flex: 1,
      overflowY: 'auto',
      overflowX: 'hidden',
      padding: '8px 12px 16px 12px',
      scrollbarWidth: 'thin',
      scrollbarColor: isDarkMode ? 'rgba(51, 65, 85, 0.3) transparent' : 'rgba(203, 213, 225, 0.3) transparent',
    },
    categoryLabel: {
      fontSize: '10px',
      fontWeight: 700,
      color: tokens.textMuted,
      textTransform: 'uppercase',
      letterSpacing: '0.12em',
      padding: '16px 12px 8px 12px',
      fontFamily: "'Inter', system-ui, sans-serif",
      display: isCollapsed ? 'none' : 'block',
    },
    menuItem: {
      marginBottom: '2px',
      borderRadius: '10px',
      overflow: 'hidden',
      position: 'relative',
    },
    link: {
      display: 'flex',
      alignItems: 'center',
      padding: isCollapsed ? '10px' : '10px 12px',
      color: tokens.textSecondary,
      backgroundColor: 'transparent',
      textDecoration: 'none',
      fontWeight: '500',
      fontSize: '13.5px',
      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      justifyContent: isCollapsed ? 'center' : 'flex-start',
      position: 'relative',
      borderRadius: '10px',
      gap: isCollapsed ? '0' : '12px',
      fontFamily: "'Inter', system-ui, sans-serif",
    },
    activeLink: {
      background: isDarkMode
        ? `linear-gradient(135deg, ${tokens.primary}22, ${tokens.secondary}22)`
        : `linear-gradient(135deg, ${tokens.primary}12, ${tokens.secondary}12)`,
      color: isDarkMode ? tokens.primary : tokens.primaryDark,
      fontWeight: '600',
      boxShadow: isDarkMode
        ? 'inset 0 1px 0 rgba(79, 172, 254, 0.1)'
        : 'inset 0 1px 0 rgba(37, 99, 235, 0.05)',
    },
    activeIndicator: {
      position: 'absolute',
      left: 0,
      top: '20%',
      bottom: '20%',
      width: '3px',
      background: `linear-gradient(180deg, ${tokens.primary}, ${tokens.secondary})`,
      borderRadius: '0 4px 4px 0',
      boxShadow: `0 0 12px ${tokens.primary}44`,
    },
    iconWrapper: {
      fontSize: '18px',
      minWidth: isCollapsed ? '24px' : '24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      filter: isCollapsed ? 'none' : 'none',
    },
    content: {
      flex: 1,
      minWidth: 0,
      opacity: isCollapsed ? 0 : 1,
      transition: 'opacity 0.3s ease',
      display: isCollapsed ? 'none' : 'block',
    },
    label: {
      fontWeight: '500',
      marginBottom: '1px',
      fontSize: '13.5px',
      lineHeight: 1.4,
      letterSpacing: '-0.01em',
    },
    description: {
      fontSize: '11px',
      color: tokens.textMuted,
      lineHeight: 1.3,
      opacity: 0.8,
      fontWeight: 400,
      letterSpacing: '-0.01em',
    },
    hoverBg: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: isDarkMode
        ? `linear-gradient(135deg, ${tokens.primary}11, ${tokens.secondary}11)`
        : `linear-gradient(135deg, ${tokens.primary}08, ${tokens.secondary}08)`,
      opacity: 0,
      transition: 'opacity 0.3s ease',
      borderRadius: '10px',
      zIndex: -1,
    },
    footer: {
      marginTop: 'auto',
      padding: '16px 16px 20px 16px',
      borderTop: `1px solid ${tokens.borderLight}`,
      flexShrink: 0,
    },
    userInfo: {
      background: isDarkMode
        ? `linear-gradient(135deg, ${tokens.primary}11, ${tokens.secondary}11)`
        : `linear-gradient(135deg, ${tokens.primary}08, ${tokens.secondary}08)`,
      borderRadius: '12px',
      padding: isCollapsed ? '12px' : '14px 16px',
      textAlign: isCollapsed ? 'center' : 'left',
      marginBottom: '12px',
      border: `1px solid ${tokens.border}`,
      backdropFilter: 'blur(8px)',
      transition: 'all 0.3s ease',
    },
    userAvatar: {
      width: isCollapsed ? '32px' : '40px',
      height: isCollapsed ? '32px' : '40px',
      borderRadius: '50%',
      background: `linear-gradient(135deg, ${tokens.primary}, ${tokens.secondary})`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: isCollapsed ? '14px' : '18px',
      color: tokens.textInverse,
      fontWeight: 600,
      margin: isCollapsed ? '0 auto' : '0 0 8px 0',
      flexShrink: 0,
      boxShadow: `0 2px 8px ${tokens.primary}33`,
    },
    userName: {
      fontWeight: 600,
      fontSize: '14px',
      color: tokens.text,
      marginBottom: '2px',
      letterSpacing: '-0.01em',
    },
    userRole: {
      fontSize: '11px',
      color: tokens.textMuted,
      fontWeight: 500,
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
    },
    logoutButton: {
      width: '100%',
      color: tokens.error,
      display: 'flex',
      alignItems: 'center',
      padding: '10px 14px',
      borderRadius: '10px',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      fontSize: '13px',
      fontWeight: '500',
      background: tokens.errorBg,
      border: `1px solid ${isDarkMode ? 'rgba(248, 113, 113, 0.15)' : 'rgba(220, 38, 38, 0.1)'}`,
      cursor: 'pointer',
      justifyContent: isCollapsed ? 'center' : 'flex-start',
      gap: isCollapsed ? '0' : '12px',
      fontFamily: "'Inter', system-ui, sans-serif",
    },
    logoutIcon: {
      fontSize: '16px',
      flexShrink: 0,
    },
  };

  const computedSidebarStyle = { ...styles.sidebar };
  if (isMobileView) {
    const mobileWidth = Math.min(280, Math.round(window.innerWidth * 0.85));
    computedSidebarStyle.width = `${mobileWidth}px`;
    computedSidebarStyle.transform = mobileOpen ? 'translateX(0)' : 'translateX(-110%)';
    computedSidebarStyle.transition = 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
    computedSidebarStyle.boxShadow = '0 8px 40px rgba(2,6,23,0.5)';
    computedSidebarStyle.zIndex = 1400;
    computedSidebarStyle.borderRadius = '0 16px 16px 0';
  }

  if (!admin) {
    return (
      <aside style={computedSidebarStyle}>
        <div style={styles.header}>
          <div style={{ color: tokens.textMuted, fontSize: '14px', padding: '0 16px' }}>Loading...</div>
        </div>
      </aside>
    );
  }

  const handleLogout = (e) => {
    e.preventDefault();
    localStorage.removeItem('adminToken');
    sessionStorage.removeItem('admin-sidebar-scroll');
    window.location.href = '/';
  };

  const renderItem = (item) => {
    const active = isActive(item.path);
    const isHovered = hoveredItem === item.path;

    return (
      <div
        key={item.path}
        className="sidebar-nav-item"
        style={styles.menuItem}
        onMouseEnter={() => setHoveredItem(item.path)}
        onMouseLeave={() => setHoveredItem(null)}
      >
        <Link
          to={item.path}
          style={{
            ...styles.link,
            ...(active ? styles.activeLink : {}),
            ...(isHovered && !active ? {
              color: tokens.text,
              transform: isCollapsed ? 'scale(1.05)' : 'translateX(4px)'
            } : {})
          }}
          className="sidebar-nav-item"
          onClick={handleNavClick}
        >
          {active && <div style={styles.activeIndicator} />}
          <span style={styles.iconWrapper}>{item.icon}</span>
          <div style={styles.content}>
            <div style={active ? { ...styles.label, color: tokens.primary } : styles.label}>
              {item.label}
            </div>
            <div style={styles.description}>{item.description}</div>
          </div>
          <div className="hover-bg" style={styles.hoverBg} />
        </Link>
      </div>
    );
  };

  const renderMenuItems = () => {
    if (searchTerm) {
      return filteredMenuItems.map(renderItem);
    }
    return Object.entries(groupedItems).map(([category, items]) => (
      <div key={category}>
        <div style={styles.categoryLabel}>{category}</div>
        {items.map(renderItem)}
      </div>
    ));
  };

  const getUserInitials = () => {
    if (!admin?.fullName) return 'A';
    return admin.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap');
        
        .sidebar-nav-item {
          position: relative;
          cursor: pointer;
        }
        
        .sidebar-nav-item .hover-bg {
          opacity: 0;
          transition: opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .sidebar-nav-item:hover .hover-bg {
          opacity: 1 !important;
        }
        
        .sidebar-nav-item.active .hover-bg {
          opacity: 0 !important;
        }
        
        .search-input:focus {
          outline: none;
          border-color: ${tokens.primary} !important;
          box-shadow: 0 0 0 3px ${tokens.primary}22, 0 0 20px ${tokens.primary}11 !important;
          background: ${isDarkMode ? 'rgba(51, 65, 85, 0.3)' : 'rgba(241, 245, 249, 0.8)'} !important;
        }
        
        .collapse-button:hover {
          background: ${isDarkMode ? 'rgba(51, 65, 85, 0.5)' : 'rgba(226, 232, 240, 0.9)'} !important;
          transform: scale(1.05) rotate(${isCollapsed ? '0deg' : '180deg'}) !important;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1) !important;
        }
        
        .collapse-button {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        }
        
        .sidebar-scrollable::-webkit-scrollbar {
          width: 4px;
        }
        
        .sidebar-scrollable::-webkit-scrollbar-track {
          background: transparent;
        }
        
        .sidebar-scrollable::-webkit-scrollbar-thumb {
          background: ${isDarkMode ? 'rgba(148, 163, 184, 0.2)' : 'rgba(203, 213, 225, 0.4)'};
          border-radius: 20px;
          transition: all 0.3s ease;
        }
        
        .sidebar-scrollable::-webkit-scrollbar-thumb:hover {
          background: ${isDarkMode ? 'rgba(148, 163, 184, 0.4)' : 'rgba(203, 213, 225, 0.7)'};
        }
        
        .sidebar-scrollable {
          scroll-behavior: smooth !important;
        }
        
        .logout-button:hover {
          background: ${isDarkMode ? 'rgba(248, 113, 113, 0.2)' : 'rgba(220, 38, 38, 0.12)'} !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(220, 38, 38, 0.15) !important;
          border-color: ${isDarkMode ? 'rgba(248, 113, 113, 0.3)' : 'rgba(220, 38, 38, 0.2)'} !important;
        }
        
        .user-info-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.08) !important;
        }
        
        .user-info-card {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        }
        
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        
        .sidebar-nav-item {
          animation: slideIn 0.3s ease forwards;
        }
        
        .sidebar-nav-item:nth-child(1) { animation-delay: 0.05s; }
        .sidebar-nav-item:nth-child(2) { animation-delay: 0.07s; }
        .sidebar-nav-item:nth-child(3) { animation-delay: 0.09s; }
        .sidebar-nav-item:nth-child(4) { animation-delay: 0.11s; }
        .sidebar-nav-item:nth-child(5) { animation-delay: 0.13s; }
        .sidebar-nav-item:nth-child(6) { animation-delay: 0.15s; }
        .sidebar-nav-item:nth-child(7) { animation-delay: 0.17s; }
        .sidebar-nav-item:nth-child(8) { animation-delay: 0.19s; }
        .sidebar-nav-item:nth-child(9) { animation-delay: 0.21s; }
        .sidebar-nav-item:nth-child(10) { animation-delay: 0.23s; }
        
        .sidebar-nav-item {
          opacity: 0;
          animation: slideIn 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
      `}</style>

      {isMobileView && mobileOpen && (
        <div
          onClick={onMobileClose}
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1300,
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.3s ease',
          }}
        />
      )}

      <aside className="sidebar" style={computedSidebarStyle}>
        <div style={styles.header}>
          <div style={styles.logoWrapper}>
            <h2 style={styles.logo}>
              <span style={styles.logoText}>WorkSpace</span>
              <span style={styles.logoAccent}>Pro</span>
            </h2>
            <div style={styles.subtitle}>{admin.role.toUpperCase()} PORTAL</div>
          </div>
          <button
            className="collapse-button"
            style={styles.toggleButton}
            onClick={toggleSidebar}
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? '→' : '←'}
          </button>
        </div>

        <div style={styles.searchContainer}>
          {/* <span style={styles.searchIcon}>🔍</span> */}
          <input
            type="text"
            placeholder="Search menu items..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="search-input"
            style={styles.searchInput}
          />
        </div>

        <nav
          style={styles.nav}
          className="sidebar-scrollable"
          ref={scrollContainerRef}
          onScroll={handleScroll}
        >
          {renderMenuItems()}

          {searchTerm && filteredMenuItems.length === 0 && (
            <div style={{
              textAlign: 'center',
              padding: '48px 16px',
              color: tokens.textMuted,
              animation: 'fadeIn 0.3s ease',
            }}>
              <div style={{ fontSize: '40px', marginBottom: '16px', opacity: 0.5 }}>🔍</div>
              <div style={{ fontSize: '14px', fontWeight: 500 }}>No matching items found</div>
              <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.7 }}>Try adjusting your search</div>
            </div>
          )}
        </nav>

        <div style={styles.footer}>
          <div className="user-info-card" style={styles.userInfo}>
            <div style={{
              display: isCollapsed ? 'block' : 'flex',
              alignItems: 'center',
              gap: isCollapsed ? '0' : '12px',
            }}>
              <div style={styles.userAvatar}>
                {getUserInitials()}
              </div>
              {!isCollapsed && (
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={styles.userName}>
                    {admin.fullName || 'Administrator'}
                  </div>
                  <div style={styles.userRole}>{admin.role} Access</div>
                </div>
              )}
            </div>
          </div>
          <button onClick={handleLogout} style={styles.logoutButton} className="logout-button">
            <span style={styles.logoutIcon}>🔓</span>
            <span style={{ opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.3s ease' }}>
              Sign Out
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;