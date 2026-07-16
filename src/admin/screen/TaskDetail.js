import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import { AdminContext } from '../context/AdminContext';
import { useTheme } from '../context/ThemeContext';
import taskApi from '../api/TaskApi';
import EmployeesApi from '../api/EmployeesApi';

const TaskDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    
    const { isDarkMode } = useTheme();
    const { admin, loading: adminLoading } = useContext(AdminContext) || {};
    
    // UI states
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    
    // Data states
    const [task, setTask] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [commentText, setCommentText] = useState('');
    const [employees, setEmployees] = useState([]);
    const [submitting, setSubmitting] = useState(false);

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

    // Fetch task details
    const fetchTask = async () => {
        setLoading(true);
        setError('');

        try {
            const res = await taskApi.getTask(id);
            console.log('Task detail response:', res);

            let taskData = null;
            if (res?.data?.data?.data) {
                taskData = res.data.data.data;
            } else if (res?.data?.data) {
                taskData = res.data.data;
            } else if (res?.data) {
                taskData = res.data;
            } else if (res?.success && res.data) {
                taskData = res.data;
            }

            if (taskData) {
                setTask(taskData);
            } else {
                setError('Task not found');
            }
        } catch (err) {
            console.error('Error fetching task:', err);
            setError(err?.message || 'Failed to load task details');
        } finally {
            setLoading(false);
        }
    };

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

    // Add comment
    const handleAddComment = async () => {
        if (!commentText.trim()) {
            alert('Please enter a comment');
            return;
        }

        setSubmitting(true);
        try {
            const res = await taskApi.addComment(id, commentText);

            if (res.success) {
                // Clear comment text
                setCommentText('');

                // Fetch updated task
                await fetchTask();

                // Show success message
                alert('Comment added successfully');
            } else {
                throw new Error(res.message || 'Failed to add comment');
            }
        } catch (err) {
            console.error('Error adding comment:', err);
            alert(err.message || 'Failed to add comment');
        } finally {
            setSubmitting(false);
        }
    };

    // Complete task
    const handleCompleteTask = async () => {
        if (!window.confirm('Mark this task as completed?')) return;

        try {
            const res = await taskApi.completeTask(id);
            if (res.success) {
                await fetchTask(); // Refresh task data
                alert('Task marked as completed');
            }
        } catch (err) {
            alert(err.message || 'Failed to complete task');
        }
    };

    // Delete task
    const handleDeleteTask = async () => {
        if (!window.confirm('Are you sure you want to delete this task? This action cannot be undone.')) return;

        try {
            await taskApi.deleteTask(id);
            alert('Task deleted successfully');
            navigate('/admin/tasks'); // Redirect to task list
        } catch (err) {
            alert(err.message || 'Failed to delete task');
        }
    };

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Format comment date
    const formatCommentDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;

        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' })
        });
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

    // Get employee name
    const getEmployeeName = (employeeId) => {
        const emp = employees.find(e => e._id === employeeId);
        return emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown';
    };

    const handleMenuToggle = () => {
        setSidebarCollapsed(prev => !prev);
    };

    useEffect(() => {
        fetchTask();
        fetchEmployees();
    }, [id]);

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

    if (loading) {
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
                    <div style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingTop: '94px',
                    }}>
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: themeColors.textSecondary,
                        }}>
                            <div style={{
                                width: '50px',
                                height: '50px',
                                border: `4px solid ${themeColors.border}`,
                                borderTopColor: themeColors.accent,
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite',
                                marginBottom: '20px',
                            }}></div>
                            <p>Loading task details...</p>
                        </div>
                    </div>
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
                        maxWidth: '1200px',
                        margin: '0 auto',
                        width: '100%'
                    }}>
                        {/* Error state */}
                        {error && (
                            <div style={{
                                background: isDarkMode ? '#7f1d1d' : '#fee2e2',
                                border: `1px solid ${isDarkMode ? '#991b1b' : '#fecaca'}`,
                                color: isDarkMode ? '#fecaca' : '#dc2626',
                                padding: '24px',
                                borderRadius: '12px',
                                marginBottom: '24px',
                                textAlign: 'center',
                            }}>
                                <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
                                <h3 style={{ color: isDarkMode ? '#fecaca' : '#dc2626', marginBottom: '8px' }}>Error Loading Task</h3>
                                <p style={{ marginBottom: '24px' }}>{error}</p>
                                <button
                                    onClick={() => navigate('/admin/tasks')}
                                    style={{
                                        padding: '12px 24px',
                                        backgroundColor: themeColors.accent,
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                    }}
                                >
                                    Back to Tasks
                                </button>
                            </div>
                        )}

                        {/* Header */}
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '32px',
                            flexWrap: 'wrap',
                            gap: '16px',
                        }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                            }}>
                                <button
                                    onClick={() => navigate('/admin/tasks')}
                                    style={{
                                        padding: '8px 16px',
                                        backgroundColor: 'transparent',
                                        border: `1px solid ${themeColors.border}`,
                                        borderRadius: '8px',
                                        color: themeColors.textPrimary,
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        fontWeight: '500',
                                        transition: 'all 0.2s',
                                    }}
                                >
                                    ← Back to Tasks
                                </button>
                                <h1 style={{
                                    fontSize: '28px',
                                    fontWeight: '700',
                                    color: themeColors.textPrimary,
                                    margin: 0,
                                }}>
                                    Task Details
                                </h1>
                            </div>
                            <div style={{
                                display: 'flex',
                                gap: '12px',
                                flexWrap: 'wrap',
                            }}>
                                <button
                                    onClick={() => navigate(`/admin/tasks/edit/${id}`)}
                                    style={{
                                        padding: '10px 20px',
                                        backgroundColor: isDarkMode ? '#374151' : '#f3f4f6',
                                        color: themeColors.textPrimary,
                                        border: `1px solid ${themeColors.border}`,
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
                                    ✏️ Edit Task
                                </button>
                                {task?.status !== 'completed' && (
                                    <button
                                        onClick={handleCompleteTask}
                                        style={{
                                            padding: '10px 20px',
                                            backgroundColor: themeColors.success,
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
                                        ✅ Complete Task
                                    </button>
                                )}
                                <button
                                    onClick={handleDeleteTask}
                                    style={{
                                        padding: '10px 20px',
                                        backgroundColor: themeColors.danger,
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
                                    🗑️ Delete
                                </button>
                            </div>
                        </div>

                        {/* Main Content */}
                        {task && (
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '24px',
                            }}>
                                {/* Task Info Card */}
                                <div style={{
                                    background: themeColors.cardBg,
                                    borderRadius: '12px',
                                    padding: '32px',
                                    border: `1px solid ${themeColors.border}`,
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'flex-start',
                                        marginBottom: '24px',
                                        paddingBottom: '24px',
                                        borderBottom: `1px solid ${themeColors.border}`,
                                    }}>
                                        <div>
                                            <h2 style={{
                                                fontSize: '24px',
                                                fontWeight: '700',
                                                color: themeColors.textPrimary,
                                                margin: '0 0 8px 0',
                                            }}>
                                                {task.title}
                                            </h2>
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px',
                                            }}>
                                                <span style={{
                                                    fontSize: '14px',
                                                    color: themeColors.textSecondary,
                                                    backgroundColor: isDarkMode ? '#1e293b' : '#f3f4f6',
                                                    padding: '4px 8px',
                                                    borderRadius: '4px',
                                                }}>
                                                    ID: {task._id?.substring(0, 8)}...
                                                </span>
                                                <span style={{
                                                    padding: '6px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '14px',
                                                    fontWeight: '600',
                                                    textTransform: 'capitalize',
                                                    display: 'inline-block',
                                                    ...getStatusStyle(task.status)
                                                }}>
                                                    {task.status || 'open'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '24px',
                                    }}>
                                        <div style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                            gap: '24px',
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
                                                }}>
                                                    Assignee
                                                </label>
                                                <div style={{
                                                    fontSize: '16px',
                                                    color: themeColors.textSecondary,
                                                }}>
                                                    {task.assignee ? (
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                            <div style={{
                                                                width: '40px',
                                                                height: '40px',
                                                                borderRadius: '50%',
                                                                backgroundColor: themeColors.accent,
                                                                color: 'white',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                fontWeight: '600',
                                                                fontSize: '16px',
                                                            }}>
                                                                {task.assignee.firstName?.[0]}{task.assignee.lastName?.[0]}
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: '600', color: themeColors.textPrimary }}>
                                                                    {task.assignee.firstName} {task.assignee.lastName}
                                                                </div>
                                                                <div style={{ fontSize: '14px', color: themeColors.textSecondary }}>
                                                                    {task.assignee.email}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : 'Unassigned'}
                                                </div>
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
                                                }}>
                                                    Category
                                                </label>
                                                <div style={{
                                                    fontSize: '16px',
                                                    color: themeColors.textSecondary,
                                                }}>
                                                    <span style={{
                                                        padding: '6px 12px',
                                                        backgroundColor: isDarkMode ? '#1e3a8a' : '#f0f9ff',
                                                        color: isDarkMode ? '#93c5fd' : '#0369a1',
                                                        borderRadius: '20px',
                                                        fontSize: '14px',
                                                        fontWeight: '600',
                                                        textTransform: 'capitalize',
                                                        display: 'inline-block',
                                                    }}>
                                                        {task.category || 'general'}
                                                    </span>
                                                </div>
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
                                                }}>
                                                    Due Date
                                                </label>
                                                <div style={{
                                                    fontSize: '16px',
                                                    color: task.dueDate && new Date(task.dueDate) < new Date() ? 
                                                        themeColors.danger : themeColors.textSecondary,
                                                    fontWeight: task.dueDate && new Date(task.dueDate) < new Date() ? '600' : 'normal',
                                                }}>
                                                    {formatDate(task.dueDate)}
                                                </div>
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
                                                }}>
                                                    Created By
                                                </label>
                                                <div style={{
                                                    fontSize: '16px',
                                                    color: themeColors.textSecondary,
                                                }}>
                                                    {task.assigner ? 
                                                        `${task.assigner.firstName} ${task.assigner.lastName}` : 
                                                        'Unknown'}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ marginTop: '16px' }}>
                                            <h3 style={{
                                                fontSize: '18px',
                                                fontWeight: '600',
                                                color: themeColors.textPrimary,
                                                marginBottom: '16px',
                                            }}>
                                                Description
                                            </h3>
                                            <p style={{
                                                color: themeColors.textSecondary,
                                                lineHeight: '1.6',
                                                whiteSpace: 'pre-wrap',
                                                fontSize: '16px',
                                            }}>
                                                {task.description || 'No description provided'}
                                            </p>
                                        </div>

                                        <div style={{
                                            display: 'flex',
                                            gap: '24px',
                                            marginTop: '24px',
                                            paddingTop: '24px',
                                            borderTop: `1px solid ${themeColors.border}`,
                                            fontSize: '14px',
                                            color: themeColors.textSecondary,
                                        }}>
                                            <div style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '4px',
                                            }}>
                                                <span style={{
                                                    fontWeight: '600',
                                                    color: themeColors.textPrimary,
                                                }}>
                                                    Created:
                                                </span>
                                                <span>{formatDate(task.createdAt)}</span>
                                            </div>
                                            <div style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '4px',
                                            }}>
                                                <span style={{
                                                    fontWeight: '600',
                                                    color: themeColors.textPrimary,
                                                }}>
                                                    Last Updated:
                                                </span>
                                                <span>{formatDate(task.updatedAt)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Comments Section */}
                                <div style={{
                                    background: themeColors.cardBg,
                                    borderRadius: '12px',
                                    padding: '32px',
                                    border: `1px solid ${themeColors.border}`,
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                                }}>
                                    <h3 style={{
                                        fontSize: '18px',
                                        fontWeight: '600',
                                        color: themeColors.textPrimary,
                                        marginBottom: '24px',
                                    }}>
                                        Comments ({task.comments?.length || 0})
                                    </h3>

                                    <div style={{
                                        maxHeight: '400px',
                                        overflowY: 'auto',
                                        marginBottom: '24px',
                                        paddingRight: '8px',
                                    }}>
                                        {task.comments && task.comments.length > 0 ? (
                                            [...task.comments]
                                                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                                                .map((comment, index) => (
                                                    <div key={comment._id || index} style={{
                                                        padding: '20px',
                                                        backgroundColor: isDarkMode ? '#1e293b' : '#f9fafb',
                                                        borderRadius: '8px',
                                                        marginBottom: '16px',
                                                        borderLeft: `4px solid ${themeColors.accent}`,
                                                    }}>
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            alignItems: 'center',
                                                            marginBottom: '12px',
                                                        }}>
                                                            <div style={{
                                                                fontWeight: '600',
                                                                color: themeColors.textPrimary,
                                                                fontSize: '16px',
                                                            }}>
                                                                {comment.author ?
                                                                    `${comment.author.firstName} ${comment.author.lastName}` :
                                                                    getEmployeeName(comment.author)}
                                                            </div>
                                                            <div style={{
                                                                fontSize: '14px',
                                                                color: themeColors.textSecondary,
                                                            }}>
                                                                {formatCommentDate(comment.createdAt)}
                                                            </div>
                                                        </div>
                                                        <p style={{
                                                            color: themeColors.textSecondary,
                                                            margin: 0,
                                                            lineHeight: '1.6',
                                                            fontSize: '15px',
                                                        }}>
                                                            {comment.text}
                                                        </p>
                                                    </div>
                                                ))
                                        ) : (
                                            <div style={{
                                                color: themeColors.textSecondary,
                                                textAlign: 'center',
                                                padding: '40px 20px',
                                                fontStyle: 'italic',
                                                fontSize: '16px',
                                            }}>
                                                No comments yet. Be the first to comment!
                                            </div>
                                        )}
                                    </div>

                                    <div style={{
                                        marginTop: '24px',
                                        paddingTop: '24px',
                                        borderTop: `1px solid ${themeColors.border}`,
                                    }}>
                                        <textarea
                                            placeholder="Add a comment..."
                                            value={commentText}
                                            onChange={(e) => setCommentText(e.target.value)}
                                            style={{
                                                padding: '16px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '16px',
                                                width: '100%',
                                                boxSizing: 'border-box',
                                                fontFamily: 'inherit',
                                                resize: 'vertical',
                                                minHeight: '100px',
                                                marginBottom: '16px',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                            }}
                                            rows="4"
                                            disabled={submitting}
                                        />
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'flex-end',
                                            gap: '12px',
                                        }}>
                                            <button
                                                onClick={() => setCommentText('')}
                                                style={{
                                                    padding: '10px 20px',
                                                    backgroundColor: isDarkMode ? '#374151' : '#f3f4f6',
                                                    color: themeColors.textPrimary,
                                                    border: `1px solid ${themeColors.border}`,
                                                    borderRadius: '8px',
                                                    fontSize: '14px',
                                                    fontWeight: '600',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s',
                                                }}
                                                disabled={submitting}
                                            >
                                                Clear
                                            </button>
                                            <button
                                                onClick={handleAddComment}
                                                style={{
                                                    padding: '10px 20px',
                                                    backgroundColor: !commentText.trim() || submitting ? 
                                                        (isDarkMode ? '#374151' : '#e5e7eb') : themeColors.accent,
                                                    color: !commentText.trim() || submitting ? 
                                                        themeColors.textSecondary : 'white',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    fontSize: '14px',
                                                    fontWeight: '600',
                                                    cursor: !commentText.trim() || submitting ? 'not-allowed' : 'pointer',
                                                    transition: 'all 0.2s',
                                                }}
                                                disabled={!commentText.trim() || submitting}
                                            >
                                                {submitting ? 'Posting...' : 'Post Comment'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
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
                    
                    textarea:focus {
                        outline: none;
                        border-color: ${themeColors.accent};
                        box-shadow: 0 0 0 3px ${isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)'};
                    }
                    
                    textarea:disabled {
                        background-color: ${isDarkMode ? '#1e293b' : '#f3f4f6'};
                        cursor: not-allowed;
                    }
                    
                    button:hover:not(:disabled) {
                        transform: translateY(-1px);
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                    }
                `}
            </style>
        </div>
    );
};

export default TaskDetail;