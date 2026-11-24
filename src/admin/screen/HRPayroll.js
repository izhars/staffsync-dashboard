// src/pages/HRPayroll.js
import React, { useState, useEffect, useContext, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { AdminContext, normalizeRole, ROLE_LABELS } from '../context/AdminContext';
import payrollApi from "../api/payrollApi";
import EmployeesApi from "../api/EmployeesApi";
import DepartmentsApi from "../api/DepartmentsApi";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  wallet: ["M21 12V7H5a2 2 0 010-4h14v4", "M3 5v14a2 2 0 002 2h16v-5", "M18 12a2 2 0 000 4h4v-4z"],
  clipboard: ["M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", "M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  settings: ["M12 15a3 3 0 100-6 3 3 0 000 6z", "M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  plus: ["M12 5v14", "M5 12h14"],
  download: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  creditCard: ["M21 4H3a2 2 0 00-2 2v12a2 2 0 002 2h18a2 2 0 002-2V6a2 2 0 00-2-2z", "M1 10h22"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  undo: ["M3 7v6h6", "M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

const getMonthName = (m) => MONTHS[m - 1] || '';

const formatCurrency = (amount) => {
  if (amount === undefined || amount === null) return "0.00";
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(amount);
};

const statusTone = (status) => ({
  draft: 'amber', approved: 'blue', processed: 'purple', paid: 'green',
}[status] || 'slate');

const statusLabel = (status) => ({
  draft: 'Draft', approved: 'Approved', processed: 'Processed', paid: 'Paid',
}[status] || status);

const toNum = (v) => (v === "" || v === null || v === undefined ? 0 : Number(v) || 0);

const EMPTY_FORM = {
  employeeId: "",
  month: (new Date().getMonth() + 1).toString(),
  year: new Date().getFullYear().toString(),
  bonus: 0, overtime: 0, otherEarnings: 0,
  insurance: 0, advance: 0, otherDeductions: 0,
};

// ─── CSV helpers ───────────────────────────────────────────────────────────
const CSV_HEADERS = [
  "Employee ID", "Employee Name", "Department", "Month", "Year",
  "Basic Salary", "HRA", "Transport", "Medical", "Conveyance", "Special",
  "Bonus", "Overtime", "Other Earnings", "Employer EPF",
  "PF", "Benevolent Fund", "Gratuity", "Tax", "PT", "Insurance", "Advance", "Other Deductions",
  "Gross", "Total Earnings", "Total Deductions", "Reimbursements", "Net Salary", "Status"
];

const getPayrollCSVRow = (p) => [
  p.employee?.employeeId || "",
  `${p.employee?.firstName || ""} ${p.employee?.lastName || ""}`.trim(),
  p.employee?.department || "",
  getMonthName(p.month), p.year,
  formatCurrency(p.earnings?.basicSalary || 0),
  formatCurrency(p.earnings?.hra || 0),
  formatCurrency(p.earnings?.transport || 0),
  formatCurrency(p.earnings?.medical || 0),
  formatCurrency(p.earnings?.conveyance || 0),
  formatCurrency(p.earnings?.specialAllowance || 0),
  formatCurrency(p.earnings?.bonus || 0),
  formatCurrency(p.earnings?.overtime || 0),
  formatCurrency(p.earnings?.other || 0),
  formatCurrency(p.earnings?.employerEPF || 0),
  formatCurrency(p.deductions?.pf || 0),
  formatCurrency(p.deductions?.benevolentFund || 0),
  formatCurrency(p.deductions?.gratuity || 0),
  formatCurrency(p.deductions?.tax || 0),
  formatCurrency(p.deductions?.pt || 0),
  formatCurrency(p.deductions?.insurance || 0),
  formatCurrency(p.deductions?.advance || 0),
  formatCurrency(p.deductions?.other || 0),
  formatCurrency(p.earnings?.grossSalary || 0),
  formatCurrency(p.earnings?.total || 0),
  formatCurrency(p.deductions?.total || 0),
  formatCurrency(p.reimbursements?.totalAmount || 0),
  formatCurrency(p.netSalary || 0),
  p.status,
];

// ─── Main Component ─────────────────────────────────────────────────────────
const HRPayroll = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status') || '';

  const role = useMemo(() => normalizeRole(admin?.role), [admin?.role]);
  const isSuperAdmin = role === 'superadmin';
  const isFinance = role === 'finance';
  const isHR = ['hr', 'hr_admin'].includes(role);

  // Separation of duties:
  // canHr: only Super Admin and HR Admin can generate draft payroll, edit draft earnings/deductions, or approve draft payroll.
  const canHr = isHR || isSuperAdmin;
  // canFinance: only Super Admin and Finance Manager can process approved payroll and mark as paid/disburse funds.
  const canFinance = isFinance || isSuperAdmin;

  const [payrolls, setPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  // Summary & Reports Modal state
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [reportsData, setReportsData] = useState(null);
  const [summaryTab, setSummaryTab] = useState("overview"); // "overview" | "annual" | "departments"

  const [filters, setFilters] = useState({
    month: "",
    year: new Date().getFullYear().toString(),
    status: urlStatus,
    department: "",
    employeeId: "",
    search: "",
  });

  const [form, setForm] = useState(EMPTY_FORM);
  const [editForm, setEditForm] = useState({
    earnings: {}, deductions: {},
  });
  const [paymentForm, setPaymentForm] = useState({
    paymentMethod: "bank-transfer", transactionId: "",
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Synchronize URL search params if changed from outside
  useEffect(() => {
    if (urlStatus && urlStatus !== filters.status) {
      setFilters(p => ({ ...p, status: urlStatus }));
    }
  }, [urlStatus]);

  // ─── Fetch payrolls ───────────────────────────────────────────────────────
  const fetchPayrolls = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = {};
    if (filters.month) params.month = filters.month;
    if (filters.year) params.year = filters.year;
    if (filters.status) params.status = filters.status;
    if (filters.department) params.department = filters.department;
    if (filters.employeeId) params.employeeId = filters.employeeId;

    const result = await payrollApi.getAllPayrolls(params);
    const body = result?.data ?? result;
    if (body?.success) {
      setPayrolls(body.payrolls || []);
    } else {
      setError(body?.message || "Failed to fetch payrolls");
    }
    setLoading(false);
  }, [filters.month, filters.year, filters.status, filters.department, filters.employeeId]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      setEmployees(res?.employees || []);
    } catch (e) {
      console.error("Failed to fetch employees:", e);
    }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await DepartmentsApi.getAll(true);
      setDepartments(res?.departments || []);
    } catch (e) {
      console.error("Failed to fetch departments:", e);
    }
  }, []);

  useEffect(() => { fetchPayrolls(); }, [fetchPayrolls]);
  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { fetchDepartments(); }, [fetchDepartments]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchPayrolls();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Fetch Summary & Reports ──────────────────────────────────────────────
  const handleOpenSummary = async () => {
    setShowSummaryModal(true);
    setSummaryLoading(true);
    try {
      const [sumRes, repRes] = await Promise.all([
        payrollApi.getPayrollSummary({ year: filters.year, department: filters.department }),
        payrollApi.getPayrollReports({ year: filters.year || new Date().getFullYear().toString() }),
      ]);
      const sumBody = sumRes?.data ?? sumRes;
      const repBody = repRes?.data ?? repRes;
      if (sumBody?.success) setSummaryData(sumBody.summary);
      if (repBody?.success) setReportsData(repBody);
    } catch (err) {
      console.error("Failed to load payroll summary/reports:", err);
    } finally {
      setSummaryLoading(false);
    }
  };

  // ─── Derived stats + filter ───────────────────────────────────────────────
  const stats = useMemo(() => {
    return payrolls.reduce((acc, p) => {
      acc.total++;
      acc[p.status] = (acc[p.status] || 0) + 1;
      acc.totalAmount += p.netSalary || 0;
      acc.totalReimb += p.reimbursements?.totalAmount || 0;
      return acc;
    }, {
      total: 0, draft: 0, approved: 0, processed: 0, paid: 0,
      totalAmount: 0, totalReimb: 0,
    });
  }, [payrolls]);

  const filteredPayrolls = useMemo(() => {
    let f = [...payrolls];
    if (filters.month) f = f.filter(p => p.month.toString() === filters.month);
    if (filters.year) f = f.filter(p => p.year.toString() === filters.year);
    if (filters.status) f = f.filter(p => p.status === filters.status);
    if (filters.department) {
      f = f.filter(p => {
        const d = p.employee?.department;
        return d === filters.department || (typeof d === 'object' && d?._id === filters.department);
      });
    }
    if (filters.employeeId) f = f.filter(p => p.employee?._id === filters.employeeId);
    if (filters.search) {
      const q = filters.search.toLowerCase();
      f = f.filter(p =>
        (p.employee?.firstName?.toLowerCase() || '').includes(q) ||
        (p.employee?.lastName?.toLowerCase() || '').includes(q) ||
        (p.employee?.employeeId?.toLowerCase() || '').includes(q) ||
        (p._id?.toLowerCase() || '').includes(q)
      );
    }
    return f;
  }, [payrolls, filters]);

  const hasActiveFilters = filters.month || filters.status || filters.department || filters.employeeId || filters.search;
  const resetFilters = () => {
    setFilters({
      month: "", year: new Date().getFullYear().toString(),
      status: "", department: "", employeeId: "", search: "",
    });
    setSearchParams({});
  };

  const handleSelectStatusTab = (statusKey) => {
    setFilters(p => ({ ...p, status: statusKey }));
    if (statusKey) {
      setSearchParams({ status: statusKey });
    } else {
      setSearchParams({});
    }
  };

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleGeneratePayroll = async () => {
    if (!form.employeeId) { setError("Please select an employee"); return; }
    const month = Number(form.month);
    const year = Number(form.year);
    if (!month || !year) { setError("Please select month and year"); return; }

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    if (year > currentYear || (year === currentYear && month >= currentMonth)) {
      setError(
        month === currentMonth && year === currentYear
          ? `Cannot generate payroll for the current month (${MONTHS[month - 1]} ${year}). Wait until the month ends.`
          : `Cannot generate payroll for a future period (${MONTHS[month - 1]} ${year}).`
      );
      return;
    }

    setActionLoading(true);
    setError(null);

    const payload = {
      employeeId: form.employeeId,
      month,
      year,
      bonus: toNum(form.bonus),
      overtime: toNum(form.overtime),
      otherEarnings: toNum(form.otherEarnings),
      insurance: toNum(form.insurance),
      advance: toNum(form.advance),
      otherDeductions: toNum(form.otherDeductions),
    };

    try {
      const result = await payrollApi.generatePayroll(payload);
      if (result?.success) {
        setShowGenerateModal(false);
        setForm(EMPTY_FORM);
        setSuccess("Payroll generated successfully!");
        setTimeout(() => setSuccess(null), 3000);
        fetchPayrolls();
      } else {
        setError(result?.message || "Failed to generate payroll");
      }
    } catch (err) {
      setError(err?.message || "Failed to generate payroll");
    } finally {
      setActionLoading(false);
    }
  };

  // Approve with irreversible warning (reimbursements get auto-attached)
  const handleApprovePayroll = async (id) => {
    const target = payrolls.find(p => p._id === id);
    const netNow = target?.netSalary || 0;
    const reimbNow = target?.reimbursements?.totalAmount || 0;

    const msg =
      `Approve this payroll for ₹${formatCurrency(netNow)}?\n\n` +
      `Note: any pending payroll-scheduled reimbursements for this employee & period ` +
      `will be attached automatically at approval time. ` +
      `The final paid amount may be higher than shown${reimbNow > 0 ? ` (currently ₹${formatCurrency(reimbNow)} already linked)` : ''}.\n\n` +
      `After approval, this payroll moves to the Finance Manager queue for processing and disbursement.\n\n` +
      `Continue?`;

    if (!window.confirm(msg)) return;

    setActionLoading(true); setError(null);
    try {
      const result = await payrollApi.approvePayroll(id);
      const body = result?.data ?? result;
      if (body?.success) {
        setSuccess("Payroll approved successfully! Moved to Finance review queue.");
        setTimeout(() => setSuccess(null), 3000);
        fetchPayrolls();
      } else {
        setError(body?.message || "Failed to approve payroll");
      }
    } catch (err) {
      setError(err?.message || "Failed to approve payroll");
    } finally {
      setActionLoading(false);
    }
  };

  const handleProcessPayroll = async (id) => {
    setActionLoading(true); setError(null);
    try {
      const result = await payrollApi.processPayroll(id);
      const body = result?.data ?? result;
      if (body?.success) {
        setSuccess("Payroll processed successfully! Ready for disbursement.");
        setTimeout(() => setSuccess(null), 3000);
        fetchPayrolls();
      } else {
        setError(body?.message || "Failed to process payroll");
      }
    } catch (err) {
      setError(err?.message || "Failed to process payroll");
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    if (!paymentForm.transactionId) { setError("Please enter transaction ID"); return; }
    setActionLoading(true); setError(null);
    try {
      const payload = {
        paymentMethod: paymentForm.paymentMethod,
        transactionId: paymentForm.transactionId,
      };
      const result = await payrollApi.markAsPaid(selectedPayroll._id, payload);
      const body = result?.data ?? result;
      if (body?.success) {
        setShowPaymentModal(false);
        setPaymentForm({ paymentMethod: "bank-transfer", transactionId: "" });
        setSuccess("Payroll marked as paid! Linked reimbursements have been settled.");
        setTimeout(() => setSuccess(null), 4000);
        fetchPayrolls();
      } else {
        setError(body?.message || "Failed to mark as paid");
      }
    } catch (err) {
      setError(err?.message || "Failed to mark as paid");
    } finally {
      setActionLoading(false);
    }
  };

  // Return to Draft
  const handleOpenReturnToDraft = (payroll) => {
    setSelectedPayroll(payroll);
    setReturnReason("");
    setShowReturnModal(true);
  };

  const handleConfirmReturnToDraft = async () => {
    if (!selectedPayroll) return;
    setActionLoading(true); setError(null);
    try {
      const result = await payrollApi.returnPayrollToDraft(selectedPayroll._id, {
        reason: returnReason || "Returned for revision by Finance / HR",
      });
      const body = result?.data ?? result;
      if (body?.success) {
        setShowReturnModal(false);
        setShowDetailsModal(false);
        setReturnReason("");
        setSuccess("Payroll returned to draft! Linked reimbursements reset to pending.");
        setTimeout(() => setSuccess(null), 4000);
        fetchPayrolls();
      } else {
        setError(body?.message || "Failed to return payroll to draft");
      }
    } catch (err) {
      setError(err?.message || "Failed to return payroll to draft");
    } finally {
      setActionLoading(false);
    }
  };

  // Open edit modal — pre-fill from selected payroll
  const handleOpenEdit = (payroll) => {
    setSelectedPayroll(payroll);
    setEditForm({
      earnings: {
        bonus: payroll.earnings?.bonus || 0,
        overtime: payroll.earnings?.overtime || 0,
        other: payroll.earnings?.other || 0,
        medical: payroll.earnings?.medical || 0,
        conveyance: payroll.earnings?.conveyance || 0,
        specialAllowance: payroll.earnings?.specialAllowance || 0,
      },
      deductions: {
        pf: payroll.deductions?.pf || 0,
        benevolentFund: payroll.deductions?.benevolentFund || 0,
        gratuity: payroll.deductions?.gratuity || 0,
        tax: payroll.deductions?.tax || 0,
        pt: payroll.deductions?.pt || 0,
        insurance: payroll.deductions?.insurance || 0,
        advance: payroll.deductions?.advance || 0,
        other: payroll.deductions?.other || 0,
      },
    });
    setShowEditModal(true);
  };

  const handleUpdatePayroll = async () => {
    setActionLoading(true); setError(null);
    const payload = {
      earnings: Object.fromEntries(
        Object.entries(editForm.earnings).map(([k, v]) => [k, toNum(v)])
      ),
      deductions: Object.fromEntries(
        Object.entries(editForm.deductions).map(([k, v]) => [k, toNum(v)])
      ),
    };
    try {
      const result = await payrollApi.updatePayroll(selectedPayroll._id, payload);
      const body = result?.data ?? result;
      if (body?.success) {
        setShowEditModal(false);
        setSuccess("Payroll updated successfully!");
        setTimeout(() => setSuccess(null), 3000);
        fetchPayrolls();
      } else {
        setError(body?.message || "Failed to update payroll");
      }
    } catch (err) {
      setError(err?.message || "Failed to update payroll");
    } finally {
      setActionLoading(false);
    }
  };

  // ─── CSV Export ───────────────────────────────────────────────────────────
  const exportToCSV = () => {
    const rows = filteredPayrolls.map(getPayrollCSVRow);
    const csv = [CSV_HEADERS.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadSingleCSV = (payroll) => {
    const row = getPayrollCSVRow(payroll);
    const csv = [CSV_HEADERS.join(","), row.join(",")].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const empId = payroll.employee?.employeeId || 'employee';
    a.download = `payroll-${empId}-${payroll.month}-${payroll.year}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  // ─── Guards ───────────────────────────────────────────────────────────────
  if (adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={30} />
      </div>
    );
  }

  if (!admin || !admin.role || !(canHr || canFinance)) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: "center", border: "0.5px solid #f3f4f6", maxWidth: 360 }}>
          <IconChip tone="red" size={44}>
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>
            Payroll access is reserved for Finance Managers, HR Administrators, and Super Admins.
          </p>
        </div>
      </div>
    );
  }

  // ─── Header titles & Badges ───────────────────────────────────────────────
  const pageTitle = isFinance
    ? "Payroll & Disbursements"
    : isHR
      ? "Payroll Management"
      : "Payroll & Financial Administration";

  const pageSubtitle = isFinance
    ? "Finance Manager Portal — Review approved payrolls, process batches, and execute disbursements"
    : isHR
      ? "HR Admin Portal — Generate monthly drafts, adjust earnings & deductions, and approve payrolls"
      : "Full administrative oversight of HR payroll drafting and Finance disbursement execution";

  const portalBadge = isFinance
    ? { tone: "purple", label: "Finance Manager Portal" }
    : isHR
      ? { tone: "blue", label: "HR Admin Portal" }
      : { tone: "amber", label: "Super Admin Overseer" };

  const months = MONTHS.map((label, i) => ({ value: i + 1, label }));
  const years = Array.from({ length: 5 }, (_, i) => {
    const y = new Date().getFullYear() - i;
    return { value: y, label: y.toString() };
  });

  const metrics = [
    { label: 'Total payrolls', value: stats.total, icon: Icons.clipboard, tone: 'blue', trend: 'All records', sub: 'Historical total' },
    { label: 'Draft', value: stats.draft, icon: Icons.edit, tone: 'amber', trend: 'HR Queue', sub: 'Awaiting HR approval' },
    { label: 'Approved', value: stats.approved, icon: Icons.check, tone: 'blue', trend: 'Finance Queue', sub: 'Ready for processing' },
    { label: 'Processed', value: stats.processed, icon: Icons.settings, tone: 'purple', trend: 'Payout Ready', sub: 'Ready for disbursement' },
    { label: 'Paid & Settled', value: stats.paid, icon: Icons.check, tone: 'green', trend: 'Completed', sub: 'Disbursed to staff' },
    { label: 'Total net', value: `₹${formatCurrency(stats.totalAmount)}`, icon: Icons.wallet, tone: 'blue', trend: 'Net payout', sub: 'Includes reimbursements' },
    { label: 'Reimbursements', value: `₹${formatCurrency(stats.totalReimb)}`, icon: Icons.wallet, tone: 'purple', trend: 'Embedded', sub: 'Attached to payrolls' },
  ];

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky header ── */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: PAGE_BG, padding: '12px 12px 0' }}>
        <div style={{
          background: CARD_BG, border: '0.5px solid #f3f4f6', borderRadius: 14,
          boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
        }}>
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone={portalBadge.tone} size={28}>
                <Icon d={Icons.wallet} size={14} color={COLORS[portalBadge.tone]?.text || PRIMARY} />
              </IconChip>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29' }}>{pageTitle}</span>
                  <Badge tone={portalBadge.tone}>{portalBadge.label}</Badge>
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>{pageSubtitle}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleOpenSummary}
              >
                <Icon d={Icons.chart} size={13} color={PRIMARY} />
                Summary & Reports
              </button>

              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>

              {canHr && (
                <button
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setShowGenerateModal(true)}
                >
                  <Icon d={Icons.plus} size={12} color="#fff" />
                  Generate payroll
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Role Responsibility Info Banner ── */}
        <div style={{
          background: isFinance ? COLORS.purple.bg : COLORS.blue.bg,
          border: `0.5px solid ${isFinance ? COLORS.purple.border : COLORS.blue.border}`,
          borderRadius: 10,
          padding: '10px 14px',
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: 12,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 15 }}>{isFinance ? "🏦" : "📋"}</span>
            <span style={{ color: isFinance ? COLORS.purple.text : COLORS.blue.text }}>
              {isFinance
                ? "As Finance Manager, your primary responsibility is reviewing approved payrolls, processing batches, and executing salary disbursements."
                : "As HR Administrator, your primary responsibility is generating monthly payroll drafts and approving them based on employee attendance records."}
            </span>
          </div>
          <span style={{ color: '#6b7280', fontSize: 11, fontFamily: mono }}>
            Role: {ROLE_LABELS[role] || role}
          </span>
        </div>

        {/* ── Notifications ─────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: COLORS.red.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', color: COLORS.green.text, cursor: 'pointer', fontSize: 16 }}>×</button>
          </Card>
        )}

        {/* ── Stats Cards ──────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 20} style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <IconChip tone={m.tone} size={32}>
                  <Icon d={m.icon} size={15} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
                {m.trend && <Badge tone={m.tone}>{m.trend}</Badge>}
              </div>
              <div style={{ fontSize: 19, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1.1, marginBottom: 3 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Status Stage Tabs ────────────────────────────────────────── */}
        <div style={{
          display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 16,
        }}>
          {[
            { key: "", label: "All Payrolls", count: stats.total, tone: "slate" },
            { key: "draft", label: "Awaiting HR Approval", count: stats.draft, tone: "amber", hint: "HR Drafts" },
            { key: "approved", label: "Ready for Processing", count: stats.approved, tone: "blue", hint: "Finance Queue" },
            { key: "processed", label: "Ready for Disbursement", count: stats.processed, tone: "purple", hint: "Payout Ready" },
            { key: "paid", label: "Paid & Settled", count: stats.paid, tone: "green", hint: "Completed" },
          ].map(tab => {
            const active = filters.status === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => handleSelectStatusTab(tab.key)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: active ? `1.5px solid ${PRIMARY}` : '0.5px solid #e5e7eb',
                  background: active ? '#fff' : '#fafbfc',
                  boxShadow: active ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  fontWeight: active ? 700 : 500,
                  color: active ? PRIMARY : '#4b5563',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  padding: '1px 6px',
                  borderRadius: 10,
                  fontSize: 11,
                  fontFamily: mono,
                  fontWeight: 700,
                  background: active ? PRIMARY : '#e5e7eb',
                  color: active ? '#fff' : '#4b5563',
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Filters Card ────────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Month</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={filters.month}
                onChange={(e) => setFilters(p => ({ ...p, month: e.target.value }))}>
                <option value="">All months</option>
                {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Year</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={filters.year}
                onChange={(e) => setFilters(p => ({ ...p, year: e.target.value }))}>
                <option value="">All years</option>
                {years.map(y => <option key={y.value} value={y.value}>{y.label}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Department</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={filters.department}
                onChange={(e) => setFilters(p => ({ ...p, department: e.target.value }))}>
                <option value="">All departments</option>
                {departments.map(dept => (
                  <option key={dept._id} value={dept._id || dept.name}>
                    {dept.name} {dept.code ? `(${dept.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Employee</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={filters.employeeId}
                onChange={(e) => setFilters(p => ({ ...p, employeeId: e.target.value }))}>
                <option value="">All employees</option>
                {employees.map(emp => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Search</label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input style={{ ...inputStyle, paddingLeft: 34 }} placeholder="Name or ID…"
                  value={filters.search} onChange={(e) => setFilters(p => ({ ...p, search: e.target.value }))} />
              </div>
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {hasActiveFilters && (
                <button className="ds-btn-ghost" style={{ ...btnGhost, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={resetFilters}>
                  <Icon d={Icons.trash} size={12} /> Clear filters
                </button>
              )}
              <button className="ds-btn-ghost" style={{ ...btnGhost, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={exportToCSV} disabled={filteredPayrolls.length === 0}>
                <Icon d={Icons.download} size={12} /> Export CSV ({filteredPayrolls.length})
              </button>
            </div>

            <span style={{ fontSize: 12, color: '#6b7280' }}>
              Showing <strong>{filteredPayrolls.length}</strong> of <strong>{payrolls.length}</strong> payrolls
            </span>
          </div>
        </Card>

        {/* ── Grid ──────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading payrolls…</p>
          </Card>
        ) : filteredPayrolls.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              {payrolls.length === 0 ? 'No payroll records yet' : 'No matching payrolls found'}
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 420, margin: '0 auto 18px' }}>
              {payrolls.length === 0
                ? (canHr ? 'Generate your first payroll to begin the approval and disbursement lifecycle.' : 'No payrolls generated yet. HR will create drafts for approval.')
                : 'Try adjusting your month, year, department, or status filters.'}
            </p>
            {payrolls.length === 0 ? (
              canHr && (
                <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setShowGenerateModal(true)}>
                  <Icon d={Icons.plus} size={12} color="#fff" /> Generate first payroll
                </button>
              )
            ) : (
              <button className="ds-btn-primary" style={btnPrimary} onClick={resetFilters}>Clear filters</button>
            )}
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
            {filteredPayrolls.map((payroll) => (
              <PayrollCard
                key={payroll._id}
                payroll={payroll}
                onViewDetails={() => { setSelectedPayroll(payroll); setShowDetailsModal(true); }}
                onApprove={() => handleApprovePayroll(payroll._id)}
                onProcess={() => handleProcessPayroll(payroll._id)}
                onPay={() => { setSelectedPayroll(payroll); setShowPaymentModal(true); }}
                onEdit={() => handleOpenEdit(payroll)}
                onReturnToDraft={() => handleOpenReturnToDraft(payroll)}
                onDownloadCSV={() => handleDownloadSingleCSV(payroll)}
                actionLoading={actionLoading}
                canHr={canHr}
                canFinance={canFinance}
              />
            ))}
          </div>
        )}
      </main>

      {/* ── Generate Payroll Modal ──────────────────────────────────── */}
      {showGenerateModal && canHr && (
        <DialogShell onClose={() => setShowGenerateModal(false)} maxWidth={560}>
          <DialogHeader title="Generate new payroll" onClose={() => setShowGenerateModal(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Employee *</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={form.employeeId}
                onChange={(e) => setForm(p => ({ ...p, employeeId: e.target.value }))}>
                <option value="">Select employee</option>
                {employees.map(emp => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId})
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Month *</label>
                <select style={{ ...inputStyle, cursor: 'pointer' }} value={form.month}
                  onChange={(e) => setForm(p => ({ ...p, month: e.target.value }))}>
                  {months.map(m => {
                    const today = new Date();
                    const currentYear = today.getFullYear();
                    const currentMonth = today.getMonth() + 1;
                    const selectedYear = Number(form.year);
                    const isBlocked =
                      selectedYear > currentYear ||
                      (selectedYear === currentYear && m.value >= currentMonth);
                    return (
                      <option key={m.value} value={m.value} disabled={isBlocked}>
                        {m.label}{isBlocked ? ' (not yet available)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Year *</label>
                <input type="number" style={inputStyle} value={form.year}
                  max={new Date().getFullYear()}
                  onChange={(e) => setForm(p => ({ ...p, year: e.target.value }))} />
              </div>
            </div>

            <div style={{
              background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}`,
              color: COLORS.amber.text, padding: '10px 12px', borderRadius: 8,
              fontSize: 12, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'flex-start',
            }}>
              <Icon d={Icons.warning} size={14} color={COLORS.amber.text} style={{ marginTop: 1 }} />
              <span>
                Payroll can only be generated for <strong>completed months</strong>.
                The current month is unavailable until it ends.
              </span>
            </div>

            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10, marginTop: 20 }}>
              Additional earnings
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {[
                { key: 'bonus', label: 'Bonus' },
                { key: 'overtime', label: 'Overtime' },
                { key: 'otherEarnings', label: 'Other' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>{f.label}</label>
                  <input type="number" style={inputStyle} value={form[f.key]}
                    onChange={(e) => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
                </div>
              ))}
            </div>

            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10, marginTop: 20 }}>
              Additional deductions
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {[
                { key: 'insurance', label: 'Insurance' },
                { key: 'advance', label: 'Advance' },
                { key: 'otherDeductions', label: 'Other' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>{f.label}</label>
                  <input type="number" style={inputStyle} value={form[f.key]}
                    onChange={(e) => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setShowGenerateModal(false)}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={handleGeneratePayroll} disabled={actionLoading}>
              {actionLoading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.plus} size={12} color="#fff" />}
              {actionLoading ? 'Generating…' : 'Generate payroll'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Return to Draft Modal ──────────────────────────────────── */}
      {showReturnModal && selectedPayroll && (
        <DialogShell onClose={() => setShowReturnModal(false)} maxWidth={480}>
          <DialogHeader title="Return payroll to draft" onClose={() => setShowReturnModal(false)} />
          <div style={{ padding: 24 }}>
            <div style={{
              background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}`,
              color: COLORS.amber.text, padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 12.5,
              display: 'flex', gap: 8, alignItems: 'flex-start',
            }}>
              <Icon d={Icons.warning} size={16} color={COLORS.amber.text} style={{ marginTop: 2 }} />
              <div>
                Returning this payroll for <strong>{selectedPayroll.employee?.firstName} {selectedPayroll.employee?.lastName}</strong> ({getMonthName(selectedPayroll.month)} {selectedPayroll.year}) will reset its status to <strong>Draft</strong>.
                Any attached reimbursements will be unlinked and returned to pending status so adjustments can be made.
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                Reason for revision / return note
              </label>
              <textarea
                style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
                placeholder="e.g., Deduction discrepancy, salary structure update needed, attendance adjustment..."
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setShowReturnModal(false)}>Cancel</button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, background: COLORS.red.text, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={handleConfirmReturnToDraft}
              disabled={actionLoading}
            >
              {actionLoading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.undo} size={12} color="#fff" />}
              {actionLoading ? 'Returning…' : 'Confirm return to draft'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Summary & Reports Modal ──────────────────────────────────── */}
      {showSummaryModal && (
        <DialogShell onClose={() => setShowSummaryModal(false)} maxWidth={860}>
          <DialogHeader title={`Payroll Summary & Annual Reports (${filters.year || new Date().getFullYear()})`} onClose={() => setShowSummaryModal(false)} />
          <div style={{ padding: 24, maxHeight: '72vh', overflowY: 'auto' }}>
            {summaryLoading ? (
              <div style={{ textAlign: 'center', padding: 50 }}>
                <Spinner size={32} />
                <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Aggregating payroll financials…</p>
              </div>
            ) : (
              <div>
                {/* Modal Subtabs */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '0.5px solid #e5e7eb', paddingBottom: 10 }}>
                  <button
                    onClick={() => setSummaryTab("overview")}
                    style={{
                      padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer',
                      fontSize: 12.5, fontWeight: 600,
                      background: summaryTab === "overview" ? PRIMARY : '#f3f4f6',
                      color: summaryTab === "overview" ? '#fff' : '#4b5563',
                    }}
                  >
                    Overview & Payouts
                  </button>
                  <button
                    onClick={() => setSummaryTab("annual")}
                    style={{
                      padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer',
                      fontSize: 12.5, fontWeight: 600,
                      background: summaryTab === "annual" ? PRIMARY : '#f3f4f6',
                      color: summaryTab === "annual" ? '#fff' : '#4b5563',
                    }}
                  >
                    Annual Month-by-Month Trend
                  </button>
                  <button
                    onClick={() => setSummaryTab("departments")}
                    style={{
                      padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer',
                      fontSize: 12.5, fontWeight: 600,
                      background: summaryTab === "departments" ? PRIMARY : '#f3f4f6',
                      color: summaryTab === "departments" ? '#fff' : '#4b5563',
                    }}
                  >
                    Department Cost Breakdown
                  </button>
                </div>

                {summaryTab === "overview" && summaryData && (
                  <div>
                    {/* Top Totals Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
                      <div style={{ padding: 14, borderRadius: 10, background: '#f8fafc', border: '0.5px solid #e2e8f0' }}>
                        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Total Net Outflow</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: PRIMARY, fontFamily: mono, marginTop: 4 }}>
                          ₹{formatCurrency(summaryData.totals?.net)}
                        </div>
                      </div>
                      <div style={{ padding: 14, borderRadius: 10, background: COLORS.green.bg, border: `0.5px solid ${COLORS.green.border}` }}>
                        <div style={{ fontSize: 11, color: COLORS.green.text, fontWeight: 600 }}>Paid & Disbursed</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.green.text, fontFamily: mono, marginTop: 4 }}>
                          ₹{formatCurrency(summaryData.totals?.paidAmount)}
                        </div>
                      </div>
                      <div style={{ padding: 14, borderRadius: 10, background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}` }}>
                        <div style={{ fontSize: 11, color: COLORS.amber.text, fontWeight: 600 }}>Pending Disbursement</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.amber.text, fontFamily: mono, marginTop: 4 }}>
                          ₹{formatCurrency(summaryData.totals?.pendingAmount)}
                        </div>
                      </div>
                      <div style={{ padding: 14, borderRadius: 10, background: COLORS.purple.bg, border: `0.5px solid ${COLORS.purple.border}` }}>
                        <div style={{ fontSize: 11, color: COLORS.purple.text, fontWeight: 600 }}>Total Reimbursements</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.purple.text, fontFamily: mono, marginTop: 4 }}>
                          ₹{formatCurrency(summaryData.totals?.reimbursements)}
                        </div>
                      </div>
                    </div>

                    {/* Breakdown Strip */}
                    <div style={{ padding: 16, borderRadius: 10, background: '#fafbfc', border: '0.5px solid #e5e7eb', marginBottom: 20 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1d29', marginBottom: 10 }}>Financial Components</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, fontSize: 12 }}>
                        <div>
                          <span style={{ color: '#6b7280' }}>Total Gross Earnings:</span>
                          <div style={{ fontWeight: 600, color: '#1a1d29', fontFamily: mono, marginTop: 2 }}>
                            ₹{formatCurrency(summaryData.totals?.gross)}
                          </div>
                        </div>
                        <div>
                          <span style={{ color: '#6b7280' }}>Total Deductions (PF/Tax):</span>
                          <div style={{ fontWeight: 600, color: COLORS.red.text, fontFamily: mono, marginTop: 2 }}>
                            ₹{formatCurrency(summaryData.totals?.deductions)}
                          </div>
                        </div>
                        <div>
                          <span style={{ color: '#6b7280' }}>Total Processed Records:</span>
                          <div style={{ fontWeight: 600, color: '#1a1d29', fontFamily: mono, marginTop: 2 }}>
                            {summaryData.counts?.total || 0}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Payment Methods */}
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1d29', marginBottom: 10 }}>Settlement Channels</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                        {Object.entries(summaryData.paymentMethods || {}).map(([method, data]) => (
                          <div key={method} style={{ padding: 12, borderRadius: 8, background: '#fff', border: '0.5px solid #e5e7eb' }}>
                            <div style={{ fontSize: 11.5, fontWeight: 600, textTransform: 'capitalize', color: '#374151' }}>
                              {method.replace('-', ' ')}
                            </div>
                            <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1d29', fontFamily: mono, marginTop: 3 }}>
                              ₹{formatCurrency(data.amount)}
                            </div>
                            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                              {data.count} transaction{data.count === 1 ? '' : 's'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {summaryTab === "annual" && reportsData && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1d29', marginBottom: 12 }}>
                      Monthly Payout Performance ({reportsData.year})
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Month</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Records</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Gross</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Deductions</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Reimb.</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Net Salary</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Paid</th>
                            <th style={{ padding: '8px 10px', fontWeight: 600, color: '#64748b' }}>Pending</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportsData.reports?.map(r => (
                            <tr key={r.month} style={{ borderBottom: '0.5px solid #f1f5f9' }}>
                              <td style={{ padding: '8px 10px', fontWeight: 600, color: '#1a1d29' }}>{r.monthName}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono }}>{r.count}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono }}>₹{formatCurrency(r.totalGross)}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono, color: COLORS.red.text }}>₹{formatCurrency(r.totalDeductions)}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono, color: COLORS.purple.text }}>₹{formatCurrency(r.totalReimbursements)}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono, fontWeight: 600 }}>₹{formatCurrency(r.totalNet)}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono, color: COLORS.green.text, fontWeight: 600 }}>₹{formatCurrency(r.totalPaid)}</td>
                              <td style={{ padding: '8px 10px', fontFamily: mono, color: COLORS.amber.text }}>₹{formatCurrency(r.totalPending)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {summaryTab === "departments" && summaryData && (
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#1a1d29', marginBottom: 12 }}>
                      Department Cost Distribution
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {Object.entries(summaryData.departments || {}).map(([deptName, d]) => (
                        <div key={deptName} style={{ padding: 14, borderRadius: 8, background: '#fafbfc', border: '0.5px solid #f1f5f9' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontSize: 13, fontWeight: 700, color: '#1a1d29' }}>{deptName}</span>
                            <span style={{ fontSize: 14, fontWeight: 700, color: PRIMARY, fontFamily: mono }}>
                              ₹{formatCurrency(d.net)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 16, fontSize: 11.5, color: '#6b7280' }}>
                            <span>Payrolls: <strong>{d.count}</strong></span>
                            <span>Gross: <strong style={{ fontFamily: mono }}>₹{formatCurrency(d.gross)}</strong></span>
                            <span>Deductions: <strong style={{ fontFamily: mono, color: COLORS.red.text }}>₹{formatCurrency(d.deductions)}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <button className="ds-btn-primary" style={btnPrimary} onClick={() => setShowSummaryModal(false)}>Close</button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Details Modal ─────────────────────────────────────────── */}
      {showDetailsModal && selectedPayroll && (
        <DialogShell onClose={() => setShowDetailsModal(false)} maxWidth={800}>
          <DialogHeader title="Payroll details & audit trace" onClose={() => setShowDetailsModal(false)} />
          <div style={{ padding: 24, maxHeight: '70vh', overflowY: 'auto' }}>
            {/* Header info */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div style={{ background: '#f9fafb', padding: 16, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>Employee info</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1d29', marginBottom: 4 }}>
                  {selectedPayroll.employee?.firstName} {selectedPayroll.employee?.lastName}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', fontFamily: mono }}>
                  ID: {selectedPayroll.employee?.employeeId || 'N/A'}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                  Dept: {selectedPayroll.employee?.department || 'N/A'}
                </div>
              </div>
              <div style={{ background: '#f9fafb', padding: 16, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>Payroll period & status</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1d29', marginBottom: 6 }}>
                  {getMonthName(selectedPayroll.month)} {selectedPayroll.year}
                </div>
                <Badge tone={statusTone(selectedPayroll.status)} dot>{statusLabel(selectedPayroll.status)}</Badge>
              </div>
            </div>

            {/* Responsibility Audit Trail */}
            <div style={{ marginBottom: 20, padding: 14, borderRadius: 10, background: '#f8fafc', border: '0.5px solid #e2e8f0' }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#64748b', marginBottom: 8 }}>
                Workflow & Audit Stamps
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, fontSize: 11.5 }}>
                <div>
                  <span style={{ color: '#94a3b8' }}>Generated By:</span>
                  <div style={{ fontWeight: 600, color: '#1e293b' }}>
                    {selectedPayroll.generatedBy?.firstName ? `${selectedPayroll.generatedBy.firstName} ${selectedPayroll.generatedBy.lastName}` : 'HR / System'}
                  </div>
                </div>
                <div>
                  <span style={{ color: '#94a3b8' }}>Approved By:</span>
                  <div style={{ fontWeight: 600, color: selectedPayroll.approvedBy ? '#1e293b' : '#94a3b8' }}>
                    {selectedPayroll.approvedBy?.firstName ? `${selectedPayroll.approvedBy.firstName} ${selectedPayroll.approvedBy.lastName}` : (selectedPayroll.status === 'draft' ? 'Pending Approval' : 'Approved')}
                  </div>
                </div>
                <div>
                  <span style={{ color: '#94a3b8' }}>Disbursed By:</span>
                  <div style={{ fontWeight: 600, color: selectedPayroll.paidBy ? '#1e293b' : '#94a3b8' }}>
                    {selectedPayroll.paidBy?.firstName ? `${selectedPayroll.paidBy.firstName} ${selectedPayroll.paidBy.lastName}` : (selectedPayroll.status === 'paid' ? 'Finance' : 'Pending Payment')}
                  </div>
                </div>
                {selectedPayroll.transactionId && (
                  <div>
                    <span style={{ color: '#94a3b8' }}>Transaction Ref:</span>
                    <div style={{ fontWeight: 600, color: COLORS.green.text, fontFamily: mono }}>
                      {selectedPayroll.transactionId}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Attendance grid */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>Attendance</div>
              <div style={{
                background: '#f9fafb', borderRadius: 10, padding: 16, border: '0.5px solid #f3f4f6',
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 12,
              }}>
                {[
                  ['Working days', selectedPayroll.attendance?.workDays],
                  ['Payable days', selectedPayroll.attendance?.payableDays],
                  ['Present', selectedPayroll.attendance?.presentDays],
                  ['Absent', selectedPayroll.attendance?.absentDays],
                  ['Leaves', selectedPayroll.attendance?.leaveDays],
                  ['Half-days', selectedPayroll.attendance?.halfDays],
                  ['Off days', selectedPayroll.attendance?.offDays],
                  ['Holidays', selectedPayroll.attendance?.publicHolidays],
                ].map(([label, val]) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: '#9ca3af' }}>{label}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1d29', fontFamily: mono }}>{val ?? 0}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>Earnings</div>
              <div style={{ background: COLORS.green.bg, borderRadius: 10, padding: 16, border: `0.5px solid ${COLORS.green.border}` }}>
                {Object.entries(selectedPayroll.earnings || {}).map(([key, value]) => {
                  if (['total', 'grossSalary', 'costToCompany'].includes(key)) return null;
                  if (!value) return null;
                  return (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                      <span style={{ color: COLORS.green.text, textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span style={{ color: COLORS.green.text, fontWeight: 600, fontFamily: mono }}>₹{formatCurrency(value)}</span>
                    </div>
                  );
                })}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, marginTop: 6, borderTop: `0.5px solid ${COLORS.green.border}` }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: COLORS.green.text }}>Total earnings</span>
                  <span style={{ fontWeight: 700, fontSize: 14, color: COLORS.green.text, fontFamily: mono }}>
                    ₹{formatCurrency(selectedPayroll.earnings?.total)}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>Deductions</div>
              <div style={{ background: COLORS.red.bg, borderRadius: 10, padding: 16, border: `0.5px solid ${COLORS.red.border}` }}>
                {Object.entries(selectedPayroll.deductions || {}).map(([key, value]) => {
                  if (key === 'total') return null;
                  if (!value) return null;
                  return (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
                      <span style={{ color: COLORS.red.text, textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span style={{ color: COLORS.red.text, fontWeight: 600, fontFamily: mono }}>₹{formatCurrency(value)}</span>
                    </div>
                  );
                })}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, marginTop: 6, borderTop: `0.5px solid ${COLORS.red.border}` }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: COLORS.red.text }}>Total deductions</span>
                  <span style={{ fontWeight: 700, fontSize: 14, color: COLORS.red.text, fontFamily: mono }}>
                    ₹{formatCurrency(selectedPayroll.deductions?.total)}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ padding: 18, background: COLORS.blue.bg, borderRadius: 10, border: `0.5px solid ${COLORS.blue.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: COLORS.blue.text, fontWeight: 600 }}>Net salary</div>
                <div style={{ fontSize: 11, color: COLORS.blue.text, opacity: 0.8 }}>After all deductions, includes reimbursements</div>
              </div>
              <div style={{ fontSize: 24, fontWeight: 700, color: COLORS.blue.text, fontFamily: mono }}>
                ₹{formatCurrency(selectedPayroll.netSalary)}
              </div>
            </div>

            {/* Reimbursements breakdown */}
            {selectedPayroll.reimbursements?.linkedIds?.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={{
                  fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                  letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10,
                }}>
                  Reimbursements included in this payslip
                </div>
                <div style={{
                  background: COLORS.purple.bg, borderRadius: 10, padding: 16,
                  border: `0.5px solid ${COLORS.purple.border}`,
                }}>
                  {selectedPayroll.reimbursements.linkedIds.map((r) => (
                    <div key={r._id} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 0', borderBottom: `0.5px solid ${COLORS.purple.border}`,
                      fontSize: 12.5,
                    }}>
                      <div>
                        <div style={{ color: COLORS.purple.text, fontWeight: 600 }}>
                          {r.payoutMethod === 'payroll' ? 'Payroll batch' : (r.payoutMethod || 'Batch')}
                        </div>
                        <div style={{ fontSize: 11, color: COLORS.purple.text, opacity: 0.75 }}>
                          {r.claims?.length || 0} claim{(r.claims?.length || 0) === 1 ? '' : 's'} · {r.status}
                        </div>
                      </div>
                      <span style={{ color: COLORS.purple.text, fontWeight: 700, fontFamily: mono }}>
                        ₹{formatCurrency(r.totalAmount)}
                      </span>
                    </div>
                  ))}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', paddingTop: 10, marginTop: 6,
                    borderTop: `0.5px solid ${COLORS.purple.border}`, fontWeight: 700, fontSize: 13,
                    color: COLORS.purple.text,
                  }}>
                    <span>Total reimbursed</span>
                    <span style={{ fontFamily: mono }}>
                      ₹{formatCurrency(selectedPayroll.reimbursements.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            {(selectedPayroll.status === 'approved' || selectedPayroll.status === 'processed') && (canFinance || canHr) && (
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, color: COLORS.red.text, borderColor: COLORS.red.border }}
                onClick={() => { setShowDetailsModal(false); handleOpenReturnToDraft(selectedPayroll); }}
              >
                Return to draft
              </button>
            )}
            <button className="ds-btn-primary" style={btnPrimary} onClick={() => setShowDetailsModal(false)}>Close</button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Edit Modal ────────────────────────────────────────────── */}
      {showEditModal && selectedPayroll && canHr && (
        <DialogShell onClose={() => setShowEditModal(false)} maxWidth={560}>
          <DialogHeader title="Edit payroll" onClose={() => setShowEditModal(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{
              background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}`,
              color: COLORS.amber.text, padding: 12, borderRadius: 8, marginBottom: 18, fontSize: 12.5
            }}>
              <strong>Note:</strong> Basic salary, HRA, employer EPF, and attendance-derived amounts
              are recalculated on the server. Only adjust the fields below.
            </div>

            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>
              Earnings adjustments
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
              {[
                { key: 'bonus', label: 'Bonus' },
                { key: 'overtime', label: 'Overtime' },
                { key: 'other', label: 'Other' },
                { key: 'medical', label: 'Medical' },
                { key: 'conveyance', label: 'Conveyance' },
                { key: 'specialAllowance', label: 'Special' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>{f.label}</label>
                  <input type="number" style={inputStyle}
                    value={editForm.earnings[f.key] ?? 0}
                    onChange={(e) => setEditForm(p => ({
                      ...p, earnings: { ...p.earnings, [f.key]: e.target.value }
                    }))} />
                </div>
              ))}
            </div>

            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#9ca3af', marginBottom: 10 }}>
              Deductions adjustments
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {[
                { key: 'pf', label: 'PF' },
                { key: 'benevolentFund', label: 'Benevolent fund' },
                { key: 'gratuity', label: 'Gratuity' },
                { key: 'tax', label: 'Tax' },
                { key: 'pt', label: 'PT' },
                { key: 'insurance', label: 'Insurance' },
                { key: 'advance', label: 'Advance' },
                { key: 'other', label: 'Other' },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>{f.label}</label>
                  <input type="number" style={inputStyle}
                    value={editForm.deductions[f.key] ?? 0}
                    onChange={(e) => setEditForm(p => ({
                      ...p, deductions: { ...p.deductions, [f.key]: e.target.value }
                    }))} />
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setShowEditModal(false)}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={handleUpdatePayroll} disabled={actionLoading}>
              {actionLoading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.check} size={12} color="#fff" />}
              {actionLoading ? 'Saving…' : 'Save changes'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Payment Modal ─────────────────────────────────────────── */}
      {showPaymentModal && selectedPayroll && canFinance && (
        <DialogShell onClose={() => setShowPaymentModal(false)} maxWidth={500}>
          <DialogHeader title="Mark as paid (Finance Disbursement)" onClose={() => setShowPaymentModal(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <div style={{ background: COLORS.blue.bg, padding: 16, borderRadius: 10, marginBottom: 20, border: `0.5px solid ${COLORS.blue.border}` }}>
              <div style={{ fontSize: 11, color: COLORS.blue.text, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Employee</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1d29', marginBottom: 12 }}>
                {selectedPayroll.employee?.firstName} {selectedPayroll.employee?.lastName}
              </div>
              <div style={{ fontSize: 11, color: COLORS.blue.text, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Amount to pay</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: COLORS.blue.text, fontFamily: mono }}>
                ₹{formatCurrency(selectedPayroll.netSalary)}
              </div>
              {selectedPayroll.reimbursements?.totalAmount > 0 && (
                <div style={{ fontSize: 11.5, color: COLORS.blue.text, marginTop: 6, opacity: 0.85 }}>
                  Includes ₹{formatCurrency(selectedPayroll.reimbursements.totalAmount)} in linked reimbursements
                </div>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Payment method *</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={paymentForm.paymentMethod}
                onChange={(e) => setPaymentForm(p => ({ ...p, paymentMethod: e.target.value }))}>
                <option value="bank-transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Transaction ID *</label>
              <input type="text" style={inputStyle} value={paymentForm.transactionId}
                onChange={(e) => setPaymentForm(p => ({ ...p, transactionId: e.target.value }))}
                placeholder="Enter transaction reference" />
            </div>

            {selectedPayroll.reimbursements?.linkedIds?.length > 0 && (
              <div style={{
                marginTop: 16, padding: 12, borderRadius: 8,
                background: COLORS.purple.bg, border: `0.5px solid ${COLORS.purple.border}`,
                fontSize: 11.5, color: COLORS.purple.text,
              }}>
                Marking this payroll paid will also mark
                <strong> {selectedPayroll.reimbursements.linkedIds.length}</strong> linked
                reimbursement(s) as paid and their claims as reimbursed.
              </div>
            )}
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => setShowPaymentModal(false)}>Cancel</button>
            <button className="ds-btn-primary" style={{ ...btnPrimary, background: COLORS.green.text, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={handleMarkAsPaid} disabled={actionLoading}>
              {actionLoading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.check} size={12} color="#fff" />}
              {actionLoading ? 'Processing…' : 'Confirm payment'}
            </button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Payroll Card ───────────────────────────────────────────────────────────
const PayrollCard = ({
  payroll, onViewDetails, onApprove, onProcess, onPay, onEdit,
  onReturnToDraft, onDownloadCSV, actionLoading, canHr, canFinance,
}) => {
  const tone = statusTone(payroll.status);
  const c = COLORS[tone] || COLORS.slate;

  // Separation of Responsibilities in Card Actions:
  // - HR can edit & approve draft
  // - Finance can process approved & pay processed
  // - Both can return approved/processed back to draft for adjustments
  const showEdit = canHr && payroll.status === "draft";
  const showApprove = canHr && payroll.status === "draft";
  const showProcess = canFinance && payroll.status === "approved";
  const showPay = canFinance && payroll.status === "processed";
  const showReturnToDraft = (canFinance || canHr) && (payroll.status === "approved" || payroll.status === "processed");

  const hasReimb =
    (payroll.reimbursements?.totalAmount > 0) ||
    (payroll.reimbursements?.linkedIds?.length > 0);

  return (
    <Card style={{
      padding: 20, display: 'flex', flexDirection: 'column', gap: 14,
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 3, background: c.text }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <IconChip tone={tone} size={40}>
            <span style={{ fontSize: 13, fontWeight: 700, color: c.text }}>
              {payroll.employee?.firstName?.[0]}{payroll.employee?.lastName?.[0]}
            </span>
          </IconChip>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1a1d29', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {payroll.employee?.firstName} {payroll.employee?.lastName}
            </div>
            <div style={{ fontSize: 11, color: '#9ca3af', fontFamily: mono }}>
              {payroll.employee?.employeeId || 'N/A'} {payroll.employee?.department ? `· ${payroll.employee.department}` : ''}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Badge tone={tone} dot>{statusLabel(payroll.status)}</Badge>
          <button
            onClick={onDownloadCSV}
            title="Download CSV"
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 4,
              borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#6b7280', transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
          >
            <Icon d={Icons.download} size={14} color="#6b7280" />
          </button>
        </div>
      </div>

      {/* Period */}
      <div style={{ fontSize: 11.5, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
        <Icon d={Icons.calendar} size={12} color="#9ca3af" />
        {getMonthName(payroll.month)} {payroll.year}
      </div>

      {/* Net salary */}
      <div style={{ padding: 14, background: '#f9fafb', borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 11.5, color: '#9ca3af', fontWeight: 600 }}>Net salary</span>
          <span style={{ fontSize: 18, fontWeight: 700, color: c.text, fontFamily: mono }}>
            ₹{formatCurrency(payroll.netSalary)}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11.5 }}>
          <span style={{ color: '#9ca3af' }}>Gross:</span>
          <span style={{ textAlign: 'right', fontWeight: 600, color: '#374151', fontFamily: mono }}>
            ₹{formatCurrency(payroll.earnings?.total)}
          </span>
          <span style={{ color: '#9ca3af' }}>Deductions:</span>
          <span style={{ textAlign: 'right', fontWeight: 600, color: COLORS.red.text, fontFamily: mono }}>
            ₹{formatCurrency(payroll.deductions?.total)}
          </span>
        </div>
      </div>

      {/* Reimbursements row */}
      {hasReimb && (
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '8px 12px', borderRadius: 8,
          background: COLORS.purple.bg, border: `0.5px solid ${COLORS.purple.border}`,
          fontSize: 11.5,
        }}>
          <span style={{ color: COLORS.purple.text, fontWeight: 600 }}>
            <Icon d={Icons.wallet} size={11} color={COLORS.purple.text} style={{ marginRight: 5, verticalAlign: 'middle' }} />
            Reimbursements ({payroll.reimbursements?.linkedIds?.length || 0})
          </span>
          <span style={{ color: COLORS.purple.text, fontWeight: 700, fontFamily: mono }}>
            ₹{formatCurrency(payroll.reimbursements?.totalAmount || 0)}
          </span>
        </div>
      )}

      {/* Attendance badges */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <Badge tone="green">Present: {payroll.attendance?.presentDays || 0}</Badge>
        <Badge tone="red">Absent: {payroll.attendance?.absentDays || 0}</Badge>
        <Badge tone="amber">Leaves: {payroll.attendance?.leaveDays || 0}</Badge>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, marginTop: 'auto', flexWrap: 'wrap' }}>
        <button
          onClick={onViewDetails}
          style={{ ...btnGhost, flex: 1, minWidth: 70, justifyContent: 'center', color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Icon d={Icons.eye} size={12} color={COLORS.blue.text} /> View
        </button>

        {showEdit && (
          <button
            onClick={onEdit} disabled={actionLoading}
            style={{ ...btnGhost, flex: 1, minWidth: 70, justifyContent: 'center', color: COLORS.amber.text, background: COLORS.amber.bg, borderColor: COLORS.amber.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon d={Icons.edit} size={12} color={COLORS.amber.text} /> Edit
          </button>
        )}

        {showApprove && (
          <button
            onClick={onApprove} disabled={actionLoading}
            style={{ ...btnGhost, flex: 1, minWidth: 70, justifyContent: 'center', color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon d={Icons.check} size={12} color={COLORS.blue.text} /> Approve
          </button>
        )}

        {showProcess && (
          <button
            onClick={onProcess} disabled={actionLoading}
            style={{ ...btnGhost, flex: 1, minWidth: 70, justifyContent: 'center', color: COLORS.purple.text, background: COLORS.purple.bg, borderColor: COLORS.purple.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon d={Icons.settings} size={12} color={COLORS.purple.text} /> Process
          </button>
        )}

        {showPay && (
          <button
            onClick={onPay}
            style={{ ...btnGhost, flex: 1, minWidth: 70, justifyContent: 'center', color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon d={Icons.creditCard} size={12} color={COLORS.green.text} /> Pay now
          </button>
        )}

        {showReturnToDraft && (
          <button
            onClick={onReturnToDraft} disabled={actionLoading}
            title="Return to draft for revision"
            style={{ ...btnGhost, flex: 1, minWidth: 70, justifyContent: 'center', color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Icon d={Icons.undo} size={12} color={COLORS.red.text} /> Revision
          </button>
        )}
      </div>
    </Card>
  );
};

// ─── Dialog Shell Components ────────────────────────────────────────────────
const DialogShell = ({ children, onClose, maxWidth = 560 }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000, padding: 20,
  }}>
    <div onClick={(e) => e.stopPropagation()} style={{
      background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
      maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)',
      animation: 'fadeUp 0.2s ease',
    }}>
      {children}
    </div>
  </div>
);

const DialogHeader = ({ title, onClose }) => (
  <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
    <button onClick={onClose} style={{
      background: '#f3f4f6', border: 'none', color: '#374151', cursor: 'pointer',
      fontSize: 18, width: 32, height: 32, borderRadius: 8,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>×</button>
  </div>
);

const DialogFooter = ({ children }) => (
  <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
    {children}
  </div>
);

export default HRPayroll;
