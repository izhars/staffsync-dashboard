import React, { useContext, useState, useMemo, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AdminContext, normalizeRole, ROLE_LABELS } from '../context/AdminContext';
import { COLORS, CARD_BG, PRIMARY, font, mono } from '../designSystem';

// ─────────────────────────────────────────────────────────────
// Premium inline SVG icons (stroke-based, 1.6px, rounded caps)
// ─────────────────────────────────────────────────────────────
const Icon = ({ path, size = 18, stroke = 1.6 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {path}
  </svg>
);

const ICONS = {
  policy: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  token: (
    <>
      <circle cx="8" cy="12" r="4" />
      <path d="M12 12h9" />
      <path d="M18 12v3" />
      <path d="M15 12v2" />
    </>
  ),
  reports: (
    <>
      <path d="M3 3v18h18" />
      <path d="M7 14l3-3 3 3 4-5" />
    </>
  ),
  geo: (
    <>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  face: (
    <>
      <path d="M4 8V5a1 1 0 0 1 1-1h3" />
      <path d="M20 8V5a1 1 0 0 0-1-1h-3" />
      <path d="M4 16v3a1 1 0 0 0 1 1h3" />
      <path d="M20 16v3a1 1 0 0 1-1 1h-3" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  addHR: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M19 8v6M22 11h-6" />
    </>
  ),
  addEmp: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M19 8v6M22 11h-6" />
    </>
  ),
  team: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.9" />
      <path d="M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  awards: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5" />
    </>
  ),
  badges: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M9 15v6l3-2 3 2v-6" />
    </>
  ),
  department: (
    <>
      <rect x="3" y="3" width="8" height="18" rx="1.5" />
      <rect x="13" y="8" width="8" height="13" rx="1.5" />
      <path d="M6 7h2M6 11h2M6 15h2M16 12h2M16 16h2" />
    </>
  ),
  today: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <path d="m9 16 2 2 4-4" />
    </>
  ),
  allAtt: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
    </>
  ),
  leave: (
    <>
      <path d="M2 22s2-3 6-3 6 3 10 3 4-2 4-2V8s-2 2-4 2-4-3-8-3-6 3-8 3v12z" />
      <path d="M12 15V3" />
    </>
  ),
  combo: (
    <>
      <path d="M17 1l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 23l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </>
  ),
  shift: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  holiday: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <circle cx="12" cy="15" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  celebration: (
    <>
      <path d="M5.5 8.5 3 12l3.5 3.5L10 12 6.5 8.5z" />
      <path d="M14 2v4M20 8h4M19 3l-3 3M22 13l-3 3" />
      <circle cx="10" cy="15" r="1.5" />
      <circle cx="16" cy="12" r="1.5" />
      <circle cx="18" cy="17" r="1.5" />
    </>
  ),
  finance: (
    <>
      <path d="M12 2v20" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </>
  ),
  payroll: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  expenses: (
    <>
      <path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  category: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </>
  ),
  project: (
    <>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      <polygon points="12 11 12 17 17 14" />
    </>
  ),
  tasks: (
    <>
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </>
  ),
  announce: (
    <>
      <path d="m3 11 18-5v12L3 14v-3z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </>
  ),
  feedback: (
    <>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M8 9h8M8 13h5" />
    </>
  ),
  polls: (
    <>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  assets: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
    </>
  ),
  faq: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </>
  ),
  helps: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <path d="M9 7h6M9 11h6" />
    </>
  ),
  about: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4M12 8h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  chevronLeft: (
    <>
      <path d="m15 18-6-6 6-6" />
    </>
  ),
  chevronRight: (
    <>
      <path d="m9 18 6-6-6-6" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </>
  ),
  email: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="m5.6 5.6 2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </>
  ),
  apk: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 7h6M9 11h6" />
      <path d="M12 15v3m-3-3 3 3 3-3" />
    </>
  ),
  reimbursement: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M7 14h4" />
      <path d="M16 13v5m-2-2 2 2 2-2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    </>
  ),
  chat: (
    <>
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-4-.9L3 21l1.9-5.5a8.4 8.4 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5z" />
      <path d="M8 12h8M8 8h5" />
    </>
  ),
  ticket: (
    <>
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
      <path d="M13 5v2M13 11v2M13 17v2" />
    </>
  ),
  recruitment: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <path d="M12 12v4M10 14h4" />
    </>
  ),
  diagnostics: (
    <>
      <path d="M3 12h4l3-7 4 14 3-7h4" />
      <circle cx="12" cy="12" r="9" opacity="0.25" />
    </>
  ),
  regularization: (
    <>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </>
  ),
};

const PLATFORM_MENU_ITEMS = [
  { path: '/platform/overview', label: 'Platform Overview', icon: 'dashboard', description: 'Cross-tenant SaaS metrics, MRR, and renewal analytics', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/organizations', label: 'Organization Directory', icon: 'department', description: 'Manage customer organizations, licenses, and limits', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/subscriptions', label: 'Subscription Manager', icon: 'token', description: 'Track active, trialing, and expired company subscriptions', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/plans', label: 'Pricing & Feature Gates', icon: 'finance', description: 'Configure tiers, pricing, limits, and feature access flags', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/revenue', label: 'Revenue & Invoices', icon: 'reports', description: 'Track payments, invoice logs, and manual billing', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/employee-analytics', label: 'Employee Analytics', icon: 'team', description: 'Aggregated cross-tenant workforce metrics and utilization', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/usage-analytics', label: 'Usage Telemetry', icon: 'geo', description: 'Monitor active sessions, storage consumption, and feature adoption', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/support-audit', label: 'Support & Audit Logs', icon: 'policy', description: 'Customer support tickets and platform administrator audit trails', roles: ['platform_superadmin', 'platform_admin'], category: 'SaaS Control Plane' },
  { path: '/platform/apk-management', label: 'APK Management', icon: 'apk', description: 'Upload and publish Android app updates', roles: ['platform_superadmin', 'platform_admin'], category: 'Developer Tools' },
  { path: '/platform/diagnostics', label: 'Developer Diagnostics', icon: 'diagnostics', description: 'API health, database telemetry, and request tester', roles: ['platform_superadmin', 'platform_admin'], category: 'Developer Tools' },
];

const MENU_ITEMS = [
  // ── Overview ──
  { path: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard', description: 'Key metrics and performance overview', roles: ['platform_admin', 'superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Overview' },
  { path: '/admin/token', label: 'Token Management', icon: 'token', description: 'Issue and revoke API tokens and access keys', roles: ['superadmin', 'hr_admin'], category: 'Overview' },
  { path: '/admin/diagnostics', label: 'Developer Diagnostics', icon: 'diagnostics', description: 'API health, database telemetry, and request tester', roles: ['superadmin'], category: 'Developer Tools' },
  { path: '/admin/attendance-report', label: 'Reports & Analytics', icon: 'reports', description: 'Attendance trends and analytical reports', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead'], category: 'Overview' },
  { path: '/admin/recruitment', label: 'Recruitment & ATS', icon: 'recruitment', description: 'Job openings, candidate pipeline, interviews, and hiring', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Overview' },
  { path: '/admin/pre-onboarding', label: 'Pre-Onboarding', icon: 'sparkles', description: 'Verify candidate details & documents before creating employee accounts', roles: ['superadmin', 'hr_admin'], category: 'Overview' },
  // ── Organization ──
  { path: '/admin/policies', label: 'Company Policies', icon: 'policy', description: 'Company policies, guidelines, versioning, and compliance acknowledgements', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Organization' },
  { path: '/admin/geo-fence', label: 'Geo-Fence Locations', icon: 'geo', description: 'Define office/site boundaries for geo-fenced attendance', roles: ['superadmin', 'hr_admin'], category: 'Organization' },
  { path: '/admin/face-enrollments', label: 'Face Enrollments', icon: 'face', description: 'Manage biometric face enrollment records', roles: ['superadmin', 'hr_admin'], category: 'Organization' },
  { path: '/admin/department', label: 'Departments', icon: 'department', description: 'Organize and structure company departments', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead'], category: 'Organization' },
  // ── User Management ──
  { path: '/admin/create-hr', label: 'Add HR Manager', icon: 'addHR', description: 'Create and configure new HR manager accounts', roles: ['superadmin'], category: 'User Management' },
  { path: '/admin/create-employee', label: 'Add Employee', icon: 'addEmp', description: 'Register a new team member', roles: ['superadmin', 'hr_admin'], category: 'User Management' },
  { path: '/admin/all-employee', label: 'Team Directory', icon: 'team', description: 'Browse and manage all employee records', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead'], category: 'User Management' },
  { path: '/admin/probation', label: 'Probation Management', icon: 'onboarding', description: 'Monitor probation timelines, confirm, extend, or review employees', roles: ['superadmin', 'hr_admin'], category: 'User Management' },
  { path: '/admin/resignations', label: 'Resignation Management', icon: 'logout', description: 'Manage employee resignations, notice periods, clearances, F&F, and exit documents', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead'], category: 'User Management' },
  { path: '/admin/my-resignation', label: 'My Resignation', icon: 'logout', description: 'Submit and track your resignation request and exit clearances', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'User Management' },
  { path: '/admin/awards', label: 'Awards', icon: 'awards', description: 'Assign and track employee awards', roles: ['superadmin', 'hr_admin', 'manager'], category: 'User Management' },
  { path: '/admin/badges', label: 'Badge Management', icon: 'badges', description: 'Create and edit recognition badges', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead'], category: 'User Management' },
  // ── Attendance ──
  { path: '/admin/attendence-today', label: "Today's Attendance", icon: 'today', description: "View today's live attendance status", roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Attendance' },
  { path: '/admin/attendence-all', label: 'All Attendance', icon: 'allAtt', description: 'Browse historical attendance records', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead'], category: 'Attendance' },
  { path: '/admin/leaves', label: 'Leave Management', icon: 'leave', description: 'Review and approve leave requests', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Attendance' },
  { path: '/admin/regularization', label: 'Regularization', icon: 'regularization', description: 'Missed punch-out & attendance correction requests', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Attendance' },
  { path: '/admin/combooff', label: 'Combo Review', icon: 'combo', description: 'Review and approve combo-off requests', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead'], category: 'Attendance' },
  { path: '/admin/shifts', label: 'Shift Management', icon: 'shift', description: 'Create, manage, and assign employee shifts', roles: ['superadmin', 'hr_admin', 'manager'], category: 'Attendance' },
  // ── Calendar ──
  { path: '/admin/holiday', label: 'Holiday Calendar', icon: 'holiday', description: 'Manage company holidays and observances', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Calendar' },
  { path: '/admin/celebrations', label: 'Celebrations', icon: 'celebration', description: 'Manage birthdays, anniversaries, and events', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Calendar' },
  // ── Finance ──
  { path: '/admin/payroll', label: 'Payroll & Disbursements', icon: 'payroll', description: 'Review, process, and disburse employee payroll', roles: ['superadmin', 'hr_admin', 'finance'], category: 'Finance' },
  { path: '/admin/expenses', label: 'All Expenses', icon: 'expenses', description: 'Review expense reports and approval status', roles: ['superadmin', 'hr_admin', 'finance'], category: 'Finance' },
  { path: '/admin/category-expense', label: 'Category-Expense Management', icon: 'category', description: 'Configure expense categories and rules', roles: ['superadmin', 'hr_admin', 'finance'], category: 'Finance' },
  { path: '/admin/reimbursement-batches', label: 'Reimbursement Batches', icon: 'reimbursement', description: 'Manage and review reimbursement batches', roles: ['superadmin', 'hr_admin', 'finance'], category: 'Finance' },
  // ── Tasks & Projects ──
  { path: '/admin/projects', label: 'Projects', icon: 'project', description: 'Manage projects, teams, deadlines & project chat', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Tasks' },
  { path: '/admin/tasks', label: 'Tasks', icon: 'tasks', description: 'Create, assign, and track tasks', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Tasks' },
  // ── Communication ──
  { path: '/admin/announcements', label: 'Announcements', icon: 'announce', description: 'Publish company-wide announcements', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Communication' },
  { path: '/admin/email', label: 'Email', icon: 'email', description: 'Send and manage email campaigns to employees', roles: ['superadmin', 'hr_admin'], category: 'Communication' },
  { path: '/admin/feedback-summary', label: 'Employee Feedback', icon: 'feedback', description: 'View feedback trends and sentiment analytics', roles: ['superadmin', 'hr_admin', 'manager'], category: 'Communication' },
  { path: '/admin/polls', label: 'Employee Polls', icon: 'polls', description: 'Create polls and view response analytics', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Communication' },
  { path: '/admin/chat', label: 'Team Chat', icon: 'chat', description: 'View conversations and communicate with employees', roles: ['superadmin', 'hr_admin', 'manager', 'team_lead', 'employee'], category: 'Communication' },
  // ── Resources ──
  { path: '/admin/assets', label: 'Assets', icon: 'assets', description: 'Track and manage company asset inventory', roles: ['superadmin', 'hr_admin', 'manager'], category: 'Resources' },
  // ── Help ──
  { path: '/admin/tickets', label: 'Support Tickets', icon: 'ticket', description: 'Manage employee support tickets, status, and replies', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Help' },
  { path: '/admin/help-faq', label: 'Help & FAQs', icon: 'faq', description: 'Manage FAQ categories, questions, and help topics', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Help' },
  { path: '/admin/about', label: 'About', icon: 'about', description: 'Edit company info and internal documentation', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Help' },
  { path: '/admin/profile', label: 'My Profile', icon: 'user', description: 'View your personal and employment details', roles: ['superadmin', 'hr_admin', 'finance', 'manager', 'team_lead', 'employee'], category: 'Overview' },
];

const Sidebar = ({
  isCollapsed: externalCollapsed,
  onToggle,
  mobileOpen = false,
  onMobileClose = () => { },
}) => {
  const { admin, logout, organization } = useContext(AdminContext);
  const location = useLocation();
  const navigate = useNavigate();

  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [hoveredItem, setHoveredItem] = useState(null);

  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );
  const [isMobileView, setIsMobileView] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 960 : false
  );

  const scrollContainerRef = useRef(null);
  const scrollSaveTimeoutRef = useRef(null);

  const hasAnimated = useRef(
    typeof sessionStorage !== 'undefined' &&
    sessionStorage.getItem('sidebar-animated') === '1'
  );

  const isCollapsed =
    externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;

  const toggleSidebar =
    externalCollapsed !== undefined
      ? onToggle
      : () => setInternalCollapsed((prev) => !prev);

  const isActive = useMemo(
    () => (path) => location.pathname === path,
    [location.pathname]
  );

  const currentRole = useMemo(() => normalizeRole(admin?.role), [admin?.role]);

  const filteredMenuItems = useMemo(() => {
    if (!currentRole) return [];
    const isPlatform = currentRole === 'platform_superadmin' || currentRole === 'platform_admin';
    const sourceList = isPlatform ? PLATFORM_MENU_ITEMS : MENU_ITEMS;
    let items = sourceList.filter((item) => item.roles.includes(currentRole));
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      items = items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      );
    }
    return items;
  }, [currentRole, searchTerm]);

  const groupedItems = useMemo(() => {
    const groups = {};
    filteredMenuItems.forEach((item) => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredMenuItems]);

  useEffect(() => {
    if (!hasAnimated.current) {
      sessionStorage.setItem('sidebar-animated', '1');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia('(max-width: 960px)');
    const handleChange = (e) => {
      setIsMobileView(e.matches);
      setViewportWidth(window.innerWidth);
    };

    setIsMobileView(mq.matches);
    setViewportWidth(window.innerWidth);

    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
    } else {
      mq.addListener(handleChange);
    }

    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);

    return () => {
      if (mq.removeEventListener) {
        mq.removeEventListener('change', handleChange);
      } else {
        mq.removeListener(handleChange);
      }
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem('admin-sidebar-scroll');
    if (saved && scrollContainerRef.current) {
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = parseInt(saved, 10);
        }
      });
    }
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    return () => {
      if (container) {
        sessionStorage.setItem(
          'admin-sidebar-scroll',
          container.scrollTop.toString()
        );
      }
    };
  }, []);

  const handleScroll = () => {
    if (scrollSaveTimeoutRef.current) {
      clearTimeout(scrollSaveTimeoutRef.current);
    }
    scrollSaveTimeoutRef.current = setTimeout(() => {
      if (scrollContainerRef.current) {
        sessionStorage.setItem(
          'admin-sidebar-scroll',
          scrollContainerRef.current.scrollTop.toString()
        );
      }
    }, 150);
  };

  const handleNavClick = () => {
    if (scrollContainerRef.current) {
      sessionStorage.setItem(
        'admin-sidebar-scroll',
        scrollContainerRef.current.scrollTop.toString()
      );
    }
    if (mobileOpen) onMobileClose();
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      sessionStorage.setItem('admin-sidebar-scroll', '0');
    }
  };

  // ───── Design tokens ─────
  const T = {
    bg: CARD_BG,
    border: '#f3f4f6',
    text: '#1a1d29',
    textSecondary: '#6b7280',
    textMuted: '#9ca3af',
    hover: '#f9fafb',
    cornerAccent: '#e0e7ff',
  };

  const styles = {
    sidebar: {
      width: isCollapsed ? '76px' : '264px',
      height: 'calc(100vh - 24px)',
      background: T.bg,
      color: T.text,
      boxSizing: 'border-box',
      position: 'fixed',
      left: 12,
      top: 12,
      zIndex: 1000,
      transition: 'width 0.25s ease',
      border: `0.5px solid ${T.border}`,
      borderRadius: 16,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      fontFamily: font,
      boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
    },
    cornerBorder: {
      position: 'absolute',
      top: -1,
      left: -1,
      width: 80,
      height: 80,
      pointerEvents: 'none',
      borderTop: `2px solid ${T.cornerAccent}`,
      borderLeft: `2px solid ${T.cornerAccent}`,
      borderTopLeftRadius: 16,
      borderBottomRightRadius: '100%',
      zIndex: 5,
      boxSizing: 'border-box',
    },
    header: {
      padding: isCollapsed ? '18px 14px' : '20px 20px 16px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: isCollapsed ? 'center' : 'space-between',
      borderBottom: `0.5px solid ${T.border}`,
      flexShrink: 0,
      position: 'relative',
      zIndex: 2,
    },
    logoWrapper: { display: isCollapsed ? 'none' : 'flex', flexDirection: 'column' },
    logo: { margin: 0, fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 2, letterSpacing: '-0.01em' },
    subtitle: { fontSize: 10, color: T.textMuted, fontWeight: 600, marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.08em' },
    toggleButton: {
      background: '#fff',
      border: `0.5px solid ${T.border}`,
      borderRadius: 8,
      color: T.textSecondary,
      cursor: 'pointer',
      padding: '7px 9px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 32,
      fontSize: 13,
      flexShrink: 0,
      transition: 'background 0.15s ease',
    },
    searchContainer: {
      padding: '14px 14px 12px',
      display: isCollapsed ? 'none' : 'block',
      flexShrink: 0,
      position: 'relative',
      zIndex: 2,
    },
    searchWrapper: {
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
    },
    searchIcon: {
      position: 'absolute',
      left: 10,
      color: T.textMuted,
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
    },
    searchInput: {
      width: '100%',
      height: 34,
      padding: '0 12px 0 32px',
      background: '#f9fafb',
      border: `0.5px solid ${T.border}`,
      borderRadius: 8,
      color: T.text,
      fontSize: 12.5,
      fontFamily: font,
      transition: 'border-color 0.15s ease',
      outline: 'none',
    },
    nav: {
      flex: 1,
      overflowY: 'auto',
      overflowX: 'hidden',
      padding: '4px 10px 14px',
      position: 'relative',
      zIndex: 2,
    },
    categoryLabel: {
      fontSize: 10.5,
      fontWeight: 600,
      color: T.textMuted,
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      padding: '14px 8px 6px',
      display: isCollapsed ? 'none' : 'block',
    },
    menuItem: { marginBottom: 1, borderRadius: 8, overflow: 'hidden', position: 'relative' },
    link: {
      display: 'flex',
      alignItems: 'center',
      padding: isCollapsed ? '9px' : '8px 10px',
      color: T.textSecondary,
      backgroundColor: 'transparent',
      textDecoration: 'none',
      fontWeight: 500,
      fontSize: 12.5,
      transition: 'background 0.15s ease, color 0.15s ease',
      justifyContent: isCollapsed ? 'center' : 'flex-start',
      position: 'relative',
      borderRadius: 8,
      gap: isCollapsed ? 0 : 10,
    },
    activeLink: {
      background: COLORS.blue.bg,
      color: COLORS.blue.text,
      fontWeight: 600,
    },
    iconWrapper: {
      fontSize: 16,
      minWidth: 20,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    content: { flex: 1, minWidth: 0, display: isCollapsed ? 'none' : 'block' },
    label: { fontWeight: 500, marginBottom: 1, fontSize: 12.5, lineHeight: 1.3 },
    description: { fontSize: 10.5, color: T.textMuted, lineHeight: 1.3 },
    footer: {
      marginTop: 'auto',
      padding: '12px 14px 16px',
      borderTop: `0.5px solid ${T.border}`,
      flexShrink: 0,
      position: 'relative',
      zIndex: 2,
    },
    userInfo: {
      background: '#f9fafb',
      borderRadius: 10,
      padding: isCollapsed ? 10 : '11px 12px',
      textAlign: isCollapsed ? 'center' : 'left',
      marginBottom: 10,
      border: `0.5px solid ${T.border}`,
    },
    userAvatar: {
      width: isCollapsed ? 28 : 34,
      height: isCollapsed ? 28 : 34,
      borderRadius: '50%',
      background: COLORS.blue.bg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: isCollapsed ? 12 : 13,
      color: COLORS.blue.text,
      fontWeight: 700,
      margin: isCollapsed ? '0 auto' : '0 0 7px 0',
      flexShrink: 0,
      fontFamily: mono,
    },
    userName: { fontWeight: 600, fontSize: 12.5, color: T.text, marginBottom: 1 },
    userRole: {
      fontSize: 10,
      color: T.textMuted,
      fontWeight: 500,
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
    },
    logoutButton: {
      width: '100%',
      color: COLORS.red.text,
      display: 'flex',
      alignItems: 'center',
      padding: '8px 12px',
      borderRadius: 8,
      fontSize: 12,
      fontWeight: 500,
      background: COLORS.red.bg,
      border: `0.5px solid ${COLORS.red.border}`,
      cursor: 'pointer',
      justifyContent: isCollapsed ? 'center' : 'flex-start',
      gap: isCollapsed ? 0 : 10,
      transition: 'background 0.15s ease',
    },
    logoutIcon: { fontSize: 14, flexShrink: 0, display: 'flex', alignItems: 'center' },
  };

  const computedSidebarStyle = { ...styles.sidebar };
  if (isMobileView) {
    const mobileWidth = Math.min(264, Math.round(viewportWidth * 0.85));
    computedSidebarStyle.width = `${mobileWidth}px`;
    computedSidebarStyle.left = mobileOpen ? 12 : -mobileWidth - 24;
    computedSidebarStyle.transform = 'none';
    computedSidebarStyle.transition = 'left 0.25s ease';
    computedSidebarStyle.boxShadow = '0 8px 30px rgba(15,23,42,0.16)';
    computedSidebarStyle.zIndex = 1400;
  }

  const handleLogout = (e) => {
    e.preventDefault();
    sessionStorage.removeItem('admin-sidebar-scroll');
    sessionStorage.removeItem('sidebar-animated');
    if (logout) {
      logout();
    } else {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      navigate('/', { replace: true });
    }
  };

  const getUserInitials = () => {
    if (!admin?.fullName) return 'A';
    return admin.fullName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const renderItem = (item) => {
    const active = isActive(item.path);
    const isHovered = hoveredItem === item.path;

    return (
      <div
        key={item.path}
        className="sidebar-nav-item"
        style={styles.menuItem}
        onMouseEnter={() => setHoveredItem(item.path)}
        onMouseLeave={() => setHoveredItem(null)}
      >
        <Link
          to={item.path}
          style={{
            ...styles.link,
            ...(active ? styles.activeLink : {}),
            ...(isHovered && !active ? { background: T.hover, color: T.text } : {}),
          }}
          onClick={handleNavClick}
        >
          <span style={styles.iconWrapper}>
            <Icon path={ICONS[item.icon]} size={isCollapsed ? 18 : 16} />
          </span>
          <div style={styles.content}>
            <div style={styles.label}>{item.label}</div>
            <div style={styles.description}>{item.description}</div>
          </div>
        </Link>
      </div>
    );
  };

  const renderMenuItems = () => {
    if (searchTerm) return filteredMenuItems.map(renderItem);
    return Object.entries(groupedItems).map(([category, items]) => (
      <div key={category}>
        <div style={styles.categoryLabel}>{category}</div>
        {items.map(renderItem)}
      </div>
    ));
  };

  if (!admin) {
    return (
      <aside className="sidebar" style={computedSidebarStyle}>
        <div style={styles.cornerBorder} />
        <div style={styles.header}>
          <div style={{ color: T.textMuted, fontSize: 13, padding: '0 12px' }}>Loading…</div>
        </div>
      </aside>
    );
  }

  return (
    <>
      <style>{`
        .sidebar * { box-sizing: border-box; }
        .search-input:focus { border-color: ${PRIMARY} !important; }
        .collapse-button:hover { background: #f9fafb !important; }
        .logout-button:hover { background: ${COLORS.red.text} !important; color: #fff !important; }
        .sidebar-scrollable::-webkit-scrollbar { width: 4px; }
        .sidebar-scrollable::-webkit-scrollbar-track { background: transparent; }
        .sidebar-scrollable::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 20px; }
        @keyframes slideIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .sidebar {
          will-change: width, left;
          contain: layout style;
        }
        ${!hasAnimated.current
          ? `.sidebar-nav-item { opacity: 0; animation: slideIn 0.3s ease forwards; }
              .sidebar-nav-item:nth-child(1) { animation-delay: 0.03s; }
              .sidebar-nav-item:nth-child(2) { animation-delay: 0.05s; }
              .sidebar-nav-item:nth-child(3) { animation-delay: 0.07s; }
              .sidebar-nav-item:nth-child(4) { animation-delay: 0.09s; }
              .sidebar-nav-item:nth-child(5) { animation-delay: 0.11s; }`
          : `.sidebar-nav-item { opacity: 1; animation: none; }`
        }
      `}</style>

      {isMobileView && mobileOpen && (
        <div
          onClick={onMobileClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.4)',
            zIndex: 1300,
            animation: 'fadeIn 0.2s ease',
          }}
        />
      )}

      <aside className="sidebar" style={computedSidebarStyle}>
        <div style={styles.cornerBorder} />

        <div style={styles.header}>
          <div style={styles.logoWrapper}>
            <h2 style={styles.logo}>
              <span style={{ color: T.text }}>
                {(currentRole === 'platform_superadmin' || currentRole === 'platform_admin')
                  ? 'StaffSync'
                  : organization?.name || 'StaffSync'}
              </span>
              {(currentRole === 'platform_superadmin' || currentRole === 'platform_admin') ? (
                <span style={{ color: PRIMARY, marginLeft: 4 }}>SaaS</span>
              ) : (
                !organization?.name && <span style={{ color: PRIMARY }}>Cloud</span>
              )}
            </h2>
            <div style={styles.subtitle}>
              {(currentRole === 'platform_superadmin' || currentRole === 'platform_admin')
                ? 'SaaS Head Control Plane'
                : organization?.companyCode
                  ? `[${organization.companyCode}] ${(ROLE_LABELS[currentRole] || currentRole || 'Admin').toUpperCase()}`
                  : `${(ROLE_LABELS[currentRole] || currentRole || 'Admin').toUpperCase()} portal`}
            </div>
          </div>
          <button
            className="collapse-button"
            style={styles.toggleButton}
            onClick={toggleSidebar}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Icon
              path={isCollapsed ? ICONS.chevronRight : ICONS.chevronLeft}
              size={14}
              stroke={2}
            />
          </button>
        </div>

        <div style={styles.searchContainer}>
          <div style={styles.searchWrapper}>
            <span style={styles.searchIcon}>
              <Icon path={ICONS.search} size={14} stroke={1.8} />
            </span>
            <input
              type="text"
              placeholder="Search menu items"
              value={searchTerm}
              onChange={handleSearchChange}
              className="search-input"
              style={styles.searchInput}
            />
          </div>
        </div>

        <nav
          style={styles.nav}
          className="sidebar-scrollable"
          ref={scrollContainerRef}
          onScroll={handleScroll}
        >
          {renderMenuItems()}
          {searchTerm && filteredMenuItems.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 14px', color: T.textMuted }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12, opacity: 0.4 }}>
                <Icon path={ICONS.search} size={28} stroke={1.6} />
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: T.textSecondary }}>
                No matching items found
              </div>
              <div style={{ fontSize: 11.5, marginTop: 3 }}>Try adjusting your search</div>
            </div>
          )}
        </nav>

        <div style={styles.footer}>
          <div style={styles.userInfo}>
            <div
              style={{
                display: isCollapsed ? 'block' : 'flex',
                alignItems: 'center',
                gap: isCollapsed ? 0 : 10,
              }}
            >
              <div style={styles.userAvatar}>{getUserInitials()}</div>
              {!isCollapsed && (
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={styles.userName}>{admin.fullName || 'Administrator'}</div>
                  <div style={styles.userRole}>{ROLE_LABELS[currentRole] || currentRole} access</div>
                </div>
              )}
            </div>
          </div>
          <button onClick={handleLogout} style={styles.logoutButton} className="logout-button">
            <span style={styles.logoutIcon}>
              <Icon path={ICONS.logout} size={14} stroke={1.8} />
            </span>
            <span style={{ opacity: isCollapsed ? 0 : 1 }}>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;