// src/pages/AdminCreateHR.js
import React, { useEffect, useState, useContext, useMemo } from "react";
import { DepartmentsApi, AuthApi } from "../api";
import { AdminContext } from "../context/AdminContext";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from "../designSystem";

// ─────────────────────────────────────────────────────────────────────────────
// Access-Role constants — MUST mirror backend `constants/roles.js`
// ─────────────────────────────────────────────────────────────────────────────
const ACCESS_ROLES = {
  SUPER_ADMIN: "superadmin",
  HR_ADMIN: "hr_admin",
  MANAGER: "manager",
  TEAM_LEAD: "team_lead",
  EMPLOYEE: "employee",
  FINANCE: "finance",
};

// Who can create whom (mirrors backend ROLE_CREATION_MATRIX)
const ROLE_CREATION_MATRIX = {
  superadmin: ["hr_admin", "manager", "team_lead", "employee", "finance"], // + finance
  hr_admin:   ["manager", "team_lead", "employee"],             // + finance
  manager:    ["team_lead", "employee"],
  team_lead:  [],
  employee:   [],
  finance:    [],                                                          // NEW
};

const ROLE_LABELS = {
  superadmin: "Super Admin",
  hr_admin:   "HR Admin",
  manager:    "Manager",
  team_lead:  "Team Lead",
  employee:   "Employee",
  finance:    "Finance",       // NEW
};

const roleOptionsFor = (currentRole) =>
  (ROLE_CREATION_MATRIX[currentRole] || []).map((value) => ({
    value,
    label: ROLE_LABELS[value],
  }));

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  userPlus: ["M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M19 8v6M22 11h-6"],
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  wallet: ["M21 12V7H5a2 2 0 010-4h14v4", "M3 5v14a2 2 0 002 2h16v-5", "M18 12a2 2 0 000 4h4v-4z"],
  mapPin: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 13a3 3 0 100-6 3 3 0 000 6z"],
  phone: ["M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.37 1.9.72 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0122 16.92z"],
  creditCard: ["M21 4H3a2 2 0 00-2 2v12a2 2 0 002 2h18a2 2 0 002-2V6a2 2 0 00-2-2z", "M1 10h22"],
  file: ["M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z", "M13 2v7h7"],
  check: "M20 6L9 17l-5-5",
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  lock: ["M5 11h14a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a2 2 0 012-2z", "M7 11V7a5 5 0 0110 0v4"],
  mail: ["M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z", "M22 6l-10 7L2 6"],
  image: ["M3 3h18v18H3z", "M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z", "M21 15l-5-5L5 21"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  heart: ["M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"],
  building: ["M3 21h18", "M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16", "M9 9h.01M15 9h.01M9 13h.01M15 13h.01M9 17h.01M15 17h.01"],
  key: ["M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"],
  tag: ["M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z", "M7 7h.01"],
};

// ─── Initial form state ─────────────────────────────────────────────────────
// NOTE: `role` defaults to `hr_admin` because this page is the "Create HR"
// flow. It is still editable and constrained by the current admin's role.
const INITIAL_FORM = {
  employeeId: "",
  email: "",
  password: "",
  firstName: "",
  lastName: "",
  role: ACCESS_ROLES.HR_ADMIN,   // ← ACCESS ROLE
  department: "",                 // ← DEPARTMENT
  designation: "",                // ← DESIGNATION (free text job title)
  dateOfJoining: "",
  employmentType: "full-time",
  reportingManager: "NA",
  weekendType: "sunday",
  salary: { basic: "", hra: "", transport: "", allowances: "", deductions: "" },
  phone: "",
  gender: "male",
  dateOfBirth: "",
  maritalStatus: "single",
  marriageAnniversary: "",
  spouseDetails: { name: "", email: "", phone: "" },
  address: { line1: "", city: "", state: "", zip: "" },
  emergencyContact: { name: "", relation: "", phone: "" },
  bankDetails: { bankName: "", accountNumber: "", ifscCode: "" },
  panNumber: "",
  pfNumber: "",
  uanNumber: "",
  bloodGroup: "",
  profilePicture: null,
  documents: [],
};

// ─── Helper: set nested field ───────────────────────────────────────────────
const setNested = (obj, path, value) => {
  const keys = path.split(".");
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  let ref = copy;
  for (let i = 0; i < keys.length - 1; i++) {
    ref[keys[i]] = Array.isArray(ref[keys[i]]) ? [...ref[keys[i]]] : { ...ref[keys[i]] };
    ref = ref[keys[i]];
  }
  ref[keys[keys.length - 1]] = value;
  return copy;
};

// ─── Field wrappers ─────────────────────────────────────────────────────────
const labelStyle = {
  display: 'block', fontSize: 11.5, fontWeight: 600,
  color: '#9ca3af', marginBottom: 6,
};

const Field = ({ label, children, hint }) => (
  <div>
    <label style={labelStyle}>{label}</label>
    {children}
    {hint && (
      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4, lineHeight: 1.4 }}>
        {hint}
      </div>
    )}
  </div>
);

const Grid = ({ cols = 2, children }) => (
  <div style={{
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fit, minmax(${cols === 5 ? 140 : cols === 4 ? 180 : cols === 3 ? 200 : 220}px, 1fr))`,
    gap: 14,
  }}>
    {children}
  </div>
);

const SectionHeader = ({ icon, tone, title, subtitle }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, marginTop: 4 }}>
    <IconChip tone={tone} size={32}>
      <Icon d={icon} size={15} color={COLORS[tone].text} />
    </IconChip>
    <div>
      <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
      {subtitle && <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 1 }}>{subtitle}</div>}
    </div>
  </div>
);

// ─── Trio preview chip (Department · Access Role · Designation) ─────────────
const TrioPreview = ({ departmentName, role, designation }) => {
  if (!departmentName && !role && !designation) return null;

  const chipStyle = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '5px 10px', borderRadius: 999,
    fontSize: 11.5, fontWeight: 600,
    background: '#f9fafb', border: '0.5px solid #e5e7eb',
    color: '#374151',
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8,
      padding: '10px 12px', background: '#f8fafc',
      border: '0.5px dashed #cbd5e1', borderRadius: 10, marginTop: 12,
    }}>
      <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.3 }}>
        Preview
      </span>
      <span style={chipStyle}>
        <Icon d={Icons.building} size={11} color="#64748b" />
        {departmentName || '—'}
      </span>
      <span style={{ color: '#cbd5e1' }}>·</span>
      <span style={chipStyle}>
        <Icon d={Icons.key} size={11} color="#64748b" />
        {ROLE_LABELS[role] || '—'}
      </span>
      <span style={{ color: '#cbd5e1' }}>·</span>
      <span style={chipStyle}>
        <Icon d={Icons.tag} size={11} color="#64748b" />
        {designation || '—'}
      </span>
    </div>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const AdminCreateHR = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [form, setForm] = useState(INITIAL_FORM);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Roles the current admin is allowed to create
  const creatableRoleOptions = useMemo(
    () => roleOptionsFor(admin?.role),
    [admin?.role]
  );

  // ─── Load departments ─────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPageLoading(true);
      try {
        const res = await DepartmentsApi.fetchDepartments();
        const deps = res.success ? (res.departments || []) : [];
        if (!cancelled) {
          setDepartments(deps);
          if (deps.length === 0)
            setError('No departments found. Please create a department first.');
        }
      } catch (err) {
        console.error("[AdminCreateHR] Error loading departments:", err);
        if (!cancelled) setError("Failed to load departments: " + err.message);
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // If current admin cannot create hr_admin (e.g. only HR Admin logged in),
  // fall back to the first role they can actually create.
  useEffect(() => {
    if (!creatableRoleOptions.length) return;
    const isCurrentValid = creatableRoleOptions.some(r => r.value === form.role);
    if (!isCurrentValid) {
      setForm(prev => ({ ...prev, role: creatableRoleOptions[0].value }));
    }
  }, [creatableRoleOptions, form.role]);

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => setNested(prev, name, value));
  };

  const handleMaritalStatusChange = (e) => {
    const value = e.target.value;
    setForm(prev => ({
      ...prev,
      maritalStatus: value,
      marriageAnniversary: value === "married" ? prev.marriageAnniversary : "",
      spouseDetails: value === "married" ? prev.spouseDetails : { name: "", email: "", phone: "" },
    }));
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    if (name === "profilePicture") {
      setForm(prev => ({ ...prev, profilePicture: files?.[0] || null }));
    } else if (name === "documents") {
      setForm(prev => ({ ...prev, documents: files ? Array.from(files) : [] }));
    }
  };

  // ─── Build FormData ───────────────────────────────────────────────────────
  const buildFormData = () => {
    const formData = new FormData();

    const appendData = (obj, prefix = "") => {
      for (let key in obj) {
        const value = obj[key];
        if (
          value === null ||
          value === undefined ||
          value === "" ||
          (Array.isArray(value) && value.length === 0)
        ) continue;

        if (typeof value === "object" && !(value instanceof File) && !Array.isArray(value)) {
          appendData(value, prefix + key + ".");
        } else if (Array.isArray(value)) {
          value.forEach((file, idx) => {
            if (file instanceof File) formData.append(`${prefix}${key}[${idx}]`, file);
          });
        } else if (value instanceof File) {
          formData.append(prefix + key, value);
        } else {
          formData.append(prefix + key, value.toString());
        }
      }
    };

    appendData(form);
    return formData;
  };

  // ─── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { employeeId, email, password, firstName, lastName, department, role, designation } = form;

      // ── Required field checks ─────────────────────────────────────────
      if (!employeeId || !email || !password || !firstName || !lastName) {
        throw new Error("Please fill in Employee ID, Email, Password, First name and Last name.");
      }
      if (!department) throw new Error("Please select a department.");
      if (!role) throw new Error("Please select an access role.");
      if (!designation.trim()) throw new Error("Please enter a designation (job title).");

      // ── Client-side role guard (server enforces too) ──────────────────
      const allowed = creatableRoleOptions.map(o => o.value);
      if (!allowed.includes(role)) {
        throw new Error(`Your role cannot create a "${ROLE_LABELS[role] || role}" account.`);
      }

      const hasFiles = form.profilePicture || form.documents.length > 0;

      const payload = {
        ...form,
        role,                                   // access role (user-selected)
        designation: designation.trim(),        // job title
        reportingManager: form.reportingManager || "NA",
        weekendType: form.weekendType || "sunday",
      };

      let response;
      if (hasFiles) {
        const fd = buildFormData();
        if (!fd.get("reportingManager")) fd.set("reportingManager", "NA");
        if (!fd.get("weekendType")) fd.set("weekendType", "sunday");
        response = await AuthApi.registerHR(fd);
      } else {
        const { profilePicture, documents, ...jsonData } = payload;
        response = await AuthApi.registerHR(jsonData);
      }

      if (response.success) {
        setSuccess(response.message || "Account created successfully");
        setTimeout(() => setForm(INITIAL_FORM), 2000);
      } else {
        throw new Error(response.message || "Registration failed");
      }
    } catch (err) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setError(null);
    setSuccess(null);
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

  if (!admin || !admin.role) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: "center", border: "0.5px solid #f3f4f6", maxWidth: 340 }}>
          <IconChip tone="red" size={44}>
            <Icon d={Icons.alert} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const selectedDepartmentName = departments.find(
    d => (d._id || d.name) === form.department
  )?.name || form.department;

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky Sub-Header ─────────────────────────────────────────────── */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: CARD_BG, borderBottom: '0.5px solid #f3f4f6' }}>
        <div style={{ padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconChip tone="blue" size={28}>
              <Icon d={Icons.userPlus} size={14} color={COLORS.blue.text} />
            </IconChip>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Create account</div>
              <div style={{ fontSize: 12, color: '#9ca3af' }}>
                Assign a department, access role, and job title
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Badge tone="blue" dot>{departments.length} departments</Badge>
            <button
              className="ds-btn-ghost"
              style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12 }}
              onClick={handleReset}
              disabled={loading}
              type="button"
            >
              Reset form
            </button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, height: 32, padding: '0 14px', fontSize: 12 }}
              onClick={handleSubmit}
              disabled={loading}
              type="button"
            >
              {loading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.check} size={12} color="#fff" />}
              {loading ? 'Creating…' : 'Create account'}
            </button>
          </div>
        </div>
      </div>

      <main style={{ padding: '24px 24px 48px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>

          {/* ── Notifications ─────────────────────────────────────────────── */}
          {error && (
            <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
              <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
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

          {pageLoading ? (
            <Card style={{ padding: 60, textAlign: 'center' }}>
              <Spinner size={30} />
              <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading departments…</p>
            </Card>
          ) : (
            <form onSubmit={handleSubmit} encType="multipart/form-data">

              {/* ── ORGANISATION (Department · Access Role · Designation) ── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader
                  icon={Icons.briefcase}
                  tone="purple"
                  title="Organisation"
                  subtitle="Department is where they work — Access Role is what they can do — Designation is their job title"
                />

                <Grid cols={3}>
                  {/* DEPARTMENT */}
                  <Field label="Department *" hint="Where the employee works (e.g., HR, Finance, IT)">
                    <select
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      style={{ ...inputStyle, cursor: 'pointer' }}
                      required
                    >
                      <option value="">Select department</option>
                      {departments.map(d => (
                        <option key={d._id || d.name} value={d._id || d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  {/* ACCESS ROLE */}
                  <Field label="Access Role *" hint="What they can do inside the HRMS">
                    <select
                      name="role"
                      value={form.role}
                      onChange={handleChange}
                      style={{ ...inputStyle, cursor: 'pointer' }}
                      required
                    >
                      {creatableRoleOptions.length === 0 && (
                        <option value="">No roles available</option>
                      )}
                      {creatableRoleOptions.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </Field>

                  {/* DESIGNATION */}
                  <Field label="Designation *" hint="Actual job title (e.g., HR Manager, Accountant, Software Engineer)">
                    <input
                      type="text"
                      name="designation"
                      value={form.designation}
                      onChange={handleChange}
                      placeholder="e.g., HR Manager"
                      style={inputStyle}
                      required
                    />
                  </Field>
                </Grid>

                {/* Live trio preview */}
                <TrioPreview
                  departmentName={selectedDepartmentName}
                  role={form.role}
                  designation={form.designation.trim()}
                />
              </Card>

              {/* ── BASIC INFORMATION ─────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.user} tone="blue" title="Basic information" subtitle="Core identity & employment details" />
                <Grid cols={2}>
                  <Field label="Employee ID *">
                    <input type="text" name="employeeId" value={form.employeeId}
                      onChange={handleChange} placeholder="e.g., HR001"
                      style={{ ...inputStyle, fontFamily: mono }} required />
                  </Field>
                  <Field label="First name *">
                    <input type="text" name="firstName" value={form.firstName}
                      onChange={handleChange} placeholder="First name"
                      style={inputStyle} required />
                  </Field>
                  <Field label="Last name *">
                    <input type="text" name="lastName" value={form.lastName}
                      onChange={handleChange} placeholder="Last name"
                      style={inputStyle} required />
                  </Field>
                  <Field label="Email *">
                    <input type="email" name="email" value={form.email}
                      onChange={handleChange} placeholder="name@company.com"
                      style={inputStyle} required />
                  </Field>
                  <Field label="Temporary password *">
                    <input type="password" name="password" value={form.password}
                      onChange={handleChange} placeholder="Set a temporary password"
                      style={inputStyle} required />
                  </Field>
                  <Field label="Date of joining">
                    <input type="date" name="dateOfJoining" value={form.dateOfJoining}
                      onChange={handleChange} style={inputStyle} />
                  </Field>
                  <Field label="Employment type">
                    <select name="employmentType" value={form.employmentType}
                      onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="full-time">Full Time</option>
                      <option value="part-time">Part Time</option>
                      <option value="contract">Contract</option>
                    </select>
                  </Field>
                  <Field label="Reporting manager (optional)"
                    hint="Leave empty if this user should not report to anyone (stored as NA)">
                    <input type="text" name="reportingManager"
                      value={form.reportingManager === "NA" ? "" : form.reportingManager}
                      onChange={handleChange} placeholder="Manager ID (optional)"
                      style={{ ...inputStyle, fontFamily: mono }} />
                  </Field>
                  <Field label="Weekend type" hint="Select the weekly off days">
                    <select name="weekendType" value={form.weekendType}
                      onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="sunday">Sunday only</option>
                      <option value="saturday_sunday">Saturday & Sunday</option>
                    </select>
                  </Field>
                </Grid>
              </Card>

              {/* ── PERSONAL INFORMATION ──────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.heart} tone="red" title="Personal information" subtitle="Contact & demographics" />
                <div style={{ marginBottom: 14 }}>
                  <Grid cols={3}>
                    <Field label="Phone">
                      <input type="text" name="phone" value={form.phone}
                        onChange={handleChange} placeholder="Phone number" style={inputStyle} />
                    </Field>
                    <Field label="Gender">
                      <select name="gender" value={form.gender}
                        onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>
                    <Field label="Date of birth">
                      <input type="date" name="dateOfBirth" value={form.dateOfBirth}
                        onChange={handleChange} style={inputStyle} />
                    </Field>
                  </Grid>
                </div>
                <Grid cols={3}>
                  <Field label="Marital status">
                    <select name="maritalStatus" value={form.maritalStatus}
                      onChange={handleMaritalStatusChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="single">Single</option>
                      <option value="married">Married</option>
                      <option value="other">Other</option>
                    </select>
                  </Field>
                  {form.maritalStatus === "married" && (
                    <>
                      <Field label="Marriage anniversary">
                        <input type="date" name="marriageAnniversary"
                          value={form.marriageAnniversary}
                          onChange={handleChange} style={inputStyle} />
                      </Field>
                      <Field label="Spouse name">
                        <input type="text" name="spouseDetails.name"
                          value={form.spouseDetails.name}
                          onChange={handleChange} placeholder="Spouse name" style={inputStyle} />
                      </Field>
                      <Field label="Spouse email">
                        <input type="email" name="spouseDetails.email"
                          value={form.spouseDetails.email}
                          onChange={handleChange} placeholder="spouse@email.com" style={inputStyle} />
                      </Field>
                      <Field label="Spouse phone">
                        <input type="text" name="spouseDetails.phone"
                          value={form.spouseDetails.phone}
                          onChange={handleChange} placeholder="Spouse phone" style={inputStyle} />
                      </Field>
                    </>
                  )}
                  <Field label="Blood group">
                    <select name="bloodGroup" value={form.bloodGroup}
                      onChange={handleChange} style={{ ...inputStyle, cursor: 'pointer' }}>
                      <option value="">Select blood group</option>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </Field>
                </Grid>
              </Card>

              {/* ── SALARY ───────────────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.wallet} tone="green" title="Salary information" subtitle="Monthly compensation breakdown (₹)" />
                <Grid cols={5}>
                  {[
                    { key: 'basic', label: 'Basic' },
                    { key: 'hra', label: 'HRA' },
                    { key: 'transport', label: 'Transport' },
                    { key: 'allowances', label: 'Allowances' },
                    { key: 'deductions', label: 'Deductions' },
                  ].map(({ key, label }) => (
                    <Field key={key} label={label}>
                      <input type="number" name={`salary.${key}`}
                        value={form.salary[key]} onChange={handleChange}
                        placeholder={label}
                        style={{ ...inputStyle, fontFamily: mono }} />
                    </Field>
                  ))}
                </Grid>
              </Card>

              {/* ── ADDRESS ───────────────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.mapPin} tone="purple" title="Address" subtitle="Current residential address" />
                <Grid cols={4}>
                  <Field label="Line 1">
                    <input type="text" name="address.line1" value={form.address.line1}
                      onChange={handleChange} placeholder="Address line 1" style={inputStyle} />
                  </Field>
                  <Field label="City">
                    <input type="text" name="address.city" value={form.address.city}
                      onChange={handleChange} placeholder="City" style={inputStyle} />
                  </Field>
                  <Field label="State">
                    <input type="text" name="address.state" value={form.address.state}
                      onChange={handleChange} placeholder="State" style={inputStyle} />
                  </Field>
                  <Field label="ZIP">
                    <input type="text" name="address.zip" value={form.address.zip}
                      onChange={handleChange} placeholder="ZIP" style={{ ...inputStyle, fontFamily: mono }} />
                  </Field>
                </Grid>
              </Card>

              {/* ── EMERGENCY CONTACT ─────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.phone} tone="amber" title="Emergency contact" subtitle="Who to reach in case of emergency" />
                <Grid cols={3}>
                  <Field label="Name">
                    <input type="text" name="emergencyContact.name"
                      value={form.emergencyContact.name}
                      onChange={handleChange} placeholder="Contact name" style={inputStyle} />
                  </Field>
                  <Field label="Relation">
                    <input type="text" name="emergencyContact.relation"
                      value={form.emergencyContact.relation}
                      onChange={handleChange} placeholder="Relation" style={inputStyle} />
                  </Field>
                  <Field label="Phone">
                    <input type="text" name="emergencyContact.phone"
                      value={form.emergencyContact.phone}
                      onChange={handleChange} placeholder="Phone" style={inputStyle} />
                  </Field>
                </Grid>
              </Card>

              {/* ── BANK DETAILS ──────────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.creditCard} tone="blue" title="Bank details" subtitle="Account information for payroll" />
                <Grid cols={3}>
                  <Field label="Bank name">
                    <input type="text" name="bankDetails.bankName"
                      value={form.bankDetails.bankName}
                      onChange={handleChange} placeholder="Bank name" style={inputStyle} />
                  </Field>
                  <Field label="Account number">
                    <input type="text" name="bankDetails.accountNumber"
                      value={form.bankDetails.accountNumber}
                      onChange={handleChange} placeholder="Account number"
                      style={{ ...inputStyle, fontFamily: mono }} />
                  </Field>
                  <Field label="IFSC code">
                    <input type="text" name="bankDetails.ifscCode"
                      value={form.bankDetails.ifscCode}
                      onChange={handleChange} placeholder="IFSC"
                      style={{ ...inputStyle, fontFamily: mono, textTransform: 'uppercase' }} />
                  </Field>
                </Grid>
              </Card>

              {/* ── GOVERNMENT IDs ────────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.shield} tone="purple" title="Government IDs" subtitle="Tax & statutory identifiers" />
                <Grid cols={3}>
                  <Field label="PAN">
                    <input type="text" name="panNumber" value={form.panNumber}
                      onChange={handleChange} placeholder="PAN"
                      style={{ ...inputStyle, fontFamily: mono, textTransform: 'uppercase' }} />
                  </Field>
                  <Field label="PF number">
                    <input type="text" name="pfNumber" value={form.pfNumber}
                      onChange={handleChange} placeholder="PF"
                      style={{ ...inputStyle, fontFamily: mono }} />
                  </Field>
                  <Field label="UAN">
                    <input type="text" name="uanNumber" value={form.uanNumber}
                      onChange={handleChange} placeholder="UAN"
                      style={{ ...inputStyle, fontFamily: mono }} />
                  </Field>
                </Grid>
              </Card>

              {/* ── ATTACHMENTS ───────────────────────────────────────────── */}
              <Card style={{ padding: 24, marginBottom: 20 }}>
                <SectionHeader icon={Icons.file} tone="slate" title="Attachments" subtitle="Profile photo & supporting documents" />
                <Grid cols={2}>
                  <Field label="Profile picture">
                    <div style={{
                      border: '1px dashed #e5e7eb', borderRadius: 10, padding: 14,
                      background: '#f9fafb', display: 'flex', alignItems: 'center', gap: 12,
                    }}>
                      <IconChip tone="blue" size={38}>
                        <Icon d={Icons.image} size={16} color={COLORS.blue.text} />
                      </IconChip>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <input type="file" name="profilePicture"
                          onChange={handleFileChange} accept="image/*"
                          style={{ fontSize: 12, width: '100%' }} />
                        {form.profilePicture && (
                          <div style={{ fontSize: 11, color: COLORS.blue.text, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Selected: {form.profilePicture.name}
                          </div>
                        )}
                      </div>
                    </div>
                  </Field>
                  <Field label="Documents">
                    <div style={{
                      border: '1px dashed #e5e7eb', borderRadius: 10, padding: 14,
                      background: '#f9fafb', display: 'flex', alignItems: 'center', gap: 12,
                    }}>
                      <IconChip tone="slate" size={38}>
                        <Icon d={Icons.file} size={16} color={COLORS.slate.text} />
                      </IconChip>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <input type="file" name="documents"
                          onChange={handleFileChange}
                          accept=".pdf,.doc,.docx,.jpg,.png" multiple
                          style={{ fontSize: 12, width: '100%' }} />
                        {form.documents.length > 0 && (
                          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>
                            {form.documents.length} file(s) selected
                          </div>
                        )}
                      </div>
                    </div>
                  </Field>
                </Grid>
              </Card>

              {/* ── Sticky bottom action bar ─────────────────────────────── */}
              <div style={{
                position: 'sticky', bottom: 16, zIndex: 5,
                display: 'flex', justifyContent: 'flex-end', gap: 10,
                padding: 14, borderRadius: 12,
                background: CARD_BG, border: '0.5px solid #f3f4f6',
                boxShadow: '0 -4px 20px rgba(15,23,42,0.06)',
              }}>
                <button
                  type="button"
                  className="ds-btn-ghost"
                  style={btnGhost}
                  onClick={handleReset}
                  disabled={loading}
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, minWidth: 200 }}
                  disabled={loading}
                >
                  {loading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.userPlus} size={12} color="#fff" />}
                  {loading ? 'Creating account…' : 'Create account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminCreateHR;