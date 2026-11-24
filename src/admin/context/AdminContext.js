// In AdminContext.js
import React, { createContext, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AuthApi } from "../api";
import LoadingSpinner from "../component/LoadingSpinner";

export const AdminContext = createContext();

export const CANONICAL_ROLES = [
  "superadmin",
  "hr_admin",
  "finance",
  "manager",
  "team_lead",
  "employee",
];

export const LEGACY_ROLE_MAP = {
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
  superadmin: "Super Admin",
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
  const [error, setError] = useState("");
  // ✅ FIX 2: split "booting" (initial session restore) from "loading"
  //    (in-flight login). Only `booting` hides the app tree so the
  //    Login form doesn't unmount mid-submit and lose its error state.
  const [booting, setBooting] = useState(() =>
    Boolean(localStorage.getItem("token"))
  );
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ── Restore session on mount ────────────────────────────────
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (storedUser && token && isTokenValid(token)) {
      try {
        const parsed = JSON.parse(storedUser);
        const normRole = normalizeRole(parsed.role);
        if (ADMIN_PANEL_ROLES.includes(normRole)) {
          setAdmin({ ...parsed, role: normRole });
        } else {
          localStorage.removeItem("user");
          localStorage.removeItem("token");
        }
      } catch {
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    } else if (storedUser || token) {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }

    setBooting(false);
  }, []);

  // ── Login ───────────────────────────────────────────────────
  const handleLogin = useCallback(
    async (email, password) => {
      setLoading(true);
      setError("");

      try {
        const data = await AuthApi.login({ email, password });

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

        localStorage.setItem("user", JSON.stringify(normalizedUser));
        localStorage.setItem("token", data.token);
        setAdmin(normalizedUser);
        navigate("/admin/dashboard", { replace: true });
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

  // ── Logout ──────────────────────────────────────────────────
  const handleLogout = useCallback(() => {
    setAdmin(null);
    setError("");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    navigate("/", { replace: true });
  }, [navigate]);

  return (
    <AdminContext.Provider
      value={{
        admin,
        user: admin,
        error,
        loading,
        login: handleLogin,
        logout: handleLogout,
        forgotPassword: handleForgotPassword,
        resetPassword: handleResetPassword,
      }}
    >
      {booting ? <LoadingSpinner /> : children}
    </AdminContext.Provider>
  );
};