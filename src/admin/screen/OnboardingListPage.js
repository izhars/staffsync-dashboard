// src/pages/hr/OnboardingPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { EmployeesApi } from "../api";
import OnboardingApi from "../api/OnboardingApi";
import {
    GlobalStyles,
    GlobalStylesV2,
    Card,
    Badge,
    IconChip,
    SectionLabel,
    StatRow,
    Spinner,
    PAGE_BG,
    CARD_BG,
    PRIMARY,
    COLORS,
    font,
    mono,
    btnGhost,
    btnPrimary,
    inputStyle,
    selectStyle,
    getTheme,
} from "../designSystem";

// ─────────────────────────────────────────────
// Style builders (light theme only)
// ─────────────────────────────────────────────
const useUi = () => {
    const t = getTheme(false);
    const input = {
        ...inputStyle,
        background: t.inputBg,
        border: `0.5px solid ${t.border}`,
        color: t.textPrimary,
    };
    const select = { ...selectStyle, background: t.inputBg, border: `0.5px solid ${t.border}`, color: t.textPrimary };
    const ghost = { ...btnGhost, background: t.cardBg, border: `0.5px solid ${t.border}`, color: t.textPrimary };
    const primary = { ...btnPrimary };
    const danger = {
        ...btnGhost,
        background: t.colors.red.bg,
        color: t.colors.red.text,
        border: `0.5px solid ${t.colors.red.border}`,
        fontWeight: 600,
    };
    const statusTones = {
        pending: "amber",
        "in-progress": "blue",
        completed: "green",
        cancelled: "red",
    };
    return { t, input, select, ghost, primary, danger, statusTones };
};

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—");

// ─────────────────────────────────────────────
// Root page
// ─────────────────────────────────────────────
export default function OnboardingPage() {
    const { t, input, select, ghost, primary, statusTones } = useUi();

    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeId, setActiveId] = useState(null);
    const [showInitiate, setShowInitiate] = useState(false);

    const load = async (page = 1) => {
        setLoading(true);
        setError("");
        try {
            const res = await OnboardingApi.list({
                page,
                limit: pagination.limit,
                status: statusFilter || undefined,
            });
            const raw = res.data?.data || res.data?.items || res.data || [];
            const payload = Array.isArray(raw) ? raw : [];
            setItems(payload);
            setPagination(res.data?.pagination || pagination);
        } catch (e) {
            setError(e.message || "Failed to load onboardings");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load(1);
        // eslint-disable-next-line
    }, [statusFilter]);

    const stats = useMemo(() => {
        const s = { total: items.length, pending: 0, inProgress: 0, completed: 0 };
        items.forEach((it) => {
            if (it.status === "pending") s.pending++;
            else if (it.status === "in-progress") s.inProgress++;
            else if (it.status === "completed") s.completed++;
        });
        return s;
    }, [items]);

    return (
        <div className="ds-root" style={{ minHeight: "100vh", background: t.pageBg, fontFamily: font, padding: "12px 12px 48px" }}>
            <GlobalStyles />
            <GlobalStylesV2 />

            {/* Sticky header card */}
            <div style={{ position: "sticky", top: 0, zIndex: 10, background: t.pageBg, padding: "12px 0 0" }}>
                <div style={{ background: t.cardBg, border: `0.5px solid ${t.borderLight}`, borderRadius: 14, boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)" }}>
                    <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <IconChip tone="blue" size={28}>🧑‍💼</IconChip>
                            <div>
                                <div style={{ fontSize: 15, fontWeight: 600, color: t.textPrimary }}>Onboarding</div>
                                <div style={{ fontSize: 12, color: t.textMuted }}>Manage new hire onboarding tasks and documents</div>
                            </div>
                        </div>
                        <button style={{ ...primary, minWidth: 150 }} className="ds-btn-primary" onClick={() => setShowInitiate(true)}>
                            + Initiate onboarding
                        </button>
                    </div>
                </div>
            </div>

            <main style={{ paddingTop: 20 }}>
                {/* Stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px,1fr))", gap: 16, marginBottom: 20 }}>
                    {[
                        { label: "Total", value: stats.total, tone: "slate" },
                        { label: "Pending", value: stats.pending, tone: "amber" },
                        { label: "In progress", value: stats.inProgress, tone: "blue" },
                        { label: "Completed", value: stats.completed, tone: "green" },
                    ].map((s, i) => (
                        <CardV2Stat key={s.label} label={s.label} value={s.value} tone={s.tone} delay={i * 30} />
                    ))}
                </div>

                {/* Filters */}
                <CardV2 style={{ padding: 14, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 16 }}>
                    <label style={{ fontSize: 12, color: t.textSecondary, fontWeight: 600 }}>Status</label>
                    <select style={{ ...select, maxWidth: 180 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="ds-select">
                        <option value="">All</option>
                        <option value="pending">Pending</option>
                        <option value="in-progress">In progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                    <button style={ghost} className="ds-btn-ghost" onClick={() => load(1)} disabled={loading}>
                        ↻ Refresh
                    </button>
                </CardV2>

                {/* Table */}
                <CardV2 style={{ padding: 0, overflow: "hidden" }}>
                    {loading ? (
                        <div style={{ padding: 40, display: "flex", justifyContent: "center", alignItems: "center", gap: 10, color: t.textSecondary }}>
                            <Spinner size={18} color={t.border} accent={PRIMARY} /> Loading…
                        </div>
                    ) : error ? (
                        <div style={{ padding: 20, color: t.colors.red.text }}>{error}</div>
                    ) : items.length === 0 ? (
                        <div style={{ padding: 48, textAlign: "center", color: t.textSecondary }}>
                            <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.5 }}>📋</div>
                            <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>No onboarding records yet</div>
                            <div style={{ fontSize: 12, color: t.textMuted }}>Click <strong>Initiate onboarding</strong> to start one.</div>
                        </div>
                    ) : (
                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                <thead>
                                    <tr style={{ background: "#f9fafb", textAlign: "left", color: t.textSecondary }}>
                                        {["Employee", "Status", "Progress", "Start", "Target", ""].map((h) => (
                                            <th key={h} style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", color: t.textMuted }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((it) => {
                                        const emp = it.employee || {};
                                        const progress = it.progress ?? 0;
                                        return (
                                            <tr key={it._id} style={{ borderTop: `0.5px solid ${t.borderLight}` }}>
                                                <td style={{ padding: "12px 16px" }}>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                        <div style={{ width: 30, height: 30, borderRadius: "50%", background: t.colors.blue.bg, color: t.colors.blue.text, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                                                            {(emp.firstName?.[0] || "") + (emp.lastName?.[0] || "")}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: 600, color: t.textPrimary }}>{emp.firstName} {emp.lastName}</div>
                                                            <div style={{ color: t.textMuted, fontSize: 11.5, fontFamily: mono }}>{emp.employeeId}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: "12px 16px" }}>
                                                    <BadgeV2 tone={statusTones[it.status] || "slate"} dot>
                                                        <span style={{ textTransform: "capitalize" }}>{it.status}</span>
                                                    </BadgeV2>
                                                </td>
                                                <td style={{ padding: "12px 16px", minWidth: 180 }}>
                                                    <div style={{ height: 6, background: t.borderLight, borderRadius: 999, overflow: "hidden" }}>
                                                        <div style={{ width: `${progress}%`, height: "100%", background: PRIMARY, transition: "width 0.3s" }} />
                                                    </div>
                                                    <div style={{ fontSize: 11, color: t.textMuted, marginTop: 4, fontFamily: mono }}>{progress}%</div>
                                                </td>
                                                <td style={{ padding: "12px 16px", color: t.textSecondary, fontSize: 12.5 }}>{fmtDate(it.startDate)}</td>
                                                <td style={{ padding: "12px 16px", color: t.textSecondary, fontSize: 12.5 }}>{fmtDate(it.targetCompletionDate)}</td>
                                                <td style={{ padding: "12px 16px", textAlign: "right" }}>
                                                    <button style={ghost} className="ds-btn-ghost" onClick={() => setActiveId(it._id)}>View</button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {pagination.pages > 1 && (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 12, borderTop: `0.5px solid ${t.borderLight}` }}>
                            <span style={{ color: t.textMuted, fontSize: 12 }}>
                                Page {pagination.page} of {pagination.pages} · {pagination.total} total
                            </span>
                            <div style={{ display: "flex", gap: 8 }}>
                                <button style={ghost} className="ds-btn-ghost" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Prev</button>
                                <button style={ghost} className="ds-btn-ghost" disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button>
                            </div>
                        </div>
                    )}
                </CardV2>
            </main>

            {activeId && (
                <OnboardingDetailDrawer onboardingId={activeId} onClose={() => { setActiveId(null); load(pagination.page); }} />
            )}

            {showInitiate && (
                <InitiateOnboardingModal onClose={() => setShowInitiate(false)} onCreated={() => { setShowInitiate(false); load(1); }} />
            )}
        </div>
    );
}

// Small wrapper to keep the stat cards consistent with the dashboard
function CardV2Stat({ label, value, tone, delay }) {
    const { t } = useUi();
    const c = t.colors[tone] || t.colors.slate;
    return (
        <Card style={{ padding: 18, background: t.cardBg, border: `0.5px solid ${t.borderLight}`, borderRadius: 12, animation: `fadeUp 0.25s ease ${delay}ms both` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <IconChip tone={tone} size={32}>{tone === "slate" ? "📊" : tone === "amber" ? "⏳" : tone === "blue" ? "🔄" : "✅"}</IconChip>
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: c.text, fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>{value}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: t.textSecondary, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</div>
        </Card>
    );
}

// Tiny wrapper around your Card so the light theme is respected without touching designSystem.js
function CardV2({ children, style, ...rest }) {
    const { t } = useUi();
    return (
        <Card style={{ background: t.cardBg, border: `0.5px solid ${t.borderLight}`, ...style }} {...rest}>
            {children}
        </Card>
    );
}

// Badge is not theme-aware in the original design system, so wrap it
function BadgeV2({ tone = "slate", dot, children }) {
    const { t } = useUi();
    const c = t.colors[tone] || t.colors.slate;
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 9px", borderRadius: 6, fontSize: 10, fontWeight: 500, background: c.bg, color: c.text, border: `0.5px solid ${c.border}`, whiteSpace: "nowrap" }}>
            {dot && <span style={{ width: 5, height: 5, borderRadius: "50%", background: c.dot || c.text, flexShrink: 0 }} />}
            {children}
        </span>
    );
}

// ─────────────────────────────────────────────
// Initiate modal
// ─────────────────────────────────────────────
function InitiateOnboardingModal({ onClose, onCreated }) {
    const { t, input, ghost, primary } = useUi();
    const [search, setSearch] = useState("");
    const [results, setResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [selected, setSelected] = useState(null);
    const [startDate, setStartDate] = useState("");
    const [targetDate, setTargetDate] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [allEmployees, setAllEmployees] = useState(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const res = await EmployeesApi.getAllEmployees();
                if (cancelled) return;
                const list = res?.employees ?? res?.data ?? res?.users ?? [];
                setAllEmployees(Array.isArray(list) ? list : []);
            } catch {
                if (!cancelled) setAllEmployees([]);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        const t = setTimeout(() => {
            if (!search.trim() || !allEmployees) { setResults([]); return; }
            setSearching(true);
            const q = search.trim().toLowerCase();
            const filtered = allEmployees.filter((u) => {
                const name = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
                return (
                    name.includes(q) ||
                    (u.employeeId || "").toLowerCase().includes(q) ||
                    (u.email || "").toLowerCase().includes(q)
                );
            });
            setResults(filtered.slice(0, 8));
            setSearching(false);
        }, 250);
        return () => clearTimeout(t);
    }, [search, allEmployees]);

    const handleSubmit = async () => {
        if (!selected) { setError("Select an employee"); return; }
        setSubmitting(true);
        setError("");
        try {
            const payload = {};
            if (startDate) payload.startDate = startDate;
            if (targetDate) payload.targetCompletionDate = targetDate;
            await OnboardingApi.initiate(selected._id, payload);
            onCreated?.();
        } catch (e) {
            setError(e.message || "Failed to initiate onboarding");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}
            onClick={onClose}
        >
            <div
                style={{ background: t.cardBg, borderRadius: 12, width: 480, maxWidth: "92vw", padding: 24, border: `0.5px solid ${t.border}`, boxShadow: "0 16px 32px rgba(15,23,42,0.12)", animation: "fadeUp 0.18s ease" }}
                onClick={(e) => e.stopPropagation()}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                    <IconChip tone="blue" size={28}>✨</IconChip>
                    <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: t.textPrimary }}>Initiate onboarding</h2>
                </div>
                <p style={{ margin: "0 0 16px", color: t.textSecondary, fontSize: 12.5, lineHeight: 1.5 }}>
                    The employee account must already exist. This seeds the default onboarding checklist and tasks.
                </p>

                <label style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: t.textMuted }}>Find employee</label>
                <input
                    style={{ ...input, marginTop: 6, marginBottom: 8 }}
                    className="ds-input"
                    placeholder="Search by name or employee ID"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setSelected(null); }}
                />

                {selected ? (
                    <div style={{ padding: 10, background: t.colors.blue.bg, border: `0.5px solid ${t.colors.blue.border}`, borderRadius: 8, marginBottom: 12, fontSize: 13, color: t.textPrimary }}>
                        <strong>{selected.firstName} {selected.lastName}</strong> <span style={{ color: t.textSecondary }}>· {selected.employeeId}</span>
                        <button
                            style={{ ...ghost, marginLeft: 10, padding: "2px 8px", fontSize: 11 }}
                            onClick={() => setSelected(null)}
                        >Change</button>
                    </div>
                ) : searching ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, color: t.textSecondary, fontSize: 12.5, marginBottom: 12 }}>
                        <Spinner size={12} color={t.border} accent={PRIMARY} /> Searching…
                    </div>
                ) : results.length > 0 ? (
                    <div style={{ maxHeight: 200, overflowY: "auto", border: `0.5px solid ${t.border}`, borderRadius: 8, marginBottom: 12 }} className="ds-scroll">
                        {results.map((u) => {
                            const inactive = u.status === "resigned" || u.status === "terminated";
                            return (
                                <div
                                    key={u._id}
                                    onClick={() => !inactive && setSelected(u)}
                                    style={{ padding: "10px 12px", cursor: inactive ? "not-allowed" : "pointer", opacity: inactive ? 0.5 : 1, borderBottom: `0.5px solid ${t.borderLight}`, transition: "background 0.15s" }}
                                    onMouseEnter={(e) => { if (!inactive) e.currentTarget.style.background = t.hoverBg; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                                >
                                    <div style={{ fontWeight: 600, fontSize: 13, color: t.textPrimary }}>
                                        {u.firstName} {u.lastName}
                                        {inactive && <span style={{ marginLeft: 8, fontSize: 11, color: t.colors.red.text }}>({u.status})</span>}
                                    </div>
                                    <div style={{ color: t.textMuted, fontSize: 11.5, fontFamily: mono }}>{u.employeeId} · {u.email}</div>
                                </div>
                            );
                        })}
                    </div>
                ) : search ? (
                    <div style={{ color: t.textMuted, fontSize: 12.5, marginBottom: 12 }}>No results</div>
                ) : null}

                <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: t.textMuted }}>Start date</label>
                        <input type="date" style={{ ...input, marginTop: 6 }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <label style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: t.textMuted }}>Target completion</label>
                        <input type="date" style={{ ...input, marginTop: 6 }} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                    </div>
                </div>

                {error && (
                    <div style={{ color: t.colors.red.text, background: t.colors.red.bg, border: `0.5px solid ${t.colors.red.border}`, borderRadius: 8, padding: "8px 12px", fontSize: 12, marginBottom: 12 }}>{error}</div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <button style={ghost} className="ds-btn-ghost" onClick={onClose} disabled={submitting}>Cancel</button>
                    <button style={primary} className="ds-btn-primary" onClick={handleSubmit} disabled={submitting || !selected}>
                        {submitting ? (
                            <><Spinner size={12} color="rgba(255,255,255,0.35)" accent="#fff" /> Creating…</>
                        ) : "Create onboarding"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// Detail drawer
// ─────────────────────────────────────────────
function OnboardingDetailDrawer({ onboardingId, onClose }) {
    const { t, ghost, primary, danger, statusTones } = useUi();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyKey, setBusyKey] = useState(null);

    const load = async () => {
        setLoading(true);
        try {
            const res = await OnboardingApi.getById(onboardingId);
            setData(res.data?.data || res.data);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => { load(); /* eslint-disable-next-line */ }, [onboardingId]);

    const toggleChecklist = async (item, completed) => {
        setBusyKey(item.key);
        try {
            const res = await OnboardingApi.updateChecklistItem(onboardingId, item.key, completed);
            setData(res.data?.data || res.data);
        } catch (e) {
            alert(e.message);
        } finally { setBusyKey(null); }
    };

    const handleCancel = async () => {
        if (!window.confirm("Cancel this onboarding? This cannot be undone.")) return;
        try {
            await OnboardingApi.cancel(onboardingId);
            load();
        } catch (e) { alert(e.message); }
    };

    const drawerStyle = { position: "fixed", top: 0, right: 0, bottom: 0, width: 640, maxWidth: "95vw", background: t.cardBg, zIndex: 900, boxShadow: "-8px 0 24px rgba(0,0,0,0.12)", display: "flex", flexDirection: "column" };
    const overlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.35)", zIndex: 850 };

    if (loading) return (
        <>
            <div style={overlayStyle} onClick={onClose} />
            <div style={drawerStyle}>
                <div style={{ padding: 40, display: "flex", alignItems: "center", gap: 10, color: t.textSecondary }}>
                    <Spinner size={18} color={t.border} accent={PRIMARY} /> Loading…
                </div>
            </div>
        </>
    );
    if (error || !data) return (
        <>
            <div style={overlayStyle} onClick={onClose} />
            <div style={drawerStyle}><div style={{ padding: 40, color: t.colors.red.text }}>{error || "Not found"}</div></div>
        </>
    );

    const emp = data.employee || {};
    const tasks = data.taskIds || [];
    const tone = statusTones[data.status] || "slate";

    return (
        <>
            <div style={overlayStyle} onClick={onClose} />
            <div style={drawerStyle} className="ds-root">
                {/* Header */}
                <div style={{ padding: 20, borderBottom: `0.5px solid ${t.borderLight}`, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                        <div style={{ width: 44, height: 44, borderRadius: "50%", background: t.colors.blue.bg, color: t.colors.blue.text, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, flexShrink: 0 }}>
                            {(emp.firstName?.[0] || "") + (emp.lastName?.[0] || "")}
                        </div>
                        <div>
                            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: t.textPrimary }}>{emp.firstName} {emp.lastName}</h2>
                            <div style={{ color: t.textSecondary, fontSize: 12, fontFamily: mono, marginTop: 2 }}>{emp.employeeId} · {emp.email}</div>
                            <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
                                <BadgeV2 tone={tone} dot><span style={{ textTransform: "capitalize" }}>{data.status}</span></BadgeV2>
                                <span style={{ fontSize: 12, color: t.textMuted }}>{data.progress ?? 0}% complete</span>
                            </div>
                        </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                        {data.status !== "cancelled" && data.status !== "completed" && (
                            <button style={danger} onClick={handleCancel}>Cancel</button>
                        )}
                        <button style={ghost} className="ds-btn-ghost" onClick={onClose}>Close</button>
                    </div>
                </div>

                {/* Body */}
                <div style={{ flex: 1, overflowY: "auto", padding: 20 }} className="ds-scroll">
                    <div style={{ height: 6, background: t.borderLight, borderRadius: 999, overflow: "hidden", marginBottom: 20 }}>
                        <div style={{ width: `${data.progress ?? 0}%`, height: "100%", background: PRIMARY, transition: "width 0.3s" }} />
                    </div>

                    <Section title="Checklist">
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {(data.checklist || [])
                                .filter(item => item.category !== 'document')
                                .map(item => (
                                    <div key={item.key} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 10, border: `0.5px solid ${item.completed ? t.colors.green.border : t.border}`, borderRadius: 8, background: item.completed ? t.colors.green.bg : t.cardBg, opacity: busyKey === item.key ? 0.6 : 1, transition: "all 0.15s" }}>
                                        <input
                                            type="checkbox"
                                            checked={!!item.completed}
                                            disabled={busyKey === item.key || item.category === "document"}
                                            onChange={(e) => toggleChecklist(item, e.target.checked)}
                                            style={{ marginTop: 3, cursor: item.category === "document" ? "not-allowed" : "pointer", accentColor: PRIMARY }}
                                        />
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: 13, fontWeight: 600, color: t.textPrimary, textDecoration: item.completed ? "line-through" : "none", opacity: item.completed ? 0.7 : 1 }}>
                                                {item.label}
                                                {item.required && <span style={{ color: t.colors.red.text, marginLeft: 4 }}>*</span>}
                                            </div>
                                            <div style={{ fontSize: 11.5, color: t.textMuted, textTransform: "capitalize" }}>
                                                {item.category}
                                                {item.completedAt && ` · completed ${fmtDate(item.completedAt)}`}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    </Section>

                    <Section title="Documents">
                        <DocumentReviewPanel onboardingId={onboardingId} documents={data.documents || []} onChanged={load} />
                    </Section>

                    <Section title={`Linked tasks (${tasks.length})`}>
                        {tasks.length === 0 ? (
                            <div style={{ color: t.textMuted, fontSize: 12.5 }}>No tasks linked.</div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                {tasks.map((task) => (
                                    <div key={task._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", border: `0.5px solid ${t.border}`, borderRadius: 8, fontSize: 12.5, background: t.cardBg }}>
                                        <div>
                                            <div style={{ fontWeight: 600, color: t.textPrimary }}>{task.title}</div>
                                            <div style={{ color: t.textMuted, fontSize: 11.5 }}>
                                                {task.category}
                                                {task.assignee && ` · ${task.assignee.firstName} ${task.assignee.lastName}`}
                                                {task.dueDate && ` · due ${fmtDate(task.dueDate)}`}
                                            </div>
                                        </div>
                                        <BadgeV2 tone={task.status === "completed" ? "green" : "amber"}>{task.status}</BadgeV2>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Section>
                </div>
            </div>
        </>
    );
}

function Section({ title, children }) {
    const { t } = useUi();
    return (
        <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: t.textMuted, marginBottom: 10 }}>{title}</div>
            {children}
        </div>
    );
}

// ─────────────────────────────────────────────
// Document review panel (HR only — NO upload)
// ─────────────────────────────────────────────
function DocumentReviewPanel({ onboardingId, documents, onChanged }) {
    const { t, primary, danger } = useUi();
    const [busyId, setBusyId] = useState(null);
    const [err, setErr] = useState("");

    const doVerify = async (docId) => {
        setBusyId(docId);
        setErr("");
        try {
            await OnboardingApi.verifyDocument(onboardingId, docId);
            onChanged();
        } catch (e) {
            setErr(e.message || "Failed to verify document");
        } finally {
            setBusyId(null);
        }
    };

    const doReject = async (docId) => {
        if (!window.confirm("Reject this document? The employee will need to re-upload it.")) return;
        setBusyId(docId);
        setErr("");
        try {
            await OnboardingApi.deleteDocument(onboardingId, docId);
            onChanged();
        } catch (e) {
            setErr(e.message || "Failed to reject document");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div>
            <div style={{ fontSize: 11.5, color: t.textSecondary, marginBottom: 10, background: "#f9fafb", padding: "10px 12px", borderRadius: 8, border: `0.5px solid ${t.borderLight}`, lineHeight: 1.5 }}>
                Documents are uploaded by the employee from the mobile app. Review each one and mark it <strong>Verify</strong> or <strong>Reject</strong>.
            </div>

            {err && (
                <div style={{ color: t.colors.red.text, background: t.colors.red.bg, border: `0.5px solid ${t.colors.red.border}`, borderRadius: 8, padding: "8px 12px", fontSize: 12, marginBottom: 8 }}>{err}</div>
            )}

            {documents.length === 0 ? (
                <div style={{ color: t.textMuted, fontSize: 12.5 }}>No documents uploaded yet. Waiting for the employee to upload from the app.</div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {documents.map((d) => {
                        const busy = busyId === d._id;
                        return (
                            <div key={d._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", border: `0.5px solid ${t.border}`, borderRadius: 8, fontSize: 12.5, opacity: busy ? 0.6 : 1, background: t.cardBg }}>
                                <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: 600, color: t.textPrimary, textTransform: "capitalize", display: "flex", alignItems: "center", gap: 8 }}>
                                        {d.type}
                                        {d.verified && <BadgeV2 tone="green">verified</BadgeV2>}
                                    </div>
                                    <a
                                        href={d.fileUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{ fontSize: 11.5, color: PRIMARY, textDecoration: "none", display: "inline-block", maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", verticalAlign: "bottom", marginTop: 2 }}
                                        title={d.fileName}
                                    >
                                        {d.fileName}
                                    </a>
                                    {d.notes && <div style={{ fontSize: 11, color: t.textMuted, marginTop: 2 }}>Note: {d.notes}</div>}
                                </div>
                                <div style={{ display: "flex", gap: 6, flexShrink: 0, marginLeft: 12 }}>
                                    {!d.verified && (
                                        <>
                                            <button style={{ ...primary, height: 28, padding: "0 12px", fontSize: 12 }} className="ds-btn-primary" onClick={() => doVerify(d._id)} disabled={busy}>
                                                {busy ? "…" : "Verify"}
                                            </button>
                                            <button style={{ ...danger, height: 28, padding: "0 12px", fontSize: 12 }} onClick={() => doReject(d._id)} disabled={busy}>
                                                Reject
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}