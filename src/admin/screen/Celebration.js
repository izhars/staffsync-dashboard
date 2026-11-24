// src/pages/Celebration.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from 'react';
import celebrationApi from "../api/CelebrationApi";
import { AdminContext } from '../context/AdminContext';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  cake: ["M20 21v-8a2 2 0 00-2-2H6a2 2 0 00-2 2v8", "M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1", "M2 21h20", "M7 8v3M12 8v3M17 8v3", "M7 4h.01M12 4h.01M17 4h.01"],
  ring: ["M6 3h12l4 6-10 12L2 9z"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  sparkle: ["M12 2l1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2z", "M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15z"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  party: ["M2 22l10-10", "M14.5 2.5a2.121 2.121 0 013 3L9 14l-4 1 1-4 8.5-8.5z", "M19 5l2 2", "M15 11l2 2"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
};

// ─── Celebration Animation Styles ───────────────────────────────────────────
const CelebrationStyles = () => (
  <style>{`
    @keyframes confetti-fall {
      0%   { transform: translate3d(0, -20px, 0) rotate(0deg); opacity: 0; }
      10%  { opacity: 1; }
      100% { transform: translate3d(var(--drift, 0px), 260px, 0) rotate(var(--spin, 540deg)); opacity: 0; }
    }
    @keyframes sparkle-pop {
      0%   { transform: scale(0) rotate(0deg); opacity: 0; }
      40%  { transform: scale(1.2) rotate(45deg); opacity: 1; }
      70%  { transform: scale(1) rotate(90deg); opacity: 1; }
      100% { transform: scale(0) rotate(180deg); opacity: 0; }
    }
    @keyframes balloon-float {
      0%   { transform: translateY(20px) scale(0.7); opacity: 0; }
      20%  { opacity: 1; }
      100% { transform: translateY(-90px) scale(1.05); opacity: 0; }
    }
    @keyframes ribbon-glow {
      0%, 100% { opacity: 0.55; }
      50%      { opacity: 1; }
    }
    @keyframes gentle-pulse {
      0%, 100% { transform: scale(1); }
      50%      { transform: scale(1.04); }
    }
    @keyframes shimmer-sweep {
      0%   { transform: translateX(-120%); }
      100% { transform: translateX(220%); }
    }
    .celebration-card { animation: gentle-pulse 3.2s ease-in-out infinite; }
    .celebration-card:hover { animation-play-state: paused; }
    .celebration-shimmer {
      position: absolute; inset: 0;
      background: linear-gradient(115deg,
        transparent 30%,
        rgba(255,255,255,0.55) 50%,
        transparent 70%);
      animation: shimmer-sweep 3.4s ease-in-out infinite;
      pointer-events: none;
    }
    .celebration-piece {
      position: absolute; top: 0; pointer-events: none;
      will-change: transform, opacity;
    }
    @media (prefers-reduced-motion: reduce) {
      .celebration-card { animation: none; }
      .celebration-shimmer { display: none; }
      .celebration-piece { display: none; }
    }
  `}</style>
);

// Confetti palette per type
const CONFETTI_PALETTE = {
  birthday: ['#f59e0b', '#ec4899', '#8b5cf6', '#10b981', '#3b82f6', '#ef4444'],
  marriage: ['#ec4899', '#8b5cf6', '#f472b6', '#fb7185', '#fbbf24'],
  work:     ['#3b82f6', '#10b981', '#6366f1', '#06b6d4', '#8b5cf6'],
  anniversary: ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'],
  default:  ['#f59e0b', '#ec4899', '#8b5cf6', '#10b981', '#3b82f6'],
};

// Deterministic pseudo-random based on seed (so re-renders don't reshuffle)
const rand = (seed) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const ConfettiBurst = ({ type = 'default', count = 18, seed = 1 }) => {
  const palette = CONFETTI_PALETTE[type] || CONFETTI_PALETTE.default;
  const pieces = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const r1 = rand(seed + i * 1.1);
      const r2 = rand(seed + i * 2.3);
      const r3 = rand(seed + i * 3.7);
      const r4 = rand(seed + i * 5.1);
      const isRibbon = r4 > 0.6;
      const isCircle = !isRibbon && r4 > 0.3;
      return {
        left: `${(r1 * 96).toFixed(1)}%`,
        width: isRibbon ? 4 : isCircle ? 7 : 6,
        height: isRibbon ? 14 : isCircle ? 7 : 6,
        borderRadius: isCircle ? '50%' : isRibbon ? '2px' : '1px',
        background: palette[Math.floor(r2 * palette.length)],
        animationDelay: `${(r3 * 2.4).toFixed(2)}s`,
        animationDuration: `${(2.6 + r4 * 2).toFixed(2)}s`,
        '--drift': `${((r1 - 0.5) * 80).toFixed(0)}px`,
        '--spin': `${Math.floor(r2 * 900 - 450)}deg`,
      };
    });
  }, [type, count, seed]);

  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden',
      pointerEvents: 'none', zIndex: 2, borderRadius: 'inherit',
    }}>
      {pieces.map((s, i) => (
        <span
          key={i}
          className="celebration-piece"
          style={{
            ...s,
            animation: `confetti-fall ${s.animationDuration} linear ${s.animationDelay} infinite`,
          }}
        />
      ))}
    </div>
  );
};

const SparkleBurst = ({ color = '#f59e0b', count = 5 }) => {
  const sparkles = useMemo(() =>
    Array.from({ length: count }, (_, i) => {
      const r1 = rand(i * 13 + 7);
      const r2 = rand(i * 17 + 3);
      const r3 = rand(i * 19 + 11);
      const positions = [
        { top: '8%', left: '12%' },
        { top: '18%', right: '14%' },
        { bottom: '14%', left: '18%' },
        { bottom: '10%', right: '20%' },
        { top: '45%', right: '6%' },
        { top: '40%', left: '5%' },
      ];
      return {
        ...positions[i % positions.length],
        size: 10 + Math.floor(r1 * 8),
        delay: `${(r2 * 1.8).toFixed(2)}s`,
        duration: `${(1.6 + r3 * 1.4).toFixed(2)}s`,
      };
    }), [count]);

  return (
    <>
      {sparkles.map((s, i) => (
        <svg
          key={i}
          className="celebration-piece"
          width={s.size}
          height={s.size}
          viewBox="0 0 24 24"
          style={{
            top: s.top, left: s.left, right: s.right, bottom: s.bottom,
            position: 'absolute', zIndex: 3,
            animation: `sparkle-pop ${s.duration} ease-in-out ${s.delay} infinite`,
            filter: `drop-shadow(0 0 4px ${color}88)`,
          }}
        >
          <path
            d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6L12 2z"
            fill={color}
          />
        </svg>
      ))}
    </>
  );
};

const FloatingBalloons = ({ count = 3 }) => {
  const palette = ['#ec4899', '#8b5cf6', '#3b82f6', '#f59e0b', '#10b981'];
  const balloons = useMemo(() =>
    Array.from({ length: count }, (_, i) => {
      const r1 = rand(i * 23 + 5);
      const r2 = rand(i * 29 + 9);
      return {
        left: `${10 + r1 * 80}%`,
        color: palette[i % palette.length],
        delay: `${(r2 * 2).toFixed(2)}s`,
        duration: `${(3.5 + r1 * 2).toFixed(2)}s`,
        size: 14 + Math.floor(r2 * 8),
      };
    }), [count]);

  return (
    <>
      {balloons.map((b, i) => (
        <div
          key={i}
          className="celebration-piece"
          style={{
            position: 'absolute',
            left: b.left, bottom: 0,
            animation: `balloon-float ${b.duration} ease-out ${b.delay} infinite`,
            zIndex: 2,
          }}
        >
          <svg width={b.size} height={b.size * 1.35} viewBox="0 0 20 27">
            <ellipse cx="10" cy="10" rx="8" ry="10" fill={b.color} opacity="0.9" />
            <ellipse cx="7" cy="7" rx="2.5" ry="3" fill="#fff" opacity="0.35" />
            <path d="M10 20 L9 22 L10 24 L11 22 Z" fill={b.color} opacity="0.85" />
            <path d="M10 24 Q9 25.5 10 27" stroke={b.color} strokeWidth="0.8" fill="none" opacity="0.7" />
          </svg>
        </div>
      ))}
    </>
  );
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const TYPE_CONFIG = {
  birthday: { label: 'Birthday', icon: Icons.cake, tone: 'amber' },
  marriage: { label: 'Marriage Anniversary', icon: Icons.ring, tone: 'purple' },
  work: { label: 'Work Anniversary', icon: Icons.briefcase, tone: 'blue' },
  anniversary: { label: 'Anniversary', icon: Icons.sparkle, tone: 'green' },
};

const getTypeConfig = (type) => TYPE_CONFIG[type] || TYPE_CONFIG.anniversary;

const initials = (person) => {
  const f = person.firstName?.charAt(0) || '';
  const l = person.lastName?.charAt(0) || '';
  return (f + l).toUpperCase() || '?';
};

const fullName = (person) =>
  `${person.firstName || ''} ${person.lastName || ''}`.trim() || 'Employee';

// ─── Main Component ─────────────────────────────────────────────────────────
export default function Celebration() {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [activeTab, setActiveTab] = useState('today');
  const [upcoming, setUpcoming] = useState([]);
  const [today, setToday] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // ─── Load data ────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (!admin) return;
    try {
      setLoading(true);
      setError(null);

      const [upcomingRes, todayRes] = await Promise.all([
        celebrationApi.getAllUpcoming(),
        celebrationApi.getAllToday(),
      ]);

      // Process today's data
      const todayData = todayRes?.data?.data?.today;
      if (todayData) {
        const mergedToday = [
          ...(todayData.birthdays?.data || []).map(item => ({
            ...item, type: 'birthday',
            celebrationDate: item.dateOfBirth ? new Date(item.dateOfBirth).toLocaleDateString() : null,
          })),
          ...(todayData.marriageAnniversaries?.data || []).map(item => ({
            ...item, type: 'marriage',
            celebrationDate: item.marriageDate ? new Date(item.marriageDate).toLocaleDateString() : null,
          })),
          ...(todayData.workAnniversaries?.data || []).map(item => ({
            ...item, type: 'work',
            celebrationDate: item.dateOfJoining ? new Date(item.dateOfJoining).toLocaleDateString() : null,
          })),
        ];
        setToday(mergedToday);
      } else {
        setToday([]);
      }

      // Process upcoming data
      const upcomingData = upcomingRes?.data?.data?.upcoming;
      if (upcomingData) {
        const mergedUpcoming = [
          ...(upcomingData.birthdays || []).map(item => ({
            ...item, type: 'birthday',
            celebrationDate: item.dateField ? new Date(item.dateField).toLocaleDateString() : null,
          })),
          ...(upcomingData.marriageAnniversaries || []).map(item => ({
            ...item, type: 'marriage',
            celebrationDate: item.dateField ? new Date(item.dateField).toLocaleDateString() : null,
          })),
          ...(upcomingData.workAnniversaries || []).map(item => ({
            ...item, type: 'work',
            celebrationDate: item.dateField ? new Date(item.dateField).toLocaleDateString() : null,
          })),
        ];
        setUpcoming(mergedUpcoming);
      } else {
        setUpcoming([]);
      }
    } catch (err) {
      setError(err.message || "Failed to load celebrations");
    } finally {
      setLoading(false);
    }
  }, [admin]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setTimeout(() => setRefreshing(false), 800);
  };

  const currentData = useMemo(
    () => (activeTab === 'today' ? today : upcoming),
    [activeTab, today, upcoming]
  );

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
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const tabs = [
    { id: 'today', label: "Today's celebrations", icon: Icons.party, tone: 'green', count: today.length },
    { id: 'upcoming', label: 'Upcoming', icon: Icons.calendar, tone: 'purple', count: upcoming.length },
  ];

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />
      <CelebrationStyles />

      {/* ── Sticky wrapper — full-width, PAGE_BG so scrolled content is hidden ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: '12px 12px 0',
        }}
      >
        {/* Inner rounded card */}
        <div
          style={{
            background: CARD_BG,
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="purple" size={28}>
                <Icon d={Icons.party} size={14} color={COLORS.purple.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Team celebrations</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  Birthdays, work anniversaries, and milestones
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {today.length > 0 && (
                <Badge tone="green" dot>{today.length} celebrating today</Badge>
              )}
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          <Card delay={0} style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <IconChip tone="green" size={34}>
                <Icon d={Icons.party} size={16} color={COLORS.green.text} />
              </IconChip>
              <Badge tone="green">{today.length > 0 ? 'Live' : '—'}</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
              {today.length}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>Today's celebrations</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>Happening now</div>
          </Card>

          <Card delay={25} style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <IconChip tone="purple" size={34}>
                <Icon d={Icons.calendar} size={16} color={COLORS.purple.text} />
              </IconChip>
              <Badge tone="purple">Soon</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
              {upcoming.length}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>Upcoming</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>Around the corner</div>
          </Card>

          <Card delay={50} style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <IconChip tone="blue" size={34}>
                <Icon d={Icons.users} size={16} color={COLORS.blue.text} />
              </IconChip>
              <Badge tone="blue">All</Badge>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
              {today.length + upcoming.length}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>Total celebrations</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>All events tracked</div>
          </Card>
        </div>

        {/* ── Tabs ──────────────────────────────────────────────────────── */}
        <Card style={{ padding: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 4, background: '#f9fafb', padding: 4, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
            {tabs.map((t) => {
              const active = activeTab === t.id;
              const c = COLORS[t.tone] || COLORS.slate;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  style={{
                    ...btnGhost,
                    flex: 1,
                    height: 36,
                    padding: '0 14px',
                    background: active ? PRIMARY : 'transparent',
                    color: active ? '#fff' : '#6b7280',
                    border: active ? `0.5px solid ${PRIMARY}` : '0.5px solid transparent',
                    fontWeight: active ? 600 : 500,
                    justifyContent: 'center',
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                  }}
                >
                  <Icon d={t.icon} size={13} color={active ? '#fff' : '#6b7280'} />
                  {t.label}
                  <span style={{
                    marginLeft: 6, padding: '1px 7px', borderRadius: 4,
                    background: active ? 'rgba(255,255,255,0.25)' : c.bg,
                    color: active ? '#fff' : c.text,
                    fontSize: 10, fontWeight: 700, fontFamily: mono,
                  }}>
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14, borderColor: COLORS.red.border }}>
            <Badge tone="red">Error</Badge>
            <p style={{ color: '#6b7280', margin: 0, fontSize: 13, flex: 1 }}>{error}</p>
            <button className="ds-btn-primary" style={btnPrimary} onClick={loadData}>Retry</button>
          </Card>
        )}

        {/* ── Content ───────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading celebrations…</p>
          </Card>
        ) : currentData.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone={activeTab === 'today' ? 'green' : 'purple'} size={48}>
                <Icon d={activeTab === 'today' ? Icons.party : Icons.calendar} size={22} color={COLORS[activeTab === 'today' ? 'green' : 'purple'].text} />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              {activeTab === 'today' ? 'No celebrations today' : 'No upcoming celebrations'}
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto' }}>
              {activeTab === 'today'
                ? "Check the upcoming list to see what's around the corner."
                : 'Once new events are added, they will appear here.'}
            </p>
          </Card>
        ) : (
          <div style={{
            display: 'grid',
            gap: 16,
            gridTemplateColumns: activeTab === 'today'
              ? 'repeat(auto-fill, minmax(420px, 1fr))'
              : 'repeat(auto-fill, minmax(360px, 1fr))',
          }}>
            {currentData.map((item, idx) => (
              <CelebrationCard
                key={item._id}
                person={item}
                type={item.type}
                isToday={activeTab === 'today'}
                daysUntil={item.daysUntil}
                seed={idx + 1}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

// ─── Celebration Card ───────────────────────────────────────────────────────
const CelebrationCard = ({ person, type, isToday = false, daysUntil, seed = 1 }) => {
  const cfg = getTypeConfig(type);
  const tone = isToday ? 'green' : cfg.tone;
  const c = COLORS[tone] || COLORS.slate;
  const IconComp = cfg.icon;

  return (
    <Card
      className={isToday ? 'celebration-card' : ''}
      style={{
        padding: isToday ? 24 : 20,
        position: 'relative',
        overflow: 'hidden',
        border: isToday ? `1px solid ${c.border}` : '0.5px solid #f3f4f6',
        background: isToday ? c.bg : CARD_BG,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(15,23,42,0.08)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      {/* Left accent bar */}
      <div style={{
        position: 'absolute', top: 0, bottom: 0, left: 0,
        width: isToday ? 5 : 3,
        background: c.text,
        zIndex: 4,
      }} />

      {/* ── Celebration animation layers ── */}
      {isToday && (
        <>
          {/* Shimmer sweep across the card */}
          <div className="celebration-shimmer" />

          {/* Confetti raining down */}
          <ConfettiBurst type={type} count={22} seed={seed} />

          {/* Sparkles popping around the edges */}
          <SparkleBurst color={c.text} count={6} />

          {/* Balloons floating up */}
          <FloatingBalloons count={3} />
        </>
      )}

      {/* Faint celebratory ribbon glow behind content for non-today upcoming cards */}
      {!isToday && (
        <div
          aria-hidden
          style={{
            position: 'absolute', top: -30, right: -30,
            width: 120, height: 120, borderRadius: '50%',
            background: `radial-gradient(circle, ${c.text}22 0%, transparent 70%)`,
            animation: 'ribbon-glow 3.5s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, position: 'relative', zIndex: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
          {/* Avatar with type badge */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <IconChip tone={tone} size={isToday ? 56 : 48}>
              <span style={{ fontSize: isToday ? 18 : 16, fontWeight: 700, color: c.text }}>
                {initials(person)}
              </span>
            </IconChip>
            <div style={{
              position: 'absolute', bottom: -4, right: -4,
              width: isToday ? 26 : 22, height: isToday ? 26 : 22,
              borderRadius: '50%', background: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px solid #fff', boxShadow: '0 2px 6px rgba(15,23,42,0.12)',
            }}>
              <Icon d={IconComp} size={isToday ? 14 : 12} color={c.text} />
            </div>
          </div>

          {/* Info */}
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontSize: isToday ? 16 : 14.5,
              fontWeight: 700, color: '#1a1d29',
              marginBottom: 2,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {fullName(person)}
            </div>
            <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 6 }}>
              {person.designation || 'Employee'}
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <Badge tone={tone} dot>
                {cfg.label}{isToday ? ' · Today' : ''}
              </Badge>
              {person.celebrationDate && (
                <span style={{ fontSize: 11, color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Icon d={Icons.calendar} size={10} color="#9ca3af" />
                  {person.celebrationDate}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Days until (upcoming) */}
        {!isToday && daysUntil !== undefined && (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{
              fontSize: 26, fontWeight: 800,
              color: c.text, fontFamily: mono, lineHeight: 1,
            }}>
              {daysUntil}
            </div>
            <div style={{
              fontSize: 9.5, textTransform: 'uppercase',
              letterSpacing: '0.06em', color: '#9ca3af',
              fontWeight: 600, marginTop: 4,
            }}>
              days left
            </div>
          </div>
        )}

        {/* Today badge */}
        {isToday && (
          <div style={{ flexShrink: 0 }}>
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 4,
            }}>
              <IconChip tone="green" size={40}>
                <Icon d={Icons.sparkle} size={18} color={COLORS.green.text} />
              </IconChip>
              <span style={{
                fontSize: 9.5, fontWeight: 700,
                color: COLORS.green.text,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}>
                Celebrate
              </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};