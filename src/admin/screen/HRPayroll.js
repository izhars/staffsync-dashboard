import React, { useState, useEffect, useContext, useCallback } from "react";
import { useTheme } from '../context/ThemeContext';
import { AdminContext } from '../context/AdminContext';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import payrollApi from "../api/payrollApi";
import EmployeesApi from "../api/EmployeesApi";

const HRPayroll = () => {
    const { isDarkMode } = useTheme();
    const { admin, loading: adminLoading } = useContext(AdminContext) || {};
    
    // UI states
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    
    // Data states
    const [payrolls, setPayrolls] = useState([]);
    const [filteredPayrolls, setFilteredPayrolls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedPayroll, setSelectedPayroll] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        draft: 0,
        processed: 0,
        paid: 0,
        totalAmount: 0
    });
    const [filters, setFilters] = useState({
        month: "",
        year: new Date().getFullYear().toString(),
        status: "",
        employeeId: "",
        search: ""
    });
    const [form, setForm] = useState({
        employeeId: "",
        month: (new Date().getMonth() + 1).toString(),
        year: new Date().getFullYear().toString(),
        bonus: 0,
        overtime: 0,
        otherEarnings: 0,
        insurance: 0,
        advance: 0,
        otherDeductions: 0
    });
    const [paymentForm, setPaymentForm] = useState({
        paymentMethod: "bank-transfer",
        transactionId: "",
        notes: ""
    });
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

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

    // Utility functions
    const formatCurrency = (amount) => {
        if (amount === undefined || amount === null) return "0.00";
        return new Intl.NumberFormat('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getMonthName = (monthNumber) => {
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return months[monthNumber - 1] || '';
    };

    const getStatusConfig = (status) => {
        const configs = {
            draft: { 
                bg: isDarkMode ? "#451a03" : "#FEF3C7", 
                text: isDarkMode ? "#fed7aa" : "#92400E", 
                icon: "📝", 
                label: "Draft" 
            },
            processed: { 
                bg: isDarkMode ? "#1e3a8a" : "#DBEAFE", 
                text: isDarkMode ? "#93c5fd" : "#1E40AF", 
                icon: "⚙️", 
                label: "Processed" 
            },
            paid: { 
                bg: isDarkMode ? "#064e3b" : "#D1FAE5", 
                text: isDarkMode ? "#a7f3d0" : "#065F46", 
                icon: "✅", 
                label: "Paid" 
            }
        };
        return configs[status] || { 
            bg: isDarkMode ? "#374151" : "#F3F4F6", 
            text: isDarkMode ? "#9ca3af" : "#374151", 
            icon: "❓", 
            label: status 
        };
    };

    // Data fetching
    const fetchPayrolls = useCallback(async () => {
        setLoading(true);
        setError(null);

        const params = {};
        if (filters.month) params.month = filters.month;
        if (filters.year) params.year = filters.year;
        if (filters.status) params.status = filters.status;
        if (filters.employeeId) params.employeeId = filters.employeeId;

        const result = await payrollApi.getAllPayrolls(params);

        if (result.success) {
            const payrolls = result.data.payrolls || [];
            setPayrolls(payrolls);
            calculateStats(payrolls);
            applyFilters(payrolls);
        } else {
            setError(result.message || "Failed to fetch payrolls");
        }

        setLoading(false);
    }, [filters]);

    const fetchEmployees = async () => {
        try {
            const res = await EmployeesApi.getAllEmployees();
            const employees = res?.employees || [];
            setEmployees(employees);
        } catch (error) {
            console.error("Failed to fetch employees:", error);
        }
    };

    const calculateStats = (payrolls) => {
        const stats = payrolls.reduce((acc, payroll) => {
            acc.total++;
            acc[payroll.status] = (acc[payroll.status] || 0) + 1;
            acc.totalAmount += payroll.netSalary || 0;
            return acc;
        }, {
            total: 0,
            draft: 0,
            processed: 0,
            paid: 0,
            totalAmount: 0
        });

        setStats(stats);
    };

    const applyFilters = (payrolls) => {
        let filtered = [...payrolls];

        if (filters.month) {
            filtered = filtered.filter(p => p.month.toString() === filters.month);
        }

        if (filters.year) {
            filtered = filtered.filter(p => p.year.toString() === filters.year);
        }

        if (filters.status) {
            filtered = filtered.filter(p => p.status === filters.status);
        }

        if (filters.employeeId) {
            filtered = filtered.filter(p => p.employee?._id === filters.employeeId);
        }

        if (filters.search) {
            const searchTerm = filters.search.toLowerCase();
            filtered = filtered.filter(p =>
                (p.employee?.firstName?.toLowerCase() || '').includes(searchTerm) ||
                (p.employee?.lastName?.toLowerCase() || '').includes(searchTerm) ||
                (p.employee?.employeeId?.toLowerCase() || '').includes(searchTerm) ||
                (p._id?.toLowerCase() || '').includes(searchTerm)
            );
        }

        setFilteredPayrolls(filtered);
    };

    // Action handlers
    const handleGeneratePayroll = async () => {
        if (!form.employeeId) {
            setError("Please select an employee");
            return;
        }

        if (!form.month || !form.year) {
            setError("Please select month and year");
            return;
        }

        setLoading(true);
        setError(null);
        const result = await payrollApi.generatePayroll(form);

        if (result.success) {
            setShowGenerateModal(false);
            setForm({
                employeeId: "",
                month: (new Date().getMonth() + 1).toString(),
                year: new Date().getFullYear().toString(),
                bonus: 0,
                overtime: 0,
                otherEarnings: 0,
                insurance: 0,
                advance: 0,
                otherDeductions: 0
            });
            setSuccess("Payroll generated successfully!");
            setTimeout(() => setSuccess(null), 3000);
            fetchPayrolls();
        } else {
            setError(result.message || "Failed to generate payroll");
        }

        setLoading(false);
    };

    const handleProcessPayroll = async (id) => {
        setLoading(true);
        setError(null);
        const result = await payrollApi.processPayroll(id);

        if (result.success) {
            setSuccess("Payroll processed successfully!");
            setTimeout(() => setSuccess(null), 3000);
            fetchPayrolls();
        } else {
            setError(result.message || "Failed to process payroll");
        }

        setLoading(false);
    };

    const handleMarkAsPaid = async () => {
        if (!paymentForm.transactionId) {
            setError("Please enter transaction ID");
            return;
        }

        setLoading(true);
        setError(null);
        const result = await payrollApi.markAsPaid(selectedPayroll._id, paymentForm);

        if (result.success) {
            setShowPaymentModal(false);
            setPaymentForm({
                paymentMethod: "bank-transfer",
                transactionId: "",
                notes: ""
            });
            setSuccess("Payroll marked as paid!");
            setTimeout(() => setSuccess(null), 3000);
            fetchPayrolls();
        } else {
            setError(result.message || "Failed to mark as paid");
        }

        setLoading(false);
    };

    const exportToCSV = () => {
        const headers = [
            "Employee ID", "Employee Name", "Month", "Year",
            "Basic Salary", "HRA", "Transport", "Bonus", "Overtime",
            "PF", "Tax", "Insurance", "Advance",
            "Net Salary", "Status"
        ];

        const rows = filteredPayrolls.map(p => [
            p.employee?.employeeId || "",
            `${p.employee?.firstName || ""} ${p.employee?.lastName || ""}`,
            getMonthName(p.month),
            p.year,
            formatCurrency(p.earnings?.basicSalary || 0),
            formatCurrency(p.earnings?.hra || 0),
            formatCurrency(p.earnings?.transport || 0),
            formatCurrency(p.earnings?.bonus || 0),
            formatCurrency(p.earnings?.overtime || 0),
            formatCurrency(p.deductions?.pf || 0),
            formatCurrency(p.deductions?.tax || 0),
            formatCurrency(p.deductions?.insurance || 0),
            formatCurrency(p.deductions?.advance || 0),
            formatCurrency(p.netSalary || 0),
            p.status
        ]);

        const csvContent = [
            headers.join(","),
            ...rows.map(row => row.join(","))
        ].join("\n");

        const blob = new Blob([csvContent], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `payroll-${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    const handleMenuToggle = () => {
        setSidebarCollapsed(prev => !prev);
    };

    useEffect(() => {
        fetchPayrolls();
        fetchEmployees();
    }, []);

    useEffect(() => {
        applyFilters(payrolls);
    }, [filters, payrolls]);

    const months = Array.from({ length: 12 }, (_, i) => ({
        value: i + 1,
        label: getMonthName(i + 1)
    }));

    const years = Array.from({ length: 5 }, (_, i) => ({
        value: new Date().getFullYear() - i,
        label: (new Date().getFullYear() - i).toString()
    }));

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

    const renderStatCard = (title, value, icon, color) => {
        const colorStyles = {
            blue: { 
                background: isDarkMode ? "#1e3a8a" : "#EFF6FF", 
                color: isDarkMode ? "#93c5fd" : "#1E40AF", 
                border: `1px solid ${isDarkMode ? "#1e40af" : "#BFDBFE"}` 
            },
            yellow: { 
                background: isDarkMode ? "#451a03" : "#FFFBEB", 
                color: isDarkMode ? "#fed7aa" : "#92400E", 
                border: `1px solid ${isDarkMode ? "#92400e" : "#FDE68A"}` 
            },
            green: { 
                background: isDarkMode ? "#064e3b" : "#ECFDF5", 
                color: isDarkMode ? "#a7f3d0" : "#065F46", 
                border: `1px solid ${isDarkMode ? "#065f46" : "#A7F3D0"}` 
            },
            purple: { 
                background: isDarkMode ? "#4c1d95" : "#F5F3FF", 
                color: isDarkMode ? "#c4b5fd" : "#5B21B6", 
                border: `1px solid ${isDarkMode ? "#5b21b6" : "#DDD6FE"}` 
            }
        };

        const style = colorStyles[color] || colorStyles.blue;

        return (
            <div style={{
                padding: "16px",
                borderRadius: "12px",
                border: style.border,
                background: style.background,
                color: style.color
            }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                        <p style={{ fontSize: "14px", fontWeight: "500", opacity: "0.8" }}>{title}</p>
                        <p style={{ fontSize: "24px", fontWeight: "700", marginTop: "4px" }}>{value}</p>
                    </div>
                    <span style={{ fontSize: "24px" }}>{icon}</span>
                </div>
            </div>
        );
    };

    const renderPayrollCard = (payroll) => {
        const statusConfig = getStatusConfig(payroll.status);

        return (
            <div style={{
                background: themeColors.cardBg,
                borderRadius: "12px",
                border: `1px solid ${themeColors.border}`,
                boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                transition: "box-shadow 300ms",
                overflow: "hidden"
            }}>
                <div style={{ padding: "24px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                        <div>
                            <h3 style={{ fontSize: "18px", fontWeight: "600", color: themeColors.textPrimary }}>
                                {payroll.employee?.firstName} {payroll.employee?.lastName}
                            </h3>
                            <p style={{ fontSize: "14px", color: themeColors.textSecondary }}>
                                {getMonthName(payroll.month)} {payroll.year}
                            </p>
                            <p style={{ fontSize: "12px", color: themeColors.textSecondary, marginTop: "4px" }}>
                                ID: {payroll.employee?.employeeId || "N/A"}
                            </p>
                        </div>
                        <span style={{
                            padding: "4px 12px",
                            borderRadius: "9999px",
                            fontSize: "12px",
                            fontWeight: "500",
                            background: statusConfig.bg,
                            color: statusConfig.text
                        }}>
                            {statusConfig.icon} {statusConfig.label}
                        </span>
                    </div>

                    <div style={{ marginBottom: "16px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                            <span style={{ color: themeColors.textSecondary }}>Net Salary</span>
                            <span style={{ fontWeight: "700", fontSize: "18px", color: themeColors.accent }}>
                                ₹{formatCurrency(payroll.netSalary)}
                            </span>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "14px" }}>
                            <div style={{ color: themeColors.textSecondary }}>Gross Salary:</div>
                            <div style={{ textAlign: "right", fontWeight: "500" }}>₹{formatCurrency(payroll.earnings?.total)}</div>

                            <div style={{ color: themeColors.textSecondary }}>Deductions:</div>
                            <div style={{ textAlign: "right", fontWeight: "500", color: themeColors.danger }}>₹{formatCurrency(payroll.deductions?.total)}</div>
                        </div>

                        <div style={{
                            paddingTop: "8px",
                            borderTop: `1px solid ${themeColors.border}`,
                            fontSize: "12px",
                            color: themeColors.textSecondary,
                            marginTop: "8px"
                        }}>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                <span>Present: {payroll.attendance?.presentDays || 0}</span>
                                <span>Absent: {payroll.attendance?.absentDays || 0}</span>
                                <span>Leaves: {payroll.attendance?.leaveDays || 0}</span>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                        <button
                            onClick={() => {
                                setSelectedPayroll(payroll);
                                setShowDetailsModal(true);
                            }}
                            style={{
                                flex: "1",
                                padding: "8px 16px",
                                fontSize: "14px",
                                fontWeight: "500",
                                color: themeColors.textPrimary,
                                background: isDarkMode ? "#374151" : "#F3F4F6",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                                transition: "background-color 200ms"
                            }}
                        >
                            View Details
                        </button>

                        {payroll.status === "draft" && (
                            <button
                                onClick={() => handleProcessPayroll(payroll._id)}
                                style={{
                                    flex: "1",
                                    padding: "8px 16px",
                                    fontSize: "14px",
                                    fontWeight: "500",
                                    color: "white",
                                    background: themeColors.accent,
                                    border: "none",
                                    borderRadius: "8px",
                                    cursor: "pointer",
                                    transition: "background-color 200ms"
                                }}
                            >
                                Process
                            </button>
                        )}

                        {payroll.status === "processed" && (
                            <button
                                onClick={() => {
                                    setSelectedPayroll(payroll);
                                    setShowPaymentModal(true);
                                }}
                                style={{
                                    flex: "1",
                                    padding: "8px 16px",
                                    fontSize: "14px",
                                    fontWeight: "500",
                                    color: "white",
                                    background: themeColors.success,
                                    border: "none",
                                    borderRadius: "8px",
                                    cursor: "pointer",
                                    transition: "background-color 200ms"
                                }}
                            >
                                Pay Now
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    };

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
                    {/* Header */}
                    <div style={{ maxWidth: "1280px", margin: "0 auto", marginBottom: "32px" }}>
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: "16px",
                            marginBottom: "32px"
                        }}>
                            <div>
                                <h1 style={{ fontSize: "36px", fontWeight: "700", color: themeColors.textPrimary, marginBottom: "8px" }}>
                                    💰 Payroll Management
                                </h1>
                                <p style={{ color: themeColors.textSecondary }}>
                                    Manage employee payroll and payments
                                </p>
                            </div>

                            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                                <button
                                    onClick={() => setShowGenerateModal(true)}
                                    style={{
                                        padding: "12px 24px",
                                        background: `linear-gradient(90deg, ${themeColors.accent} 0%, ${themeColors.info} 100%)`,
                                        color: "white",
                                        borderRadius: "8px",
                                        fontWeight: "600",
                                        border: "none",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        fontSize: "16px"
                                    }}
                                >
                                    <span style={{ fontSize: "20px" }}>+</span>
                                    Generate Payroll
                                </button>

                                <button
                                    onClick={exportToCSV}
                                    style={{
                                        padding: "12px 24px",
                                        background: themeColors.cardBg,
                                        color: themeColors.textPrimary,
                                        border: `1px solid ${themeColors.border}`,
                                        borderRadius: "8px",
                                        fontWeight: "600",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        fontSize: "16px"
                                    }}
                                >
                                    📊 Export CSV
                                </button>
                            </div>
                        </div>

                        {/* Notifications */}
                        {error && (
                            <div style={{
                                marginBottom: "16px",
                                padding: "16px",
                                background: isDarkMode ? "#7f1d1d" : "#FEF2F2",
                                border: `1px solid ${isDarkMode ? "#991b1b" : "#FECACA"}`,
                                borderRadius: "8px"
                            }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "8px", color: isDarkMode ? "#fecaca" : "#B91C1C" }}>
                                        <span style={{ fontSize: "18px" }}>⚠️</span>
                                        <span>{error}</span>
                                    </div>
                                    <button
                                        onClick={() => setError(null)}
                                        style={{ color: isDarkMode ? "#fecaca" : "#B91C1C", background: "none", border: "none", cursor: "pointer", fontSize: "18px" }}
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        )}

                        {success && (
                            <div style={{
                                marginBottom: "16px",
                                padding: "16px",
                                background: isDarkMode ? "#064e3b" : "#D1FAE5",
                                border: `1px solid ${isDarkMode ? "#065f46" : "#A7F3D0"}`,
                                borderRadius: "8px"
                            }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "8px", color: isDarkMode ? "#a7f3d0" : "#065F46" }}>
                                        <span style={{ fontSize: "18px" }}>✅</span>
                                        <span>{success}</span>
                                    </div>
                                    <button
                                        onClick={() => setSuccess(null)}
                                        style={{ color: isDarkMode ? "#a7f3d0" : "#065F46", background: "none", border: "none", cursor: "pointer", fontSize: "18px" }}
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Stats Cards */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                            gap: "16px",
                            marginBottom: "24px"
                        }}>
                            {renderStatCard("Total Payroll", stats.total, "📋", "blue")}
                            {renderStatCard("Draft", stats.draft, "📝", "yellow")}
                            {renderStatCard("Processed", stats.processed, "⚙️", "purple")}
                            {renderStatCard("Paid", stats.paid, "✅", "green")}
                            {renderStatCard(
                                "Total Amount",
                                `₹${formatCurrency(stats.totalAmount)}`,
                                "💰",
                                "blue"
                            )}
                        </div>

                        {/* Filters */}
                        <div style={{
                            background: themeColors.cardBg,
                            padding: "16px",
                            borderRadius: "12px",
                            border: `1px solid ${themeColors.border}`,
                            boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                            marginBottom: "24px"
                        }}>
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                                gap: "16px"
                            }}>
                                <div>
                                    <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>Month</label>
                                    <select
                                        value={filters.month}
                                        onChange={(e) => setFilters(prev => ({ ...prev, month: e.target.value }))}
                                        style={{
                                            width: "100%",
                                            padding: "8px 12px",
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: "8px",
                                            fontSize: "14px",
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary
                                        }}
                                    >
                                        <option value="">All Months</option>
                                        {months.map(month => (
                                            <option key={month.value} value={month.value}>{month.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>Year</label>
                                    <select
                                        value={filters.year}
                                        onChange={(e) => setFilters(prev => ({ ...prev, year: e.target.value }))}
                                        style={{
                                            width: "100%",
                                            padding: "8px 12px",
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: "8px",
                                            fontSize: "14px",
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary
                                        }}
                                    >
                                        <option value="">All Years</option>
                                        {years.map(year => (
                                            <option key={year.value} value={year.value}>{year.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>Status</label>
                                    <select
                                        value={filters.status}
                                        onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                                        style={{
                                            width: "100%",
                                            padding: "8px 12px",
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: "8px",
                                            fontSize: "14px",
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary
                                        }}
                                    >
                                        <option value="">All Status</option>
                                        <option value="draft">Draft</option>
                                        <option value="processed">Processed</option>
                                        <option value="paid">Paid</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>Employee</label>
                                    <select
                                        value={filters.employeeId}
                                        onChange={(e) => setFilters(prev => ({ ...prev, employeeId: e.target.value }))}
                                        style={{
                                            width: "100%",
                                            padding: "8px 12px",
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: "8px",
                                            fontSize: "14px",
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary
                                        }}
                                    >
                                        <option value="">All Employees</option>
                                        {employees.map(emp => (
                                            <option key={emp._id} value={emp._id}>
                                                {emp.firstName} {emp.lastName} ({emp.employeeId})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>Search</label>
                                    <input
                                        type="text"
                                        placeholder="Search by name or ID..."
                                        value={filters.search}
                                        onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                        style={{
                                            width: "100%",
                                            padding: "8px 12px",
                                            border: `1px solid ${themeColors.border}`,
                                            borderRadius: "8px",
                                            fontSize: "14px",
                                            backgroundColor: themeColors.cardBg,
                                            color: themeColors.textPrimary
                                        }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
                                <button
                                    onClick={() => setFilters({
                                        month: "",
                                        year: new Date().getFullYear().toString(),
                                        status: "",
                                        employeeId: "",
                                        search: ""
                                    })}
                                    style={{
                                        padding: "8px 16px",
                                        fontSize: "14px",
                                        fontWeight: "500",
                                        color: themeColors.textPrimary,
                                        background: isDarkMode ? "#374151" : "#F3F4F6",
                                        border: "none",
                                        borderRadius: "8px",
                                        cursor: "pointer"
                                    }}
                                >
                                    Reset Filters
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Payroll Grid */}
                    {loading ? (
                        <div style={{
                            maxWidth: "1280px",
                            margin: "0 auto",
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            padding: "80px 0"
                        }}>
                            <div style={{ textAlign: "center" }}>
                                <div style={{
                                    animation: "spin 1s linear infinite",
                                    borderRadius: "50%",
                                    width: "48px",
                                    height: "48px",
                                    border: `2px solid ${themeColors.accent}`,
                                    borderTopColor: "transparent",
                                    margin: "0 auto"
                                }}></div>
                                <p style={{ marginTop: "16px", color: themeColors.textSecondary }}>Loading payrolls...</p>
                            </div>
                        </div>
                    ) : filteredPayrolls.length === 0 ? (
                        <div style={{
                            maxWidth: "1280px",
                            margin: "0 auto",
                            textAlign: "center",
                            padding: "80px 0"
                        }}>
                            <div style={{ fontSize: "60px", color: themeColors.border, marginBottom: "16px" }}>📋</div>
                            <h3 style={{ fontSize: "24px", fontWeight: "600", color: themeColors.textPrimary, marginBottom: "8px" }}>
                                {payrolls.length === 0 ? "No payrolls yet" : "No matching payrolls found"}
                            </h3>
                            <p style={{ color: themeColors.textSecondary }}>
                                {payrolls.length === 0
                                    ? "Generate your first payroll to get started"
                                    : "Try adjusting your filters"}
                            </p>
                        </div>
                    ) : (
                        <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
                                gap: "24px"
                            }}>
                                {filteredPayrolls.map(payroll => renderPayrollCard(payroll))}
                            </div>
                        </div>
                    )}

                    {/* Generate Payroll Modal */}
                    {showGenerateModal && (
                        <div style={{
                            position: "fixed",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: "rgba(0, 0, 0, 0.5)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "16px",
                            zIndex: 50
                        }}>
                            <div style={{
                                background: themeColors.cardBg,
                                borderRadius: "12px",
                                width: "100%",
                                maxWidth: "500px",
                                border: `1px solid ${themeColors.border}`,
                            }}>
                                <div style={{ padding: "24px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                                        <h3 style={{ fontSize: "20px", fontWeight: "700", color: themeColors.textPrimary }}>Generate New Payroll</h3>
                                        <button
                                            onClick={() => setShowGenerateModal(false)}
                                            style={{ color: themeColors.textSecondary, background: "none", border: "none", cursor: "pointer", fontSize: "20px" }}
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    <div style={{ marginBottom: "16px" }}>
                                        <div>
                                            <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                Employee *
                                            </label>
                                            <select
                                                value={form.employeeId}
                                                onChange={(e) => setForm(prev => ({ ...prev, employeeId: e.target.value }))}
                                                style={{
                                                    width: "100%",
                                                    padding: "8px 12px",
                                                    border: `1px solid ${themeColors.border}`,
                                                    borderRadius: "8px",
                                                    fontSize: "14px",
                                                    backgroundColor: themeColors.cardBg,
                                                    color: themeColors.textPrimary
                                                }}
                                                required
                                            >
                                                <option value="">Select Employee</option>
                                                {employees.map(emp => (
                                                    <option key={emp._id} value={emp._id}>
                                                        {emp.firstName} {emp.lastName} ({emp.employeeId})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginTop: "16px" }}>
                                            <div>
                                                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                    Month *
                                                </label>
                                                <select
                                                    value={form.month}
                                                    onChange={(e) => setForm(prev => ({ ...prev, month: e.target.value }))}
                                                    style={{
                                                        width: "100%",
                                                        padding: "8px 12px",
                                                        border: `1px solid ${themeColors.border}`,
                                                        borderRadius: "8px",
                                                        fontSize: "14px",
                                                        backgroundColor: themeColors.cardBg,
                                                        color: themeColors.textPrimary
                                                    }}
                                                    required
                                                >
                                                    {months.map(month => (
                                                        <option key={month.value} value={month.value}>{month.label}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                    Year *
                                                </label>
                                                <input
                                                    type="number"
                                                    value={form.year}
                                                    onChange={(e) => setForm(prev => ({ ...prev, year: e.target.value }))}
                                                    style={{
                                                        width: "100%",
                                                        padding: "8px 12px",
                                                        border: `1px solid ${themeColors.border}`,
                                                        borderRadius: "8px",
                                                        fontSize: "14px",
                                                        backgroundColor: themeColors.cardBg,
                                                        color: themeColors.textPrimary
                                                    }}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginTop: "16px" }}>
                                            <div>
                                                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                    Bonus
                                                </label>
                                                <input
                                                    type="number"
                                                    value={form.bonus}
                                                    onChange={(e) => setForm(prev => ({ ...prev, bonus: parseFloat(e.target.value) || 0 }))}
                                                    style={{
                                                        width: "100%",
                                                        padding: "8px 12px",
                                                        border: `1px solid ${themeColors.border}`,
                                                        borderRadius: "8px",
                                                        fontSize: "14px",
                                                        backgroundColor: themeColors.cardBg,
                                                        color: themeColors.textPrimary
                                                    }}
                                                />
                                            </div>

                                            <div>
                                                <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                    Overtime
                                                </label>
                                                <input
                                                    type="number"
                                                    value={form.overtime}
                                                    onChange={(e) => setForm(prev => ({ ...prev, overtime: parseFloat(e.target.value) || 0 }))}
                                                    style={{
                                                        width: "100%",
                                                        padding: "8px 12px",
                                                        border: `1px solid ${themeColors.border}`,
                                                        borderRadius: "8px",
                                                        fontSize: "14px",
                                                        backgroundColor: themeColors.cardBg,
                                                        color: themeColors.textPrimary
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", gap: "12px", marginTop: "32px" }}>
                                        <button
                                            onClick={handleGeneratePayroll}
                                            style={{
                                                flex: "1",
                                                padding: "8px 16px",
                                                background: themeColors.accent,
                                                color: "white",
                                                fontWeight: "500",
                                                borderRadius: "8px",
                                                border: "none",
                                                cursor: "pointer"
                                            }}
                                            disabled={loading}
                                        >
                                            {loading ? "Generating..." : "Generate Payroll"}
                                        </button>
                                        <button
                                            onClick={() => setShowGenerateModal(false)}
                                            style={{
                                                flex: "1",
                                                padding: "8px 16px",
                                                background: isDarkMode ? "#374151" : "#F3F4F6",
                                                color: themeColors.textPrimary,
                                                fontWeight: "500",
                                                borderRadius: "8px",
                                                border: "none",
                                                cursor: "pointer"
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Payroll Details Modal */}
                    {showDetailsModal && selectedPayroll && (
                        <div style={{
                            position: "fixed",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: "rgba(0, 0, 0, 0.5)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "16px",
                            zIndex: 50
                        }}>
                            <div style={{
                                background: themeColors.cardBg,
                                borderRadius: "12px",
                                width: "100%",
                                maxWidth: "800px",
                                maxHeight: "90vh",
                                overflowY: "auto",
                                border: `1px solid ${themeColors.border}`,
                            }}>
                                <div style={{ padding: "24px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                                        <h3 style={{ fontSize: "20px", fontWeight: "700", color: themeColors.textPrimary }}>Payroll Details</h3>
                                        <button
                                            onClick={() => setShowDetailsModal(false)}
                                            style={{ color: themeColors.textSecondary, background: "none", border: "none", cursor: "pointer", fontSize: "20px" }}
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
                                        <div>
                                            <h4 style={{ fontWeight: "600", color: themeColors.textPrimary, marginBottom: "8px" }}>Employee Info</h4>
                                            <div>
                                                <p style={{ fontSize: "14px", marginBottom: "4px", color: themeColors.textSecondary }}>
                                                    <span style={{ color: themeColors.textSecondary }}>Name:</span>{" "}
                                                    {selectedPayroll.employee?.firstName} {selectedPayroll.employee?.lastName}
                                                </p>
                                                <p style={{ fontSize: "14px", marginBottom: "4px", color: themeColors.textSecondary }}>
                                                    <span style={{ color: themeColors.textSecondary }}>Employee ID:</span>{" "}
                                                    {selectedPayroll.employee?.employeeId || "N/A"}
                                                </p>
                                                <p style={{ fontSize: "14px", color: themeColors.textSecondary }}>
                                                    <span style={{ color: themeColors.textSecondary }}>Department:</span>{" "}
                                                    {selectedPayroll.employee?.department || "N/A"}
                                                </p>
                                            </div>
                                        </div>

                                        <div>
                                            <h4 style={{ fontWeight: "600", color: themeColors.textPrimary, marginBottom: "8px" }}>Payroll Period</h4>
                                            <div>
                                                <p style={{ fontSize: "14px", marginBottom: "4px", color: themeColors.textSecondary }}>
                                                    <span style={{ color: themeColors.textSecondary }}>Month:</span> {getMonthName(selectedPayroll.month)}
                                                </p>
                                                <p style={{ fontSize: "14px", marginBottom: "4px", color: themeColors.textSecondary }}>
                                                    <span style={{ color: themeColors.textSecondary }}>Year:</span> {selectedPayroll.year}
                                                </p>
                                                <p style={{ fontSize: "14px", color: themeColors.textSecondary }}>
                                                    <span style={{ color: themeColors.textSecondary }}>Status:</span>{" "}
                                                    <span style={{
                                                        padding: "4px 8px",
                                                        borderRadius: "4px",
                                                        fontSize: "12px",
                                                        background: getStatusConfig(selectedPayroll.status).bg,
                                                        color: getStatusConfig(selectedPayroll.status).text
                                                    }}>
                                                        {selectedPayroll.status}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: "24px" }}>
                                        <h4 style={{ fontWeight: "600", color: themeColors.textPrimary, marginBottom: "8px" }}>Earnings</h4>
                                        <div style={{ background: isDarkMode ? "#0f172a" : "#F9FAFB", borderRadius: "8px", padding: "16px" }}>
                                            {Object.entries(selectedPayroll.earnings || {}).map(([key, value]) => {
                                                if (key === 'total') return null;
                                                return (
                                                    <div key={key} style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                                        <span style={{ color: themeColors.textSecondary, fontSize: "14px", textTransform: "capitalize" }}>
                                                            {key.replace(/([A-Z])/g, ' $1')}:
                                                        </span>
                                                        <span style={{ fontWeight: "500", fontSize: "14px", color: themeColors.textPrimary }}>₹{formatCurrency(value)}</span>
                                                    </div>
                                                );
                                            })}
                                            <div style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                paddingTop: "8px",
                                                borderTop: `1px solid ${themeColors.border}`
                                            }}>
                                                <span style={{ fontWeight: "600", fontSize: "14px", color: themeColors.textPrimary }}>Total Earnings:</span>
                                                <span style={{ fontWeight: "700", fontSize: "14px", color: themeColors.accent }}>
                                                    ₹{formatCurrency(selectedPayroll.earnings?.total)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: "24px" }}>
                                        <h4 style={{ fontWeight: "600", color: themeColors.textPrimary, marginBottom: "8px" }}>Deductions</h4>
                                        <div style={{ background: isDarkMode ? "#0f172a" : "#F9FAFB", borderRadius: "8px", padding: "16px" }}>
                                            {Object.entries(selectedPayroll.deductions || {}).map(([key, value]) => {
                                                if (key === 'total') return null;
                                                return (
                                                    <div key={key} style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                                        <span style={{ color: themeColors.textSecondary, fontSize: "14px" }}>{key}:</span>
                                                        <span style={{ fontWeight: "500", fontSize: "14px", color: themeColors.danger }}>₹{formatCurrency(value)}</span>
                                                    </div>
                                                );
                                            })}
                                            <div style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                paddingTop: "8px",
                                                borderTop: `1px solid ${themeColors.border}`
                                            }}>
                                                <span style={{ fontWeight: "600", fontSize: "14px", color: themeColors.textPrimary }}>Total Deductions:</span>
                                                <span style={{ fontWeight: "700", fontSize: "14px", color: themeColors.danger }}>
                                                    ₹{formatCurrency(selectedPayroll.deductions?.total)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ marginTop: "24px", padding: "16px", background: isDarkMode ? "#1e3a8a" : "#EFF6FF", borderRadius: "8px", border: `1px solid ${themeColors.border}` }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div>
                                                <p style={{ fontWeight: "600", color: themeColors.textPrimary, fontSize: "14px" }}>Net Salary</p>
                                                <p style={{ fontSize: "12px", color: themeColors.textSecondary }}>After all deductions</p>
                                            </div>
                                            <div style={{ fontSize: "24px", fontWeight: "700", color: themeColors.accent }}>
                                                ₹{formatCurrency(selectedPayroll.netSalary)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Payment Modal */}
                    {showPaymentModal && selectedPayroll && (
                        <div style={{
                            position: "fixed",
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: "rgba(0, 0, 0, 0.5)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "16px",
                            zIndex: 50
                        }}>
                            <div style={{
                                background: themeColors.cardBg,
                                borderRadius: "12px",
                                width: "100%",
                                maxWidth: "500px",
                                border: `1px solid ${themeColors.border}`,
                            }}>
                                <div style={{ padding: "24px" }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                                        <h3 style={{ fontSize: "20px", fontWeight: "700", color: themeColors.textPrimary }}>Mark as Paid</h3>
                                        <button
                                            onClick={() => setShowPaymentModal(false)}
                                            style={{ color: themeColors.textSecondary, background: "none", border: "none", cursor: "pointer", fontSize: "20px" }}
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    <div style={{ marginBottom: "16px" }}>
                                        <div style={{ background: isDarkMode ? "#0f172a" : "#F9FAFB", padding: "16px", borderRadius: "8px", marginBottom: "16px", border: `1px solid ${themeColors.border}` }}>
                                            <p style={{ fontSize: "12px", color: themeColors.textSecondary, marginBottom: "4px" }}>Employee</p>
                                            <p style={{ fontWeight: "500", fontSize: "14px", color: themeColors.textPrimary }}>
                                                {selectedPayroll.employee?.firstName} {selectedPayroll.employee?.lastName}
                                            </p>
                                            <p style={{ fontSize: "12px", color: themeColors.textSecondary, marginTop: "8px", marginBottom: "4px" }}>Amount to Pay</p>
                                            <p style={{ fontSize: "24px", fontWeight: "700", color: themeColors.accent }}>
                                                ₹{formatCurrency(selectedPayroll.netSalary)}
                                            </p>
                                        </div>

                                        <div style={{ marginBottom: "16px" }}>
                                            <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                Payment Method *
                                            </label>
                                            <select
                                                value={paymentForm.paymentMethod}
                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                                                style={{
                                                    width: "100%",
                                                    padding: "8px 12px",
                                                    border: `1px solid ${themeColors.border}`,
                                                    borderRadius: "8px",
                                                    fontSize: "14px",
                                                    backgroundColor: themeColors.cardBg,
                                                    color: themeColors.textPrimary
                                                }}
                                            >
                                                <option value="bank-transfer">Bank Transfer</option>
                                                <option value="cash">Cash</option>
                                                <option value="cheque">Cheque</option>
                                                <option value="online">Online Payment</option>
                                            </select>
                                        </div>

                                        <div style={{ marginBottom: "16px" }}>
                                            <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                Transaction ID *
                                            </label>
                                            <input
                                                type="text"
                                                value={paymentForm.transactionId}
                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, transactionId: e.target.value }))}
                                                placeholder="Enter transaction reference"
                                                style={{
                                                    width: "100%",
                                                    padding: "8px 12px",
                                                    border: `1px solid ${themeColors.border}`,
                                                    borderRadius: "8px",
                                                    fontSize: "14px",
                                                    backgroundColor: themeColors.cardBg,
                                                    color: themeColors.textPrimary
                                                }}
                                            />
                                        </div>

                                        <div>
                                            <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: themeColors.textPrimary, marginBottom: "4px" }}>
                                                Notes (Optional)
                                            </label>
                                            <textarea
                                                value={paymentForm.notes}
                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                                                placeholder="Any additional notes..."
                                                rows="3"
                                                style={{
                                                    width: "100%",
                                                    padding: "8px 12px",
                                                    border: `1px solid ${themeColors.border}`,
                                                    borderRadius: "8px",
                                                    fontSize: "14px",
                                                    backgroundColor: themeColors.cardBg,
                                                    color: themeColors.textPrimary,
                                                    resize: "vertical"
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div style={{ display: "flex", gap: "12px", marginTop: "32px" }}>
                                        <button
                                            onClick={handleMarkAsPaid}
                                            style={{
                                                flex: "1",
                                                padding: "8px 16px",
                                                background: themeColors.success,
                                                color: "white",
                                                fontWeight: "500",
                                                borderRadius: "8px",
                                                border: "none",
                                                cursor: "pointer"
                                            }}
                                            disabled={loading}
                                        >
                                            {loading ? "Processing..." : "Confirm Payment"}
                                        </button>
                                        <button
                                            onClick={() => setShowPaymentModal(false)}
                                            style={{
                                                flex: "1",
                                                padding: "8px 16px",
                                                background: isDarkMode ? "#374151" : "#F3F4F6",
                                                color: themeColors.textPrimary,
                                                fontWeight: "500",
                                                borderRadius: "8px",
                                                border: "none",
                                                cursor: "pointer"
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>

            {/* Add spinner animation */}
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default HRPayroll;