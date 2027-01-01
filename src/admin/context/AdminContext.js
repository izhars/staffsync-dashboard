// In AdminContext.js
import React, { createContext, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AuthApi } from "../api";
import DevDiagnosticsApi from "../api/DevDiagnosticsApi";
import LoadingSpinner from "../component/LoadingSpinner";

export const AdminContext = createContext();

export const CANONICAL_ROLES = [
  "platform_superadmin",
  "platform_admin",
  "superadmin",
  "hr_admin",
  "finance",
  "manager",
  "team_lead",
  "employee",
];

export const LEGACY_ROLE_MAP = {
  platform_superadmin: "platform_superadmin",
  platformsuperadmin: "platform_superadmin",
  platform_admin: "platform_superadmin",
  platformadmin: "platform_superadmin",
  saas_admin: "platform_superadmin",
  admin: "superadmin",
  superadmin: "superadmin",
  super_admin: "superadmin",
  hr: "hr_admin",
  hradmin: "hr_admin",
  hr_admin: "hr_admin",
  finance: "finance",
  finance_manager: "finance",
  financemanager: "finance",
  accounts: "finance",
  manager: "manager",
  teamlead: "team_lead",
  team_lead: "team_lead",
  employee: "employee",
};

export const normalizeRole = (role) => {
  const key = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "_");
  return LEGACY_ROLE_MAP[key] || key;
};

export const ROLE_LABELS = {
  platform_superadmin: "Platform Super Admin",
  platform_admin: "Platform Super Admin",
  superadmin: "Company Super Admin",
  hr_admin: "HR Admin",
  finance: "Finance Manager",
  manager: "Manager",
  team_lead: "Team Lead",
  employee: "Employee",
};

const ADMIN_PANEL_ROLES = CANONICAL_ROLES;

// Decode a JWT payload without verifying (verification is server-side).
// Used only to check client-side expiry for UX.
const decodeJwt = (token) => {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );
  } catch {
    return null;
  }
};

const isTokenValid = (token) => {
  if (!token) return false;
  const decoded = decodeJwt(token);
  if (!decoded || !decoded.exp) return false;
  return decoded.exp * 1000 > Date.now();
};

// Normalize error messages from axios / fetch / plain errors.
const getErrorMessage = (err, fallback = "Something went wrong") => {
  return (
    err?.response?.data?.message ||
    err?.data?.message ||
    err?.message ||
    fallback
  );
};

export const AdminProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [organization, setOrganization] = useState(() => {
    try {
      const stored = localStorage.getItem("organization");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [error, setError] = useState("");
  // ✅ FIX 2: split "booting" (initial session restore) from "loading"
  //    (in-flight login). Only `booting` hides the app tree so the
  //    Login form doesn't unmount mid-submit and lose its error state.
  const [booting, setBooting] = useState(() =>
    localStorage.getItem("isAuthenticated") === "1" && Boolean(localStorage.getItem("user"))
  );
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ── Restore session on mount ────────────────────────────────
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const hasSession = localStorage.getItem("isAuthenticated") === "1";

    if (storedUser && hasSession) {
      try {
        const parsed = JSON.parse(storedUser);
        const normRole = normalizeRole(parsed.role);
        if (ADMIN_PANEL_ROLES.includes(normRole)) {
          setAdmin({ ...parsed, role: normRole });
          try {
            const orgData = JSON.parse(localStorage.getItem("organization") || "null");
            setOrganization(orgData);
          } catch { /* ignore */ }
        } else {
          localStorage.removeItem("user");
          localStorage.removeItem("token");
          localStorage.removeItem("isAuthenticated");
          localStorage.removeItem("organization");
          localStorage.removeItem("organizationCode");
        }
      } catch {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        localStorage.removeItem("isAuthenticated");
        localStorage.removeItem("organization");
        localStorage.removeItem("organizationCode");
      }
    } else if (storedUser || hasSession) {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      localStorage.removeItem("isAuthenticated");
      localStorage.removeItem("organization");
      localStorage.removeItem("organizationCode");
    }

    setBooting(false);
  }, []);

  // ── Login ───────────────────────────────────────────────────
  const handleLogin = useCallback(
    async (identifier, password, organizationCode) => {
      setLoading(true);
      setError("");

      try {
        const loginPayload = { identifier: String(identifier || "").trim(), password };
        if (organizationCode && organizationCode.trim()) {
          loginPayload.organizationCode = organizationCode.trim().toUpperCase();
        }

        const data = await AuthApi.login(loginPayload);

        // Debug: log exactly what the backend / wrapper gave us
        console.log("[LOGIN] response:", data);

        if (!data?.success) {
          setError(data?.message || "Login failed");
          return false;
        }

        const userRole = normalizeRole(data.user?.role);
        if (!ADMIN_PANEL_ROLES.includes(userRole)) {
          setError("Your account does not have access permissions for this portal.");
          return false;
        }

        const normalizedUser = {
          ...data.user,
          role: userRole,
        };

        localStorage.removeItem("token");
        localStorage.setItem("isAuthenticated", "1");
        localStorage.setItem("user", JSON.stringify(normalizedUser));
        setAdmin(normalizedUser);

        if (data.organization) {
          setOrganization(data.organization);
          localStorage.setItem("organization", JSON.stringify(data.organization));
          if (data.organization.companyCode) {
            localStorage.setItem("organizationCode", data.organization.companyCode);
          }
        }

        if (userRole === "platform_superadmin" || userRole === "platform_admin") {
          navigate("/platform/overview", { replace: true });
        } else {
          navigate("/admin/dashboard", { replace: true });
        }
        return true;
      } catch (err) {
        console.error("Login error:", err);
        setError(getErrorMessage(err, "Login failed"));
        return false;
      } finally {
        setLoading(false);
      }
    },
    [navigate]
  );

  // ── Forgot password ─────────────────────────────────────────
  const handleForgotPassword = useCallback(async (email) => {
    try {
      return await AuthApi.forgotPassword(email);
    } catch (err) {
      console.error("Forgot password error:", err);
      return {
        success: false,
        message: getErrorMessage(err, "Failed to send reset email"),
      };
    }
  }, []);

  // ── Reset password ─────────────────────────────────────────
  const handleResetPassword = useCallback(async (token, newPassword) => {
    try {
      return await AuthApi.resetPassword(token, newPassword);
    } catch (err) {
      console.error("[CONTEXT] resetPassword error:", err);
      return {
        success: false,
        message: getErrorMessage(err, "Failed to reset password"),
      };
    }
  }, []);

  // ── Developer Diagnostics Single-Password Unlock ────────────
  const handleUnlockDiagnostics = useCallback(
    async (password) => {
      try {
        const res = await DevDiagnosticsApi.unlockWithPassword(password);
        const data = res?.data?.token ? res.data : res;
        if (!data?.token || !data?.user) {
          return { success: false, message: "Invalid diagnostics unlock response" };
        }
        const userRole = normalizeRole(data.user.role);
        const normalizedUser = { ...data.user, role: userRole };

        localStorage.removeItem("organization");
        localStorage.removeItem("organizationCode");
        localStorage.removeItem("token");
        localStorage.setItem("isAuthenticated", "1");
        localStorage.setItem("user", JSON.stringify(normalizedUser));

        setOrganization(null);
        setAdmin(normalizedUser);
        setError("");

        navigate(data.redirectPath || "/platform/diagnostics", { replace: true });
        return { success: true };
      } catch (err) {
        return {
          success: false,
          message: getErrorMessage(err, "Invalid developer password"),
        };
      }
    },
    [navigate]
  );

  // ── Logout ──────────────────────────────────────────────────
  const handleLogout = useCallback(() => {
    AuthApi.logout?.().catch(() => {});
    setAdmin(null);
    setOrganization(null);
    setError("");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("isAuthenticated");
    localStorage.removeItem("organization");
    localStorage.removeItem("organizationCode");
    navigate("/", { replace: true });
  }, [navigate]);

  return (
    <AdminContext.Provider
      value={{
        admin,
        user: admin,
        organization,
        error,
        loading,
        login: handleLogin,
        logout: handleLogout,
        forgotPassword: handleForgotPassword,
        resetPassword: handleResetPassword,
        unlockDiagnostics: handleUnlockDiagnostics,
      }}
    >
      {booting ? <LoadingSpinner /> : children}
    </AdminContext.Provider>
  );
};