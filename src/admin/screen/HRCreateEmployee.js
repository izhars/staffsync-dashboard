// src/pages/HRCreateEmployee.js
import React, { useState, useEffect, useCallback, useMemo, useContext } from "react";
import Select from "react-select";
import CreatableSelect from "react-select/creatable";
import DepartmentsApi from "../api/DepartmentsApi";
import AuthApi from "../api/AuthApi";
import shiftApi from "../api/ShiftApi";
import { useTheme } from "../context/ThemeContext";
import { AdminContext } from "../context/AdminContext";
import {
  GlobalStyles, Card, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono, btnGhost, btnPrimary, inputStyle,
} from "../designSystem";

// ─────────────────────────────────────────────────────────────────────────────
// Access-Role constants — MUST mirror backend `constants/roles.js`
// ─────────────────────────────────────────────────────────────────────────────
const ACCESS_ROLES = {
  SUPER_ADMIN: "superadmin",
  HR_ADMIN:    "hr_admin",
  MANAGER:     "manager",
  TEAM_LEAD:   "team_lead",
  EMPLOYEE:    "employee",
};

const ROLE_CREATION_MATRIX = {
  superadmin: ["hr_admin", "employee"],
  hr_admin:   ["employee"],
  manager:    ["employee"],
  team_lead:  [],
  employee:   [],
};

const ROLE_LABELS = {
  superadmin: "Super Admin",
  hr_admin:   "HR Admin",
  manager:    "Manager",
  team_lead:  "Team Lead",
  employee:   "Employee",
};

const roleOptionsFor = (currentRole) =>
  (ROLE_CREATION_MATRIX[currentRole] || []).map((value) => ({
    value,
    label: ROLE_LABELS[value],
  }));

const DEFAULT_DESIGNATION_OPTIONS = [
  // Management
  "Managing Director",
  "General Manager",
  "Deputy General Manager",
  "Assistant General Manager",
  "Operations Manager",
  "Project Manager",
  "Project Coordinator",
  "Assistant Manager",
  "Team Leader",
  "Department Head",

  // Site Management & Operations
  "Site Manager",
  "Assistant Site Manager",
  "Site In-Charge",
  "Site Engineer",
  "Site Engineer (Senior)",
  "Site Engineer (Junior)",
  "Site Supervisor",
  "Assistant Site Supervisor",
  "Shift In-Charge",
  "Shift Supervisor",
  "Operations Executive",
  "Operations Supervisor",
  "Toll Plaza Manager",
  "Toll Operations Executive",
  "Lane Supervisor",
  "Control Room Operator",
  "Field Officer",
  "Site Coordinator",

  // Engineering & Maintenance
  "Chief Engineer",
  "Engineering Manager",
  "Maintenance Manager",
  "Maintenance Engineer",
  "Electrical Engineer",
  "Mechanical Engineer",
  "Civil Engineer",
  "Site Maintenance Engineer",
  "Assistant Engineer",
  "Production Engineer",
  "Quality Engineer",
  "Quality Control Engineer",
  "Safety Engineer",
  "Safety Officer",
  "Customer Support Engineer",
  "Technical Support Engineer",

  // IT & Software
  "IT Manager",
  "IT Administrator",
  "System Administrator",
  "Network Administrator",
  "Network Engineer",
  "Database Administrator",
  "Database Developer",
  "Software Engineer",
  "Senior Software Engineer",
  "Junior Software Engineer",
  "Backend Developer",
  "Frontend Developer",
  "Full Stack Developer",
  "Mobile App Developer",
  "Android Developer",
  "Flutter Developer",
  "DevOps Engineer",
  "Cloud Engineer",
  "Cybersecurity Engineer",
  "IT Support Executive",
  "Technical Lead",
  "Software Architect",
  "QA Engineer",
  "UI/UX Designer",

  // HR & Administration
  "HR Manager",
  "Assistant HR Manager",
  "HR Executive",
  "HR Officer",
  "HR Coordinator",
  "Recruitment Executive",
  "Admin Manager",
  "Administrative Officer",
  "Admin Executive",
  "Office Administrator",
  "Office Assistant",
  "Receptionist",
  "Facility Manager",
  "Housekeeping Supervisor",

  // Finance & Accounts
  "Finance Manager",
  "Accounts Manager",
  "Accountant",
  "Senior Accountant",
  "Junior Accountant",
  "Accounts Executive",
  "Finance Executive",
  "Billing Executive",
  "Payroll Executive",
  "Audit Executive",
  "Cashier",

  // Customer Support
  "Customer Support Manager",
  "Customer Support Executive",
  "Customer Care Executive",
  "Helpdesk Executive",
  "Call Center Executive",
  "Complaint Handling Executive",

  // Security & Safety
  "Security Manager",
  "Security Officer",
  "Security Supervisor",
  "Security Guard",
  "Safety Manager",
  "Safety Supervisor",

  // General Staff
  "Data Entry Operator",
  "MIS Executive",
  "MIS Analyst",
  "Documentation Executive",
  "Store Manager",
  "Store Keeper",
  "Purchase Executive",
  "Logistics Executive",
  "Driver",
  "Office Boy",
  "Helper",
  "Technician",
  "Electrician",
  "Plumber",
  "Other",
].map((d) => ({ value: d, label: d }));

// Roles that carry personal / salary / bank / shift info
const NON_ADMIN_ROLES = [
  ACCESS_ROLES.MANAGER,
  ACCESS_ROLES.TEAM_LEAD,
  ACCESS_ROLES.EMPLOYEE,
];

const SECTIONS = [
  "Organisation",
  "Basic information",
  "Personal information",
  "Salary information",
  "Address",
  "Emergency contact",
  "Bank details",
  "Government & Statutory IDs",
  "Education & Experience",
];

// ── Statutory salary constants (India) ──────────────────────────────────────
const EPF_WAGE_CEILING = 15000;      // ₹
const EPF_RATE         = 0.12;       // 12% of Basic (capped)
const BENEVOLENT_FUND_RATE = 0.01;   // 1% of Gross

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// ─────────────────────────────────────────────────────────────────────────────
const HRCreateEmployee = () => {
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [shifts, setShifts] = useState([]);
  const { isDarkMode } = useTheme();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [form, setForm] = useState({
    employeeId: "",
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: ACCESS_ROLES.EMPLOYEE,
    department: "",
    designation: "",
    shift: "",
    dateOfJoining: "",
    employmentType: "full-time",
    reportingManager: "NA",
    weekendType: "sunday",
    workMode: "on-site",
    workLocation: "",
    client: "",
    geoFenceGroup: "",
    probationPeriodMonths: 6,
    noticePeriodDays: 30,

    // ── Salary (matches backend User.salary subdoc) ──
    salary: {
      basic: "",
      hra: "",
      medicalConveyance: "",
      conveyanceAllowance: "",
      specialAllowance: "",
    },

    phone: "",
    gender: "male",
    dateOfBirth: "",
    maritalStatus: "",
    marriageAnniversary: "",
    spouseDetails: { name: "", email: "", phone: "" },
    address: { street: "", city: "", state: "", country: "India", postalCode: "" },
    emergencyContact: { name: "", relation: "", phone: "" },
    bankDetails: { bankName: "", accountNumber: "", ifscCode: "", accountHolderName: "", branchName: "" },
    panNumber: "",
    aadhaarNumber: "",
    pfNumber: "",
    uanNumber: "",
    esicNumber: "",
    highestQualification: "",
    totalExperienceYears: "",
    workExperience: [],
    bloodGroup: "",
  });

  const [loading, setLoading] = useState(false);
  const [managersLoading, setManagersLoading] = useState(true);
  const [shiftsLoading, setShiftsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  const creatableRoleOptions = useMemo(
    () => roleOptionsFor(admin?.role),
    [admin?.role]
  );

  const roleCarriesEmployeeData = useMemo(
    () => NON_ADMIN_ROLES.includes(form.role),
    [form.role]
  );

  // ───── React-Select styles ─────
  const selectStyles = {
    control: (base, state) => ({
      ...base,
      borderRadius: 8,
      borderColor: state.isFocused ? PRIMARY : "#e5e7eb",
      borderWidth: "0.5px",
      boxShadow: "none",
      paddingLeft: 4,
      minHeight: 36,
      backgroundColor: "#fff",
      color: "#1a1d29",
      "&:hover": { borderColor: PRIMARY },
    }),
    menu: (base) => ({
      ...base,
      borderRadius: 10,
      overflow: "hidden",
      boxShadow: "0 12px 28px rgba(15,23,42,0.12)",
      backgroundColor: "#fff",
      border: "0.5px solid #e5e7eb",
      marginTop: 4,
    }),
    option: (base, state) => ({
      ...base,
      padding: "10px 14px",
      backgroundColor: state.isSelected ? COLORS.blue.bg : state.isFocused ? "#f9fafb" : "#fff",
      color: state.isSelected ? COLORS.blue.text : "#1a1d29",
      cursor: "pointer",
      fontSize: 13,
      fontFamily: font,
    }),
    placeholder: (base) => ({ ...base, color: "#9ca3af", fontSize: 13 }),
    singleValue: (base) => ({ ...base, color: "#1a1d29", fontSize: 13 }),
    valueContainer: (base) => ({ ...base, padding: "2px 8px" }),
    dropdownIndicator: (base) => ({ ...base, color: "#9ca3af", "&:hover": { color: "#6b7280" } }),
    indicatorSeparator: (base) => ({ ...base, backgroundColor: "#e5e7eb" }),
    input: (base) => ({ ...base, color: "#1a1d29", fontSize: 13 }),
    menuList: (base) => ({ ...base, padding: 0 }),
  };

  // ───── Load departments + managers + shifts ─────
  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setLoading(true);
      setManagersLoading(true);
      setShiftsLoading(true);
      try {
        const [departmentsRes, managersRes, shiftsRes] = await Promise.allSettled([
          DepartmentsApi.fetchDepartments(),
          AuthApi.getManagers(),
          shiftApi.getShifts({ isActive: true }),
        ]);

        const depts =
          departmentsRes.status === "fulfilled" && departmentsRes.value?.success
            ? departmentsRes.value.departments || []
            : [];

        let mgrs = [];
        if (managersRes.status === "fulfilled" && managersRes.value?.success) {
          mgrs = Array.isArray(managersRes.value.data) ? managersRes.value.data : [];
        }

        let shfts = [];
        if (shiftsRes.status === "fulfilled" && shiftsRes.value?.success) {
          shfts = Array.isArray(shiftsRes.value.data) ? shiftsRes.value.data : [];
        }

        if (!cancelled) {
          setDepartments(depts);
          setManagers(mgrs);
          setShifts(shfts);
          setError(
            depts.length === 0 && mgrs.length === 0
              ? "Failed to load required data"
              : null
          );
        }
      } catch (e) {
        if (!cancelled) setError("Failed to load data: " + e.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setManagersLoading(false);
          setShiftsLoading(false);
        }
      }
    };
    fetchData();
    return () => { cancelled = true; };
  }, []);

  // Fallback if current user cannot create selected role
  useEffect(() => {
    if (!creatableRoleOptions.length) return;
    const valid = creatableRoleOptions.some((r) => r.value === form.role);
    if (!valid) {
      setForm((prev) => ({ ...prev, role: creatableRoleOptions[0].value }));
    }
  }, [creatableRoleOptions, form.role]);

  // ───── Handlers ─────
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    if (name.includes(".")) {
      const keys = name.split(".");
      setForm((prev) => {
        const copy = { ...prev };
        let temp = copy;
        for (let i = 0; i < keys.length - 1; i++) {
          temp[keys[i]] = { ...temp[keys[i]] };
          temp = temp[keys[i]];
        }
        temp[keys[keys.length - 1]] = value;
        return copy;
      });
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  }, []);

  const handleRoleChange = useCallback((e) => {
    const role = e.target.value;
    setForm((prev) => ({
      ...prev,
      role,
      reportingManager:
        role === ACCESS_ROLES.HR_ADMIN || role === ACCESS_ROLES.SUPER_ADMIN
          ? "NA"
          : prev.reportingManager,
      shift: NON_ADMIN_ROLES.includes(role) ? prev.shift : "",
    }));
  }, []);

  const handleDepartmentChange = useCallback((selected) => {
    setForm((prev) => ({ ...prev, department: selected ? selected.label : "" }));
  }, []);

  const handleReportingManagerChange = useCallback((selected) => {
    setForm((prev) => ({ ...prev, reportingManager: selected ? selected.value : "NA" }));
  }, []);

  const applySiteEngineerDefaults = useCallback(
    (prev) => {
      const engDept = departments.find(
        (d) => String(d.name || "").trim().toUpperCase() === "ENGINEERING"
      );
      const siteShift = shifts.find((s) =>
        String(s.name || "").toLowerCase().includes("site general shift")
      );
      return {
        ...prev,
        designation: "Site Engineer",
        department: engDept ? engDept.name : prev.department,
        role: ACCESS_ROLES.EMPLOYEE,
        shift: siteShift ? siteShift._id : prev.shift,
        workMode: "on-site",
        noticePeriodDays: 60,
        probationPeriodMonths: 6,
        maritalStatus: "",
      };
    },
    [departments, shifts]
  );

  const handleDesignationChange = useCallback(
    (selected) => {
      const val = selected ? selected.value : "";
      if (val === "Site Engineer") {
        setForm((prev) => applySiteEngineerDefaults(prev));
      } else {
        setForm((prev) => ({ ...prev, designation: val }));
      }
    },
    [applySiteEngineerDefaults]
  );

  const handleShiftChange = useCallback((selected) => {
    setForm((prev) => ({ ...prev, shift: selected ? selected.value : "" }));
  }, []);

  const handleMaritalStatusChange = useCallback((e) => {
    const value = e.target.value;
    setForm((prev) => ({
      ...prev,
      maritalStatus: value,
      marriageAnniversary: value === "married" ? prev.marriageAnniversary : "",
      spouseDetails: value === "married" ? prev.spouseDetails : { name: "", email: "", phone: "" },
    }));
  }, []);

  // ───── Validation ─────
  const validateForm = useCallback(() => {
    const requiredFields = {
      employeeId: "Employee ID",
      password: "Password",
      firstName: "First Name",
      lastName: "Last Name",
      department: "Department",
      role: "Access Role",
      designation: "Designation",
    };

    for (const [field, label] of Object.entries(requiredFields)) {
      if (!form[field]?.toString().trim()) return `${label} is required`;
    }

    const allowed = creatableRoleOptions.map((o) => o.value);
    if (allowed.length && !allowed.includes(form.role)) {
      return `Your role cannot create a "${ROLE_LABELS[form.role] || form.role}" account.`;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (form.email?.trim() && !emailRegex.test(form.email.trim())) {
      return "Please enter a valid email address";
    }

    const empIdRegex = /^[A-Z]{3,8}\d{3,4}$/;
    if (!empIdRegex.test(form.employeeId)) {
      return "Employee ID must be alphanumeric e.g., SCAIPLE001";
    }

    if (form.aadhaarNumber && !/^\d{12}$/.test(form.aadhaarNumber.trim())) {
      return "Aadhaar number must be exactly 12 digits";
    }

    // Salary is optional at creation; if entered, basic must be non-negative
    if (roleCarriesEmployeeData && form.salary.basic !== "" && form.salary.basic !== null && form.salary.basic !== undefined) {
      const basic = parseFloat(form.salary.basic);
      if (Number.isNaN(basic) || basic < 0) {
        return "Basic salary cannot be negative";
      }
    }

    return null;
  }, [form, creatableRoleOptions, roleCarriesEmployeeData]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      setSuccess(null);
      return;
    }

    setFormSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      // Normalize salary payload — convert strings to numbers and include statutory Annexure-1 components
      const salaryPayload = roleCarriesEmployeeData
        ? {
            basic:               Number(form.salary.basic) || 0,
            hra:                 Number(form.salary.hra) || 0,
            medicalConveyance:   Number(form.salary.medicalConveyance) || 0,
            conveyanceAllowance: Number(form.salary.conveyanceAllowance) || 0,
            specialAllowance:    Number(form.salary.specialAllowance) || 0,
            employerEPF:         salaryBreakdown.employerEPF,
            employeeEPF:         salaryBreakdown.employeeEPF,
            gratuity:            0,
            benevolentFund:      salaryBreakdown.benevolentFund,
          }
        : undefined;

      const payload = {
        ...form,
        email: form.email?.trim() ? form.email.trim() : undefined,
        panNumber: form.panNumber?.trim() ? form.panNumber.trim().toUpperCase() : undefined,
        pfNumber: form.pfNumber?.trim() ? form.pfNumber.trim() : undefined,
        uanNumber: form.uanNumber?.trim() ? form.uanNumber.trim() : undefined,
        role: form.role,
        designation: form.designation.trim(),
        reportingManager: form.reportingManager || "NA",
        shift: form.shift || null,
        salary: salaryPayload,
        probationPeriodMonths: Number(form.probationPeriodMonths) >= 0 ? Number(form.probationPeriodMonths) : 6,
        noticePeriodDays: Number(form.noticePeriodDays) || 30,
        totalExperienceYears: form.totalExperienceYears !== "" ? Number(form.totalExperienceYears) : 0,
        aadhaarNumber: form.aadhaarNumber ? form.aadhaarNumber.trim() : undefined,
        esicNumber: form.esicNumber ? form.esicNumber.trim() : undefined,
        workMode: form.workMode || "on-site",
        workLocation: form.workLocation ? form.workLocation.trim() : undefined,
        client: String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS") && form.client
          ? form.client.trim()
          : undefined,
        geoFenceGroup: form.geoFenceGroup || undefined,
        highestQualification: form.highestQualification ? form.highestQualification.trim() : undefined,
        workExperience: (form.workExperience || [])
          .filter((w) => w.companyName?.trim() || w.designation?.trim())
          .map((w) => ({
            companyName: w.companyName.trim(),
            designation: w.designation.trim(),
            fromDate: w.fromDate || undefined,
            toDate: w.toDate || undefined,
            location: w.location?.trim() || "",
            description: w.description?.trim() || "",
          })),
      };

      const response = await AuthApi.registerEmployee(payload);
      if (response.success) {
        setSuccess("Employee created successfully");
        setTimeout(() => resetForm(), 3000);
      } else {
        throw new Error(response.message || "Registration failed");
      }
    } catch (err) {
      console.error("Submit error:", err);
      setError(err.message || "An unexpected error occurred");
    } finally {
      setFormSubmitting(false);
    }
  }, [form, validateForm, roleCarriesEmployeeData]);

  const resetForm = useCallback(() => {
    setForm({
      employeeId: "", email: "", password: "", firstName: "", lastName: "",
      role: ACCESS_ROLES.EMPLOYEE, department: "", designation: "",
      shift: "",
      dateOfJoining: "", employmentType: "full-time",
      reportingManager: "NA", weekendType: "sunday",
      workMode: "on-site", workLocation: "", client: "", geoFenceGroup: "",
      probationPeriodMonths: 6, noticePeriodDays: 30,
      salary: {
        basic: "",
        hra: "",
        medicalConveyance: "",
        conveyanceAllowance: "",
        specialAllowance: "",
      },
      phone: "", gender: "male", dateOfBirth: "", maritalStatus: "",
      marriageAnniversary: "", spouseDetails: { name: "", email: "", phone: "" },
      address: { street: "", city: "", state: "", country: "India", postalCode: "" },
      emergencyContact: { name: "", relation: "", phone: "" },
      bankDetails: { bankName: "", accountNumber: "", ifscCode: "", accountHolderName: "", branchName: "" },
      panNumber: "", aadhaarNumber: "", pfNumber: "", uanNumber: "", esicNumber: "",
      highestQualification: "", totalExperienceYears: "",
      workExperience: [],
      bloodGroup: "",
    });
    setError(null);
    setSuccess(null);
  }, []);

  const managerOptions = useMemo(() => [
    { value: "NA", label: "No Reporting Manager" },
    ...(Array.isArray(managers) && managers.length > 0
      ? managers.map((m) => {
          const deptName = typeof m.department === "object" ? m.department?.name : m.department;
          const fullName = m.fullName || `${m.firstName || ""} ${m.lastName || ""}`.trim();
          return {
            value: m.employeeId,
            label: [
              `${fullName} (${m.employeeId})`,
              m.designation,
              deptName,
            ].filter(Boolean).join(" · "),
          };
        })
      : []),
  ], [managers]);

  const selectedManagerOption = useMemo(
    () => managerOptions.find((option) => option.value === form.reportingManager) || null,
    [managerOptions, form.reportingManager]
  );

  const shiftOptions = useMemo(
    () =>
      Array.isArray(shifts)
        ? shifts.map((s) => ({
            value: s._id,
            label: `${s.name} (${s.startTime} - ${s.endTime})${s.isDefault ? " · default" : ""}`,
          }))
        : [],
    [shifts]
  );

  const selectedShiftOption = useMemo(
    () => shiftOptions.find((o) => o.value === form.shift) || null,
    [shiftOptions, form.shift]
  );

  // ── Live salary breakdown (mirrors backend `calculateNetSalary`) ──
  const salaryBreakdown = useMemo(() => {
    const basic               = parseFloat(form.salary.basic) || 0;
    const hra                 = parseFloat(form.salary.hra) || 0;
    const medicalConveyance   = parseFloat(form.salary.medicalConveyance) || 0;
    const conveyanceAllowance = parseFloat(form.salary.conveyanceAllowance) || 0;
    const specialAllowance    = parseFloat(form.salary.specialAllowance) || 0;

    // Gross (A)
    const grossSalary = basic + hra + medicalConveyance + conveyanceAllowance + specialAllowance;

    // EPF (B / C) — 12% of min(Basic, ₹15,000)
    const epfWageBase = Math.min(basic, EPF_WAGE_CEILING);
    const employerEPF = round2(epfWageBase * EPF_RATE);
    const employeeEPF = round2(epfWageBase * EPF_RATE);

    // CTC (A + B)
    const costToCompany = grossSalary + employerEPF;

    // Benevolent Fund (D) — 1% of Gross
    const benevolentFund = round2(grossSalary * BENEVOLENT_FUND_RATE);

    // Net Payable (A − (C + D))
    const netSalary = Math.max(0, grossSalary - employeeEPF - benevolentFund);

    return {
      basic, hra, medicalConveyance, conveyanceAllowance, specialAllowance,
      grossSalary, employerEPF, employeeEPF, costToCompany,
      benevolentFund, netSalary,
    };
  }, [form.salary]);

  const selectedDepartmentName = useMemo(() => {
    const d = departments.find((x) => x.name === form.department);
    return d?.name || form.department || "";
  }, [departments, form.department]);

  // ───── Inline styles ─────
  const field = { display: "flex", flexDirection: "column", gap: 6 };
  const label = { fontSize: 11.5, color: "#9ca3af", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 };
  const required = { color: COLORS.red.text };
  const help = { marginTop: 2, fontSize: 11.5, color: "#9ca3af" };
  const grid = (cols) => ({ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 14, marginBottom: 14 });
  const sectionWrap = (first) => ({
    marginTop: first ? 0 : 28,
    paddingTop: first ? 0 : 20,
    borderTop: first ? "none" : "0.5px solid #f3f4f6",
  });

  const SectionHead = ({ index, title, subtitle }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
      <span style={{
        width: 24, height: 24, borderRadius: 6,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        fontSize: 11, fontWeight: 700, color: COLORS.blue.text,
        background: COLORS.blue.bg, fontFamily: mono, flexShrink: 0,
      }}>
        {String(index + 1).padStart(2, "0")}
      </span>
      <div>
        <h3 style={{ fontSize: 14.5, margin: 0, color: "#1a1d29", fontWeight: 700 }}>{title}</h3>
        {subtitle && <p style={{ fontSize: 11.5, color: "#9ca3af", margin: "2px 0 0" }}>{subtitle}</p>}
      </div>
    </div>
  );

  // Preview chips
  const OrgPreview = () => {
    if (!selectedDepartmentName && !form.role && !form.designation && !form.shift) return null;
    const chip = {
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "5px 10px", borderRadius: 999,
      fontSize: 11.5, fontWeight: 600,
      background: "#fff", border: "0.5px solid #e5e7eb",
      color: "#374151",
    };
    const shiftLabel = shiftOptions.find((o) => o.value === form.shift)?.label;
    return (
      <div style={{
        display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8,
        padding: "10px 12px", background: "#f8fafc",
        border: "0.5px dashed #cbd5e1", borderRadius: 10, marginTop: 12,
      }}>
        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.3 }}>
          Preview
        </span>
        <span style={chip}>{selectedDepartmentName || "—"}</span>
        <span style={{ color: "#cbd5e1" }}>·</span>
        <span style={chip}>{ROLE_LABELS[form.role] || "—"}</span>
        <span style={{ color: "#cbd5e1" }}>·</span>
        <span style={chip}>{form.designation?.trim() || "—"}</span>
        {form.shift && (
          <>
            <span style={{ color: "#cbd5e1" }}>·</span>
            <span style={{ ...chip, background: COLORS.blue.bg, color: COLORS.blue.text, borderColor: COLORS.blue.border }}>
              {shiftLabel}
            </span>
          </>
        )}
      </div>
    );
  };

  if (loading && !managersLoading && !shiftsLoading) {
    return (
      <div style={{ minHeight: "100vh", background: PAGE_BG, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <GlobalStyles />
        <div style={{ textAlign: "center" }}>
          <Spinner size={32} />
          <p style={{ color: "#6b7280", fontSize: 13.5, marginTop: 12 }}>Loading form data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky header ── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1000,
          background: PAGE_BG,
          padding: "12px 12px 0",
        }}
      >
        <div
          style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 16, flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IconChip tone="blue" size={28}>👤</IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                  Create new employee
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  Assign department, role, designation and shift, then fill in profile details
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: "20px 12px 48px", position: "relative" }}>
        {formSubmitting && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(249,250,251,0.85)",
            backdropFilter: "blur(2px)", display: "flex",
            justifyContent: "center", alignItems: "center", zIndex: 100,
          }}>
            <div style={{ background: CARD_BG, padding: "26px 40px", borderRadius: 12, border: "0.5px solid #f3f4f6", textAlign: "center" }}>
              <Spinner size={32} />
              <p style={{ color: "#1a1d29", fontWeight: 500, margin: "12px 0 0", fontSize: 13.5 }}>Creating employee…</p>
            </div>
          </div>
        )}

        <Card style={{ maxWidth: 1120, margin: "0 auto" }}>
          {error && (
            <div style={{
              margin: "16px 26px 0", padding: "11px 15px", borderRadius: 8,
              fontSize: 13, fontWeight: 500,
              border: `0.5px solid ${COLORS.red.border}`,
              background: COLORS.red.bg, color: COLORS.red.text,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{
              margin: "16px 26px 0", padding: "11px 15px", borderRadius: 8,
              fontSize: 13, fontWeight: 500,
              border: `0.5px solid ${COLORS.green.border}`,
              background: COLORS.green.bg, color: COLORS.green.text,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ padding: 26 }}>

            {/* ── 01 · Organisation ── */}
            <div style={sectionWrap(true)}>
              <SectionHead
                index={0}
                title={SECTIONS[0]}
                subtitle="Department = where they work · Access Role = what they can do · Designation = job title · Shift = working hours"
              />

              <div style={grid(3)}>
                <div style={field}>
                  <label style={label}>
                    Department <span style={required}>*</span>
                  </label>
                  <Select
                    options={departments.map((d) => ({ value: d.name, label: d.name }))}
                    onChange={handleDepartmentChange}
                    placeholder={departments.length === 0 ? "No departments available" : "Select department"}
                    value={
                      departments.find((d) => d.name === form.department)
                        ? { value: form.department, label: form.department }
                        : null
                    }
                    styles={selectStyles}
                    isDisabled={departments.length === 0 || formSubmitting}
                    isClearable={departments.length > 0}
                  />
                  <small style={help}>Where the employee works (HR, Finance, IT…)</small>
                  {departments.length === 0 && (
                    <small style={{ ...help, color: "#9ca3af" }}>
                      No departments found. Create one first.
                    </small>
                  )}
                </div>

                <div style={field}>
                  <label style={label}>
                    Access Role <span style={required}>*</span>
                  </label>
                  <select
                    style={inputStyle}
                    name="role"
                    value={form.role}
                    onChange={handleRoleChange}
                    required
                    disabled={formSubmitting || creatableRoleOptions.length === 0}
                  >
                    {creatableRoleOptions.length === 0 && (
                      <option value="">No roles available</option>
                    )}
                    {creatableRoleOptions.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  <small style={help}>What they can do inside the HRMS</small>
                </div>

                <div style={field}>
                  <label style={label}>
                    Designation <span style={required}>*</span>
                  </label>
                  <CreatableSelect
                    options={DEFAULT_DESIGNATION_OPTIONS}
                    value={
                      form.designation
                        ? { value: form.designation, label: form.designation }
                        : null
                    }
                    onChange={handleDesignationChange}
                    placeholder="Select or type designation (e.g. Site Engineer)"
                    styles={selectStyles}
                    isDisabled={formSubmitting}
                    isClearable
                  />
                  <small style={help}>Selecting &quot;Site Engineer&quot; applies Engineering / Site defaults</small>
                </div>
              </div>

              {roleCarriesEmployeeData && (
                <div style={grid(2)}>
                  <div style={field}>
                    <label style={label}>Shift</label>
                    {shiftsLoading ? (
                      <div style={{ ...inputStyle, display: "flex", alignItems: "center", gap: 8, color: "#9ca3af" }}>
                        <Spinner size={13} /> Loading shifts…
                      </div>
                    ) : (
                      <Select
                        options={shiftOptions}
                        onChange={handleShiftChange}
                        placeholder={
                          shifts.length === 0
                            ? "No shifts available"
                            : "Select shift (default applies if empty)"
                        }
                        value={selectedShiftOption}
                        styles={selectStyles}
                        isDisabled={shifts.length === 0 || formSubmitting}
                        isClearable
                      />
                    )}
                    <small style={help}>
                      {shifts.length === 0
                        ? "No shifts configured. Default shift will be used."
                        : `${shifts.length} shift${shifts.length === 1 ? "" : "s"} available — leave empty to use default`}
                    </small>
                  </div>
                </div>
              )}

              <OrgPreview />
            </div>

            {/* ── 02 · Basic information ── */}
            <div style={sectionWrap()}>
              <SectionHead index={1} title={SECTIONS[1]} />

              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Employee ID <span style={required}>*</span></label>
                  <input
                    style={inputStyle} type="text" name="employeeId"
                    value={form.employeeId}
                    onChange={(e) => {
                      const val = e.target.value;
                      const upper = val.trim().toUpperCase();
                      setForm((prev) => {
                        const base = {
                          ...prev,
                          employeeId: val,
                          weekendType: upper.startsWith("SCAIPLS")
                            ? "none"
                            : prev.weekendType === "none"
                              ? "sunday"
                              : prev.weekendType,
                        };
                        if (upper.startsWith("SCAIPLS") && !prev.designation) {
                          return applySiteEngineerDefaults(base);
                        }
                        return base;
                      });
                    }}
                    placeholder="E.g. SCAIPLH274 or SCAIPLS112" required disabled={formSubmitting}
                  />
                  <small style={help}>
                    {String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS")
                      ? "Site Employee (SCAIPLS) — No Sunday/Sat-Sun Off & not eligible for Combo-Off"
                      : String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLH")
                        ? "Office Employee (SCAIPLH) — Regular office leave & Combo-Off rules"
                        : "Prefix SCAIPLH = Office, SCAIPLS = Site"}
                  </small>
                </div>
                <div style={field}>
                  <label style={label}>First Name <span style={required}>*</span></label>
                  <input
                    style={inputStyle} type="text" name="firstName"
                    value={form.firstName} onChange={handleChange}
                    placeholder="First name" required disabled={formSubmitting}
                  />
                </div>
              </div>

              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Last Name <span style={required}>*</span></label>
                  <input
                    style={inputStyle} type="text" name="lastName"
                    value={form.lastName} onChange={handleChange}
                    placeholder="Last name" required disabled={formSubmitting}
                  />
                </div>
                <div style={field}>
                  <label style={label}>Email</label>
                  <input
                    style={inputStyle} type="email" name="email"
                    value={form.email} onChange={handleChange}
                    placeholder="name@company.com (optional)" disabled={formSubmitting}
                  />
                </div>
              </div>

              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Password <span style={required}>*</span></label>
                  <input
                    style={inputStyle} type="password" name="password"
                    value={form.password} onChange={handleChange}
                    placeholder="Set temporary password" required disabled={formSubmitting}
                  />
                  <small style={help}>Employee will reset on first login</small>
                </div>
                <div style={field}>
                  <label style={label}>Date of Joining</label>
                  <input
                    style={inputStyle} type="date" name="dateOfJoining"
                    value={form.dateOfJoining} onChange={handleChange}
                    disabled={formSubmitting}
                  />
                </div>
              </div>

              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Employment Type</label>
                  <select
                    style={inputStyle} name="employmentType"
                    value={form.employmentType} onChange={handleChange}
                    disabled={formSubmitting}
                  >
                    <option value="full-time">Full Time</option>
                    <option value="part-time">Part Time</option>
                    <option value="contract">Contract</option>
                    <option value="intern">Intern</option>
                  </select>
                </div>
                <div style={field}>
                  <label style={label}>Weekend Type</label>
                  <select
                    style={inputStyle} name="weekendType"
                    value={
                      String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS")
                        ? "none"
                        : form.weekendType
                    }
                    onChange={handleChange}
                    disabled={
                      formSubmitting ||
                      String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS")
                    }
                  >
                    {String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS") ? (
                      <option value="none">No Weekly Off (Site Employee)</option>
                    ) : (
                      <>
                        <option value="sunday">Sunday Only</option>
                        <option value="saturday_sunday">Saturday Sunday</option>
                      </>
                    )}
                  </select>
                  <small style={help}>
                    {String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS")
                      ? "Site employees cannot be assigned Sunday or Sat-Sun Off"
                      : "Select weekly off days"}
                  </small>
                </div>
              </div>

              {String(form.employeeId || "").trim().toUpperCase().startsWith("SCAIPLS") && (
                <div style={grid(2)}>
                  <div style={field}>
                    <label style={label}>Client (Site Project / Client Name)</label>
                    <input
                      style={inputStyle}
                      type="text"
                      name="client"
                      value={form.client}
                      onChange={handleChange}
                      placeholder="e.g., NHAI, IRB, Adani Road"
                      disabled={formSubmitting}
                    />
                  </div>
                  <div style={field}>
                    <label style={label}>Geo-Fence Location Group</label>
                    <select
                      style={inputStyle}
                      name="geoFenceGroup"
                      value={form.geoFenceGroup}
                      onChange={handleChange}
                      disabled={formSubmitting}
                    >
                      <option value="">-- Select Geo-Fence Group (Optional) --</option>
                      <option value="IHMCL">All IHMCL Plazas</option>
                      <option value="NON_IHMCL">All Non-IHMCL Sites</option>
                      <option value="NONE">None (Assign manually later)</option>
                    </select>
                    <small style={help}>Automatically assigns all plazas in this group at once</small>
                  </div>
                </div>
              )}

              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Work Mode</label>
                  <select
                    style={inputStyle} name="workMode"
                    value={form.workMode} onChange={handleChange}
                    disabled={formSubmitting}
                  >
                    <option value="on-site">On-site</option>
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                  <small style={help}>Primary work arrangement</small>
                </div>
                <div style={field}>
                  <label style={label}>Work Location</label>
                  <input
                    style={inputStyle} type="text" name="workLocation"
                    value={form.workLocation} onChange={handleChange}
                    placeholder="E.g. Pune HQ / Desk 4B" disabled={formSubmitting}
                  />
                  <small style={help}>Office branch or physical location</small>
                </div>
              </div>

              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Probation Period</label>
                  <select
                    style={inputStyle} name="probationPeriodMonths"
                    value={form.probationPeriodMonths} onChange={handleChange}
                    disabled={formSubmitting}
                  >
                    <option value={0}>No Probation (Confirmed)</option>
                    <option value={1}>1 Month</option>
                    <option value={2}>2 Months</option>
                    <option value={3}>3 Months</option>
                    <option value={4}>4 Months</option>
                    <option value={6}>6 Months (Standard)</option>
                    <option value={9}>9 Months</option>
                    <option value={12}>12 Months</option>
                  </select>
                  <small style={help}>No paid leave during probation; +2 paid leaves/month after it ends (expires Dec 31)</small>
                </div>
                <div style={field}>
                  <label style={label}>Notice Period</label>
                  <select
                    style={inputStyle} name="noticePeriodDays"
                    value={form.noticePeriodDays} onChange={handleChange}
                    disabled={formSubmitting}
                  >
                    <option value={15}>15 Days</option>
                    <option value={30}>30 Days (Standard)</option>
                    <option value={60}>60 Days</option>
                    <option value={90}>90 Days</option>
                  </select>
                  <small style={help}>Contractual notice period</small>
                </div>
              </div>

              {roleCarriesEmployeeData && (
                <div style={grid(1)}>
                  <div style={field}>
                    <label style={label}>Reporting Manager (Leave Reporting Manager)</label>
                    {managersLoading ? (
                      <div style={{ ...inputStyle, display: "flex", alignItems: "center", gap: 8, color: "#9ca3af" }}>
                        <Spinner size={13} /> Loading managers…
                      </div>
                    ) : (
                      <Select
                        options={managerOptions}
                        onChange={handleReportingManagerChange}
                        placeholder={managers.length === 0 ? "No managers available" : "Select reporting manager"}
                        value={selectedManagerOption}
                        styles={selectStyles}
                        isDisabled={managers.length === 0 || formSubmitting}
                        isClearable={managers.length > 0}
                      />
                    )}
                    <small style={help}>
                      {managers.length === 0
                        ? "No managers found. Will be set to NA"
                        : `${managers.length} managers available`}
                    </small>
                  </div>
                </div>
              )}
            </div>

            {/* ── 03 · Personal information ── */}
            <div style={sectionWrap()}>
              <SectionHead index={2} title={SECTIONS[2]} />
              <div style={grid(3)}>
                <div style={field}>
                  <label style={label}>Phone</label>
                  <input style={inputStyle} type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Gender</label>
                  <select style={inputStyle} name="gender" value={form.gender} onChange={handleChange} disabled={formSubmitting}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div style={field}>
                  <label style={label}>Date of Birth</label>
                  <input style={inputStyle} type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} disabled={formSubmitting} />
                </div>
              </div>
              <div style={grid(3)}>
                <div style={field}>
                  <label style={label}>Marital Status</label>
                  <select style={inputStyle} name="maritalStatus" value={form.maritalStatus} onChange={handleMaritalStatusChange} disabled={formSubmitting}>
                    <option value="">Select Marital Status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                {form.maritalStatus === "married" && (
                  <div style={field}>
                    <label style={label}>Marriage Anniversary</label>
                    <input style={inputStyle} type="date" name="marriageAnniversary" value={form.marriageAnniversary} onChange={handleChange} disabled={formSubmitting} />
                  </div>
                )}
                <div style={field}>
                  <label style={label}>Blood Group</label>
                  <select style={inputStyle} name="bloodGroup" value={form.bloodGroup} onChange={handleChange} disabled={formSubmitting}>
                    <option value="">Select Blood Group</option>
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
              </div>
              {form.maritalStatus === "married" && (
                <div style={grid(3)}>
                  <div style={field}>
                    <label style={label}>Spouse Name</label>
                    <input style={inputStyle} type="text" name="spouseDetails.name" value={form.spouseDetails.name} onChange={handleChange} placeholder="Spouse full name" disabled={formSubmitting} />
                  </div>
                  <div style={field}>
                    <label style={label}>Spouse Email</label>
                    <input style={inputStyle} type="email" name="spouseDetails.email" value={form.spouseDetails.email} onChange={handleChange} placeholder="spouse@company.com" disabled={formSubmitting} />
                  </div>
                  <div style={field}>
                    <label style={label}>Spouse Phone</label>
                    <input style={inputStyle} type="tel" name="spouseDetails.phone" value={form.spouseDetails.phone} onChange={handleChange} placeholder="+91 98765 43210" disabled={formSubmitting} />
                  </div>
                </div>
              )}
            </div>

            {/* ── 04 · Salary information ── */}
            <div style={sectionWrap()}>
              <SectionHead
                index={3}
                title={SECTIONS[3]}
                subtitle="Monthly amounts in INR. EPF (12% of Basic, capped at ₹15,000) and Benevolent Fund (1% of Gross) are auto-computed."
              />

              {/* Earnings */}
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 8 }}>
                Earnings
              </div>
              <div style={grid(3)}>
                {[
                  ["basic", "Basic", false],
                  ["hra", "HRA", false],
                  ["medicalConveyance", "Medical Conveyance", false],
                  ["conveyanceAllowance", "Conveyance Allowance", false],
                  ["specialAllowance", "Special Allowance", false],
                ].map(([key, labelText, isRequired]) => (
                  <div style={field} key={key}>
                    <label style={label}>
                      {labelText} {isRequired && <span style={required}>*</span>}
                    </label>
                    <input
                      style={inputStyle}
                      type="number"
                      name={`salary.${key}`}
                      value={form.salary[key]}
                      onChange={handleChange}
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      disabled={formSubmitting}
                    />
                  </div>
                ))}
              </div>

              {/* Live summary — mirrors slip layout */}
              {salaryBreakdown.grossSalary > 0 && (
                <div style={{
                  marginTop: 14, padding: 16,
                  background: "#fff", border: `0.5px solid ${COLORS.blue.border}`,
                  borderRadius: 10,
                }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 10 }}>
                    Monthly Preview
                  </div>

                  {(() => {
                    const fmt = (n) => `₹${round2(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                    const row = { display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13, color: "#374151" };
                    const boldRow = { ...row, fontWeight: 700, color: "#1a1d29", borderTop: "0.5px solid #e5e7eb", marginTop: 4 };
                    return (
                      <>
                        <div style={row}><span>Basic</span><span>{fmt(salaryBreakdown.basic)}</span></div>
                        <div style={row}><span>HRA</span><span>{fmt(salaryBreakdown.hra)}</span></div>
                        <div style={row}><span>Medical Conveyance</span><span>{fmt(salaryBreakdown.medicalConveyance)}</span></div>
                        <div style={row}><span>Conveyance Allowance</span><span>{fmt(salaryBreakdown.conveyanceAllowance)}</span></div>
                        <div style={row}><span>Special Allowance</span><span>{fmt(salaryBreakdown.specialAllowance)}</span></div>

                        <div style={boldRow}><span>Gross Salary (A)</span><span>{fmt(salaryBreakdown.grossSalary)}</span></div>

                        <div style={{ ...row, marginTop: 8, color: "#6b7280" }}>
                          <span>Employer's Cont. to EPF (B)</span><span>{fmt(salaryBreakdown.employerEPF)}</span>
                        </div>
                        <div style={boldRow}><span>Cost to Company (A+B)</span><span>{fmt(salaryBreakdown.costToCompany)}</span></div>

                        <div style={{ ...row, marginTop: 8 }}>
                          <span>Employee's Cont. to EPF (C)</span><span>{fmt(salaryBreakdown.employeeEPF)}</span>
                        </div>
                        <div style={row}><span>Benevolent Fund (D)</span><span>{fmt(salaryBreakdown.benevolentFund)}</span></div>

                        <div style={{
                          ...boldRow,
                          fontSize: 15, marginTop: 10,
                          background: COLORS.blue.bg, padding: "10px 12px",
                          borderRadius: 8, borderTop: "none",
                          color: PRIMARY,
                        }}>
                          <span>Net Payable (A-(C+D))</span>
                          <span style={{ fontFamily: mono }}>{fmt(salaryBreakdown.netSalary)}</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* ── 05 · Address ── */}
            <div style={sectionWrap()}>
              <SectionHead index={4} title={SECTIONS[4]} />
              <div style={grid(4)}>
                <div style={field}>
                  <label style={label}>Street</label>
                  <input style={inputStyle} type="text" name="address.street" value={form.address.street} onChange={handleChange} placeholder="Street address" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>City</label>
                  <input style={inputStyle} type="text" name="address.city" value={form.address.city} onChange={handleChange} placeholder="City" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>State</label>
                  <input style={inputStyle} type="text" name="address.state" value={form.address.state} onChange={handleChange} placeholder="State" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Postal Code</label>
                  <input style={inputStyle} type="text" name="address.postalCode" value={form.address.postalCode} onChange={handleChange} placeholder="123456" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Country</label>
                  <input style={inputStyle} type="text" name="address.country" value={form.address.country} onChange={handleChange} placeholder="India" disabled={formSubmitting} />
                </div>
              </div>
            </div>

            {/* ── 06 · Emergency contact ── */}
            <div style={sectionWrap()}>
              <SectionHead index={5} title={SECTIONS[5]} />
              <div style={grid(3)}>
                <div style={field}>
                  <label style={label}>Name</label>
                  <input style={inputStyle} type="text" name="emergencyContact.name" value={form.emergencyContact.name} onChange={handleChange} placeholder="Emergency contact name" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Relation</label>
                  <input style={inputStyle} type="text" name="emergencyContact.relation" value={form.emergencyContact.relation} onChange={handleChange} placeholder="e.g., Spouse, Parent" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Phone</label>
                  <input style={inputStyle} type="tel" name="emergencyContact.phone" value={form.emergencyContact.phone} onChange={handleChange} placeholder="+91 98765 43210" disabled={formSubmitting} />
                </div>
              </div>
            </div>

            {/* ── 07 · Bank details ── */}
            <div style={sectionWrap()}>
              <SectionHead index={6} title={SECTIONS[6]} />
              <div style={grid(3)}>
                <div style={field}>
                  <label style={label}>Bank Name</label>
                  <input style={inputStyle} type="text" name="bankDetails.bankName" value={form.bankDetails.bankName} onChange={handleChange} placeholder="Bank name" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Account Number</label>
                  <input style={inputStyle} type="text" name="bankDetails.accountNumber" value={form.bankDetails.accountNumber} onChange={handleChange} placeholder="Account number" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>IFSC Code</label>
                  <input style={inputStyle} type="text" name="bankDetails.ifscCode" value={form.bankDetails.ifscCode} onChange={handleChange} placeholder="IFSC code" disabled={formSubmitting} />
                </div>
              </div>
              <div style={{ ...grid(2), marginTop: 12 }}>
                <div style={field}>
                  <label style={label}>Account Holder Name</label>
                  <input style={inputStyle} type="text" name="bankDetails.accountHolderName" value={form.bankDetails.accountHolderName} onChange={handleChange} placeholder="Name as per bank records" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>Branch Name</label>
                  <input style={inputStyle} type="text" name="bankDetails.branchName" value={form.bankDetails.branchName} onChange={handleChange} placeholder="Branch name / City" disabled={formSubmitting} />
                </div>
              </div>
            </div>

            {/* ── 08 · Government & Statutory IDs ── */}
            <div style={sectionWrap()}>
              <SectionHead index={7} title={SECTIONS[7]} />
              <div style={grid(3)}>
                <div style={field}>
                  <label style={label}>Aadhaar Number</label>
                  <input style={inputStyle} type="text" name="aadhaarNumber" value={form.aadhaarNumber} onChange={handleChange} placeholder="12-digit Aadhaar" maxLength="12" disabled={formSubmitting} />
                  <small style={help}>12-digit UIDAI number</small>
                </div>
                <div style={field}>
                  <label style={label}>PAN Number</label>
                  <input style={inputStyle} type="text" name="panNumber" value={form.panNumber} onChange={handleChange} placeholder="ABCDE1234F" maxLength="10" disabled={formSubmitting} />
                  <small style={help}>10-digit PAN</small>
                </div>
                <div style={field}>
                  <label style={label}>UAN Number</label>
                  <input style={inputStyle} type="text" name="uanNumber" value={form.uanNumber} onChange={handleChange} placeholder="UAN number" disabled={formSubmitting} />
                  <small style={help}>Universal Account Number</small>
                </div>
              </div>
              <div style={{ ...grid(2), marginTop: 12 }}>
                <div style={field}>
                  <label style={label}>PF Number</label>
                  <input style={inputStyle} type="text" name="pfNumber" value={form.pfNumber} onChange={handleChange} placeholder="PF Member ID" disabled={formSubmitting} />
                </div>
                <div style={field}>
                  <label style={label}>ESIC Number</label>
                  <input style={inputStyle} type="text" name="esicNumber" value={form.esicNumber} onChange={handleChange} placeholder="17-digit ESIC / IP number" disabled={formSubmitting} />
                </div>
              </div>
            </div>

            {/* ── 09 · Education & Experience ── */}
            <div style={sectionWrap()}>
              <SectionHead index={8} title={SECTIONS[8]} />
              <div style={grid(2)}>
                <div style={field}>
                  <label style={label}>Highest Qualification</label>
                  <input
                    style={inputStyle}
                    type="text"
                    name="highestQualification"
                    value={form.highestQualification}
                    onChange={handleChange}
                    placeholder="E.g. B.Tech / B.E, MCA, MBA"
                    disabled={formSubmitting}
                  />
                  <small style={help}>Highest completed degree or qualification</small>
                </div>
                <div style={field}>
                  <label style={label}>Total Experience (Years)</label>
                  <input
                    style={inputStyle}
                    type="number"
                    name="totalExperienceYears"
                    value={form.totalExperienceYears}
                    onChange={handleChange}
                    placeholder="E.g. 2.5"
                    step="0.5"
                    min="0"
                    disabled={formSubmitting}
                  />
                  <small style={help}>Relevant previous experience in years</small>
                </div>
              </div>

              {/* Previous Work Experience Entries */}
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px dashed #e5e7eb" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "#111827" }}>Previous Work Experience</div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Add past companies, roles, and tenure</div>
                  </div>
                  <button
                    type="button"
                    disabled={formSubmitting}
                    onClick={() => setForm((prev) => ({
                      ...prev,
                      workExperience: [
                        ...(prev.workExperience || []),
                        { companyName: "", designation: "", fromDate: "", toDate: "", location: "", description: "" },
                      ],
                    }))}
                    style={{
                      padding: "7px 14px",
                      borderRadius: 8,
                      border: "1px solid #0F766E",
                      background: "#F0FDFA",
                      color: "#0F766E",
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    + Add Experience
                  </button>
                </div>

                {(form.workExperience || []).length === 0 ? (
                  <div style={{ padding: 14, borderRadius: 10, background: "#f9fafb", border: "1px solid #e5e7eb", fontSize: 12.5, color: "#6b7280" }}>
                    No previous work experience added. Click &ldquo;+ Add Experience&rdquo; if the employee has prior work history.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {form.workExperience.map((exp, idx) => (
                      <div key={idx} style={{ padding: 14, borderRadius: 12, background: "#f9fafb", border: "1px solid #e5e7eb" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#374151" }}>Experience #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({
                              ...prev,
                              workExperience: prev.workExperience.filter((_, i) => i !== idx),
                            }))}
                            style={{ border: "none", background: "transparent", color: "#DC2626", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                          >
                            Remove
                          </button>
                        </div>
                        <div style={grid(2)}>
                          <div style={field}>
                            <label style={label}>Company Name</label>
                            <input
                              style={inputStyle}
                              type="text"
                              value={exp.companyName}
                              placeholder="E.g. Acme Technologies"
                              disabled={formSubmitting}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.workExperience];
                                  next[idx] = { ...next[idx], companyName: val };
                                  return { ...prev, workExperience: next };
                                });
                              }}
                            />
                          </div>
                          <div style={field}>
                            <label style={label}>Designation / Role</label>
                            <input
                              style={inputStyle}
                              type="text"
                              value={exp.designation}
                              placeholder="E.g. Software Engineer"
                              disabled={formSubmitting}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.workExperience];
                                  next[idx] = { ...next[idx], designation: val };
                                  return { ...prev, workExperience: next };
                                });
                              }}
                            />
                          </div>
                          <div style={field}>
                            <label style={label}>From Date</label>
                            <input
                              style={inputStyle}
                              type="date"
                              value={exp.fromDate}
                              disabled={formSubmitting}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.workExperience];
                                  next[idx] = { ...next[idx], fromDate: val };
                                  return { ...prev, workExperience: next };
                                });
                              }}
                            />
                          </div>
                          <div style={field}>
                            <label style={label}>To Date</label>
                            <input
                              style={inputStyle}
                              type="date"
                              value={exp.toDate}
                              disabled={formSubmitting}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.workExperience];
                                  next[idx] = { ...next[idx], toDate: val };
                                  return { ...prev, workExperience: next };
                                });
                              }}
                            />
                          </div>
                          <div style={field}>
                            <label style={label}>Location</label>
                            <input
                              style={inputStyle}
                              type="text"
                              value={exp.location}
                              placeholder="E.g. Bengaluru / Remote"
                              disabled={formSubmitting}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.workExperience];
                                  next[idx] = { ...next[idx], location: val };
                                  return { ...prev, workExperience: next };
                                });
                              }}
                            />
                          </div>
                          <div style={field}>
                            <label style={label}>Responsibilities / Notes</label>
                            <input
                              style={inputStyle}
                              type="text"
                              value={exp.description}
                              placeholder="Brief summary of role"
                              disabled={formSubmitting}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.workExperience];
                                  next[idx] = { ...next[idx], description: val };
                                  return { ...prev, workExperience: next };
                                });
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── Actions ── */}
            <div style={{
              position: "sticky", bottom: 0,
              padding: "18px 0 0", marginTop: 28,
              borderTop: "0.5px solid #f3f4f6",
              display: "flex", justifyContent: "flex-end", gap: 10,
              background: CARD_BG,
            }}>
              <button
                type="button"
                className="ds-btn-ghost"
                style={btnGhost}
                onClick={resetForm}
                disabled={formSubmitting}
              >
                Reset form
              </button>
              <button
                type="submit"
                className="ds-btn-primary"
                style={{ ...btnPrimary, minWidth: 150 }}
                disabled={formSubmitting}
              >
                {formSubmitting
                  ? <><Spinner size={13} color="rgba(255,255,255,0.35)" accent="#fff" /> Creating</>
                  : "Create employee"}
              </button>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
};

export default HRCreateEmployee;