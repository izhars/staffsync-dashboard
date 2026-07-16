import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import { AdminContext } from '../context/AdminContext';
import { useTheme } from '../context/ThemeContext';
import taskApi from '../api/TaskApi';
import EmployeesApi from '../api/EmployeesApi';

const TaskManagement = () => {
    const navigate = useNavigate();
    const { isDarkMode } = useTheme();
    const { admin, loading: adminLoading } = useContext(AdminContext) || {};
    
    // UI states
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    
    // Data states
    const [tasks, setTasks] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [filters, setFilters] = useState({
        status: '',
        category: '',
        assignee: '',
    });

    // Theme configuration
    const themeColors = {
        background: isDarkMode ? "#0f172a" : "#f8f9fa",
        cardBg: isDarkMode ? "#1e293b" : "white",
        textPrimary: isDarkMode ? "#e2e8f0" : "#1e293b",
        textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
        border: isDarkMode ? "#334155" : "#e2e8f0",
        accent: isDarkMode ? "#3b82f6" : "#2563eb",
        success: isDarkMode ? "#10b981" : "#16a34a",
        danger: isDarkMode ? "#ef4444" : "#dc2626",
        warning: isDarkMode ? "#f59e0b" : "#d97706",
        info: isDarkMode ? "#0ea5e9" : "#0284c7",
    };

    const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

    // Fetch employees
    const fetchEmployees = async () => {
        try {
            const res = await EmployeesApi.getAllEmployees();
            if (res.success) {
                setEmployees(res.employees || []);
            }
        } catch (err) {
            console.error("Failed to fetch employees:", err);
        }
    };

    // Fetch tasks
    const fetchTasks = async () => {
        setLoading(true);
        setError('');

        try {
            const res = await taskApi.getTasks({
                page,
                limit: 20,
                ...filters,
            });

            if (Array.isArray(res?.data?.data)) {
                setTasks(res.data.data);
                setTotal(res.data.pagination?.total || res.data.data.length);
            } else if (Array.isArray(res)) {
                setTasks(res);
                setTotal(res.length);
            } else {
                setTasks([]);
                setTotal(0);
            }

        } catch (err) {
            setError(err?.message || 'Failed to load tasks');
            setTasks([]);
        } finally {
            setLoading(false);
        }
    };

    // Complete task
    const handleComplete = async (id) => {
        if (!window.confirm('Mark this task as completed?')) return;
        try {
            const res = await taskApi.completeTask(id);
            setTasks(tasks.map(t => t._id === id ? res.data : t));
        } catch (err) {
            alert(err.message);
        }
    };

    // Delete task
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this task? This action cannot be undone.')) return;
        try {
            await taskApi.deleteTask(id);
            setTasks(tasks.filter(t => t._id !== id));
        } catch (err) {
            alert(err.message);
        }
    };

    // Get status style
    const getStatusStyle = (status) => {
        if (!status) return {
            backgroundColor: isDarkMode ? '#451a03' : '#fef3c7',
            color: isDarkMode ? '#fed7aa' : '#92400e',
        };
        
        const normalizedStatus = status.replace('-', '');
        const statusStyles = {
            open: {
                backgroundColor: isDarkMode ? '#451a03' : '#fef3c7',
                color: isDarkMode ? '#fed7aa' : '#92400e',
            },
            inprogress: {
                backgroundColor: isDarkMode ? '#1e3a8a' : '#dbeafe',
                color: isDarkMode ? '#93c5fd' : '#1e40af',
            },
            completed: {
                backgroundColor: isDarkMode ? '#064e3b' : '#d1fae5',
                color: isDarkMode ? '#a7f3d0' : '#065f46',
            }
        };
        return statusStyles[normalizedStatus] || statusStyles.open;
    };

    // Reset filters
    const resetFilters = () => {
        setFilters({
            status: '',
            category: '',
            assignee: '',
        });
        setPage(1);
    };

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const handleMenuToggle = () => {
        setSidebarCollapsed(prev => !prev);
    };

    useEffect(() => {
        fetchEmployees();
    }, []);

    useEffect(() => {
        fetchTasks();
    }, [page, filters]);

    // Loading state
    if (adminLoading) {
        return (
            <div style={{
                padding: '50px',
                textAlign: 'center',
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: themeColors.background,
            }}>
                <div style={{ fontSize: '18px', color: themeColors.textSecondary }}>
                    Loading...
                </div>
            </div>
        );
    }

    return (
        <div style={{
            display: "flex",
            height: "100vh",
            backgroundColor: themeColors.background
        }}>
            <Sidebar
                isCollapsed={sidebarCollapsed}
                onToggle={handleMenuToggle}
                isDarkMode={isDarkMode}
            />

            <div style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                marginLeft: sidebarWidth,
                backgroundColor: themeColors.background,
                transition: 'margin-left 0.3s ease'
            }}>
                <Navbar
                    onMenuClick={handleMenuToggle}
                    isCollapsed={sidebarCollapsed}
                    isDarkMode={isDarkMode}
                    admin={admin}
                />

                {/* Main content */}
                <main
                    style={{
                        flex: 1,
                        overflow: 'auto',
                        padding: '30px',
                        paddingTop: '94px',
                        transition: 'all 0.3s ease'
                    }}
                >
                    <div style={{
                        maxWidth: '1400px',
                        margin: '0 auto',
                        width: '100%'
                    }}>
                        <header style={{
                            marginBottom: '32px',
                        }}>
                            <h1 style={{
                                fontSize: '32px',
                                fontWeight: '700',
                                color: themeColors.textPrimary,
                                marginBottom: '8px',
                            }}>
                                HR Task Management
                            </h1>
                            <p style={{
                                fontSize: '16px',
                                color: themeColors.textSecondary,
                            }}>
                                Manage employee tasks efficiently
                            </p>
                        </header>

                        {error && (
                            <div style={{
                                backgroundColor: isDarkMode ? '#7f1d1d' : '#fee2e2',
                                color: isDarkMode ? '#fecaca' : '#dc2626',
                                padding: '16px',
                                borderRadius: '8px',
                                marginBottom: '24px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                border: `1px solid ${isDarkMode ? '#991b1b' : '#fecaca'}`,
                            }}>
                                <span style={{ fontSize: '20px' }}>⚠️</span>
                                {error}
                            </div>
                        )}

                        {/* Filters */}
                        <div style={{
                            background: themeColors.cardBg,
                            padding: '24px',
                            borderRadius: '12px',
                            border: `1px solid ${themeColors.border}`,
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                            marginBottom: '24px'
                        }}>
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '24px',
                            }}>
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                    gap: '16px',
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px',
                                    }}>
                                        <label style={{
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: themeColors.textPrimary,
                                            marginBottom: '4px',
                                        }}>
                                            Status
                                        </label>
                                        <select
                                            value={filters.status}
                                            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '14px',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            <option value="">All Status</option>
                                            <option value="open">Open</option>
                                            <option value="in-progress">In Progress</option>
                                            <option value="completed">Completed</option>
                                        </select>
                                    </div>

                                    <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px',
                                    }}>
                                        <label style={{
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: themeColors.textPrimary,
                                            marginBottom: '4px',
                                        }}>
                                            Category
                                        </label>
                                        <select
                                            value={filters.category}
                                            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '14px',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            <option value="">All Categories</option>
                                            {['onboarding', 'offboarding', 'training', 'performance', 'compliance', 'general'].map(cat => (
                                                <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px',
                                    }}>
                                        <label style={{
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: themeColors.textPrimary,
                                            marginBottom: '4px',
                                        }}>
                                            Assignee
                                        </label>
                                        <select
                                            value={filters.assignee}
                                            onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '14px',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            <option value="">All Assignees</option>
                                            {employees.map(emp => (
                                                <option key={emp._id} value={emp._id}>
                                                    {emp.firstName} {emp.lastName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    gap: '12px',
                                    alignItems: 'center',
                                }}>
                                    <button
                                        onClick={resetFilters}
                                        style={{
                                            padding: '12px 24px',
                                            backgroundColor: isDarkMode ? '#374151' : '#f3f4f6',
                                            color: themeColors.textPrimary,
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: '8px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            opacity: (!filters.status && !filters.category && !filters.assignee) ? 0.5 : 1,
                                        }}
                                        disabled={!filters.status && !filters.category && !filters.assignee}
                                    >
                                        Clear Filters
                                    </button>
                                    <button 
                                        onClick={() => navigate('/admin/tasks/create')} 
                                        style={{
                                            padding: '12px 24px',
                                            backgroundColor: themeColors.accent,
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            transition: 'all 0.2s',
                                        }}
                                    >
                                        <span style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span> 
                                        Create New Task
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Task Table */}
                        <div style={{
                            background: themeColors.cardBg,
                            padding: '24px',
                            borderRadius: '12px',
                            border: `1px solid ${themeColors.border}`,
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                            marginBottom: '24px'
                        }}>
                            {loading ? (
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '60px 20px',
                                    color: themeColors.textSecondary,
                                }}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        border: `3px solid ${themeColors.border}`,
                                        borderTopColor: themeColors.accent,
                                        borderRadius: '50%',
                                        animation: 'spin 1s linear infinite',
                                        marginBottom: '16px',
                                    }}></div>
                                    <p>Loading tasks...</p>
                                </div>
                            ) : (
                                <>
                                    {tasks.length === 0 ? (
                                        <div style={{
                                            textAlign: 'center',
                                            padding: '60px 20px',
                                            color: themeColors.textSecondary,
                                        }}>
                                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📋</div>
                                            <h3 style={{ color: themeColors.textPrimary, marginBottom: '8px' }}>No tasks found</h3>
                                            <p style={{ marginBottom: '24px' }}>Create your first task or adjust your filters</p>
                                            <button 
                                                onClick={() => navigate('/admin/tasks/create')} 
                                                style={{
                                                    padding: '12px 24px',
                                                    backgroundColor: themeColors.accent,
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    fontSize: '14px',
                                                    fontWeight: '600',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    transition: 'all 0.2s',
                                                }}
                                            >
                                                <span style={{ fontSize: '18px', fontWeight: 'bold' }}>+</span> 
                                                Create New Task
                                            </button>
                                        </div>
                                    ) : (
                                        <div style={{ overflowX: 'auto' }}>
                                            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0' }}>
                                                <thead>
                                                    <tr>
                                                        <th style={{
                                                            padding: '16px 12px',
                                                            textAlign: 'left',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: themeColors.textSecondary,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        }}>
                                                            Title
                                                        </th>
                                                        <th style={{
                                                            padding: '16px 12px',
                                                            textAlign: 'left',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: themeColors.textSecondary,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        }}>
                                                            Assignee
                                                        </th>
                                                        <th style={{
                                                            padding: '16px 12px',
                                                            textAlign: 'left',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: themeColors.textSecondary,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        }}>
                                                            Category
                                                        </th>
                                                        <th style={{
                                                            padding: '16px 12px',
                                                            textAlign: 'left',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: themeColors.textSecondary,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        }}>
                                                            Status
                                                        </th>
                                                        <th style={{
                                                            padding: '16px 12px',
                                                            textAlign: 'left',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: themeColors.textSecondary,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        }}>
                                                            Due Date
                                                        </th>
                                                        <th style={{
                                                            padding: '16px 12px',
                                                            textAlign: 'left',
                                                            fontSize: '12px',
                                                            fontWeight: '600',
                                                            color: themeColors.textSecondary,
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        }}>
                                                            Actions
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {tasks.map(task => (
                                                        <tr key={task._id} style={{ transition: 'background-color 0.2s' }}>
                                                            <td style={{
                                                                padding: '16px 12px',
                                                                borderBottom: `1px solid ${themeColors.border}`,
                                                                fontSize: '14px',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                <strong
                                                                    style={{
                                                                        color: themeColors.accent,
                                                                        cursor: 'pointer',
                                                                        textDecoration: 'none',
                                                                        fontWeight: '600',
                                                                        '&:hover': { textDecoration: 'underline' }
                                                                    }}
                                                                    onClick={() => navigate(`/tasks/${task._id}`)}
                                                                >
                                                                    {task.title}
                                                                </strong>
                                                                {task.description && (
                                                                    <p style={{
                                                                        fontSize: '12px',
                                                                        color: themeColors.textSecondary,
                                                                        marginTop: '4px',
                                                                        marginBottom: 0,
                                                                    }}>
                                                                        {task.description.length > 50
                                                                            ? `${task.description.substring(0, 50)}...`
                                                                            : task.description}
                                                                    </p>
                                                                )}
                                                            </td>
                                                            <td style={{
                                                                padding: '16px 12px',
                                                                borderBottom: `1px solid ${themeColors.border}`,
                                                                fontSize: '14px',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                {task.assignee ? (
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                                        <div style={{
                                                                            width: '36px',
                                                                            height: '36px',
                                                                            borderRadius: '50%',
                                                                            backgroundColor: themeColors.accent,
                                                                            color: 'white',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'center',
                                                                            fontWeight: '600',
                                                                            fontSize: '14px',
                                                                        }}>
                                                                            {task.assignee.firstName?.[0]}{task.assignee.lastName?.[0]}
                                                                        </div>
                                                                        <div>
                                                                            <div style={{ fontWeight: '600', color: themeColors.textPrimary }}>
                                                                                {task.assignee.firstName} {task.assignee.lastName}
                                                                            </div>
                                                                            <div style={{ fontSize: '12px', color: themeColors.textSecondary }}>
                                                                                {task.assignee.email}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ) : 'Unassigned'}
                                                            </td>
                                                            <td style={{
                                                                padding: '16px 12px',
                                                                borderBottom: `1px solid ${themeColors.border}`,
                                                                fontSize: '14px',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                <span style={{
                                                                    padding: '6px 12px',
                                                                    backgroundColor: isDarkMode ? '#1e3a8a' : '#f0f9ff',
                                                                    color: isDarkMode ? '#93c5fd' : '#0369a1',
                                                                    borderRadius: '20px',
                                                                    fontSize: '12px',
                                                                    fontWeight: '600',
                                                                    textTransform: 'capitalize',
                                                                }}>
                                                                    {task.category}
                                                                </span>
                                                            </td>
                                                            <td style={{
                                                                padding: '16px 12px',
                                                                borderBottom: `1px solid ${themeColors.border}`,
                                                                fontSize: '14px',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                <span style={{
                                                                    padding: '6px 12px',
                                                                    borderRadius: '20px',
                                                                    fontSize: '12px',
                                                                    fontWeight: '600',
                                                                    textTransform: 'capitalize',
                                                                    display: 'inline-block',
                                                                    ...getStatusStyle(task.status)
                                                                }}>
                                                                    {task.status || 'open'}
                                                                </span>
                                                            </td>
                                                            <td style={{
                                                                padding: '16px 12px',
                                                                borderBottom: `1px solid ${themeColors.border}`,
                                                                fontSize: '14px',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                <div style={task.dueDate && new Date(task.dueDate) < new Date() ? { 
                                                                    color: themeColors.danger,
                                                                    fontWeight: '600' 
                                                                } : {}}>
                                                                    {formatDate(task.dueDate)}
                                                                </div>
                                                            </td>
                                                            <td style={{
                                                                padding: '16px 12px',
                                                                borderBottom: `1px solid ${themeColors.border}`,
                                                                fontSize: '14px',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                                    <button
                                                                        onClick={() => navigate(`/admin/tasks/${task._id}`)}
                                                                        style={{
                                                                            padding: '8px',
                                                                            backgroundColor: 'transparent',
                                                                            border: 'none',
                                                                            cursor: 'pointer',
                                                                            fontSize: '16px',
                                                                            borderRadius: '6px',
                                                                            transition: 'background-color 0.2s',
                                                                            color: themeColors.textPrimary,
                                                                        }}
                                                                        title="View Details"
                                                                    >
                                                                        👁️
                                                                    </button>
                                                                    <button
                                                                        onClick={() => navigate(`/admin/tasks/edit/${task._id}`)}
                                                                        style={{
                                                                            padding: '8px',
                                                                            backgroundColor: 'transparent',
                                                                            border: 'none',
                                                                            cursor: 'pointer',
                                                                            fontSize: '16px',
                                                                            borderRadius: '6px',
                                                                            transition: 'background-color 0.2s',
                                                                            color: themeColors.textPrimary,
                                                                        }}
                                                                        title="Edit"
                                                                    >
                                                                        ✏️
                                                                    </button>
                                                                    {task.status !== 'completed' && (
                                                                        <button
                                                                            onClick={() => handleComplete(task._id)}
                                                                            style={{
                                                                                padding: '8px',
                                                                                backgroundColor: 'transparent',
                                                                                border: 'none',
                                                                                cursor: 'pointer',
                                                                                fontSize: '16px',
                                                                                borderRadius: '6px',
                                                                                transition: 'background-color 0.2s',
                                                                                color: themeColors.success,
                                                                            }}
                                                                            title="Complete"
                                                                        >
                                                                            ✅
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        onClick={() => handleDelete(task._id)}
                                                                        style={{
                                                                            padding: '8px',
                                                                            backgroundColor: 'transparent',
                                                                            border: 'none',
                                                                            cursor: 'pointer',
                                                                            fontSize: '16px',
                                                                            borderRadius: '6px',
                                                                            transition: 'background-color 0.2s',
                                                                            color: themeColors.danger,
                                                                        }}
                                                                        title="Delete"
                                                                    >
                                                                        🗑️
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Pagination */}
                        {total > 20 && (
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '24px',
                                marginTop: '32px',
                            }}>
                                <button
                                    disabled={page === 1}
                                    onClick={() => setPage(page - 1)}
                                    style={page === 1 ? {
                                        padding: '10px 20px',
                                        backgroundColor: isDarkMode ? '#374151' : '#e5e7eb',
                                        color: isDarkMode ? '#9ca3af' : '#9ca3af',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'not-allowed',
                                    } : {
                                        padding: '10px 20px',
                                        backgroundColor: themeColors.accent,
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontWeight: '600',
                                    }}
                                >
                                    ← Previous
                                </button>
                                <div style={{
                                    fontSize: '14px',
                                    color: themeColors.textPrimary,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                }}>
                                    Page {page} of {Math.ceil(total / 20)}
                                    <span style={{
                                        fontSize: '12px',
                                        color: themeColors.textSecondary,
                                        marginTop: '4px',
                                    }}>
                                        ({total} total tasks)
                                    </span>
                                </div>
                                <button
                                    disabled={page * 20 >= total}
                                    onClick={() => setPage(page + 1)}
                                    style={page * 20 >= total ? {
                                        padding: '10px 20px',
                                        backgroundColor: isDarkMode ? '#374151' : '#e5e7eb',
                                        color: isDarkMode ? '#9ca3af' : '#9ca3af',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'not-allowed',
                                    } : {
                                        padding: '10px 20px',
                                        backgroundColor: themeColors.accent,
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontWeight: '600',
                                    }}
                                >
                                    Next →
                                </button>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Add CSS animation for spinner */}
            <style>
                {`
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `}
            </style>
        </div>
    );
};

export default TaskManagement;