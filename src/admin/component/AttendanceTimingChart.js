// src/components/AttendanceTimingChart.js
import React, { useMemo, useState } from "react";

const font = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const mono = "'SF Mono', 'Fira Code', monospace";

const COLORS = {
    scheduled: "#94a3b8",
    actual: "#2563eb",
    early: "#15803d",
    onTime: "#2563eb",
    late: "#dc2626",
    grid: "#f1f5f9",
    text: "#64748b",
};

// ─── Bar Chart: Scheduled vs Actual Hours (one column per day) ────────────
export const HoursComparisonChart = ({ attendance, officeStart, officeEnd, month, year }) => {
    const [hovered, setHovered] = useState(null);
    const [tooltip, setTooltip] = useState(null); // { x, y, data }
    const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const data = useMemo(() => {
        if (!month || !year) return [];

        const daysInMonth = new Date(year, month, 0).getDate();
        const byDate = {};
        (attendance || []).forEach((rec) => {
            if (rec?.date) byDate[rec.date] = rec;
        });

        const scheduled = calculateScheduledHours(officeStart, officeEnd);

        const rows = [];
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const rec = byDate[dateStr] || null;
            const isPresent = rec?.status === "present";
            const actual = isPresent ? Number(rec.workHours || 0) : 0;

            rows.push({
                date: dateStr,
                day: d,
                actual,
                scheduled: isPresent ? scheduled : 0,
                isPresent,
                isLate: !!rec?.isLate,
                status: rec?.status || "none",
            });
        }
        return rows;
    }, [attendance, officeStart, officeEnd, month, year]);

    if (!data.length) {
        return (
            <div style={{ padding: 40, textAlign: "center", color: "#9ca3af", fontSize: 13 }}>
                No attendance data available for this period.
            </div>
        );
    }

    const maxActual = Math.max(...data.map((d) => Math.max(d.actual, d.scheduled)), 0);
    const yMax = Math.max(10, Math.ceil(maxActual / 2.5) * 2.5);
    const ticks = [];
    for (let v = 0; v <= yMax; v += 2.5) ticks.push(v);

    // ⬆️ Taller chart + top headroom for tooltips
    const CHART_HEIGHT = 340;
    const TOP_PADDING = 60;        // space above tallest bar for tooltip
    const LEFT_GUTTER = 52;
    const PLOT_HEIGHT = CHART_HEIGHT - TOP_PADDING;

    const handleEnter = (e, d) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setHovered(d.date);
        setTooltip({
            x: rect.left + rect.width / 2,
            y: rect.top,
            data: d,
        });
    };

    const handleLeave = () => {
        setHovered(null);
        setTooltip(null);
    };

    return (
        <div style={{ padding: "20px 20px 8px" }}>
            {/* Legend */}
            <div style={{ display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
                <LegendItem color={COLORS.scheduled} label="Scheduled Hours" />
                <LegendItem color={COLORS.actual} label="Actual Hours" />
                <LegendItem color={COLORS.late} label="Late Arrival" />
            </div>

            <div style={{ display: "flex", width: "100%", overflowX: "auto", overflowY: "visible" }}>
                {/* Y-axis labels */}
                <div
                    style={{
                        width: LEFT_GUTTER,
                        height: CHART_HEIGHT,
                        position: "relative",
                        flexShrink: 0,
                    }}
                >
                    {ticks.map((t) => (
                        <div
                            key={t}
                            style={{
                                position: "absolute",
                                top: TOP_PADDING + PLOT_HEIGHT - (t / yMax) * PLOT_HEIGHT - 7,
                                right: 8,
                                fontSize: 10,
                                color: COLORS.text,
                                fontFamily: mono,
                                whiteSpace: "nowrap",
                            }}
                        >
                            {t} hrs
                        </div>
                    ))}
                </div>

                {/* Plot area */}
                <div style={{ flex: 1, minWidth: 700, position: "relative", height: CHART_HEIGHT }}>
                    {/* Grid lines */}
                    <div
                        style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: TOP_PADDING,
                            height: PLOT_HEIGHT,
                        }}
                    >
                        {ticks.map((t) => (
                            <div
                                key={t}
                                style={{
                                    position: "absolute",
                                    left: 0,
                                    right: 0,
                                    top: PLOT_HEIGHT - (t / yMax) * PLOT_HEIGHT,
                                    borderTop: t === 0 ? `1px solid #e2e8f0` : `1px dashed ${COLORS.grid}`,
                                }}
                            />
                        ))}
                    </div>

                    {/* Bars */}
                    <div
                        style={{
                            display: "flex",
                            alignItems: "flex-end",
                            gap: 2,
                            height: PLOT_HEIGHT,
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: TOP_PADDING,
                            zIndex: 1,
                        }}
                    >
                        {data.map((d) => {
                            const actualPct = (d.actual / yMax) * 100;
                            const scheduledPct = (d.scheduled / yMax) * 100;
                            const isHovered = hovered === d.date;

                            return (
                                <div
                                    key={d.date}
                                    style={{
                                        flex: "1 1 0",
                                        minWidth: 18,
                                        height: "100%",
                                        display: "flex",
                                        flexDirection: "column",
                                        justifyContent: "flex-end",
                                        position: "relative",
                                        cursor: d.isPresent ? "pointer" : "default",
                                    }}
                                    onMouseEnter={(e) => handleEnter(e, d)}
                                    onMouseLeave={handleLeave}
                                >
                                    {d.isPresent && (
                                        <div
                                            style={{
                                                position: "absolute",
                                                bottom: `${scheduledPct}%`,
                                                left: 0,
                                                right: 0,
                                                height: 2,
                                                background: COLORS.scheduled,
                                                borderRadius: 1,
                                                zIndex: 2,
                                            }}
                                        />
                                    )}

                                    {d.isPresent ? (
                                        <div
                                            style={{
                                                height: `${actualPct}%`,
                                                background: d.isLate
                                                    ? `linear-gradient(to top, ${COLORS.late}, #f87171)`
                                                    : `linear-gradient(to top, ${COLORS.actual}, #60a5fa)`,
                                                borderRadius: "4px 4px 0 0",
                                                transition: "transform 0.15s ease, opacity 0.15s ease",
                                                opacity: isHovered ? 1 : 0.9,
                                                transform: isHovered ? "scaleX(1.15)" : "scaleX(1)",
                                                transformOrigin: "bottom",
                                                minHeight: 2,
                                            }}
                                        />
                                    ) : (
                                        <div
                                            style={{
                                                height: 2,
                                                background: "#e2e8f0",
                                                borderRadius: 1,
                                            }}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* X-axis labels */}
                    <div
                        style={{
                            display: "flex",
                            gap: 2,
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: TOP_PADDING + PLOT_HEIGHT + 6,
                            height: 30,
                        }}
                    >
                        {data.map((d) => (
                            <div
                                key={d.date}
                                style={{
                                    flex: "1 1 0",
                                    minWidth: 18,
                                    textAlign: "center",
                                    fontSize: 9.5,
                                    color: COLORS.text,
                                    fontFamily: mono,
                                    lineHeight: 1.2,
                                }}
                            >
                                <div>{MONTHS_SHORT[month - 1]} {d.day}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Tooltip — rendered outside plot, fixed position, never clipped */}
            {tooltip && (
                <div
                    style={{
                        position: "fixed",
                        left: tooltip.x,
                        top: tooltip.y - 10,
                        transform: "translate(-50%, -100%)",
                        background: "#1a1d29",
                        color: "#fff",
                        padding: "8px 12px",
                        borderRadius: 8,
                        fontSize: 11,
                        whiteSpace: "nowrap",
                        zIndex: 9999,
                        fontFamily: mono,
                        boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
                        pointerEvents: "none",
                        lineHeight: 1.4,
                    }}
                >
                    <div style={{ fontWeight: 700, marginBottom: 3 }}>{tooltip.data.date}</div>
                    {tooltip.data.isPresent ? (
                        <>
                            <div>Actual: {tooltip.data.actual.toFixed(2)} hrs</div>
                            <div>Scheduled: {tooltip.data.scheduled.toFixed(2)} hrs</div>
                            {tooltip.data.isLate && (
                                <div style={{ color: "#fca5a5" }}>Late arrival</div>
                            )}
                        </>
                    ) : (
                        <div style={{ color: "#cbd5e1", textTransform: "capitalize" }}>
                            {tooltip.data.status}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// ─── Punch-In Time vs Office Start Time ───────────────────────────────────
// ─── Punch-In Time vs Office Start Time (Line Chart) ──────────────────────
export const PunchInComparisonChart = ({ attendance, officeStart = "09:00" }) => {
    const [hovered, setHovered] = useState(null);

    const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const data = useMemo(() => {
        const startMinutes = timeToMinutes(officeStart);

        return (attendance || [])
            .filter((rec) => rec.status === "present" && rec.checkIn?.time)
            .map((rec) => {
                const punchMinutes = isoToMinutes(rec.checkIn.time);
                const diff = punchMinutes - startMinutes; // negative = early, positive = late
                const [y, m, d] = (rec.date || "").split("-").map(Number);

                return {
                    date: rec.date,
                    day: d,
                    month: m,
                    label: `${MONTHS_SHORT[(m || 1) - 1]} ${d}`,
                    punchMinutes,
                    diff,
                    status: diff <= 0 ? "early" : diff <= 15 ? "on-time" : "late",
                };
            })
            .sort((a, b) => a.date.localeCompare(b.date));
    }, [attendance, officeStart]);

    if (!data.length) {
        return (
            <div style={{ padding: 40, textAlign: "center", color: "#9ca3af", fontSize: 13 }}>
                No punch-in data available.
            </div>
        );
    }

    // ── Compute Y scale in minutes ──────────────────────────────────────
    const startMinutes = timeToMinutes(officeStart);
    const allMinutes = data.map((d) => d.punchMinutes).concat(startMinutes);
    const rawMin = Math.min(...allMinutes);
    const rawMax = Math.max(...allMinutes);

    // Round to nice 15-min bounds with a little headroom
    const yMin = Math.floor((rawMin - 15) / 15) * 15;
    const yMax = Math.ceil((rawMax + 15) / 15) * 15;
    const yRange = yMax - yMin || 1;

    // Y ticks (5 lines like the reference image)
    const tickCount = 5;
    const ticks = [];
    for (let i = 0; i < tickCount; i++) {
        ticks.push(yMin + (yRange * i) / (tickCount - 1));
    }

    // ── Layout ──────────────────────────────────────────────────────────
    const CHART_HEIGHT = 340;
    const TOP_PADDING = 20;
    const BOTTOM_PADDING = 40;
    const LEFT_GUTTER = 56;
    const RIGHT_GUTTER = 16;
    const PLOT_HEIGHT = CHART_HEIGHT - TOP_PADDING - BOTTOM_PADDING;

    const toY = (mins) => TOP_PADDING + PLOT_HEIGHT - ((mins - yMin) / yRange) * PLOT_HEIGHT;

    const n = data.length;
    const toX = (i) => {
        if (n === 1) return LEFT_GUTTER + (PLOT_HEIGHT ? 0 : 0) + 100;
        return LEFT_GUTTER + (i / (n - 1)) * (100 - ((LEFT_GUTTER + RIGHT_GUTTER) / 8));
    };

    // Use percentage-based X for responsiveness (SVG viewBox approach)
    const VB_W = 800;
    const VB_H = CHART_HEIGHT;
    const plotLeft = LEFT_GUTTER;
    const plotRight = VB_W - RIGHT_GUTTER;
    const plotWidth = plotRight - plotLeft;

    const xAt = (i) => (n === 1 ? plotLeft + plotWidth / 2 : plotLeft + (i / (n - 1)) * plotWidth);
    const yAt = (mins) => toY(mins);

    // Office start line — flat
    const officeY = yAt(startMinutes);

    // Build actual punch-in polyline points
    const actualPoints = data.map((d, i) => `${xAt(i)},${yAt(d.punchMinutes)}`).join(" ");

    // Office start polyline (flat across all days)
    const officePoints = data.map((_, i) => `${xAt(i)},${officeY}`).join(" ");

    return (
        <div style={{ padding: 20 }}>
            {/* Legend */}
            <div style={{ display: "flex", gap: 20, marginBottom: 20, flexWrap: "wrap" }}>
                <LegendItem color={COLORS.onTime} label="Office Start" />
                <LegendItem color={COLORS.early} label="Actual Punch-In" />
            </div>

            {/* Chart */}
            <div style={{ width: "100%", overflowX: "auto" }}>
                <svg
                    viewBox={`0 0 ${VB_W} ${VB_H}`}
                    style={{ width: "100%", height: CHART_HEIGHT, display: "block", minWidth: 600 }}
                    preserveAspectRatio="xMidYMid meet"
                    onMouseLeave={() => setHovered(null)}
                >
                    {/* Y-axis labels + grid lines */}
                    {ticks.map((t, idx) => {
                        const y = yAt(t);
                        return (
                            <g key={idx}>
                                <line
                                    x1={plotLeft}
                                    x2={plotRight}
                                    y1={y}
                                    y2={y}
                                    stroke="#1e293b"
                                    strokeWidth={1}
                                    strokeDasharray="3 4"
                                />
                                <text
                                    x={plotLeft - 10}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize={10}
                                    fill={COLORS.text}
                                    fontFamily={mono}
                                >
                                    {Math.round(t)} min
                                </text>
                            </g>
                        );
                    })}

                    {/* X-axis baseline */}
                    <line
                        x1={plotLeft}
                        x2={plotRight}
                        y1={TOP_PADDING + PLOT_HEIGHT}
                        y2={TOP_PADDING + PLOT_HEIGHT}
                        stroke="#1e293b"
                        strokeWidth={1}
                    />

                    {/* Office Start flat line */}
                    <polyline
                        points={officePoints}
                        fill="none"
                        stroke={COLORS.onTime}
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />

                    {/* Actual Punch-In line */}
                    <polyline
                        points={actualPoints}
                        fill="none"
                        stroke={COLORS.early}
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    />

                    {/* Office Start dots */}
                    {data.map((d, i) => (
                        <circle
                            key={`os-${d.date}`}
                            cx={xAt(i)}
                            cy={officeY}
                            r={4}
                            fill={COLORS.onTime}
                            stroke="#0d0f14"
                            strokeWidth={1.5}
                        />
                    ))}

                    {/* Actual Punch-In dots */}
                    {data.map((d, i) => (
                        <circle
                            key={`ap-${d.date}`}
                            cx={xAt(i)}
                            cy={yAt(d.punchMinutes)}
                            r={4}
                            fill={COLORS.early}
                            stroke="#0d0f14"
                            strokeWidth={1.5}
                        />
                    ))}

                    {/* Hover hit areas + tooltips */}
                    {data.map((d, i) => {
                        const cx = xAt(i);
                        const cy = yAt(d.punchMinutes);
                        const isHovered = hovered === i;
                        return (
                            <g
                                key={`hit-${d.date}`}
                                onMouseEnter={() => setHovered(i)}
                                style={{ cursor: "pointer" }}
                            >
                                {/* invisible wider hit area */}
                                <rect
                                    x={cx - plotWidth / (n * 2 || 1)}
                                    y={TOP_PADDING}
                                    width={plotWidth / (n || 1)}
                                    height={PLOT_HEIGHT}
                                    fill="transparent"
                                />

                                {isHovered && (
                                    <>
                                        <circle
                                            cx={cx}
                                            cy={cy}
                                            r={7}
                                            fill={COLORS.early}
                                            stroke="#0d0f14"
                                            strokeWidth={2}
                                        />
                                        <g transform={`translate(${cx}, ${cy - 14})`}>
                                            <rect
                                                x={-70}
                                                y={-42}
                                                width={140}
                                                height={38}
                                                rx={6}
                                                fill="#1a1d29"
                                                stroke="#2d3345"
                                                strokeWidth={1}
                                            />
                                            <text
                                                x={0}
                                                y={-27}
                                                textAnchor="middle"
                                                fontSize={10}
                                                fill="#94a3b8"
                                                fontFamily={mono}
                                            >
                                                {d.date}
                                            </text>
                                            <text
                                                x={0}
                                                y={-13}
                                                textAnchor="middle"
                                                fontSize={11}
                                                fill="#f1f5f9"
                                                fontFamily={mono}
                                                fontWeight="600"
                                            >
                                                {minutesToTime(d.punchMinutes)} ·{" "}
                                                {d.diff <= 0
                                                    ? `${Math.abs(d.diff)}m early`
                                                    : `${d.diff}m late`}
                                            </text>
                                        </g>
                                    </>
                                )}
                            </g>
                        );
                    })}

                    {/* X-axis date labels */}
                    {data.map((d, i) => (
                        <text
                            key={`xl-${d.date}`}
                            x={xAt(i)}
                            y={TOP_PADDING + PLOT_HEIGHT + 22}
                            textAnchor="middle"
                            fontSize={10}
                            fill={COLORS.text}
                            fontFamily={mono}
                        >
                            {d.label}
                        </text>
                    ))}
                </svg>
            </div>
        </div>
    );
};

// ─── Helper Components ────────────────────────────────────────────────────
const LegendItem = ({ color, label, dashed }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div
            style={{
                width: 14,
                height: dashed ? 0 : 10,
                borderTop: dashed ? `2px dashed ${color}` : "none",
                background: dashed ? "transparent" : color,
                borderRadius: 2,
            }}
        />
        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 500 }}>{label}</span>
    </div>
);

// ─── Time Helpers ─────────────────────────────────────────────────────────
const timeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(":").map(Number);
    return h * 60 + (m || 0);
};

const isoToMinutes = (iso) => {
    if (!iso) return 0;
    const d = new Date(iso);
    return d.getHours() * 60 + d.getMinutes();
};

const minutesToTime = (mins) => {
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const calculateScheduledHours = (start, end) => {
    if (!start || !end) return 8;
    return (timeToMinutes(end) - timeToMinutes(start)) / 60;
};