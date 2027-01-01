// src/admin/api/csrf.js
export function getCsrfToken() {
  if (typeof document === "undefined" || !document.cookie) return "";
  const match = /(?:^|;\s*)staffsync_csrf=([^;]+)/.exec(document.cookie);
  return match ? decodeURIComponent(match[1]) : "";
}
