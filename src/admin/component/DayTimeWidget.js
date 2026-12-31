// src/component/DayTimeWidget.js
import React, { useState, useEffect, useRef } from 'react';
import { BASE_URL } from '../api/config';
import { Card, IconChip, Spinner, COLORS, font, mono } from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  quote: ["M3 21c3-1 5-3 5-6V5a2 2 0 00-2-2H4a2 2 0 00-2 2v6a2 2 0 002 2h2", "M15 21c3-1 5-3 5-6V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v6a2 2 0 002 2h2"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  sun: ["M12 17a5 5 0 100-10 5 5 0 000 10z", "M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"],
  sunrise: ["M17 18a5 5 0 00-10 0", "M12 2v7M4.22 10.22l1.42 1.42M1 18h2M21 18h2M18.36 11.64l1.42-1.42M23 22H1M8 6l4-4 4 4"],
  sunset: ["M17 18a5 5 0 00-10 0", "M12 9V2M4.22 10.22l1.42 1.42M1 18h2M21 18h2M18.36 11.64l1.42-1.42M23 22H1M16 5l-4 4-4-4"],
  moon: ["M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"],
};

// ─── Time-of-day themes ─────────────────────────────────────────────────────
// Kept in the same ink/teal/violet family as the rest of the dashboard.
const getTimeTheme = (hour) => {
  if (hour >= 5 && hour < 12) {
    return {
      title: "Good Morning",
      subtitle: "Rise and get after it.",
      icon: Icons.sunrise,
      gradient: "linear-gradient(135deg, #0b2e33 0%, #155e75 65%, #1c7a94 100%)",
      shadow: "#155e7550",
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      title: "Good Afternoon",
      subtitle: "Keep the momentum going.",
      icon: Icons.sun,
      gradient: "linear-gradient(135deg, #16234a 0%, #24377a 65%, #33489c 100%)",
      shadow: "#24377a50",
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      title: "Good Evening",
      subtitle: "Wrap up strong.",
      icon: Icons.sunset,
      gradient: "linear-gradient(135deg, #2c1a3d 0%, #542e6b 65%, #7c3aed 100%)",
      shadow: "#7c3aed40",
    };
  }
  return {
    title: "Good Night",
    subtitle: "Rest up — tomorrow's another round.",
    icon: Icons.moon,
    gradient: "linear-gradient(135deg, #04060d 0%, #0d1930 65%, #142544 100%)",
    shadow: "#0d193050",
  };
};

const fmtTime = (d) => {
  const h = d.getHours() % 12 || 12;
  const m = d.getMinutes().toString().padStart(2, '0');
  return { time: `${h}:${m}`, period: d.getHours() >= 12 ? 'PM' : 'AM' };
};

const fmtDate = (d) => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
};

// ─── Main Component ─────────────────────────────────────────────────────────
const DayTimeWidget = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [quote, setQuote] = useState(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => { fetchQuote(false); }, []);

  const fetchQuote = async (useRandom = true) => {
    setIsLoadingQuote(true);
    try {
      const url = useRandom ? `${BASE_URL}/quotes/qotd?random=1` : `${BASE_URL}/quotes/qotd`;
      const response = await fetch(url);
      const data = await response.json();
      if (data?.quote?.text) {
        setQuote({ text: data.quote.text, author: data.quote.author || 'Unknown' });
      } else {
        throw new Error('Invalid quote data');
      }
    } catch (error) {
      console.error('Failed to fetch quote:', error);
      setQuote({
        text: "The best time to plant a tree was 20 years ago. The second best time is now.",
        author: "Chinese Proverb",
      });
    } finally {
      setIsLoadingQuote(false);
    }
  };

  const theme = getTimeTheme(currentTime.getHours());
  const { time, period } = fmtTime(currentTime);

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 20,
        padding: 24,
        background: theme.gradient,
        boxShadow: `0 16px 32px -8px ${theme.shadow}`,
        fontFamily: font,
        color: '#fff',
      }}
    >
      {/* Subtle top-light overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 100%)',
        pointerEvents: 'none',
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* ── Header ────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.18)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Icon d={theme.icon} size={20} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              {theme.title}
            </div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 3, fontWeight: 500 }}>
              {theme.subtitle}
            </div>
          </div>
        </div>

        {/* ── Clock row ─────────────────────────────────────────────────── */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 20,
          alignItems: 'center', marginBottom: 20,
        }}>
          <div style={{
            width: 88, height: 88, borderRadius: '50%',
            boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
          }}>
            <AnalogClock time={currentTime} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{
                fontSize: 38, fontWeight: 800, lineHeight: 1,
                letterSpacing: '-0.03em', fontFamily: mono,
              }}>{time}</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>
                {period}
              </span>
            </div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 10,
              padding: '6px 12px', background: 'rgba(255,255,255,0.12)',
              borderRadius: 20, border: '1px solid rgba(255,255,255,0.18)',
            }}>
              <Icon d={Icons.calendar} size={13} color="#fff" />
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.02em' }}>
                {fmtDate(currentTime)}
              </span>
            </div>
          </div>
        </div>

        {/* ── Quote ─────────────────────────────────────────────────────── */}
        {!isLoadingQuote && quote ? (
          <div
            key={quote.text}
            style={{
              padding: 16, background: 'rgba(255,255,255,0.10)',
              borderRadius: 16, border: '1px solid rgba(255,255,255,0.16)',
              display: 'flex', gap: 12,
              animation: 'dtw-fade 0.35s ease',
            }}
          >
            <div style={{
              padding: 7, background: 'rgba(255,255,255,0.14)',
              borderRadius: 10, height: 'fit-content', flexShrink: 0,
            }}>
              <Icon d={Icons.quote} size={16} color="#fff" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontSize: 14, fontWeight: 500, color: 'rgba(255,255,255,0.92)',
                fontStyle: 'italic', margin: '0 0 10px 0', lineHeight: 1.55,
              }}>
                "{quote.text}"
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>
                  — {quote.author}
                </span>
                <button
                  onClick={fetchQuote}
                  aria-label="Get another quote"
                  style={{
                    padding: 7, background: 'rgba(255,255,255,0.14)',
                    border: 'none', borderRadius: 10, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', transition: 'background 0.2s ease, transform 0.3s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.24)';
                    e.currentTarget.style.transform = 'rotate(180deg)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.14)';
                    e.currentTarget.style.transform = 'rotate(0)';
                  }}
                >
                  <Icon d={Icons.refresh} size={14} color="#fff" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            padding: 16, background: 'rgba(255,255,255,0.10)',
            borderRadius: 16, display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <Spinner size={18} color="rgba(255,255,255,0.3)" accent="#fff" />
            <span style={{ color: 'rgba(255,255,255,0.75)', fontWeight: 600, fontSize: 13.5 }}>
              Loading inspiration…
            </span>
          </div>
        )}
      </div>

      <style>{`
        @keyframes dtw-fade {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

// ─── Analog Clock ───────────────────────────────────────────────────────────
const AnalogClock = ({ time }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const size = 88;
    const center = size / 2;
    const radius = size / 2 - 4;

    ctx.clearRect(0, 0, size, size);

    // Clock face
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Minute/hour marks
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
      const isHourMark = i % 5 === 0;
      const markLength = isHourMark ? 7 : 3.5;

      ctx.beginPath();
      ctx.strokeStyle = isHourMark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = isHourMark ? 2 : 1.2;
      ctx.lineCap = 'round';

      const startX = center + (radius - markLength) * Math.cos(angle);
      const startY = center + (radius - markLength) * Math.sin(angle);
      const endX = center + (radius - 2) * Math.cos(angle);
      const endY = center + (radius - 2) * Math.sin(angle);

      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }

    const hours = time.getHours() % 12;
    const minutes = time.getMinutes();
    const seconds = time.getSeconds();

    const hourAngle = ((hours + minutes / 60) / 12) * 2 * Math.PI - Math.PI / 2;
    const minuteAngle = ((minutes + seconds / 60) / 60) * 2 * Math.PI - Math.PI / 2;
    const secondAngle = (seconds / 60) * 2 * Math.PI - Math.PI / 2;

    // Hour hand
    ctx.beginPath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.moveTo(center, center);
    ctx.lineTo(center + radius * 0.4 * Math.cos(hourAngle), center + radius * 0.4 * Math.sin(hourAngle));
    ctx.stroke();

    // Minute hand
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.moveTo(center, center);
    ctx.lineTo(center + radius * 0.65 * Math.cos(minuteAngle), center + radius * 0.65 * Math.sin(minuteAngle));
    ctx.stroke();

    // Second hand — consistent amber accent across all time periods
    ctx.beginPath();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.moveTo(
      center - radius * 0.15 * Math.cos(secondAngle),
      center - radius * 0.15 * Math.sin(secondAngle),
    );
    ctx.lineTo(
      center + radius * 0.75 * Math.cos(secondAngle),
      center + radius * 0.75 * Math.sin(secondAngle),
    );
    ctx.stroke();

    // Center dots
    ctx.beginPath();
    ctx.arc(center, center, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(center, center, 2.2, 0, 2 * Math.PI);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
  }, [time]);

  return <canvas ref={canvasRef} width={88} height={88} style={{ display: 'block', borderRadius: '50%' }} />;
};

export default DayTimeWidget;