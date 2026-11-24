// src/pages/TaskDetail.js
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import taskApi from "../api/TaskApi";
import EmployeesApi from "../api/EmployeesApi";

import {
  font, mono,
  PRIMARY,
  GlobalStyles,
  Card, Badge, IconChip,
  btnGhost, btnPrimary,
  Spinner,
  getTheme,
} from "../designSystem"; // ← adjust import path to your design-system module

// ─── Inline SVG Icons ───────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  arrowLeft: ["M19 12H5", "M12 19l-7-7 7-7"],
  check: "M20 6L9 17l-5-5",
  x: ["M18 6L6 18", "M6 6l12 12"],
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  tag: ["M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z", "M7 7h.01"],
  message: "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2", "M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6", "M10 11v6", "M14 11v6"],
  checkCircle: ["M22 11.08V12a10 10 0 11-5.93-9.14", "M22 4L12 14.01l-3-3"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  plus: ["M12 5v14", "M5 12h14"],
  send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"],
  folder: "M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z",
  flag: ["M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z", "M4 22v-7"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatDate = (s) => {
  if (!s) return "—";
  try { return new Date(s).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }); }
  catch { return "—"; }
};

const formatDateTime = (s) => {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleString("en-US", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return "—"; }
};

const formatCommentDate = (s) => {
  if (!s) return "";
  const date = new Date(s), now = new Date();
  const diffMs = now - date;
  const m = Math.floor(diffMs / 60000);
  const h = Math.floor(diffMs / 3600000);
  const d = Math.floor(diffMs / 86400000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 7) return `${d}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short", day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
};

const STATUS_META = {
  open:        { tone: "amber",  label: "Open",        icon: Icons.flag },
  "in-progress": { tone: "blue", label: "In Progress", icon: Icons.clock },
  inprogress:  { tone: "blue",   label: "In Progress", icon: Icons.clock },
  completed:   { tone: "green",  label: "Completed",   icon: Icons.checkCircle },
};

const getStatusMeta = (status) => {
  if (!status) return STATUS_META.open;
  const key = String(status).toLowerCase().replace(/\s+/g, "-");
  return STATUS_META[key] || STATUS_META[status] || STATUS_META.open;
};

// ─── Small theme-aware subcomponents ────────────────────────────────────────
const StatCard = ({ label, value, icon, tone, sub, isDark }) => {
  const t = getTheme(isDark);
  return (
    <Card style={{ padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 10 }}>
        <IconChip tone={tone} size={32}>
          <Icon d={icon} size={15} color={t.colors[tone].text} />
        </IconChip>
      </div>
      <div style={{
        fontSize: 20, fontWeight: 700, color: t.textPrimary,
        fontFamily: mono, lineHeight: 1, marginBottom: 4,
      }}>
        {value}
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: t.textSecondary, marginBottom: 2 }}>
        {label}
      </div>
      <div style={{ fontSize: 10.5, color: t.textMuted }}>{sub}</div>
    </Card>
  );
};

const InfoTile = ({ label, icon, children, isDark }) => {
  const t = getTheme(isDark);
  return (
    <Card style={{ padding: 14 }}>
      <div style={{
        fontSize: 11, fontWeight: 600, color: t.textMuted,
        textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8,
      }}>
        {label}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: t.textPrimary }}>
        {icon && <Icon d={icon} size={13} color={t.textSecondary} />}
        {children}
      </div>
    </Card>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const TaskDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme();

  const t = getTheme(isDarkMode);

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [commentText, setCommentText] = useState("");
  const [employees, setEmployees] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchTask = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await taskApi.getTask(id);
      let data = null;
      if (res?.data?.data?.data) data = res.data.data.data;
      else if (res?.data?.data) data = res.data.data;
      else if (res?.data) data = res.data;
      else if (res?.success && res.data) data = res.data;

      if (data) setTask(data);
      else setError("Task not found");
    } catch (err) {
      console.error("Error fetching task:", err);
      setError(err?.message || "Failed to load task details");
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await EmployeesApi.getAllEmployees();
      if (res.success) setEmployees(res.employees || []);
    } catch (err) { console.error(err); }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await taskApi.addComment(id, commentText);
      if (res.success) { setCommentText(""); await fetchTask(); }
      else throw new Error(res.message || "Failed to add comment");
    } catch (err) {
      alert(err.message || "Failed to add comment");
    } finally { setSubmitting(false); }
  };

  const handleCompleteTask = async () => {
    if (!window.confirm("Mark this task as completed?")) return;
    try {
      const res = await taskApi.completeTask(id);
      if (res.success) await fetchTask();
    } catch (err) { alert(err.message || "Failed to complete task"); }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    try {
      await taskApi.deleteTask(id);
      navigate("/admin/tasks");
    } catch (err) { alert(err.message || "Failed to delete task"); }
  };

  const getEmployeeName = (employeeId) => {
    const emp = employees.find((e) => e._id === employeeId);
    return emp ? `${emp.firstName} ${emp.lastName}` : "Unknown";
  };

  useEffect(() => { fetchTask(); fetchEmployees(); }, [id]);

  // ── Derived ────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    if (!task) return [];
    const s = getStatusMeta(task.status);
    const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "completed";
    return [
      { label: "Status",   value: s.label,  icon: Icons.flag, tone: s.tone, sub: "Current state" },
      { label: "Comments", value: task.comments?.length || 0, icon: Icons.message, tone: "blue", sub: "Discussion" },
      { label: "Category", value: task.category || "General", icon: Icons.tag, tone: "purple", sub: "Task type" },
      { label: "Due Date", value: task.dueDate ? formatDate(task.dueDate) : "—",
        icon: Icons.calendar, tone: overdue ? "red" : "slate", sub: overdue ? "Overdue" : "Deadline" },
    ];
  }, [task]);

  const sortedComments = useMemo(() => {
    if (!task?.comments) return [];
    return [...task.comments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [task]);

  const statusMeta = getStatusMeta(task?.status);

  // ── Loading state ──────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: t.pageBg }}>
        <GlobalStyles />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", flexDirection: "column", gap: 12, color: t.textSecondary, fontSize: 13 }}>
          <Spinner size={28} />
          Loading task details…
        </div>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", backgroundColor: t.pageBg }}>
      <GlobalStyles />

      <main style={{
        padding: "20px 12px 48px",
        maxWidth: 1400, margin: "0 auto", width: "100%",
        fontFamily: font, color: t.textPrimary,
      }}>
        {/* ── Sticky header ────────────────────────────── */}
        <div style={{ position: "sticky", top: 0, zIndex: 10, background: t.pageBg, padding: "12px 0 0" }}>
          <Card style={{
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
            borderColor: t.borderLight,
          }}>
            <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button
                  onClick={() => navigate("/admin/tasks")}
                  style={{ ...btnGhost, padding: "0 10px", height: 32,
                    background: t.cardBg, borderColor: t.border, color: t.textPrimary }}
                  title="Back"
                >
                  <Icon d={Icons.arrowLeft} size={14} />
                </button>
                <IconChip tone="blue" size={28}>
                  <Icon d={Icons.folder} size={14} color={t.colors.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: t.textPrimary }}>
                    {task?.title || "Task Detail"}
                  </div>
                  <div style={{ fontSize: 12, color: t.textMuted, fontFamily: mono }}>
                    ID: {task?._id?.substring(0, 8) || "—"}…
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <Badge tone={statusMeta.tone} dot>{statusMeta.label}</Badge>

                <button
                  onClick={() => navigate(`/admin/tasks/edit/${id}`)}
                  style={{ ...btnGhost, height: 32, padding: "0 12px", fontSize: 12,
                    background: t.cardBg, borderColor: t.border, color: t.textPrimary }}
                >
                  <Icon d={Icons.edit} size={12} />
                  Edit
                </button>

                {task?.status !== "completed" && (
                  <button
                    onClick={handleCompleteTask}
                    style={{ ...btnPrimary, height: 32, padding: "0 12px", fontSize: 12 }}
                  >
                    <Icon d={Icons.check} size={12} />
                    Complete
                  </button>
                )}

                <button
                  onClick={handleDeleteTask}
                  style={{ ...btnGhost, height: 32, padding: "0 12px", fontSize: 12,
                    color: t.colors.red.text, borderColor: t.colors.red.border, background: t.colors.red.bg }}
                >
                  <Icon d={Icons.trash} size={12} />
                  Delete
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* ── Error ─────────────────────────────────── */}
        {error && (
          <Card style={{
            padding: 14, marginTop: 16, marginBottom: 20,
            display: "flex", alignItems: "center", gap: 12,
            borderColor: t.colors.red.border, background: t.colors.red.bg,
          }}>
            <Icon d={Icons.alert} size={16} color={t.colors.red.text} />
            <span style={{ color: t.colors.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={() => setError("")} style={{ background: "none", border: "none", color: t.colors.red.text, cursor: "pointer", fontSize: 16 }}>×</button>
          </Card>
        )}

        {task && (
          <>
            {/* ── Stat cards ──────────────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginTop: 20, marginBottom: 20 }}>
              {metrics.map((m, i) => <StatCard key={i} {...m} isDark={isDarkMode} />)}
            </div>

            {/* ── Task info card ──────────────────────── */}
            <Card style={{ marginBottom: 20, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: `0.5px solid ${t.borderLight}`, display: "flex", alignItems: "center", gap: 10 }}>
                <IconChip tone="purple" size={30}>
                  <Icon d={Icons.folder} size={14} color={t.colors.purple.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: t.textPrimary }}>Task details</div>
                  <div style={{ fontSize: 11.5, color: t.textMuted, marginTop: 2 }}>Overview and assignment</div>
                </div>
              </div>

              <div style={{ padding: 20 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 20 }}>
                  {/* Assignee */}
                  <InfoTile label="Assignee" isDark={isDarkMode}>
                    {task.assignee ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: "50%",
                          background: t.colors.blue.bg, color: t.colors.blue.text,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontWeight: 700, fontSize: 12,
                        }}>
                          {task.assignee.firstName?.[0]}{task.assignee.lastName?.[0]}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: t.textPrimary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {task.assignee.firstName} {task.assignee.lastName}
                          </div>
                          <div style={{ fontSize: 11, color: t.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {task.assignee.email}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: t.textMuted }}>Unassigned</span>
                    )}
                  </InfoTile>

                  {/* Category */}
                  <InfoTile label="Category" icon={Icons.tag} isDark={isDarkMode}>
                    <Badge tone="purple">
                      <span style={{ textTransform: "capitalize" }}>{task.category || "General"}</span>
                    </Badge>
                  </InfoTile>

                  {/* Due date */}
                  <InfoTile label="Due Date" icon={Icons.calendar} isDark={isDarkMode}>
                    <span style={{
                      color: task.dueDate && new Date(task.dueDate) < new Date() ? t.colors.red.text : t.textPrimary,
                      fontWeight: task.dueDate && new Date(task.dueDate) < new Date() ? 600 : 500,
                    }}>
                      {formatDate(task.dueDate)}
                    </span>
                  </InfoTile>

                  {/* Created by */}
                  <InfoTile label="Created By" icon={Icons.user} isDark={isDarkMode}>
                    {task.assigner ? `${task.assigner.firstName} ${task.assigner.lastName}` : "Unknown"}
                  </InfoTile>
                </div>

                {/* Description */}
                <div style={{ paddingTop: 16, borderTop: `0.5px solid ${t.borderLight}` }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: t.textSecondary, marginBottom: 8 }}>
                    Description
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: t.textSecondary, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
                    {task.description || "No description provided"}
                  </p>
                </div>

                {/* Timestamps */}
                <div style={{
                  display: "flex", gap: 24, marginTop: 16, paddingTop: 16,
                  borderTop: `0.5px solid ${t.borderLight}`,
                  fontSize: 11.5, color: t.textMuted, flexWrap: "wrap",
                }}>
                  <div><span style={{ fontWeight: 600, color: t.textSecondary }}>Created: </span>{formatDateTime(task.createdAt)}</div>
                  <div><span style={{ fontWeight: 600, color: t.textSecondary }}>Last Updated: </span>{formatDateTime(task.updatedAt)}</div>
                </div>
              </div>
            </Card>

            {/* ── Comments card ───────────────────────── */}
            <Card style={{ overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: `0.5px solid ${t.borderLight}`, display: "flex", alignItems: "center", gap: 10 }}>
                <IconChip tone="blue" size={30}>
                  <Icon d={Icons.message} size={14} color={t.colors.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: t.textPrimary }}>
                    Comments ({task.comments?.length || 0})
                  </div>
                  <div style={{ fontSize: 11.5, color: t.textMuted, marginTop: 2 }}>Discussion thread</div>
                </div>
              </div>

              <div style={{ padding: 20 }}>
                <div style={{ maxHeight: 400, overflowY: "auto", marginBottom: 20, paddingRight: 4 }} className="ds-scroll">
                  {sortedComments.length > 0 ? (
                    sortedComments.map((comment, i) => {
                      const author = comment.author;
                      const initials = author
                        ? `${author.firstName?.[0] || ""}${author.lastName?.[0] || ""}`.toUpperCase()
                        : getEmployeeName(comment.author)?.slice(0, 2).toUpperCase() || "??";
                      const name = author
                        ? `${author.firstName} ${author.lastName}`
                        : getEmployeeName(comment.author);

                      return (
                        <div key={comment._id || i} style={{
                          padding: 14, background: t.inputBg, borderRadius: 10,
                          marginBottom: 10, border: `0.5px solid ${t.borderLight}`,
                          borderLeft: `3px solid ${PRIMARY}`,
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{
                                width: 28, height: 28, borderRadius: "50%",
                                background: t.colors.blue.bg, color: t.colors.blue.text,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 11, fontWeight: 700,
                              }}>
                                {initials}
                              </div>
                              <div style={{ fontSize: 12.5, fontWeight: 600, color: t.textPrimary }}>{name}</div>
                            </div>
                            <div style={{ fontSize: 11, color: t.textMuted, fontFamily: mono }}>
                              {formatCommentDate(comment.createdAt)}
                            </div>
                          </div>
                          <p style={{ margin: 0, fontSize: 13, color: t.textSecondary, lineHeight: 1.6 }}>
                            {comment.text}
                          </p>
                        </div>
                      );
                    })
                  ) : (
                    <div style={{ color: t.textMuted, textAlign: "center", padding: "40px 20px", fontStyle: "italic", fontSize: 13 }}>
                      No comments yet. Be the first to comment!
                    </div>
                  )}
                </div>

                {/* Composer */}
                <div style={{ paddingTop: 16, borderTop: `0.5px solid ${t.borderLight}` }}>
                  <textarea
                    placeholder="Add a comment…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    disabled={submitting}
                    rows={3}
                    style={{
                      padding: 12, borderRadius: 8,
                      border: `0.5px solid ${t.border}`,
                      background: t.inputBg, color: t.textPrimary,
                      fontSize: 13, width: "100%", boxSizing: "border-box",
                      fontFamily: font, resize: "vertical", minHeight: 80, marginBottom: 12,
                    }}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <button
                      onClick={() => setCommentText("")}
                      disabled={submitting}
                      style={{ ...btnGhost, height: 34,
                        background: t.cardBg, borderColor: t.border, color: t.textPrimary }}
                    >
                      Clear
                    </button>
                    <button
                      onClick={handleAddComment}
                      disabled={!commentText.trim() || submitting}
                      style={{
                        ...btnPrimary, height: 34,
                        opacity: !commentText.trim() || submitting ? 0.55 : 1,
                      }}
                    >
                      {submitting ? <Spinner size={12} /> : <Icon d={Icons.send} size={12} color="#fff" />}
                      {submitting ? "Posting…" : "Post Comment"}
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          </>
        )}
      </main>
    </div>
  );
};

export default TaskDetail;