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
} from "lucide-react";
import { EmployeesApi, AuthApi } from "../api";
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
                    <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 800 }}>Reporting Manager</h3>
                    <div style={{ padding: 14, borderRadius: 10, background: "#F8FAFC", border: "1px solid #E2E8F0", marginBottom: 14 }}>
                      <div style={{ fontSize: 11, color: "#64748B", fontWeight: 600 }}>Current Reporting Manager</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginTop: 3 }}>
                        {employee.reportingManager?.fullName || "Not assigned"}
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
                            .map((m) => (
                              <option key={m._id || m.id} value={m.employeeId || m.id}>
                                {m.fullName} · {m.designation || m.role} ({m.employeeId})
                              </option>
                            ))}
                        </select>
                      </div>
                      <button
                        onClick={handleAssignManager}
                        disabled={!selectedManagerId || actionBusy === "assign"}
                        style={{ ...btnPrimary, opacity: !selectedManagerId ? 0.6 : 1 }}
                      >
                        {actionBusy === "assign" ? "Assigning..." : "Assign Manager"}
                      </button>
                    </div>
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
          </div>
        )
      )}
    </div>
  );
}
