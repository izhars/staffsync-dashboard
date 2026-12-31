import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Phone,
  Briefcase,
  Building2,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  CreditCard,
  FileText,
  UserCheck,
  Award,
  ExternalLink,
  RefreshCw,
  Edit3,
  History,
  X,
  Save,
  Plus,
  Trash2,
} from "lucide-react";
import { EmployeesApi, AuthApi, DepartmentsApi } from "../api";
import {
  GlobalStyles,
  GlobalStylesV2,
  Card,
  Badge,
  Spinner,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  COLORS,
  font,
  mono,
  btnPrimary,
  btnGhost,
  inputStyle,
} from "../designSystem";

const fmtDate = (raw) => {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const fmtCurrency = (val, currency = "INR") => {
  const num = Number(val || 0);
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
};

const formatAddress = (addr) => {
  if (!addr) return "—";
  const parts = [addr.street, addr.city, addr.state, addr.postalCode, addr.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
};

const fmtDateTime = (raw) => {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatAuditValue = (val) => {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
};

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const InfoField = ({ label, value, monospace = false }) => (
  <div style={{ padding: "10px 12px", background: "#F8FAFC", borderRadius: 10, border: "1px solid #F1F5F9" }}>
    <div style={{ fontSize: 11, fontWeight: 600, color: "#64748B", marginBottom: 4 }}>{label}</div>
    <div
      style={{
        fontSize: 13.5,
        fontWeight: 600,
        color: "#0F172A",
        fontFamily: monospace ? mono : font,
        wordBreak: "break-word",
      }}
    >
      {value || "—"}
    </div>
  </div>
);

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [employee, setEmployee] = useState(location.state?.employee || null);
  const [loading, setLoading] = useState(!location.state?.employee);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [managers, setManagers] = useState([]);
  const [managersLoading, setManagersLoading] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState("");
  const [actionBusy, setActionBusy] = useState("");
  const [toast, setToast] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [editTab, setEditTab] = useState("personal");
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [mgrAccessEnabled, setMgrAccessEnabled] = useState(false);
  const [mgrPermissions, setMgrPermissions] = useState([]);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadEmployee = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await EmployeesApi.getEmployeeInfo(id);
      if (!res?.success) throw new Error(res?.message || "Failed to load employee profile");
      const emp = res.data?.employee || res.employee || res.data;
      if (!emp) throw new Error("Employee record not found");
      setEmployee(emp);
      setMgrAccessEnabled(Boolean(emp?.managerAccess?.enabled));
      setMgrPermissions(Array.isArray(emp?.managerAccess?.permissions) ? emp.managerAccess.permissions : []);
    } catch (err) {
      setError(err.message || "Failed to load employee profile");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadManagers = useCallback(async () => {
    setManagersLoading(true);
    try {
      const res = await AuthApi.getManagers();
      if (res?.success) {
        const list = Array.isArray(res.data) ? res.data : Array.isArray(res.managers) ? res.managers : [];
        setManagers(list);
      }
    } catch {
      // ignore
    } finally {
      setManagersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmployee();
    loadManagers();
  }, [loadEmployee, loadManagers]);

  const handleToggleVerify = async () => {
    if (!employee) return;
    const nextVal = !employee.isVerified;
    setActionBusy("verify");
    try {
      const res = await AuthApi.toggleVerification(employee._id, nextVal);
      if (!res?.success) throw new Error(res?.message || "Verification update failed");
      setEmployee((prev) => ({ ...prev, isVerified: nextVal }));
      showToast(nextVal ? "Account marked Verified" : "Account marked Pending Verification");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionBusy("");
    }
  };

  const loadDepartments = useCallback(async () => {
    try {
      const res = await DepartmentsApi.getAllDepartments?.();
      const list = res?.data?.departments || res?.departments || res?.data || [];
      if (Array.isArray(list)) setDepartments(list);
    } catch {
      // ignore non-critical
    }
  }, []);

  const openEditModal = () => {
    if (!employee) return;
    const sal = employee.salary || {};
    const bank = employee.bankDetails || {};
    const addr = employee.address || {};
    const ec = employee.emergencyContact || {};
    const toDateInput = (d) => {
      if (!d) return "";
      const dt = new Date(d);
      return Number.isNaN(dt.getTime()) ? "" : dt.toISOString().split("T")[0];
    };
    setEditForm({
      firstName: employee.firstName || "",
      lastName: employee.lastName || "",
      email: employee.email || "",
      phone: employee.phone || "",
      gender: employee.gender || "",
      dateOfBirth: toDateInput(employee.dateOfBirth),
      maritalStatus: employee.maritalStatus || "",
      bloodGroup: employee.bloodGroup || "",
      designation: employee.designation || "",
      department: employee.department?._id || employee.department || "",
      reportingManager: employee.reportingManager?._id || employee.reportingManager?.id || (typeof employee.reportingManager === "string" ? employee.reportingManager : "") || "",
      employmentType: employee.employmentType || "full-time",
      employeeType: employee.employeeType || (String(employee.employeeId || "").toUpperCase().startsWith("SCAIPLS") ? "site" : "office"),
      geoFenceGroup: "",
      dateOfJoining: toDateInput(employee.dateOfJoining),
      weekendType: employee.weekendType || "sunday",
      workMode: employee.workMode || "on-site",
      workLocation: employee.workLocation || "",
      client: employee.client || "",
      noticePeriodDays: employee.noticePeriodDays ?? 30,
      probationPeriodMonths: employee.probationPeriodMonths ?? 6,
      isActive: employee.isActive !== false,
      panNumber: employee.panNumber || "",
      aadhaarNumber: employee.aadhaarNumber || "",
      pfNumber: employee.pfNumber || "",
      uanNumber: employee.uanNumber || "",
      esicNumber: employee.esicNumber || "",
      salary: {
        basic: sal.basic ?? 0,
        hra: sal.hra ?? 0,
        medicalConveyance: sal.medicalConveyance ?? 0,
        conveyanceAllowance: sal.conveyanceAllowance ?? 0,
        specialAllowance: sal.specialAllowance ?? 0,
        gratuity: sal.gratuity ?? 0,
      },
      bankDetails: {
        bankName: bank.bankName || "",
        accountHolderName: bank.accountHolderName || "",
        accountNumber: bank.accountNumber || "",
        ifscCode: bank.ifscCode || "",
        branchName: bank.branchName || "",
      },
      address: {
        street: addr.street || "",
        city: addr.city || "",
        state: addr.state || "",
        postalCode: addr.postalCode || "",
        country: addr.country || "",
      },
      emergencyContact: {
        name: ec.name || "",
        relationship: ec.relationship || "",
        phone: ec.phone || "",
      },
      highestQualification: employee.highestQualification || "",
      totalExperienceYears: employee.totalExperienceYears ?? "",
      workExperience: Array.isArray(employee.workExperience)
        ? employee.workExperience.map((w) => ({
            companyName: w.companyName || "",
            designation: w.designation || "",
            fromDate: toDateInput(w.fromDate),
            toDate: toDateInput(w.toDate),
            location: w.location || "",
            description: w.description || "",
          }))
        : [],
    });
    setEditTab("personal");
    setEditOpen(true);
    if (departments.length === 0) loadDepartments();
  };

  const handleSaveEdit = async () => {
    if (!editForm || !employee?._id) return;
    setSavingEdit(true);
    try {
      const sal = editForm.salary || {};
      const basic = Number(sal.basic) || 0;
      const hra = Number(sal.hra) || 0;
      const medicalConveyance = Number(sal.medicalConveyance) || 0;
      const conveyanceAllowance = Number(sal.conveyanceAllowance) || 0;
      const specialAllowance = Number(sal.specialAllowance) || 0;
      const gratuity = Number(sal.gratuity) || 0;
      const gross = basic + hra + medicalConveyance + conveyanceAllowance + specialAllowance;
      const epf = round2(Math.min(basic, 15000) * 0.12);
      const benevolentFund = round2(gross * 0.01);

      const payload = {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        gender: editForm.gender || undefined,
        dateOfBirth: editForm.dateOfBirth || null,
        maritalStatus: editForm.maritalStatus,
        bloodGroup: editForm.bloodGroup || null,
        designation: editForm.designation.trim(),
        department: editForm.department || undefined,
        reportingManager: editForm.reportingManager || null,
        employmentType: editForm.employmentType,
        employeeType: editForm.employeeType,
        geoFenceGroup: editForm.geoFenceGroup || undefined,
        dateOfJoining: editForm.dateOfJoining || undefined,
        weekendType: editForm.weekendType,
        workMode: editForm.workMode,
        workLocation: editForm.workLocation.trim(),
        client: editForm.client.trim(),
        noticePeriodDays: Number(editForm.noticePeriodDays) || 0,
        probationPeriodMonths: Number(editForm.probationPeriodMonths) || 0,
        isActive: Boolean(editForm.isActive),
        panNumber: editForm.panNumber.trim(),
        aadhaarNumber: editForm.aadhaarNumber.trim(),
        pfNumber: editForm.pfNumber.trim(),
        uanNumber: editForm.uanNumber.trim(),
        esicNumber: editForm.esicNumber.trim(),
        salary: {
          basic,
          hra,
          medicalConveyance,
          conveyanceAllowance,
          specialAllowance,
          employerEPF: epf,
          employeeEPF: epf,
          gratuity,
          benevolentFund,
        },
        bankDetails: editForm.bankDetails,
        address: editForm.address,
        emergencyContact: editForm.emergencyContact,
        highestQualification: editForm.highestQualification.trim(),
        totalExperienceYears:
          editForm.totalExperienceYears === "" || editForm.totalExperienceYears === null
            ? 0
            : Number(editForm.totalExperienceYears) || 0,
        workExperience: Array.isArray(editForm.workExperience)
          ? editForm.workExperience
              .filter((w) => (w.companyName || "").trim() || (w.designation || "").trim())
              .map((w) => ({
                companyName: (w.companyName || "").trim(),
                designation: (w.designation || "").trim(),
                fromDate: w.fromDate || null,
                toDate: w.toDate || null,
                location: (w.location || "").trim(),
                description: (w.description || "").trim(),
              }))
          : [],
      };

      const res = await EmployeesApi.updateEmployee(employee._id, payload);
      if (!res?.success) throw new Error(res?.message || "Failed to update employee");
      const updated = res.employee || res.data?.employee || res.data;
      if (updated) setEmployee(updated);
      const count = Array.isArray(res.changedFields) ? res.changedFields.length : 0;
      showToast(count > 0 ? `Updated ${count} field(s) and logged to audit history` : "No changes detected");
      setEditOpen(false);
    } catch (err) {
      showToast(err.message || "Failed to update employee", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetDevice = async () => {
    if (!employee) return;
    const fullName =
      employee.fullName || [employee.firstName, employee.lastName].filter(Boolean).join(" ") || employee.employeeId;
    if (!window.confirm(`Are you sure you want to reset ${fullName}'s bound device?`)) return;
    setActionBusy("reset");
    try {
      const res = await AuthApi.resetDevice(employee._id);
      if (!res?.success) throw new Error(res?.message || "Device reset failed");
      const patched = res.employee || res.data || null;
      setEmployee((prev) =>
        patched ? { ...prev, ...patched } : { ...prev, deviceId: null, lastLoginDevice: null }
      );
      showToast(`${fullName}'s device binding has been reset`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionBusy("");
    }
  };

  const handleAssignManager = async () => {
    if (!employee || !selectedManagerId) return;
    setActionBusy("assign");
    try {
      const res = await AuthApi.assignManager(employee._id, selectedManagerId);
      if (!res?.success) throw new Error(res?.message || "Failed to assign reporting manager");
      const newMgr = {
        _id: res.reportingManager?.id,
        employeeId: res.reportingManager?.employeeId,
        fullName: res.reportingManager?.fullName,
        role: res.reportingManager?.role,
        designation: res.reportingManager?.designation,
      };
      setEmployee((prev) => ({ ...prev, reportingManager: newMgr }));
      setSelectedManagerId("");
      showToast(res.message || "Reporting manager updated");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionBusy("");
    }
  };

  const handleRemoveManager = async () => {
    if (!employee) return;
    setActionBusy("assign");
    try {
      const res = await AuthApi.assignManager(employee._id, "NA");
      if (!res?.success) throw new Error(res?.message || "Failed to remove reporting manager");
      setEmployee((prev) => ({ ...prev, reportingManager: null }));
      setSelectedManagerId("");
      showToast(res.message || "Reporting manager removed");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionBusy("");
    }
  };

  const MANAGER_PERMISSION_OPTIONS = [
    { key: "view_team", label: "View My Team" },
    { key: "view_team_attendance", label: "View Team Attendance" },
    { key: "approve_leave", label: "Approve / Reject Leave" },
    { key: "approve_combo_off", label: "Approve / Reject Combo Off" },
    { key: "approve_regularization", label: "Approve / Reject Regularization" },
    { key: "view_team_reports", label: "View Team Reports" },
    { key: "manage_team_tasks", label: "Manage Team Tasks" },
  ];

  const handleToggleMgrPerm = (permKey) => {
    setMgrPermissions((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey]
    );
  };

  const handleSaveManagerAccess = async () => {
    setActionBusy("manager-access");
    try {
      const res = await EmployeesApi.updateManagerAccess(employee._id, {
        enabled: mgrAccessEnabled,
        permissions: mgrAccessEnabled ? mgrPermissions : [],
      });
      if (!res?.success) throw new Error(res?.message || "Failed to update Manager Access");
      showToast(res.message || "Manager Access updated");
      await loadEmployee();
    } catch (err) {
      showToast(err.message || "Failed to update Manager Access", "error");
    } finally {
      setActionBusy("");
    }
  };

  const fullName = employee
    ? employee.fullName || [employee.firstName, employee.lastName].filter(Boolean).join(" ") || "Employee"
    : "";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  const salary = employee?.salary || {};
  const currency = salary.currency || "INR";

  return (
    <div style={{ minHeight: "100vh", background: PAGE_BG, padding: "24px 28px", fontFamily: font }}>
      <GlobalStyles />
      <GlobalStylesV2 />

      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 24,
            zIndex: 9999,
            background: toast.type === "error" ? "#DC2626" : "#059669",
            color: "#fff",
            padding: "12px 18px",
            borderRadius: 10,
            fontWeight: 600,
            fontSize: 13,
            boxShadow: "0 10px 25px rgba(0,0,0,0.16)",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Top Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
        <button
          onClick={() => navigate("/admin/all-employee")}
          style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <ArrowLeft size={15} /> Back to Team Directory
        </button>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            onClick={loadEmployee}
            disabled={loading}
            style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          {employee && (
            <>
              <button
                onClick={openEditModal}
                style={{
                  ...btnGhost,
                  borderColor: PRIMARY,
                  color: PRIMARY,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Edit3 size={14} /> Edit Employee
              </button>
              <button
                onClick={handleResetDevice}
                disabled={actionBusy === "reset"}
                style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Smartphone size={14} /> {actionBusy === "reset" ? "Resetting..." : "Reset Device"}
              </button>
              <button
                onClick={handleToggleVerify}
                disabled={actionBusy === "verify"}
                style={{
                  ...btnPrimary,
                  background: employee.isVerified ? "#0F172A" : PRIMARY,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {employee.isVerified ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
                {employee.isVerified ? "Unverify Account" : "Verify Account"}
              </button>
            </>
          )}
        </div>
      </div>

      {loading && !employee ? (
        <Card style={{ padding: 60, display: "flex", justifyContent: "center" }}>
          <Spinner />
        </Card>
      ) : error && !employee ? (
        <Card style={{ padding: 36, textAlign: "center" }}>
          <div style={{ color: "#DC2626", fontWeight: 700, marginBottom: 10 }}>{error}</div>
          <button onClick={loadEmployee} style={btnPrimary}>
            Retry
          </button>
        </Card>
      ) : (
        employee && (
          <div style={{ display: "grid", gap: 20 }}>
            {/* Hero Profile Card */}
            <Card style={{ padding: 24, background: CARD_BG }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
                  {employee.profilePicture ? (
                    <img
                      src={employee.profilePicture}
                      alt={fullName}
                      style={{ width: 76, height: 76, borderRadius: 18, objectFit: "cover", border: "2px solid #E2E8F0" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 18,
                        background: "linear-gradient(135deg, #2563EB, #4F46E5)",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 26,
                        fontWeight: 800,
                      }}
                    >
                      {initials || "E"}
                    </div>
                  )}

                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: COLORS.ink || "#0F172A" }}>
                        {fullName}
                      </h1>
                      <span
                        style={{
                          fontFamily: mono,
                          fontSize: 12,
                          fontWeight: 700,
                          padding: "3px 10px",
                          borderRadius: 999,
                          background: "#EFF6FF",
                          color: "#1D4ED8",
                        }}
                      >
                        {employee.employeeId}
                      </span>
                      <Badge
                        text={(employee.status || "active").toUpperCase()}
                        tone={employee.isActive === false ? "red" : employee.status === "active" ? "green" : "amber"}
                      />
                      <Badge
                        text={employee.isVerified ? "Verified" : "Unverified"}
                        tone={employee.isVerified ? "green" : "amber"}
                      />
                      {employee.employeeType && (
                        <Badge text={`${employee.employeeType.toUpperCase()} STAFF`} tone="slate" />
                      )}
                    </div>

                    <div style={{ fontSize: 13.5, color: "#475569", marginTop: 6, display: "flex", gap: 16, flexWrap: "wrap" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <Briefcase size={14} /> {employee.designation || "—"}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <Building2 size={14} /> {employee.department?.name || "Unassigned"}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <Mail size={14} /> {employee.email}
                      </span>
                      {employee.phone && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                          <Phone size={14} /> {employee.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Summary Strip */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                  gap: 12,
                  marginTop: 20,
                  paddingTop: 18,
                  borderTop: "1px solid #F1F5F9",
                }}
              >
                <InfoField label="Date of Joining" value={fmtDate(employee.dateOfJoining)} />
                <InfoField label="Probation Status" value={employee.probationStatus || (employee.isProbationCompleted ? "Confirmed" : "In Probation")} />
                <InfoField label="Notice Period" value={`${employee.noticePeriodDays ?? 30} days`} />
                <InfoField
                  label="Leave Balance"
                  value={`Casual: ${employee.leaveBalance?.casual ?? 0} · Combo: ${employee.leaveBalance?.combo ?? 0}`}
                />
                <InfoField label="Work Mode" value={(employee.workMode || "on-site").toUpperCase()} />
              </div>
            </Card>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                { id: "overview", label: "Overview & Employment", icon: UserCheck },
                { id: "compensation", label: "Compensation & Statutory", icon: CreditCard },
                { id: "probation", label: "Probation & Leave", icon: Award },
                { id: "documents", label: "Documents & Security", icon: FileText },
                { id: "audit", label: `Audit History (${(employee.profileAuditHistory || []).length})`, icon: History },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "9px 16px",
                      borderRadius: 10,
                      border: active ? `1px solid ${PRIMARY}` : "1px solid #E2E8F0",
                      background: active ? PRIMARY : "#fff",
                      color: active ? "#fff" : "#475569",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Icon size={15} /> {t.label}
                  </button>
                );
              })}
            </div>

            {activeTab === "overview" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
                <Card style={{ padding: 22 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Personal Details</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                    <InfoField label="First Name" value={employee.firstName} />
                    <InfoField label="Last Name" value={employee.lastName} />
                    <InfoField label="Gender" value={employee.gender} />
                    <InfoField label="Date of Birth" value={fmtDate(employee.dateOfBirth)} />
                    <InfoField label="Blood Group" value={employee.bloodGroup} />
                    <InfoField label="Marital Status" value={employee.maritalStatus} />
                    {employee.marriageAnniversary && (
                      <InfoField label="Marriage Anniversary" value={fmtDate(employee.marriageAnniversary)} />
                    )}
                    <InfoField label="Alternate Phone" value={employee.alternatePhone} />
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <InfoField label="Address" value={formatAddress(employee.address)} />
                  </div>
                  {employee.emergencyContact && (employee.emergencyContact.name || employee.emergencyContact.phone) && (
                    <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                      <InfoField label="Emergency Contact" value={employee.emergencyContact.name} />
                      <InfoField label="Relationship" value={employee.emergencyContact.relationship} />
                      <InfoField label="Emergency Phone" value={employee.emergencyContact.phone} />
                    </div>
                  )}
                </Card>

                <div style={{ display: "grid", gap: 18 }}>
                  <Card style={{ padding: 22 }}>
                    <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Work &amp; Shift Details</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                      <InfoField label="Role" value={employee.role} />
                      <InfoField label="Employment Type" value={employee.employmentType} />
                      <InfoField label="Employee Category" value={employee.employeeType || "office"} />
                      {(employee.employeeType === "site" ||
                        String(employee.employeeId || "").toUpperCase().startsWith("SCAIPLS") ||
                        employee.client) && (
                        <InfoField label="Client" value={employee.client || "—"} />
                      )}
                      <InfoField label="Weekend Policy" value={employee.weekendType || "sunday"} />
                      <InfoField label="Work Location" value={employee.workLocation || "—"} />
                      <InfoField label="Shift Timing" value={employee.shiftTiming || employee.shift?.name || "—"} />
                      <InfoField label="Qualification" value={employee.highestQualification} />
                      <InfoField
                        label="Total Experience"
                        value={
                          employee.totalExperienceYears !== undefined && employee.totalExperienceYears !== null
                            ? `${employee.totalExperienceYears} years`
                            : "—"
                        }
                      />
                      {employee.dateOfLeaving && <InfoField label="Date of Leaving" value={fmtDate(employee.dateOfLeaving)} />}
                    </div>
                  </Card>

                  <Card style={{ padding: 22 }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 800 }}>Work Experience</h3>
                    {Array.isArray(employee.workExperience) && employee.workExperience.length > 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {employee.workExperience.map((exp, idx) => (
                          <div
                            key={exp._id || idx}
                            style={{
                              padding: 12,
                              borderRadius: 10,
                              background: "#F8FAFC",
                              border: "1px solid #E2E8F0",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                              <div>
                                <div style={{ fontSize: 14, fontWeight: 800, color: "#0F172A" }}>
                                  {exp.designation || "Role"}
                                </div>
                                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0F766E", marginTop: 2 }}>
                                  {exp.companyName || "Company"}
                                  {exp.location ? ` · ${exp.location}` : ""}
                                </div>
                              </div>
                              <span style={{ fontSize: 11.5, fontWeight: 600, color: "#64748B", whiteSpace: "nowrap" }}>
                                {exp.fromDate ? fmtDate(exp.fromDate) : "—"} – {exp.toDate ? fmtDate(exp.toDate) : "Present"}
                              </span>
                            </div>
                            {exp.description && (
                              <div style={{ fontSize: 12.5, color: "#475569", marginTop: 6, lineHeight: 1.45 }}>
                                {exp.description}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ fontSize: 13, color: "#64748B" }}>
                        No previous work experience recorded.
                      </div>
                    )}
                  </Card>

                  <Card style={{ padding: 22 }}>
                    <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 800 }}>Reporting Manager</h3>
                    <div style={{ padding: 14, borderRadius: 10, background: "#F8FAFC", border: "1px solid #E2E8F0", marginBottom: 14 }}>
                      <div style={{ fontSize: 11, color: "#64748B", fontWeight: 600 }}>Current Reporting Manager</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginTop: 3 }}>
                        {employee.reportingManager?.fullName ||
                          [employee.reportingManager?.firstName, employee.reportingManager?.lastName].filter(Boolean).join(" ") ||
                          "Not assigned"}
                      </div>
                      {employee.reportingManager?.employeeId && (
                        <div style={{ fontSize: 12, color: "#64748B", fontFamily: mono, marginTop: 2 }}>
                          {employee.reportingManager.employeeId} · {employee.reportingManager.designation || employee.reportingManager.role || ""}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: 220 }}>
                        <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#64748B", marginBottom: 6 }}>
                          Assign / Change Manager
                        </label>
                        <select
                          style={{ ...inputStyle, cursor: "pointer" }}
                          value={selectedManagerId}
                          onChange={(e) => setSelectedManagerId(e.target.value)}
                          disabled={managersLoading || actionBusy === "assign"}
                        >
                          <option value="">{managersLoading ? "Loading managers..." : "Select a manager"}</option>
                          {managers
                            .filter((m) => (m._id || m.id) !== employee._id)
                            .map((m) => {
                              const deptName = typeof m.department === "object" ? m.department?.name : m.department;
                              const labelParts = [
                                `${m.fullName || `${m.firstName || ""} ${m.lastName || ""}`.trim()} (${m.employeeId || "N/A"})`,
                                m.designation || m.role,
                                deptName,
                              ].filter(Boolean);
                              return (
                                <option key={m._id || m.id} value={m.employeeId || m.id}>
                                  {labelParts.join(" · ")}
                                </option>
                              );
                            })}
                        </select>
                      </div>
                      <button
                        onClick={handleAssignManager}
                        disabled={!selectedManagerId || actionBusy === "assign"}
                        style={{ ...btnPrimary, opacity: !selectedManagerId ? 0.6 : 1 }}
                      >
                        {actionBusy === "assign" ? "Assigning..." : "Assign Manager"}
                      </button>
                      {employee.reportingManager && (
                        <button
                          onClick={handleRemoveManager}
                          disabled={actionBusy === "assign"}
                          style={{ ...btnGhost, color: "#DC2626", borderColor: "#FECACA" }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </Card>

                  {/* Manager Access & Permissions */}
                  <Card style={{ padding: 22 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Manager Access & Permissions</h3>
                        <p style={{ margin: "4px 0 0", fontSize: 12, color: "#64748B" }}>
                          Grant managerial capabilities without changing base employee role
                        </p>
                      </div>
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={mgrAccessEnabled}
                          onChange={(e) => setMgrAccessEnabled(e.target.checked)}
                        />
                        <span>{mgrAccessEnabled ? "Enabled" : "Disabled"}</span>
                      </label>
                    </div>

                    {mgrAccessEnabled && (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8, marginBottom: 16 }}>
                        {MANAGER_PERMISSION_OPTIONS.map((opt) => (
                          <label
                            key={opt.key}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              padding: "8px 10px",
                              borderRadius: 8,
                              border: "1px solid #E2E8F0",
                              background: mgrPermissions.includes(opt.key) ? "#EFF6FF" : "#F8FAFC",
                              fontSize: 12.5,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={mgrPermissions.includes(opt.key)}
                              onChange={() => handleToggleMgrPerm(opt.key)}
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveManagerAccess}
                      disabled={actionBusy === "manager-access"}
                      style={btnPrimary}
                    >
                      {actionBusy === "manager-access" ? "Saving..." : "Save Manager Access"}
                    </button>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === "compensation" && (
              <div style={{ display: "grid", gap: 18 }}>
                <Card style={{ padding: 22 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Salary Structure</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                    <InfoField label="Basic Salary" value={fmtCurrency(salary.basic, currency)} />
                    <InfoField label="HRA" value={fmtCurrency(salary.hra, currency)} />
                    <InfoField label="Medical Allowance" value={fmtCurrency(salary.medicalConveyance, currency)} />
                    <InfoField label="Conveyance" value={fmtCurrency(salary.conveyanceAllowance, currency)} />
                    <InfoField label="Special Allowance" value={fmtCurrency(salary.specialAllowance, currency)} />
                    <InfoField label="Gross Salary" value={fmtCurrency(salary.grossSalary, currency)} />
                    <InfoField label="Employee EPF" value={fmtCurrency(salary.employeeEPF, currency)} />
                    <InfoField label="Employer EPF" value={fmtCurrency(salary.employerEPF, currency)} />
                    <InfoField label="Gratuity" value={fmtCurrency(salary.gratuity, currency)} />
                    <InfoField label="Benevolent Fund" value={fmtCurrency(salary.benevolentFund, currency)} />
                    <InfoField label="Net Salary" value={fmtCurrency(salary.netSalary, currency)} />
                    <InfoField label="Cost to Company (CTC)" value={fmtCurrency(salary.costToCompany, currency)} />
                  </div>
                </Card>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 18 }}>
                  <Card style={{ padding: 22 }}>
                    <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Bank Details</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                      <InfoField label="Account Holder" value={employee.bankDetails?.accountHolderName} />
                      <InfoField label="Bank Name" value={employee.bankDetails?.bankName} />
                      <InfoField label="Account Number" value={employee.bankDetails?.accountNumber} monospace />
                      <InfoField label="IFSC Code" value={employee.bankDetails?.ifscCode} monospace />
                      <InfoField label="Branch Name" value={employee.bankDetails?.branchName} />
                    </div>
                  </Card>

                  <Card style={{ padding: 22 }}>
                    <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Statutory &amp; Government IDs</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                      <InfoField label="Aadhaar Number" value={employee.aadhaarNumber} monospace />
                      <InfoField label="PAN Number" value={employee.panNumber} monospace />
                      <InfoField label="UAN Number" value={employee.uanNumber} monospace />
                      <InfoField label="PF Number" value={employee.pfNumber} monospace />
                      <InfoField label="ESIC Number" value={employee.esicNumber} monospace />
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === "probation" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
                <Card style={{ padding: 22 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Probation Tracking</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 14 }}>
                    <InfoField label="Status" value={employee.probationStatus || "In Probation"} />
                    <InfoField label="Period" value={`${employee.probationPeriodMonths ?? 6} months`} />
                    <InfoField label="Start Date" value={fmtDate(employee.probationStartDate || employee.dateOfJoining)} />
                    <InfoField label="Original End Date" value={fmtDate(employee.originalProbationEndDate)} />
                    <InfoField label="Current End Date" value={fmtDate(employee.probationEndDate)} />
                    <InfoField label="Probation Leave Credited" value={employee.probationLeaveCredited ? "Yes" : "No"} />
                  </div>
                  {(employee.probationHistory || []).length > 0 && (
                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>Probation History</div>
                      {employee.probationHistory.map((h, i) => (
                        <div key={i} style={{ padding: 10, borderRadius: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", fontSize: 12 }}>
                          <strong>{String(h.action || "").toUpperCase()}</strong> · {fmtDate(h.performedAt)}
                          {h.remarks && <div style={{ color: "#475569", marginTop: 2 }}>{h.remarks}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card style={{ padding: 22 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Leave Balance &amp; History</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 14 }}>
                    <InfoField label="Casual Leaves" value={String(employee.leaveBalance?.casual ?? 0)} />
                    <InfoField label="Combo Offs" value={String(employee.leaveBalance?.combo ?? 0)} />
                    <InfoField label="Last Credit Type" value={employee.leaveCreditType || "none"} />
                  </div>
                  {(employee.leaveHistory || []).length > 0 ? (
                    <div style={{ display: "grid", gap: 8, maxHeight: 260, overflowY: "auto" }}>
                      {[...employee.leaveHistory].reverse().map((lh, i) => (
                        <div key={i} style={{ padding: 10, borderRadius: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", fontSize: 12 }}>
                          <strong>{lh.action}</strong> ({lh.leaveType}: {lh.amount}) · {fmtDate(lh.performedAt)}
                          {lh.reason && <div style={{ color: "#475569", marginTop: 2 }}>{lh.reason}</div>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: "#64748B" }}>No leave credit/adjustment history recorded.</div>
                  )}
                </Card>
              </div>
            )}

            {activeTab === "documents" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
                <Card style={{ padding: 22 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Employee Documents</h3>
                  {(employee.documents || []).length === 0 ? (
                    <div style={{ fontSize: 13, color: "#64748B" }}>No documents uploaded for this employee.</div>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {employee.documents.map((doc, idx) => (
                        <div
                          key={doc._id || idx}
                          style={{
                            padding: 12,
                            borderRadius: 10,
                            border: "1px solid #E2E8F0",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{doc.type || "Document"}</div>
                            <div style={{ fontSize: 12, color: "#64748B" }}>
                              {doc.fileName || "Attachment"} · Uploaded {fmtDate(doc.uploadedAt)}
                            </div>
                          </div>
                          {doc.fileUrl && (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{ ...btnGhost, fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
                            >
                              <ExternalLink size={13} /> View
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card style={{ padding: 22 }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Device, Biometric &amp; Access</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                    <InfoField label="Account Active" value={employee.isActive === false ? "Deactivated" : "Active"} />
                    <InfoField label="Account Verified" value={employee.isVerified ? "Yes" : "No"} />
                    <InfoField label="Face Biometric" value={employee.faceData?.registered ? "Enrolled" : "Not Enrolled"} />
                    <InfoField label="Bound Device ID" value={employee.deviceId || "Unbound"} monospace />
                    <InfoField label="Last Login Device" value={employee.lastLoginDevice || "—"} />
                    <InfoField label="Last Login" value={fmtDate(employee.lastLogin)} />
                    <InfoField label="Last Seen" value={fmtDate(employee.lastSeen)} />
                  </div>
                </Card>
              </div>
            )}

            {activeTab === "audit" && (
              <Card style={{ padding: 22 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Profile &amp; Salary Audit History</h3>
                  <span style={{ fontSize: 12, color: "#64748B" }}>
                    Tracks every admin edit with before &rarr; after values
                  </span>
                </div>

                {!(employee.profileAuditHistory || []).length ? (
                  <div style={{ fontSize: 13, color: "#64748B", padding: "18px 0" }}>
                    No admin edits recorded yet for this employee.
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 14 }}>
                    {employee.profileAuditHistory.map((entry, idx) => (
                      <div
                        key={entry._id || idx}
                        style={{
                          border: "1px solid #E2E8F0",
                          borderRadius: 12,
                          padding: 16,
                          background: "#F8FAFC",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>
                            Updated by {entry.updatedByName || "Admin"}{" "}
                            <span style={{ fontSize: 11, fontWeight: 600, color: "#475569", textTransform: "uppercase" }}>
                              ({entry.updatedByRole || "admin"})
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: "#64748B", fontFamily: mono }}>
                            {fmtDateTime(entry.updatedAt)}
                          </div>
                        </div>
                        <div style={{ display: "grid", gap: 6 }}>
                          {(entry.changedFields || []).map((cf, cIdx) => (
                            <div
                              key={cIdx}
                              style={{
                                display: "grid",
                                gridTemplateColumns: "minmax(150px, 1fr) 1fr 1fr",
                                gap: 10,
                                padding: "8px 10px",
                                background: "#FFFFFF",
                                borderRadius: 8,
                                border: "1px solid #E2E8F0",
                                fontSize: 12.5,
                              }}
                            >
                              <div style={{ fontWeight: 700, color: "#334155" }}>{cf.label || cf.field}</div>
                              <div style={{ color: "#B91C1C", fontFamily: mono, wordBreak: "break-word" }}>
                                {formatAuditValue(cf.before)}
                              </div>
                              <div style={{ color: "#15803D", fontFamily: mono, fontWeight: 700, wordBreak: "break-word" }}>
                                &rarr; {formatAuditValue(cf.after)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </div>
        )
      )}

      {/* Edit Employee Modal */}
      {editOpen && editForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            zIndex: 9998,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 780,
              maxHeight: "90vh",
              background: "#FFFFFF",
              borderRadius: 16,
              boxShadow: "0 20px 50px rgba(15, 23, 42, 0.25)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #E2E8F0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0F172A" }}>Edit Employee Profile</h2>
                <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                  All modified fields are automatically audited.
                </div>
              </div>
              <button onClick={() => setEditOpen(false)} style={{ ...btnGhost, padding: 6 }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", gap: 8, padding: "12px 22px", borderBottom: "1px solid #F1F5F9", flexWrap: "wrap", background: "#F8FAFC" }}>
              {[
                { id: "personal", label: "Personal & Contact" },
                { id: "employment", label: "Employment & Work" },
                { id: "salary", label: "Compensation (Annexure-1)" },
                { id: "statutory", label: "Statutory & Bank" },
                { id: "experience", label: "Work Experience" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setEditTab(t.id)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 8,
                    border: editTab === t.id ? `1px solid ${PRIMARY}` : "1px solid #E2E8F0",
                    background: editTab === t.id ? PRIMARY : "#FFFFFF",
                    color: editTab === t.id ? "#FFFFFF" : "#475569",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ padding: 22, overflowY: "auto", display: "grid", gap: 14 }}>
              {editTab === "personal" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                  {[
                    ["First Name", "firstName", "text"],
                    ["Last Name", "lastName", "text"],
                    ["Email", "email", "email"],
                    ["Phone", "phone", "text"],
                    ["Date of Birth", "dateOfBirth", "date"],
                  ].map(([lbl, key, type]) => (
                    <div key={key}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{lbl}</div>
                      <input
                        type={type}
                        value={editForm[key]}
                        onChange={(e) => setEditForm((p) => ({ ...p, [key]: e.target.value }))}
                        style={inputStyle}
                      />
                    </div>
                  ))}
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Gender</div>
                    <select value={editForm.gender} onChange={(e) => setEditForm((p) => ({ ...p, gender: e.target.value }))} style={inputStyle}>
                      <option value="">Select</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Marital Status</div>
                    <select value={editForm.maritalStatus} onChange={(e) => setEditForm((p) => ({ ...p, maritalStatus: e.target.value }))} style={inputStyle}>
                      <option value="">—</option>
                      <option value="single">Single</option>
                      <option value="married">Married</option>
                      <option value="divorced">Divorced</option>
                      <option value="widowed">Widowed</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Blood Group</div>
                    <select value={editForm.bloodGroup} onChange={(e) => setEditForm((p) => ({ ...p, bloodGroup: e.target.value }))} style={inputStyle}>
                      <option value="">Select</option>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  {[
                    ["Street", "street"],
                    ["City", "city"],
                    ["State", "state"],
                    ["Postal Code", "postalCode"],
                    ["Country", "country"],
                  ].map(([lbl, key]) => (
                    <div key={key}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{lbl}</div>
                      <input
                        value={editForm.address[key]}
                        onChange={(e) => setEditForm((p) => ({ ...p, address: { ...p.address, [key]: e.target.value } }))}
                        style={inputStyle}
                      />
                    </div>
                  ))}
                  {[
                    ["Emergency Contact Name", "name"],
                    ["Emergency Relationship", "relationship"],
                    ["Emergency Phone", "phone"],
                  ].map(([lbl, key]) => (
                    <div key={key}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{lbl}</div>
                      <input
                        value={editForm.emergencyContact[key]}
                        onChange={(e) => setEditForm((p) => ({ ...p, emergencyContact: { ...p.emergencyContact, [key]: e.target.value } }))}
                        style={inputStyle}
                      />
                    </div>
                  ))}
                </div>
              )}

              {editTab === "employment" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Designation</div>
                    <input value={editForm.designation} onChange={(e) => setEditForm((p) => ({ ...p, designation: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Department</div>
                    <select value={editForm.department} onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))} style={inputStyle}>
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Reporting Manager</div>
                    <select value={editForm.reportingManager} onChange={(e) => setEditForm((p) => ({ ...p, reportingManager: e.target.value }))} style={inputStyle}>
                      <option value="">No Reporting Manager</option>
                      {managers
                        .filter((m) => (m._id || m.id) !== employee._id)
                        .map((m) => (
                          <option key={m._id || m.id} value={m._id || m.id}>
                            {m.fullName || `${m.firstName || ""} ${m.lastName || ""}`.trim()} ({m.employeeId})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Employment Type</div>
                    <select value={editForm.employmentType} onChange={(e) => setEditForm((p) => ({ ...p, employmentType: e.target.value }))} style={inputStyle}>
                      <option value="full-time">Full-Time</option>
                      <option value="part-time">Part-Time</option>
                      <option value="contract">Contract</option>
                      <option value="intern">Intern</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Date of Joining</div>
                    <input type="date" value={editForm.dateOfJoining} onChange={(e) => setEditForm((p) => ({ ...p, dateOfJoining: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Weekend Type</div>
                    <select value={editForm.weekendType} onChange={(e) => setEditForm((p) => ({ ...p, weekendType: e.target.value }))} style={inputStyle}>
                      <option value="sunday">Sunday Off</option>
                      <option value="saturday_sunday">Saturday &amp; Sunday Off</option>
                      <option value="none">None (All Days Working)</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Employee Category (Migrate Office ↔ Site)</div>
                    <select
                      value={editForm.employeeType}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        setEditForm((p) => ({
                          ...p,
                          employeeType: nextType,
                          weekendType: nextType === "site" ? "none" : (p.weekendType === "none" ? "sunday" : p.weekendType),
                          geoFenceGroup: nextType === "office" ? "OFFICE" : p.geoFenceGroup,
                        }));
                      }}
                      style={inputStyle}
                    >
                      <option value="office">Office Employee</option>
                      <option value="site">Site Employee</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Geo-Fence Group (Optional Reassign)</div>
                    <select
                      value={editForm.geoFenceGroup}
                      onChange={(e) => setEditForm((p) => ({ ...p, geoFenceGroup: e.target.value }))}
                      style={inputStyle}
                    >
                      <option value="">-- Keep Existing Locations --</option>
                      <option value="OFFICE">Office (Spaze Palazo)</option>
                      <option value="IHMCL">All IHMCL Plazas</option>
                      <option value="NON_IHMCL">All Non-IHMCL Sites</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Work Mode</div>
                    <select value={editForm.workMode} onChange={(e) => setEditForm((p) => ({ ...p, workMode: e.target.value }))} style={inputStyle}>
                      <option value="on-site">On-site</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="remote">Remote</option>
                    </select>
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Work Location</div>
                    <input value={editForm.workLocation} onChange={(e) => setEditForm((p) => ({ ...p, workLocation: e.target.value }))} style={inputStyle} />
                  </div>
                  {(editForm.employeeType === "site" ||
                    employee.employeeType === "site" ||
                    employee.client) && (
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Client</div>
                      <input
                        value={editForm.client}
                        onChange={(e) => setEditForm((p) => ({ ...p, client: e.target.value }))}
                        placeholder="Client name"
                        style={inputStyle}
                      />
                    </div>
                  )}
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Notice Period (Days)</div>
                    <input type="number" value={editForm.noticePeriodDays} onChange={(e) => setEditForm((p) => ({ ...p, noticePeriodDays: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Probation (Months)</div>
                    <input type="number" value={editForm.probationPeriodMonths} onChange={(e) => setEditForm((p) => ({ ...p, probationPeriodMonths: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Account Status</div>
                    <select value={editForm.isActive ? "true" : "false"} onChange={(e) => setEditForm((p) => ({ ...p, isActive: e.target.value === "true" }))} style={inputStyle}>
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </div>
                </div>
              )}

              {editTab === "salary" && (() => {
                const s = editForm.salary;
                const basic = Number(s.basic) || 0;
                const hra = Number(s.hra) || 0;
                const med = Number(s.medicalConveyance) || 0;
                const conv = Number(s.conveyanceAllowance) || 0;
                const spec = Number(s.specialAllowance) || 0;
                const gross = basic + hra + med + conv + spec;
                const epf = round2(Math.min(basic, 15000) * 0.12);
                const ben = round2(gross * 0.01);
                const ctc = gross + epf;
                const net = Math.max(0, gross - epf - ben);
                return (
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                      {[
                        ["Basic Salary", "basic"],
                        ["HRA", "hra"],
                        ["Medical Conveyance", "medicalConveyance"],
                        ["Conveyance Allowance", "conveyanceAllowance"],
                        ["Special Allowance", "specialAllowance"],
                        ["Gratuity", "gratuity"],
                      ].map(([lbl, key]) => (
                        <div key={key}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{lbl}</div>
                          <input
                            type="number"
                            min="0"
                            value={s[key]}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, salary: { ...p.salary, [key]: e.target.value } }))
                            }
                            style={inputStyle}
                          />
                        </div>
                      ))}
                    </div>
                    <div style={{ padding: 14, borderRadius: 10, background: "#F8FAFC", border: "1px solid #E2E8F0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
                      <InfoField label="Gross Salary (A)" value={fmtCurrency(gross, currency)} />
                      <InfoField label="Employer EPF (B)" value={fmtCurrency(epf, currency)} />
                      <InfoField label="CTC (A+B)" value={fmtCurrency(ctc, currency)} />
                      <InfoField label="Employee EPF (C)" value={fmtCurrency(epf, currency)} />
                      <InfoField label="Benevolent Fund (D)" value={fmtCurrency(ben, currency)} />
                      <InfoField label="Net Payable (A-(C+D))" value={fmtCurrency(net, currency)} />
                    </div>
                  </div>
                );
              })()}

              {editTab === "statutory" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                  {[
                    ["PAN Number", "panNumber"],
                    ["Aadhaar Number", "aadhaarNumber"],
                    ["PF Number", "pfNumber"],
                    ["UAN Number", "uanNumber"],
                    ["ESIC Number", "esicNumber"],
                  ].map(([lbl, key]) => (
                    <div key={key}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{lbl}</div>
                      <input value={editForm[key]} onChange={(e) => setEditForm((p) => ({ ...p, [key]: e.target.value }))} style={inputStyle} />
                    </div>
                  ))}
                  {[
                    ["Bank Name", "bankName"],
                    ["Account Holder Name", "accountHolderName"],
                    ["Account Number", "accountNumber"],
                    ["IFSC Code", "ifscCode"],
                    ["Branch Name", "branchName"],
                  ].map(([lbl, key]) => (
                    <div key={key}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{lbl}</div>
                      <input
                        value={editForm.bankDetails[key]}
                        onChange={(e) => setEditForm((p) => ({ ...p, bankDetails: { ...p.bankDetails, [key]: e.target.value } }))}
                        style={inputStyle}
                      />
                    </div>
                  ))}
                </div>
              )}

              {editTab === "experience" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Highest Qualification</div>
                      <input
                        value={editForm.highestQualification}
                        onChange={(e) => setEditForm((p) => ({ ...p, highestQualification: e.target.value }))}
                        placeholder="e.g. B.Tech, MBA"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Total Experience (Years)</div>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={editForm.totalExperienceYears}
                        onChange={(e) => setEditForm((p) => ({ ...p, totalExperienceYears: e.target.value }))}
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 6, borderTop: "1px solid #E2E8F0" }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#0F172A" }}>Previous Work Experience</div>
                      <div style={{ fontSize: 11.5, color: "#64748B" }}>Optional — add, edit, or remove past roles.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditForm((p) => ({
                          ...p,
                          workExperience: [
                            ...(p.workExperience || []),
                            { companyName: "", designation: "", fromDate: "", toDate: "", location: "", description: "" },
                          ],
                        }))
                      }
                      style={{ ...btnPrimary, padding: "6px 12px", fontSize: 12, display: "inline-flex", alignItems: "center", gap: 5 }}
                    >
                      <Plus size={14} /> Add Experience
                    </button>
                  </div>

                  {(!editForm.workExperience || editForm.workExperience.length === 0) ? (
                    <div style={{ padding: 16, borderRadius: 10, background: "#F8FAFC", border: "1px dashed #CBD5E1", fontSize: 12.5, color: "#64748B", textAlign: "center" }}>
                      No previous work experience added yet. Click "Add Experience" to add one.
                    </div>
                  ) : (
                    editForm.workExperience.map((exp, idx) => (
                      <div key={idx} style={{ padding: 14, borderRadius: 12, background: "#F8FAFC", border: "1px solid #E2E8F0", display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 12, fontWeight: 800, color: "#334155" }}>Experience #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm((p) => ({
                                ...p,
                                workExperience: p.workExperience.filter((_, i) => i !== idx),
                              }))
                            }
                            style={{ ...btnGhost, padding: "4px 8px", fontSize: 11.5, color: "#DC2626", display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Company Name</div>
                            <input
                              value={exp.companyName}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  workExperience: p.workExperience.map((item, i) => (i === idx ? { ...item, companyName: e.target.value } : item)),
                                }))
                              }
                              placeholder="e.g. Acme Corp"
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Designation / Role</div>
                            <input
                              value={exp.designation}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  workExperience: p.workExperience.map((item, i) => (i === idx ? { ...item, designation: e.target.value } : item)),
                                }))
                              }
                              placeholder="e.g. Software Engineer"
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>From Date</div>
                            <input
                              type="date"
                              value={exp.fromDate}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  workExperience: p.workExperience.map((item, i) => (i === idx ? { ...item, fromDate: e.target.value } : item)),
                                }))
                              }
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>To Date</div>
                            <input
                              type="date"
                              value={exp.toDate}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  workExperience: p.workExperience.map((item, i) => (i === idx ? { ...item, toDate: e.target.value } : item)),
                                }))
                              }
                              style={inputStyle}
                            />
                          </div>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Location</div>
                            <input
                              value={exp.location}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  workExperience: p.workExperience.map((item, i) => (i === idx ? { ...item, location: e.target.value } : item)),
                                }))
                              }
                              placeholder="e.g. Bengaluru"
                              style={inputStyle}
                            />
                          </div>
                          <div style={{ gridColumn: "1 / -1" }}>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 4 }}>Responsibilities / Notes</div>
                            <input
                              value={exp.description}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  workExperience: p.workExperience.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item)),
                                }))
                              }
                              placeholder="Key responsibilities or achievements"
                              style={inputStyle}
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div style={{ padding: "14px 22px", borderTop: "1px solid #E2E8F0", display: "flex", justifyContent: "flex-end", gap: 10, background: "#F8FAFC" }}>
              <button onClick={() => setEditOpen(false)} disabled={savingEdit} style={btnGhost}>
                Cancel
              </button>
              <button onClick={handleSaveEdit} disabled={savingEdit} style={{ ...btnPrimary, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Save size={14} /> {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
