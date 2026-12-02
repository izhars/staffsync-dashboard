import React, { useEffect, useState, useContext, useMemo, useCallback } from "react";
import { AdminContext } from "../context/AdminContext";
import { useTheme } from "../context/ThemeContext";
import {
    UserCheck, RefreshCw, Search, X, CheckCircle2, XCircle, AlertCircle,
    Fingerprint, Shield, ShieldOff, Smartphone, Loader2, Users, Activity,
    RotateCcw, Trash2, Bell, Download, Info, Eye, Check, Calendar, ArrowRight, MapPin,
} from "lucide-react";
import {
    GlobalStyles, Card, Badge, IconChip, Spinner,
    PAGE_BG, CARD_BG, COLORS, font, mono, btnGhost, btnPrimary, selectStyle, inputStyle,
} from "../designSystem";

import FaceApi from "../api/FaceApi";

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------
const formatDate = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
};

const getInitials = (name) => {
    if (!name || name.includes("undefined")) return "?";
    return name.split(" ").filter(Boolean).map((n) => n[0]).join("").toUpperCase().slice(0, 2);
};

// ------------------------------------------------------------------
// Main Component
// ------------------------------------------------------------------
const FaceEnrollmentScreen = () => {
    const { isDarkMode } = useTheme();
    const { admin, loading: adminLoading } = useContext(AdminContext) || {};

    // Tabs: 'enrolled' | 'not_enrolled'
    const [activeTab, setActiveTab] = useState("enrolled");

    // Data state
    const [enrollments, setEnrollments] = useState([]);
    const [notEnrolledList, setNotEnrolledList] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(false);
    const [notEnrolledLoading, setNotEnrolledLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Filters
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all"); // all | active | inactive

    // Action loadings
    const [togglingId, setTogglingId] = useState(null);
    const [resettingId, setResettingId] = useState(null);
    const [purgingId, setPurgingId] = useState(null);
    const [remindingId, setRemindingId] = useState(null);
    const [bulkReminding, setBulkReminding] = useState(false);
    const [exporting, setExporting] = useState(false);

    // Dialogs
    const [confirmResetTarget, setConfirmResetTarget] = useState(null); // { employeeId, name }
    const [confirmPurgeTarget, setConfirmPurgeTarget] = useState(null); // { employeeId, name }
    const [detailModalTarget, setDetailModalTarget] = useState(null); // enrollment object
    const [bypassTarget, setBypassTarget] = useState(null); // { employeeId, name, active, until, reason }
    const [bypassDurationHours, setBypassDurationHours] = useState(24);
    const [bypassReason, setBypassReason] = useState("");
    const [bypassingId, setBypassingId] = useState(null);

    // ---------- Fetch Data ----------
    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [enrRes, statsRes, notEnrRes] = await Promise.all([
                FaceApi.getEnrollments({ page: 1, limit: 200 }).catch(() => ({ data: [] })),
                FaceApi.getStats().catch(() => ({ data: null })),
                FaceApi.getNotEnrolled({ page: 1, limit: 100 }).catch(() => ({ data: [] })),
            ]);

            const enrList = Array.isArray(enrRes?.data) ? enrRes.data : [];
            setEnrollments(enrList);

            if (statsRes?.data) {
                setStats(statsRes.data);
            }

            const unEnrList = Array.isArray(notEnrRes?.data) ? notEnrRes.data : [];
            setNotEnrolledList(unEnrList);
        } catch (err) {
            setError(err.message || "Failed to load face enrollment data");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (admin) loadData();
    }, [admin, loadData]);

    // Auto-dismiss success message
    useEffect(() => {
        if (!successMsg) return;
        const t = setTimeout(() => setSuccessMsg(""), 4000);
        return () => clearTimeout(t);
    }, [successMsg]);

    // ---------- Actions ----------

    // 1. Toggle Active / Inactive
    const handleToggle = async (enrollment) => {
        const emp = enrollment.employee || {};
        const employeeId = emp._id || enrollment.employee;
        const nextState = !enrollment.isActive;
        setTogglingId(employeeId);
        setError("");
        setSuccessMsg("");

        try {
            const res = await FaceApi.toggleEnrollment(employeeId, nextState);
            setSuccessMsg(
                res?.message || `Enrollment ${nextState ? "activated" : "deactivated"} successfully`
            );
            setEnrollments((prev) =>
                prev.map((e) =>
                    (e.employee?._id || e.employee) === employeeId
                        ? { ...e, isActive: nextState }
                        : e
                )
            );
            // Refresh stats in background
            FaceApi.getStats().then((s) => s?.data && setStats(s.data));
        } catch (err) {
            setError(err.message || "Failed to toggle enrollment");
        } finally {
            setTogglingId(null);
        }
    };

    // 2. Reset (Allow Re-enrollment)
    const handleResetConfirmed = async () => {
        if (!confirmResetTarget) return;
        const { employeeId, name } = confirmResetTarget;
        setResettingId(employeeId);
        setError("");
        setSuccessMsg("");

        try {
            await FaceApi.resetEnrollment(employeeId);
            setSuccessMsg(
                `Face enrollment reset for ${name}. Employee can now re-enroll in the mobile app.`
            );
            setEnrollments((prev) =>
                prev.map((e) => {
                    const currentId = e.employee?._id || e.employee;
                    return currentId === employeeId ? { ...e, isActive: false } : e;
                })
            );
            setConfirmResetTarget(null);
            FaceApi.getStats().then((s) => s?.data && setStats(s.data));
        } catch (err) {
            setError(err.message || "Failed to reset face enrollment");
        } finally {
            setResettingId(null);
        }
    };

    // 3. Permanent Deletion (Purge)
    const handlePurgeConfirmed = async () => {
        if (!confirmPurgeTarget) return;
        const { employeeId, name } = confirmPurgeTarget;
        setPurgingId(employeeId);
        setError("");
        setSuccessMsg("");

        try {
            await FaceApi.purgeEnrollment(employeeId);
            setSuccessMsg(`Biometric face record for ${name} permanently deleted.`);
            setEnrollments((prev) =>
                prev.filter((e) => (e.employee?._id || e.employee) !== employeeId)
            );
            setConfirmPurgeTarget(null);
            FaceApi.getStats().then((s) => s?.data && setStats(s.data));
            FaceApi.getNotEnrolled({ page: 1, limit: 100 }).then(
                (r) => Array.isArray(r?.data) && setNotEnrolledList(r.data)
            );
        } catch (err) {
            setError(err.message || "Failed to permanently delete enrollment");
        } finally {
            setPurgingId(null);
        }
    };

    // 4. Send Reminder to Single Unenrolled Employee
    const handleSendReminder = async (employeeId, employeeName) => {
        setRemindingId(employeeId);
        setError("");
        setSuccessMsg("");
        try {
            const res = await FaceApi.sendReminder(employeeId);
            setSuccessMsg(res?.message || `Enrollment reminder sent to ${employeeName}`);
        } catch (err) {
            setError(err.message || "Failed to send reminder");
        } finally {
            setRemindingId(null);
        }
    };

    // 5. Send Bulk Reminder to All Unenrolled Employees
    const handleBulkReminder = async () => {
        if (!window.confirm("Send a face enrollment reminder notification to all pending employees?")) {
            return;
        }
        setBulkReminding(true);
        setError("");
        setSuccessMsg("");
        try {
            const res = await FaceApi.sendBulkReminder();
            setSuccessMsg(res?.message || "Reminders sent successfully!");
        } catch (err) {
            setError(err.message || "Failed to send bulk reminders");
        } finally {
            setBulkReminding(false);
        }
    };

    // 6. Export CSV
    const handleExport = async () => {
        setExporting(true);
        setError("");
        try {
            await FaceApi.exportEnrollments("csv");
            setSuccessMsg("Face enrollment report downloaded successfully.");
        } catch (err) {
            setError(err.message || "Export failed");
        } finally {
            setExporting(false);
        }
    };

    const handleSaveBypass = async (enableBypass) => {
        if (!bypassTarget) return;
        const { employeeId, name } = bypassTarget;
        setBypassingId(employeeId);
        setError("");
        try {
            const res = await FaceApi.setFaceBypass(employeeId, {
                enabled: enableBypass,
                durationHours: Number(bypassDurationHours) || 24,
                reason: bypassReason.trim(),
            });
            if (!res?.success) {
                setError(res?.message || "Failed to update face bypass");
                return;
            }
            setSuccessMsg(
                enableBypass
                    ? `Location-only punch allowed for ${name} (${bypassDurationHours}h).`
                    : `Face verification restored for ${name}.`
            );
            setBypassTarget(null);
            setBypassReason("");
            await loadData();
        } catch (err) {
            setError(err.message || "Failed to update face bypass");
        } finally {
            setBypassingId(null);
        }
    };

    // ---------- Filtering ----------
    const filteredEnrollments = useMemo(() => {
        return enrollments.filter((e) => {
            const emp = e.employee || {};
            const name = emp.fullName || emp.name || "";
            const empId = emp.employeeId || "";
            const email = emp.email || "";
            const dept = emp.department?.name || "";

            const matchesSearch =
                !searchTerm ||
                name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                dept.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && e.isActive) ||
                (statusFilter === "inactive" && !e.isActive);

            return matchesSearch && matchesStatus;
        });
    }, [enrollments, searchTerm, statusFilter]);

    const filteredNotEnrolled = useMemo(() => {
        return notEnrolledList.filter((u) => {
            const name = u.fullName || u.name || `${u.firstName || ""} ${u.lastName || ""}`.trim();
            const empId = u.employeeId || "";
            const email = u.email || "";
            const dept = u.department?.name || "";

            return (
                !searchTerm ||
                name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                dept.toLowerCase().includes(searchTerm.toLowerCase())
            );
        });
    }, [notEnrolledList, searchTerm]);

    const totalEnrolled = stats?.totalEnrolled ?? enrollments.length;
    const activeCount = stats?.activeEnrolled ?? enrollments.filter((e) => e.isActive).length;
    const inactiveCount = stats?.inactiveEnrolled ?? enrollments.filter((e) => !e.isActive).length;
    const notEnrolledCount = stats?.notEnrolled ?? notEnrolledList.length;
    const totalEmployees = stats?.totalEmployees ?? (activeCount + notEnrolledCount);
    const enrollmentRate = stats?.enrollmentRate || (totalEmployees > 0 ? `${Math.round((activeCount / totalEmployees) * 100)}%` : "0%");

    // ---------- Guards ----------
    if (adminLoading) {
        return (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: PAGE_BG }}>
                <GlobalStyles />
                <Spinner size={28} />
            </div>
        );
    }

    if (!admin) {
        return (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: PAGE_BG }}>
                <GlobalStyles />
                <p style={{ color: "#6b7280", fontSize: 13.5 }}>
                    You are not authorized to access this page.
                </p>
            </div>
        );
    }

    return (
        <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
            <GlobalStyles />

            {/* ── Top Header Card ── */}
            <div
                style={{
                    position: "sticky",
                    top: 0,
                    zIndex: 100,
                    background: PAGE_BG,
                    padding: "12px 14px 0",
                }}
            >
                <div
                    style={{
                        background: CARD_BG,
                        border: "0.5px solid #f3f4f6",
                        borderRadius: 14,
                        boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
                        padding: "14px 20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                        flexWrap: "wrap",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <IconChip tone="blue" size={34}>
                            <Fingerprint size={18} color={COLORS.blue.text} />
                        </IconChip>
                        <div>
                            <div style={{ fontSize: 16, fontWeight: 700, color: "#1a1d29" }}>
                                Face Biometric Enrollments
                            </div>
                            <div style={{ fontSize: 12, color: "#9ca3af" }}>
                                Manage employee facial recognition enrollment, verification, and sync status
                            </div>
                        </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <button
                            className="ds-btn-ghost"
                            style={{ ...btnGhost, display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}
                            onClick={handleExport}
                            disabled={exporting}
                        >
                            {exporting ? <Spinner size={13} /> : <Download size={14} />}
                            <span>Export CSV</span>
                        </button>

                        {activeTab === "not_enrolled" && notEnrolledList.length > 0 && (
                            <button
                                className="ds-btn-primary"
                                style={{
                                    ...btnPrimary,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    fontSize: 12.5,
                                    background: COLORS.amber.text,
                                    borderColor: COLORS.amber.border,
                                }}
                                onClick={handleBulkReminder}
                                disabled={bulkReminding}
                            >
                                {bulkReminding ? <Spinner size={13} /> : <Bell size={14} />}
                                <span>Remind All ({notEnrolledList.length})</span>
                            </button>
                        )}

                        <button
                            className="ds-btn-ghost"
                            style={{ ...btnGhost, display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}
                            onClick={loadData}
                            disabled={loading}
                        >
                            <RefreshCw size={14} style={loading ? { animation: "spin 1s linear infinite" } : {}} />
                            <span>{loading ? "Refreshing..." : "Refresh"}</span>
                        </button>
                    </div>
                </div>
            </div>

            <div style={{ padding: "18px 14px 48px" }}>
                {/* ---------- Metric Cards ---------- */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: 14,
                        marginBottom: 20,
                    }}
                >
                    <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                        <IconChip tone="blue" size={36}>
                            <Users size={17} color={COLORS.blue.text} />
                        </IconChip>
                        <div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
                                {totalEmployees}
                            </div>
                            <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 4 }}>Total Employees</div>
                        </div>
                    </Card>

                    <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                        <IconChip tone="green" size={36}>
                            <CheckCircle2 size={17} color={COLORS.green.text} />
                        </IconChip>
                        <div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
                                {activeCount}
                            </div>
                            <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 4 }}>Active Enrolled</div>
                        </div>
                    </Card>

                    <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                        <IconChip tone="amber" size={36}>
                            <RotateCcw size={17} color={COLORS.amber.text} />
                        </IconChip>
                        <div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
                                {inactiveCount}
                            </div>
                            <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 4 }}>Needs Re-enrollment</div>
                        </div>
                    </Card>

                    <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                        <IconChip tone="red" size={36}>
                            <XCircle size={17} color={COLORS.red.text} />
                        </IconChip>
                        <div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
                                {notEnrolledCount}
                            </div>
                            <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 4 }}>Not Enrolled</div>
                        </div>
                    </Card>

                    <Card style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                        <IconChip tone="purple" size={36}>
                            <Activity size={17} color={COLORS.purple.text} />
                        </IconChip>
                        <div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
                                {enrollmentRate}
                            </div>
                            <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 4 }}>Compliance Rate</div>
                        </div>
                    </Card>
                </div>

                {/* ---------- Alerts ---------- */}
                {error && (
                    <div
                        style={{
                            display: "flex", alignItems: "center", gap: 9,
                            padding: "11px 16px", borderRadius: 8, marginBottom: 16,
                            fontSize: 13, background: COLORS.red.bg, color: COLORS.red.text,
                            border: `0.5px solid ${COLORS.red.border}`,
                        }}
                    >
                        <AlertCircle size={16} /> {error}
                    </div>
                )}
                {successMsg && (
                    <div
                        style={{
                            display: "flex", alignItems: "center", gap: 9,
                            padding: "11px 16px", borderRadius: 8, marginBottom: 16,
                            fontSize: 13, background: COLORS.green.bg, color: COLORS.green.text,
                            border: `0.5px solid ${COLORS.green.border}`,
                        }}
                    >
                        <CheckCircle2 size={16} /> {successMsg}
                    </div>
                )}

                {/* ---------- Main Content Card with Navigation Tabs ---------- */}
                <Card style={{ padding: 22 }}>
                    {/* Header Tabs */}
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            borderBottom: "1px solid #f3f4f6",
                            paddingBottom: 14,
                            marginBottom: 18,
                            gap: 12,
                            flexWrap: "wrap",
                        }}
                    >
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                onClick={() => setActiveTab("enrolled")}
                                style={{
                                    padding: "8px 16px",
                                    borderRadius: 8,
                                    fontSize: 13,
                                    fontWeight: 600,
                                    border: "none",
                                    cursor: "pointer",
                                    background: activeTab === "enrolled" ? COLORS.blue.bg : "transparent",
                                    color: activeTab === "enrolled" ? COLORS.blue.text : "#6b7280",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 7,
                                    transition: "all 0.15s ease",
                                }}
                            >
                                <Fingerprint size={15} />
                                <span>Enrolled Employees</span>
                                <Badge tone={activeTab === "enrolled" ? "blue" : "slate"}>
                                    {enrollments.length}
                                </Badge>
                            </button>

                            <button
                                onClick={() => setActiveTab("not_enrolled")}
                                style={{
                                    padding: "8px 16px",
                                    borderRadius: 8,
                                    fontSize: 13,
                                    fontWeight: 600,
                                    border: "none",
                                    cursor: "pointer",
                                    background: activeTab === "not_enrolled" ? COLORS.amber.bg : "transparent",
                                    color: activeTab === "not_enrolled" ? COLORS.amber.text : "#6b7280",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 7,
                                    transition: "all 0.15s ease",
                                }}
                            >
                                <Users size={15} />
                                <span>Not Enrolled</span>
                                <Badge tone={activeTab === "not_enrolled" ? "amber" : "slate"}>
                                    {notEnrolledList.length}
                                </Badge>
                            </button>
                        </div>

                        {/* Search & Filters */}
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                            <div style={{ position: "relative", minWidth: 220 }}>
                                <Search
                                    size={14}
                                    style={{
                                        position: "absolute", left: 12, top: "50%",
                                        transform: "translateY(-50%)", color: "#9ca3af", pointerEvents: "none",
                                    }}
                                />
                                <input
                                    className="ds-input"
                                    style={{ ...inputStyle, padding: "0 32px 0 34px", fontSize: 12.5 }}
                                    placeholder="Search name, ID, department..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm("")}
                                        style={{
                                            position: "absolute", right: 8, top: "50%",
                                            transform: "translateY(-50%)", background: "transparent",
                                            border: "none", cursor: "pointer", color: "#9ca3af", display: "flex", padding: 4,
                                        }}
                                    >
                                        <X size={13} />
                                    </button>
                                )}
                            </div>

                            {activeTab === "enrolled" && (
                                <select
                                    className="ds-select"
                                    style={{ ...selectStyle, fontSize: 12.5 }}
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <option value="all">All Status</option>
                                    <option value="active">Active Only</option>
                                    <option value="inactive">Inactive / Re-enroll</option>
                                </select>
                            )}
                        </div>
                    </div>

                    {/* ---------- TAB 1: Enrolled Employees ---------- */}
                    {activeTab === "enrolled" && (
                        <div>
                            {loading ? (
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
                                    {[0, 1, 2, 3].map((i) => (
                                        <div key={i} style={{ border: "0.5px solid #f3f4f6", borderRadius: 12, padding: 18 }}>
                                            <div style={{ width: "60%", height: 16, background: "#f3f4f6", borderRadius: 6, marginBottom: 12 }} />
                                            <div style={{ width: "90%", height: 12, background: "#f3f4f6", borderRadius: 6, marginBottom: 8 }} />
                                            <div style={{ width: "40%", height: 12, background: "#f3f4f6", borderRadius: 6 }} />
                                        </div>
                                    ))}
                                </div>
                            ) : filteredEnrollments.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "52px 24px" }}>
                                    <Fingerprint size={44} color="#d1d5db" />
                                    <p style={{ margin: "14px 0 0", fontWeight: 600, fontSize: 14, color: "#374151" }}>
                                        {enrollments.length === 0 ? "No face enrollments recorded yet" : "No enrollments matching filter"}
                                    </p>
                                    <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "#9ca3af" }}>
                                        {enrollments.length === 0
                                            ? "Employees can register their face directly in the StaffSync mobile app."
                                            : "Try adjusting your search keywords or status filter."}
                                    </p>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fill, minmax(330px, 1fr))",
                                        gap: 16,
                                    }}
                                >
                                    {filteredEnrollments.map((enr) => {
                                        const emp = enr.employee || {};
                                        const employeeId = emp._id || enr.employee;
                                        const isToggling = togglingId === employeeId;
                                        const isResetting = resettingId === employeeId;
                                        const isPurging = purgingId === employeeId;
                                        const anyBusy = isToggling || isResetting || isPurging;

                                        const displayName =
                                            emp.fullName ||
                                            emp.name ||
                                            (emp.firstName ? `${emp.firstName} ${emp.lastName || ""}`.trim() : null) ||
                                            emp.email?.split("@")[0] ||
                                            "Employee";

                                        const departmentName = emp.department?.name || emp.department || "General";
                                        const profilePic = emp.profilePicture;
                                        const bypassActive = Boolean(emp.faceBypassUntil && new Date(emp.faceBypassUntil) > new Date());

                                        return (
                                            <div
                                                key={enr._id}
                                                className="ds-metric"
                                                style={{
                                                    background: CARD_BG,
                                                    border: enr.isActive ? "0.5px solid #e5e7eb" : `1px dashed ${COLORS.amber.border}`,
                                                    borderRadius: 12,
                                                    padding: 16,
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    gap: 12,
                                                    transition: "all 0.15s ease",
                                                    boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                                                }}
                                            >
                                                {/* Header: Avatar, Name, Status Badge */}
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                                                        {profilePic ? (
                                                            <img
                                                                src={profilePic}
                                                                alt={displayName}
                                                                style={{
                                                                    width: 40, height: 40, borderRadius: "50%",
                                                                    objectFit: "cover", border: "1.5px solid #e5e7eb", flexShrink: 0,
                                                                }}
                                                            />
                                                        ) : (
                                                            <div
                                                                style={{
                                                                    width: 40, height: 40, borderRadius: "50%",
                                                                    background: COLORS.blue.bg,
                                                                    display: "flex", alignItems: "center", justifyContent: "center",
                                                                    fontSize: 13.5, fontWeight: 700, color: COLORS.blue.text,
                                                                    fontFamily: mono, flexShrink: 0,
                                                                }}
                                                            >
                                                                {getInitials(displayName)}
                                                            </div>
                                                        )}
                                                        <div style={{ minWidth: 0 }}>
                                                            <h4
                                                                style={{
                                                                    fontSize: 14, fontWeight: 700, margin: 0,
                                                                    color: "#1a1d29", overflow: "hidden",
                                                                    textOverflow: "ellipsis", whiteSpace: "nowrap",
                                                                }}
                                                                title={displayName}
                                                            >
                                                                {displayName}
                                                            </h4>
                                                            <div style={{ fontSize: 11.5, color: "#6b7280", marginTop: 2 }}>
                                                                <span style={{ fontFamily: mono, fontWeight: 600 }}>{emp.employeeId || "—"}</span>
                                                                {" • "}
                                                                <span>{departmentName}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Badge tone={enr.isActive ? "green" : "amber"} dot>
                                                        {enr.isActive ? "Active" : "Re-enroll"}
                                                    </Badge>
                                                </div>

                                                {/* Email & Role info */}
                                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#6b7280" }}>
                                                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "65%" }}>
                                                        {emp.email || "—"}
                                                    </span>
                                                    <span style={{ textTransform: "capitalize", fontWeight: 500, color: "#4b5563" }}>
                                                        {emp.role?.replace("_", " ") || "employee"}
                                                    </span>
                                                </div>

                                                {/* Technical Meta Grid */}
                                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                                                    <div
                                                        style={{
                                                            padding: "6px 8px", borderRadius: 6, background: "#f9fafb",
                                                            border: "0.5px solid #f3f4f6", fontSize: 11, color: "#4b5563",
                                                            display: "flex", alignItems: "center", gap: 5, fontFamily: mono,
                                                        }}
                                                    >
                                                        <Fingerprint size={12} color={COLORS.blue.text} />
                                                        <span>{enr.model || "mobilefacenet"}</span>
                                                    </div>

                                                    <div
                                                        style={{
                                                            padding: "6px 8px", borderRadius: 6, background: "#f9fafb",
                                                            border: "0.5px solid #f3f4f6", fontSize: 11, color: "#4b5563",
                                                            display: "flex", alignItems: "center", gap: 5,
                                                        }}
                                                    >
                                                        {enr.livenessPassed ? (
                                                            <Shield size={12} color={COLORS.green.text} />
                                                        ) : (
                                                            <ShieldOff size={12} color={COLORS.red.text} />
                                                        )}
                                                        <span style={{ color: enr.livenessPassed ? COLORS.green.text : COLORS.red.text, fontWeight: 600 }}>
                                                            {enr.livenessPassed ? "Liveness ✓" : "No Liveness"}
                                                        </span>
                                                    </div>

                                                    <div
                                                        style={{
                                                            padding: "6px 8px", borderRadius: 6, background: "#f9fafb",
                                                            border: "0.5px solid #f3f4f6", fontSize: 11, color: "#4b5563",
                                                            display: "flex", alignItems: "center", gap: 5, fontFamily: mono,
                                                        }}
                                                    >
                                                        <Smartphone size={12} color="#9ca3af" />
                                                        <span>{enr.enrolledFrom || "mobile"}</span>
                                                    </div>

                                                    <div
                                                        style={{
                                                            padding: "6px 8px", borderRadius: 6, background: "#f9fafb",
                                                            border: "0.5px solid #f3f4f6", fontSize: 11, color: "#4b5563",
                                                            display: "flex", alignItems: "center", gap: 5, fontFamily: mono,
                                                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                                                        }}
                                                    >
                                                        <Calendar size={12} color="#9ca3af" />
                                                        <span>{formatDate(enr.enrolledAt).split(",")[0]}</span>
                                                    </div>
                                                </div>

                                                {/* Action Bar */}
                                                <div
                                                    style={{
                                                        display: "flex", justifyContent: "space-between",
                                                        alignItems: "center", gap: 8,
                                                        paddingTop: 10, borderTop: "0.5px solid #f3f4f6",
                                                        flexWrap: "wrap",
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => setDetailModalTarget(enr)}
                                                        style={{
                                                            background: "transparent",
                                                            border: "none",
                                                            cursor: "pointer",
                                                            color: "#6b7280",
                                                            fontSize: 11.5,
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: 4,
                                                            padding: "4px 6px",
                                                        }}
                                                    >
                                                        <Info size={13} />
                                                        <span>Inspect</span>
                                                    </button>

                                                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                        <button
                                                            className="ds-btn-ghost"
                                                            style={{
                                                                ...btnGhost,
                                                                padding: "4px 8px",
                                                                fontSize: 11.5,
                                                                color: bypassActive ? COLORS.green.text : COLORS.blue.text,
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 4,
                                                            }}
                                                            disabled={anyBusy}
                                                            onClick={() => {
                                                                setBypassDurationHours(24);
                                                                setBypassReason(emp.faceBypassReason || "");
                                                                setBypassTarget({
                                                                    employeeId,
                                                                    name: displayName,
                                                                    active: bypassActive,
                                                                    until: emp.faceBypassUntil,
                                                                });
                                                            }}
                                                            title={bypassActive ? `GPS-only bypass active until ${formatDate(emp.faceBypassUntil)}` : "Allow temporary GPS-only punch without face"}
                                                        >
                                                            <MapPin size={12} />
                                                            <span>{bypassActive ? "Bypass On" : "Bypass"}</span>
                                                        </button>

                                                        {/* Allow Re-enrollment (Reset) */}
                                                        <button
                                                            className="ds-btn-ghost"
                                                            style={{
                                                                ...btnGhost,
                                                                padding: "4px 8px",
                                                                fontSize: 11.5,
                                                                color: COLORS.amber.text,
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 4,
                                                            }}
                                                            disabled={anyBusy}
                                                            onClick={() => setConfirmResetTarget({ employeeId, name: displayName })}
                                                            title="Reset enrollment to allow employee to re-enroll in mobile app"
                                                        >
                                                            <RotateCcw size={12} />
                                                            <span>Re-enroll</span>
                                                        </button>

                                                        {/* Activate / Deactivate Toggle */}
                                                        <button
                                                            className="ds-btn-ghost"
                                                            style={{
                                                                ...btnGhost,
                                                                padding: "4px 8px",
                                                                fontSize: 11.5,
                                                                color: enr.isActive ? COLORS.red.text : COLORS.green.text,
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 4,
                                                            }}
                                                            disabled={anyBusy}
                                                            onClick={() => handleToggle(enr)}
                                                        >
                                                            {isToggling ? (
                                                                <Spinner size={11} />
                                                            ) : enr.isActive ? (
                                                                <XCircle size={12} />
                                                            ) : (
                                                                <CheckCircle2 size={12} />
                                                            )}
                                                            <span>{enr.isActive ? "Deactivate" : "Activate"}</span>
                                                        </button>

                                                        {/* Permanent Delete */}
                                                        <button
                                                            className="ds-btn-ghost"
                                                            style={{
                                                                ...btnGhost,
                                                                padding: "4px 6px",
                                                                fontSize: 11.5,
                                                                color: "#9ca3af",
                                                            }}
                                                            disabled={anyBusy}
                                                            onClick={() => setConfirmPurgeTarget({ employeeId, name: displayName })}
                                                            title="Permanently remove biometric record"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ---------- TAB 2: Not Enrolled Employees ---------- */}
                    {activeTab === "not_enrolled" && (
                        <div>
                            {loading ? (
                                <div style={{ padding: 30, textAlign: "center" }}>
                                    <Spinner size={24} />
                                </div>
                            ) : filteredNotEnrolled.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "52px 24px" }}>
                                    <CheckCircle2 size={44} color={COLORS.green.text} />
                                    <p style={{ margin: "14px 0 0", fontWeight: 700, fontSize: 14, color: "#1a1d29" }}>
                                        {notEnrolledList.length === 0 ? "All active employees are enrolled!" : "No pending employees matching search"}
                                    </p>
                                    <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "#9ca3af" }}>
                                        100% of targeted employees have registered their biometric face profile.
                                    </p>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                                        gap: 14,
                                    }}
                                >
                                    {filteredNotEnrolled.map((u) => {
                                        const fullName = u.fullName || u.name || `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email;
                                        const departmentName = u.department?.name || u.department || "General";
                                        const isReminding = remindingId === u._id;

                                        return (
                                            <div
                                                key={u._id}
                                                className="ds-metric"
                                                style={{
                                                    background: CARD_BG,
                                                    border: "0.5px solid #e5e7eb",
                                                    borderRadius: 12,
                                                    padding: 16,
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    gap: 12,
                                                }}
                                            >
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                                                        {u.profilePicture ? (
                                                            <img
                                                                src={u.profilePicture}
                                                                alt={fullName}
                                                                style={{
                                                                    width: 40, height: 40, borderRadius: "50%",
                                                                    objectFit: "cover", border: "1.5px solid #e5e7eb", flexShrink: 0,
                                                                }}
                                                            />
                                                        ) : (
                                                            <div
                                                                style={{
                                                                    width: 40, height: 40, borderRadius: "50%",
                                                                    background: COLORS.amber.bg,
                                                                    display: "flex", alignItems: "center", justifyContent: "center",
                                                                    fontSize: 13.5, fontWeight: 700, color: COLORS.amber.text,
                                                                    fontFamily: mono, flexShrink: 0,
                                                                }}
                                                            >
                                                                {getInitials(fullName)}
                                                            </div>
                                                        )}
                                                        <div style={{ minWidth: 0 }}>
                                                            <h4
                                                                style={{
                                                                    fontSize: 14, fontWeight: 700, margin: 0,
                                                                    color: "#1a1d29", overflow: "hidden",
                                                                    textOverflow: "ellipsis", whiteSpace: "nowrap",
                                                                }}
                                                            >
                                                                {fullName}
                                                            </h4>
                                                            <div style={{ fontSize: 11.5, color: "#6b7280", marginTop: 2 }}>
                                                                <span style={{ fontFamily: mono, fontWeight: 600 }}>{u.employeeId || "—"}</span>
                                                                {" • "}
                                                                <span>{departmentName}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <Badge tone="red">
                                                        Unenrolled
                                                    </Badge>
                                                </div>

                                                <div style={{ fontSize: 12, color: "#6b7280" }}>
                                                    {u.email}
                                                </div>

                                                <div
                                                    style={{
                                                        display: "flex",
                                                        justifyContent: "space-between",
                                                        alignItems: "center",
                                                        paddingTop: 10,
                                                        borderTop: "0.5px solid #f3f4f6",
                                                    }}
                                                >
                                                    <span style={{ fontSize: 11, color: "#9ca3af" }}>
                                                        Role: <strong style={{ textTransform: "capitalize", color: "#4b5563" }}>{u.role?.replace("_", " ") || "employee"}</strong>
                                                    </span>

                                                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                        <button
                                                            className="ds-btn-ghost"
                                                            style={{
                                                                ...btnGhost,
                                                                padding: "5px 8px",
                                                                fontSize: 11.5,
                                                                color: (u.faceBypassUntil && new Date(u.faceBypassUntil) > new Date()) ? COLORS.green.text : COLORS.blue.text,
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 4,
                                                            }}
                                                            onClick={() => {
                                                                const active = Boolean(u.faceBypassUntil && new Date(u.faceBypassUntil) > new Date());
                                                                setBypassDurationHours(24);
                                                                setBypassReason(u.faceBypassReason || "");
                                                                setBypassTarget({
                                                                    employeeId: u._id,
                                                                    name: fullName,
                                                                    active,
                                                                    until: u.faceBypassUntil,
                                                                });
                                                            }}
                                                            title="Allow temporary GPS-only punch without face"
                                                        >
                                                            <MapPin size={12} />
                                                            <span>{(u.faceBypassUntil && new Date(u.faceBypassUntil) > new Date()) ? "Bypass On" : "Bypass"}</span>
                                                        </button>

                                                        <button
                                                            className="ds-btn-primary"
                                                            style={{
                                                                ...btnPrimary,
                                                                padding: "5px 10px",
                                                                fontSize: 11.5,
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 5,
                                                                background: COLORS.blue.text,
                                                            }}
                                                            disabled={isReminding}
                                                            onClick={() => handleSendReminder(u._id, fullName)}
                                                        >
                                                            {isReminding ? <Spinner size={11} /> : <Bell size={12} />}
                                                            <span>Send Reminder</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </Card>
            </div>

            {/* ---------- Modal 0: Temporary GPS-Only Face Bypass ---------- */}
            {bypassTarget && (
                <div
                    style={{
                        position: "fixed", inset: 0, zIndex: 1000,
                        background: "rgba(15,23,42,0.45)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        padding: 16,
                    }}
                >
                    <div
                        style={{
                            background: CARD_BG,
                            borderRadius: 14,
                            maxWidth: 440,
                            width: "100%",
                            padding: 24,
                            boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
                        }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <IconChip tone="blue" size={36}><MapPin size={18} color={COLORS.blue.text} /></IconChip>
                                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>
                                    Location-Only Face Bypass
                                </h3>
                            </div>
                            <button
                                type="button"
                                style={{ background: "none", border: "none", cursor: "pointer", color: "#9ca3af" }}
                                onClick={() => !bypassingId && setBypassTarget(null)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <p style={{ fontSize: 13, color: "#374151", lineHeight: 1.5, marginBottom: 14 }}>
                            Allow <strong>{bypassTarget.name}</strong> to punch in/out using <strong>GPS Geo-Fence only</strong> without face verification.
                            {bypassTarget.active && (
                                <span style={{ display: "block", marginTop: 6, color: COLORS.green.text, fontWeight: 600 }}>
                                    Currently active until {formatDate(bypassTarget.until)}
                                </span>
                            )}
                        </p>

                        <div style={{ marginBottom: 12 }}>
                            <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#4b5563", marginBottom: 4 }}>
                                Bypass Duration
                            </label>
                            <select
                                value={bypassDurationHours}
                                onChange={(e) => setBypassDurationHours(Number(e.target.value))}
                                style={{ ...selectStyle, width: "100%" }}
                            >
                                <option value={12}>12 Hours (Today&apos;s shift)</option>
                                <option value={24}>24 Hours (1 Day)</option>
                                <option value={72}>3 Days</option>
                                <option value={168}>7 Days</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: 18 }}>
                            <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#4b5563", marginBottom: 4 }}>
                                Reason
                            </label>
                            <input
                                type="text"
                                value={bypassReason}
                                onChange={(e) => setBypassReason(e.target.value)}
                                placeholder="e.g. Front camera issue / lighting exception"
                                style={{ ...inputStyle, width: "100%" }}
                            />
                        </div>

                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                            {bypassTarget.active && (
                                <button
                                    type="button"
                                    className="ds-btn-ghost"
                                    style={{ ...btnGhost, color: COLORS.red.text, marginRight: "auto" }}
                                    onClick={() => handleSaveBypass(false)}
                                    disabled={Boolean(bypassingId)}
                                >
                                    Revoke Bypass
                                </button>
                            )}
                            <button
                                type="button"
                                className="ds-btn-ghost"
                                style={btnGhost}
                                onClick={() => setBypassTarget(null)}
                                disabled={Boolean(bypassingId)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="ds-btn-primary"
                                style={{ ...btnPrimary, display: "flex", alignItems: "center", gap: 6 }}
                                onClick={() => handleSaveBypass(true)}
                                disabled={Boolean(bypassingId)}
                            >
                                {bypassingId ? <Spinner size={13} /> : <MapPin size={13} />}
                                <span>{bypassingId ? "Saving..." : bypassTarget.active ? "Extend Bypass" : "Enable Bypass"}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ---------- Modal 1: Reset & Permit Re-enrollment ---------- */}
            {confirmResetTarget && (
                <div
                    style={{
                        position: "fixed", inset: 0, zIndex: 1000,
                        background: "rgba(15,23,42,0.45)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        padding: 16,
                    }}
                >
                    <div
                        style={{
                            background: CARD_BG,
                            borderRadius: 14,
                            maxWidth: 440,
                            width: "100%",
                            padding: 24,
                            boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                            <IconChip tone="amber" size={40}>
                                <RotateCcw size={20} color={COLORS.amber.text} />
                            </IconChip>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>
                                    Reset Face Enrollment
                                </h3>
                                <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#6b7280" }}>
                                    Permit employee to re-register face
                                </p>
                            </div>
                        </div>

                        <p style={{ fontSize: 13, color: "#374151", lineHeight: 1.5, marginBottom: 18 }}>
                            Are you sure you want to reset the face biometric enrollment for{" "}
                            <strong>{confirmResetTarget.name}</strong>?
                            <br /><br />
                            This will deactivate their current face embedding and send a push notification allowing them to register a new face in the StaffSync app.
                        </p>

                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                            <button
                                className="ds-btn-ghost"
                                style={btnGhost}
                                onClick={() => setConfirmResetTarget(null)}
                                disabled={Boolean(resettingId)}
                            >
                                Cancel
                            </button>
                            <button
                                className="ds-btn-primary"
                                style={{
                                    ...btnPrimary,
                                    background: COLORS.amber.text,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                }}
                                onClick={handleResetConfirmed}
                                disabled={Boolean(resettingId)}
                            >
                                {resettingId ? <Spinner size={13} /> : <RotateCcw size={13} />}
                                <span>{resettingId ? "Resetting..." : "Confirm Reset"}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ---------- Modal 2: Permanent Purge ---------- */}
            {confirmPurgeTarget && (
                <div
                    style={{
                        position: "fixed", inset: 0, zIndex: 1000,
                        background: "rgba(15,23,42,0.45)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        padding: 16,
                    }}
                >
                    <div
                        style={{
                            background: CARD_BG,
                            borderRadius: 14,
                            maxWidth: 440,
                            width: "100%",
                            padding: 24,
                            boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                            <IconChip tone="red" size={40}>
                                <Trash2 size={20} color={COLORS.red.text} />
                            </IconChip>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>
                                    Permanently Delete Biometric Record
                                </h3>
                                <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#6b7280" }}>
                                    Irreversible deletion
                                </p>
                            </div>
                        </div>

                        <p style={{ fontSize: 13, color: "#374151", lineHeight: 1.5, marginBottom: 18 }}>
                            Are you sure you want to permanently delete all stored face biometric vectors for{" "}
                            <strong>{confirmPurgeTarget.name}</strong>?
                            <br /><br />
                            This will completely remove the biometric embedding from the database. The employee will have to enroll fresh before biometric attendance is permitted.
                        </p>

                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                            <button
                                className="ds-btn-ghost"
                                style={btnGhost}
                                onClick={() => setConfirmPurgeTarget(null)}
                                disabled={Boolean(purgingId)}
                            >
                                Cancel
                            </button>
                            <button
                                className="ds-btn-primary"
                                style={{
                                    ...btnPrimary,
                                    background: COLORS.red.text,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                }}
                                onClick={handlePurgeConfirmed}
                                disabled={Boolean(purgingId)}
                            >
                                {purgingId ? <Spinner size={13} /> : <Trash2 size={13} />}
                                <span>{purgingId ? "Deleting..." : "Permanently Delete"}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ---------- Modal 3: Technical Details Inspector ---------- */}
            {detailModalTarget && (
                <div
                    style={{
                        position: "fixed", inset: 0, zIndex: 1000,
                        background: "rgba(15,23,42,0.45)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        padding: 16,
                    }}
                >
                    <div
                        style={{
                            background: CARD_BG,
                            borderRadius: 14,
                            maxWidth: 480,
                            width: "100%",
                            padding: 24,
                            boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                        }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <IconChip tone="blue" size={32}>
                                    <Fingerprint size={16} color={COLORS.blue.text} />
                                </IconChip>
                                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#111827" }}>
                                    Biometric Audit Details
                                </h3>
                            </div>
                            <button
                                onClick={() => setDetailModalTarget(null)}
                                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9ca3af" }}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10, fontSize: 12.5, color: "#374151" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Employee:</span>
                                <strong>{detailModalTarget.employee?.fullName || detailModalTarget.employee?.name || "Unknown"}</strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Employee ID:</span>
                                <span style={{ fontFamily: mono }}>{detailModalTarget.employee?.employeeId || "—"}</span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Biometric Model:</span>
                                <span style={{ fontFamily: mono }}>{detailModalTarget.model || "mobilefacenet"} (192-D)</span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Liveness Verification:</span>
                                <span style={{ color: detailModalTarget.livenessPassed ? COLORS.green.text : COLORS.red.text, fontWeight: 600 }}>
                                    {detailModalTarget.livenessPassed ? "✓ Verified Live Face" : "Failed / Unverified"}
                                </span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Enrolled Platform:</span>
                                <span style={{ fontFamily: mono }}>{detailModalTarget.enrolledFrom || "mobile"}</span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Enrolled Timestamp:</span>
                                <span style={{ fontFamily: mono }}>{formatDate(detailModalTarget.enrolledAt)}</span>
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", background: "#f9fafb", borderRadius: 6 }}>
                                <span style={{ color: "#6b7280" }}>Active Status:</span>
                                <Badge tone={detailModalTarget.isActive ? "green" : "amber"}>
                                    {detailModalTarget.isActive ? "Active in Production" : "Deactivated / Re-enroll Allowed"}
                                </Badge>
                            </div>
                        </div>

                        <div style={{ marginTop: 20, textAlign: "right" }}>
                            <button
                                className="ds-btn-primary"
                                style={btnPrimary}
                                onClick={() => setDetailModalTarget(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FaceEnrollmentScreen;
