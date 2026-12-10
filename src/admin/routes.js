import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AdminProvider } from './context/AdminContext';
import { ThemeProvider } from './context/ThemeContext';
import Login from './screen/Login';
import Dashboard from './screen/Dashboard';
import CreateHR from './screen/AdminCreateHR';
import CreateEmployee from './screen/HRCreateEmployee';
import DepartmentManager from './screen/DepartmentManager';
import DepartmentDetails from './screen/DepartmentDetails';
import AllEmployee from './screen/AllEmployees';
import EmployeeDetailPage from './screen/EmployeeDetailPage';
import ProtectedRoute from './component/ProtectedRoute';
import AdminLayout from './component/AdminLayout';
import HolidayScreen from './screen/HolidayScreen';
import AdminLeavesScreen from './screen/AdminLeavesScreen';
import BadgeManagement from './screen/BadgeManagement';
import AttendancePage from './screen/AttendancePage';
import AllDayAttendance from './screen/AlldayAttendance';
import Announcements from './screen/Announcements';
import EmployeeAttendanceDetail from './screen/EmployeeAttendanceDetail';
import ChatPage from './screen/ChatPage';
import HRFeedbackSummary from './screen/HRFeedbackSummary';
import PollsScreen from './screen/PollsScreen';
import PollDetailPage from './screen/PollDetails';
import AwardScreen from './screen/AwardScreen';
import NotificationsPage from './screen/NotificationsPage';
import ComboOffReviewScreen from './screen/ComboOffReviewScreen';
import HelpFaqManagement from './screen/HelpFaqManagement';
import ForgotPassword from './screen/ForgotPassword';
import ResetPassword from './screen/ResetPassword';
import Celebration from './screen/Celebration';
import AboutScreen from './screen/AboutScreen';
import HRAssetsDashboard from './api/HRAssetsDashboard';
import TaskManagement from './screen/TaskManagement';
import TaskDetail from './screen/TaskDetail';
import TaskForm from './screen/TaskForm';
import HRPayroll from './screen/HRPayroll';
import ExpenseManagementScreen from './screen/ExpenseManagementScreen';
import CategoryManager from './screen/CategoryManager';
import TokensDashboard from './screen/TokensDashboard';
import GeoFenceScreen from './screen/GeoFenceScreen';
import FaceEnrollmentScreen from './screen/FaceEnrollmentScreen';
import AttendanceReport from './screen/AttendanceReport';
import ShiftDashboard from './screen/ShiftDashboard';
import EmailScreen from './screen/EmailManagement';
import ProbationManagement from './screen/ProbationManagement';
import ResignationManagement from './screen/ResignationManagement';
import EmployeeResignationPortal from './screen/EmployeeResignationPortal';
import PreOnboardingPage from './screen/PreOnboardingPage';
import CandidateOnboardingPortal from './screen/CandidateOnboardingPortal';
import RecruitmentATS from './screen/RecruitmentATS';
import PublicCareersPage from './screen/PublicCareersPage';
import ApkUploadPage from './screen/ApkUploadPage';
import ReimbursementBatchScreen from './screen/ReimbursementBatchScreen';  // ← ADD THIS
import Profile from './screen/Profile';
import ChatListScreen from './screen/ChatListScreen';
import SupportTicketsScreen from './screen/SupportTicketsScreen';
import PolicyManagement from './screen/PolicyManagement';
import ProjectManagement from './screen/ProjectManagement';
import PlatformDashboard from './screen/PlatformDashboard';
import PlatformTenants from './screen/PlatformTenants';
import PlatformSubscriptions from './screen/PlatformSubscriptions';
import PlatformPlans from './screen/PlatformPlans';
import PlatformRevenue from './screen/PlatformRevenue';
import PlatformEmployeeAnalytics from './screen/PlatformEmployeeAnalytics';
import PlatformUsageAnalytics from './screen/PlatformUsageAnalytics';
import PlatformSupportAudit from './screen/PlatformSupportAudit';
import DeveloperDiagnostics from './screen/DeveloperDiagnostics';
import AttendanceRegularizationScreen from './screen/AttendanceRegularizationScreen';

// ────────────────────────────────────────────────────────────────
// Role constants — mirror backend constants/roles.js exactly.
// 'platform_superadmin' | 'platform_admin' | 'superadmin' | 'hr_admin' | 'finance' | 'manager' | 'team_lead' | 'employee'
// ────────────────────────────────────────────────────────────────
const PLATFORM_SUPERADMIN = 'platform_superadmin';
const PLATFORM_ADMIN = 'platform_admin';
const SUPERADMIN = 'superadmin';
const HR_ADMIN = 'hr_admin';
const FINANCE = 'finance';
const MANAGER = 'manager';
const TEAM_LEAD = 'team_lead';
const EMPLOYEE = 'employee';

// Common role sets used across routes.
const ALL_ROLES = [PLATFORM_SUPERADMIN, PLATFORM_ADMIN, SUPERADMIN, HR_ADMIN, FINANCE, MANAGER, TEAM_LEAD, EMPLOYEE];
const ALL_ADMINS = [PLATFORM_SUPERADMIN, PLATFORM_ADMIN, SUPERADMIN, HR_ADMIN];
const PLATFORM_ROLES = [PLATFORM_SUPERADMIN, PLATFORM_ADMIN];
const SUPER_ONLY = [PLATFORM_SUPERADMIN, PLATFORM_ADMIN, SUPERADMIN];
const FINANCE_ROLES = [SUPERADMIN, FINANCE];
const FINANCE_AND_HR = [SUPERADMIN, HR_ADMIN, FINANCE];
const WITH_MGR = [SUPERADMIN, HR_ADMIN, MANAGER, TEAM_LEAD];
const WITH_STAFF = [SUPERADMIN, HR_ADMIN, MANAGER, TEAM_LEAD, EMPLOYEE];
const ORG_VIEWERS = [SUPERADMIN, HR_ADMIN, MANAGER, TEAM_LEAD];
const DIRECTORY_ROLES = [SUPERADMIN, HR_ADMIN, FINANCE, MANAGER, TEAM_LEAD];
const REPORT_ROLES = [SUPERADMIN, HR_ADMIN, FINANCE, MANAGER, TEAM_LEAD];
const SHIFT_ROLES = [SUPERADMIN, HR_ADMIN, MANAGER];
const FEEDBACK_ROLES = [SUPERADMIN, HR_ADMIN, MANAGER];

// Small helper to keep route definitions terse.
const guard = (element, roles) =>
  roles ? <ProtectedRoute allowedRoles={roles}>{element}</ProtectedRoute> : element;

const NotFound = () => (
  <div
    style={{
      padding: '80px 24px',
      textAlign: 'center',
      fontFamily: "'DM Sans', system-ui, sans-serif",
      color: '#1a1d29',
    }}
  >
    <h1 style={{ fontSize: 48, margin: 0, fontWeight: 700 }}>404</h1>
    <p style={{ color: '#6b7280', marginTop: 8 }}>
      The page you're looking for doesn't exist.
    </p>
    <a
      href="/admin/dashboard"
      style={{
        display: 'inline-block',
        marginTop: 20,
        padding: '10px 18px',
        borderRadius: 8,
        background: '#eff6ff',
        color: '#1d4ed8',
        fontWeight: 600,
        textDecoration: 'none',
      }}
    >
      Go to Dashboard
    </a>
  </div>
);

const AdminRoutes = () => {
  return (
    <Router>
      <ThemeProvider>
        <AdminProvider>
          <Routes>
            {/* ── Public ─────────────────────────────────────── */}
            <Route path="/" element={<Login />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/careers/:orgCode" element={<PublicCareersPage />} />
            <Route path="/careers/:orgCode/job/:jobId" element={<PublicCareersPage />} />
            <Route path="/apply/:jobId" element={<PublicCareersPage />} />
            <Route path="/pre-onboarding/:token" element={<CandidateOnboardingPortal />} />

            {/* ── SaaS Platform Control Plane ───────────────── */}
            <Route
              path="/platform"
              element={
                <ProtectedRoute allowedRoles={PLATFORM_ROLES}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<PlatformDashboard />} />
              <Route path="organizations" element={<PlatformTenants />} />
              <Route path="subscriptions" element={<PlatformSubscriptions />} />
              <Route path="plans" element={<PlatformPlans />} />
              <Route path="revenue" element={<PlatformRevenue />} />
              <Route path="employee-analytics" element={<PlatformEmployeeAnalytics />} />
              <Route path="usage-analytics" element={<PlatformUsageAnalytics />} />
              <Route path="support-audit" element={<PlatformSupportAudit />} />
              {/* ── App Management ── */}
              <Route path="apk-management" element={<ApkUploadPage />} />
              <Route path="diagnostics" element={<DeveloperDiagnostics />} />
            </Route>

            {/* ── Admin (single auth gate, then per-route roles) ─ */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              {/* Default redirect /admin → /admin/dashboard */}
              <Route index element={<Navigate to="dashboard" replace />} />

              {/* ── SaaS Platform Admin Redirects ─────────────── */}
              <Route
                path="platform-overview"
                element={<Navigate to="/platform/overview" replace />}
              />
              <Route
                path="platform-tenants"
                element={<Navigate to="/platform/organizations" replace />}
              />
              <Route
                path="platform-plans"
                element={<Navigate to="/platform/plans" replace />}
              />

              <Route
                path="profile"
                element={guard(<Profile />, ALL_ROLES)}
              />

              {/* ── Overview ─────────────────────────────────── */}
              <Route path="dashboard" element={guard(<Dashboard />, ALL_ROLES)} />
              <Route path="recruitment" element={guard(<RecruitmentATS />, ALL_ROLES)} />
              <Route path="pre-onboarding" element={guard(<PreOnboardingPage />, ALL_ADMINS)} />
              <Route path="resignations" element={guard(<ResignationManagement />, REPORT_ROLES)} />
              <Route path="my-resignation" element={guard(<EmployeeResignationPortal />, ALL_ROLES)} />
              <Route path="onboarding" element={<Navigate to="/admin/pre-onboarding" replace />} />
              <Route path="token" element={guard(<TokensDashboard />, ALL_ADMINS)} />
              <Route path="diagnostics" element={guard(<DeveloperDiagnostics />, SUPER_ONLY)} />
              <Route
                path="attendance-report"
                element={guard(<AttendanceReport />, REPORT_ROLES)}
              />
              <Route path="notifications" element={guard(<NotificationsPage />, ALL_ROLES)} />
              <Route path="reimbursement-batches" element={guard(<ReimbursementBatchScreen />, FINANCE_AND_HR)} />

              {/* ── Organization ─────────────────────────────── */}
              <Route path="policies" element={guard(<PolicyManagement />, ALL_ROLES)} />
              <Route
                path="geo-fence"
                element={guard(<GeoFenceScreen />, ALL_ADMINS)}
              />
              <Route
                path="face-enrollments"
                element={guard(<FaceEnrollmentScreen />, ALL_ADMINS)}
              />
              <Route
                path="department"
                element={guard(<DepartmentManager />, ORG_VIEWERS)}
              />
              <Route
                path="department/:id"
                element={guard(<DepartmentDetails />, ORG_VIEWERS)}
              />
              {/* ── User Management ──────────────────────────── */}
              <Route
                path="create-hr"
                element={guard(<CreateHR />, SUPER_ONLY)}
              />
              <Route
                path="create-employee"
                element={guard(<CreateEmployee />, ALL_ADMINS)}
              />
              <Route
                path="all-employee"
                element={guard(<AllEmployee />, DIRECTORY_ROLES)}
              />
              <Route
                path="employee/:id"
                element={guard(<EmployeeDetailPage />, DIRECTORY_ROLES)}
              />
              <Route
                path="badges"
                element={guard(<BadgeManagement />, WITH_MGR)}
              />

              {/* ── Attendance & Leaves ──────────────────────── */}
              <Route
                path="attendence-today"
                element={guard(<AttendancePage />, WITH_STAFF)}
              />
              <Route
                path="attendence-all"
                element={guard(<AllDayAttendance />, WITH_MGR)}
              />
              <Route
                path="leaves"
                element={guard(<AdminLeavesScreen />, WITH_STAFF)}
              />
              <Route
                path="combooff"
                element={guard(<ComboOffReviewScreen />, WITH_MGR)}
              />
              <Route
                path="regularization"
                element={guard(<AttendanceRegularizationScreen />, WITH_STAFF)}
              />
              <Route
                path="employee-attendance/:employeeId"
                element={guard(<EmployeeAttendanceDetail />, WITH_MGR)}
              />
              <Route
                path="shifts"
                element={guard(<ShiftDashboard />, SHIFT_ROLES)}
              />

              {/* ── Calendar ─────────────────────────────────── */}
              <Route path="holiday" element={guard(<HolidayScreen />, ALL_ROLES)} />
              <Route path="celebrations" element={guard(<Celebration />, ALL_ROLES)} />

              {/* ── Finance ──────────────────────────────────── */}
              <Route path="payroll" element={guard(<HRPayroll />, FINANCE_AND_HR)} />
              <Route path="expenses" element={guard(<ExpenseManagementScreen />, FINANCE_AND_HR)} />
              <Route path="category-expense" element={guard(<CategoryManager />, FINANCE_AND_HR)} />

              {/* ── Projects ─────────────────────────────────── */}
              <Route path="projects" element={guard(<ProjectManagement />, WITH_STAFF)} />

              {/* ── Tasks ────────────────────────────────────── */}
              <Route path="tasks" element={guard(<TaskManagement />, WITH_STAFF)} />
              <Route path="tasks/create" element={guard(<TaskForm />, WITH_MGR)} />
              <Route path="tasks/:id" element={guard(<TaskDetail />, WITH_STAFF)} />
              <Route path="tasks/edit/:id" element={guard(<TaskForm />, WITH_MGR)} />

              {/* ── Communication ────────────────────────────── */}
              <Route path="announcements" element={guard(<Announcements />, ALL_ROLES)} />
              <Route path="email" element={guard(<EmailScreen />, ALL_ADMINS)} />
              <Route path="feedback-summary" element={guard(<HRFeedbackSummary />, FEEDBACK_ROLES)} />
              <Route path="polls" element={guard(<PollsScreen />, ALL_ROLES)} />
              <Route path="poll-results/:pollId" element={guard(<PollDetailPage />, WITH_MGR)} />
              <Route path="chat" element={guard(<ChatListScreen />, WITH_STAFF)} />
              <Route path="chat/:employeeId" element={guard(<ChatPage />, WITH_STAFF)} />
              <Route path="probation" element={guard(<ProbationManagement />, ALL_ADMINS)} />

              {/* ── Resources ────────────────────────────────── */}
              <Route path="assets" element={guard(<HRAssetsDashboard />, FEEDBACK_ROLES)} />
              
              {/* ── Help & FAQs (Unified Module) ─────────────── */}
              <Route path="tickets" element={guard(<SupportTicketsScreen />, ALL_ROLES)} />
              <Route path="help-faq" element={guard(<HelpFaqManagement />, ALL_ROLES)} />
              <Route path="faqs" element={<Navigate to="/admin/help-faq" replace />} />
              <Route path="helps" element={<Navigate to="/admin/help-faq" replace />} />
              <Route path="about" element={guard(<AboutScreen />, ALL_ROLES)} />

              {/* ── Misc ─────────────────────────────────────── */}
              <Route path="awards" element={guard(<AwardScreen />, FEEDBACK_ROLES)} />
            </Route>

            {/* ── Root-level redirect when authenticated ─────── */}
            <Route
              path="/dashboard"
              element={<Navigate to="/admin/dashboard" replace />}
            />

            {/* ── 404 ─────────────────────────────────────────── */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AdminProvider>
      </ThemeProvider>
    </Router>
  );
};

export default AdminRoutes;