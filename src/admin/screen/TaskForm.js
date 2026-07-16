import React, { useState, useEffect, useRef, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import { AdminContext } from '../context/AdminContext';
import { useTheme } from '../context/ThemeContext';
import taskApi from '../api/TaskApi';
import EmployeesApi from '../api/EmployeesApi';

const TaskForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditMode = !!id;

    const { isDarkMode } = useTheme();
    const { admin, loading: adminLoading } = useContext(AdminContext) || {};
    
    // UI states
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [employees, setEmployees] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        assigneeId: '',
        category: 'general',
        dueDate: '',
    });
    const [assigneeSearch, setAssigneeSearch] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef(null);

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

    // Fetch task for edit mode
    const fetchTask = async () => {
        if (!id) return;

        setLoading(true);
        try {
            const res = await taskApi.getTask(id);
            let taskData = null;

            if (res?.data?.data?.data) {
                taskData = res.data.data.data;
            } else if (res?.data?.data) {
                taskData = res.data.data;
            } else if (res?.data) {
                taskData = res.data;
            }

            if (taskData) {
                setFormData({
                    title: taskData.title || '',
                    description: taskData.description || '',
                    assigneeId: taskData.assignee?._id || '',
                    category: taskData.category || 'general',
                    dueDate: taskData.dueDate ? taskData.dueDate.slice(0, 10) : '',
                });
                if (taskData.assignee) {
                    setAssigneeSearch(`${taskData.assignee.firstName || ''} ${taskData.assignee.lastName || ''}`.trim());
                }
            }
        } catch (err) {
            setError('Failed to load task');
        } finally {
            setLoading(false);
        }
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        fetchEmployees();
        if (isEditMode) {
            fetchTask();
        }
    }, [id]);

    // Filter employees based on search
    const filteredEmployees = employees.filter(emp => {
        if (!emp) return false;
        const fullName = `${emp.firstName || ''} ${emp.lastName || ''}`.toLowerCase();
        const email = emp.email?.toLowerCase() || '';
        const searchTerm = assigneeSearch.toLowerCase();
        return fullName.includes(searchTerm) || email.includes(searchTerm);
    });

    // Handle employee selection
    const handleEmployeeSelect = (emp) => {
        setFormData({ ...formData, assigneeId: emp._id });
        setAssigneeSearch(`${emp.firstName} ${emp.lastName}`);
        setShowDropdown(false);
    };

    // Handle assignee search
    const handleAssigneeSearchChange = (e) => {
        const value = e.target.value;
        setAssigneeSearch(value);
        if (value.trim() && !formData.assigneeId) {
            setShowDropdown(true);
        } else {
            setShowDropdown(false);
        }
        if (!value.trim()) {
            setFormData({ ...formData, assigneeId: '' });
        }
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            alert('Please enter a task title');
            return;
        }

        if (!formData.assigneeId) {
            alert('Please select an assignee');
            return;
        }

        setSubmitting(true);
        try {
            if (isEditMode) {
                await taskApi.updateTask(id, formData);
                alert('Task updated successfully');
            } else {
                await taskApi.createTask(formData);
                alert('Task created successfully');
            }
            navigate('/admin/tasks');
        } catch (err) {
            alert(err.message || 'Operation failed');
        } finally {
            setSubmitting(false);
        }
    };

    const handleMenuToggle = () => {
        setSidebarCollapsed(prev => !prev);
    };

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
                            <p>Loading task data...</p>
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
                        maxWidth: '800px',
                        margin: '0 auto',
                        width: '100%'
                    }}>
                        {/* Header */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '16px',
                            marginBottom: '32px',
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
                                {isEditMode ? 'Edit Task' : 'Create New Task'}
                            </h1>
                        </div>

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

                        {/* Form */}
                        <div style={{
                            background: themeColors.cardBg,
                            borderRadius: '12px',
                            padding: '32px',
                            border: `1px solid ${themeColors.border}`,
                            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                        }}>
                            <form onSubmit={handleSubmit} style={{
                                display: 'flex',
                                flexDirection: 'column',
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
                                        Title *
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Enter task title"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '8px',
                                            border: `1px solid ${themeColors.border}`,
                                            fontSize: '16px',
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary,
                                        }}
                                        required
                                        disabled={submitting}
                                    />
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
                                        Description
                                    </label>
                                    <textarea
                                        placeholder="Task description (optional)"
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '8px',
                                            border: `1px solid ${themeColors.border}`,
                                            fontSize: '16px',
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            fontFamily: 'inherit',
                                            resize: 'vertical',
                                            minHeight: '120px',
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary,
                                        }}
                                        rows="6"
                                        disabled={submitting}
                                    />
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
                                        Assignee *
                                    </label>
                                    <div style={{ position: 'relative' }} ref={dropdownRef}>
                                        <input
                                            type="text"
                                            placeholder="Search by name or email..."
                                            value={assigneeSearch}
                                            onChange={handleAssigneeSearchChange}
                                            onFocus={() => filteredEmployees.length > 0 && setShowDropdown(true)}
                                            style={{
                                                padding: '12px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '16px',
                                                width: '100%',
                                                boxSizing: 'border-box',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                            }}
                                            disabled={submitting}
                                        />
                                        {showDropdown && filteredEmployees.length > 0 && (
                                            <div style={{
                                                position: 'absolute',
                                                top: '100%',
                                                left: 0,
                                                right: 0,
                                                backgroundColor: themeColors.cardBg,
                                                border: `1px solid ${themeColors.border}`,
                                                borderRadius: '8px',
                                                maxHeight: '300px',
                                                overflowY: 'auto',
                                                zIndex: 1000,
                                                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                                marginTop: '4px',
                                            }}>
                                                {filteredEmployees.map(emp => (
                                                    <div
                                                        key={emp._id}
                                                        style={{
                                                            padding: '12px 16px',
                                                            cursor: 'pointer',
                                                            borderBottom: `1px solid ${themeColors.border}`,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '12px',
                                                            transition: 'background-color 0.2s',
                                                        }}
                                                        onClick={() => handleEmployeeSelect(emp)}
                                                    >
                                                        <div style={{
                                                            width: '32px',
                                                            height: '32px',
                                                            borderRadius: '50%',
                                                            backgroundColor: themeColors.accent,
                                                            color: 'white',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            fontWeight: '600',
                                                            fontSize: '12px',
                                                        }}>
                                                            {emp.firstName?.[0]}{emp.lastName?.[0]}
                                                        </div>
                                                        <div>
                                                            <div style={{
                                                                fontWeight: '600',
                                                                color: themeColors.textPrimary,
                                                            }}>
                                                                {emp.firstName} {emp.lastName}
                                                            </div>
                                                            <div style={{
                                                                fontSize: '12px',
                                                                color: themeColors.textSecondary,
                                                            }}>
                                                                {emp.email}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        {formData.assigneeId && (
                                            <div style={{
                                                marginTop: '8px',
                                                fontSize: '14px',
                                                color: themeColors.success,
                                                padding: '8px 12px',
                                                backgroundColor: isDarkMode ? '#064e3b' : '#f0fdf4',
                                                borderRadius: '6px',
                                                border: `1px solid ${isDarkMode ? '#065f46' : '#a7f3d0'}`,
                                            }}>
                                                Selected: <strong>
                                                    {employees.find(e => e._id === formData.assigneeId) ?
                                                        `${employees.find(e => e._id === formData.assigneeId).firstName} ${employees.find(e => e._id === formData.assigneeId).lastName}` :
                                                        'Unknown'}
                                                </strong>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '24px',
                                    '@media (max-width: 768px)': {
                                        gridTemplateColumns: '1fr',
                                    }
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
                                            Category
                                        </label>
                                        <select
                                            value={formData.category}
                                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                            style={{
                                                padding: '12px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '16px',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                            disabled={submitting}
                                        >
                                            {['general', 'onboarding', 'offboarding', 'training', 'performance', 'compliance'].map(cat => (
                                                <option key={cat} value={cat}>
                                                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                                </option>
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
                                        }}>
                                            Due Date
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.dueDate}
                                            onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                            style={{
                                                padding: '12px',
                                                borderRadius: '8px',
                                                border: `1px solid ${themeColors.border}`,
                                                fontSize: '16px',
                                                width: '100%',
                                                boxSizing: 'border-box',
                                                backgroundColor: themeColors.cardBg,
                                                color: themeColors.textPrimary,
                                            }}
                                            min={new Date().toISOString().split('T')[0]}
                                            disabled={submitting}
                                        />
                                    </div>
                                </div>

                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    gap: '16px',
                                    marginTop: '32px',
                                    paddingTop: '24px',
                                    borderTop: `1px solid ${themeColors.border}`,
                                }}>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/admin/tasks')}
                                        style={{
                                            padding: '12px 24px',
                                            backgroundColor: isDarkMode ? '#374151' : '#f3f4f6',
                                            color: themeColors.textPrimary,
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: '8px',
                                            fontSize: '16px',
                                            fontWeight: '600',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                        }}
                                        disabled={submitting}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        style={{
                                            padding: '12px 24px',
                                            backgroundColor: submitting ? 
                                                (isDarkMode ? '#374151' : '#93c5fd') : 
                                                themeColors.accent,
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            fontSize: '16px',
                                            fontWeight: '600',
                                            cursor: submitting ? 'not-allowed' : 'pointer',
                                            transition: 'all 0.2s',
                                        }}
                                        disabled={submitting}
                                    >
                                        {submitting ? 'Saving...' : (isEditMode ? 'Update Task' : 'Create Task')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </main>

                {/* Add CSS animation for spinner */}
                <style>
                    {`
                        @keyframes spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                        
                        input:focus,
                        select:focus,
                        textarea:focus {
                            outline: none;
                            border-color: ${themeColors.accent};
                            box-shadow: 0 0 0 3px ${isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)'};
                        }
                        
                        input:disabled,
                        select:disabled,
                        textarea:disabled {
                            background-color: ${isDarkMode ? '#1e293b' : '#f3f4f6'};
                            cursor: not-allowed;
                        }
                        
                        button:hover:not(:disabled) {
                            transform: translateY(-1px);
                            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        }
                        
                        @media (max-width: 768px) {
                            .form-row {
                                grid-template-columns: 1fr !important;
                            }
                        }
                    `}
                </style>
            </div>
        </div>
    );
};

export default TaskForm;