import React, { useState, useEffect, useRef } from 'react';

const DayTimeWidget = ({ isDarkMode }) => {
    const [currentTime, setCurrentTime] = useState(new Date());
    const [quote, setQuote] = useState(null);
    const [isLoadingQuote, setIsLoadingQuote] = useState(true);

    // Update time every second
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Fetch quote on mount
    useEffect(() => {
        fetchQuote();
    }, []);

    const fetchQuote = async () => {
        setIsLoadingQuote(true);
        try {
            const response = await fetch('https://dummyjson.com/quotes/random');
            const data = await response.json();

            if (data && data.quote && data.author) {
                setQuote({ text: data.quote, author: data.author });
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

    // Time-of-day themes — kept in the same ink/teal/violet family as the
    // rest of the dashboard so this card reads as a considered accent,
    // not a clashing rainbow gradient.
    const getTimeBasedGreeting = () => {
        const hour = currentTime.getHours();

        if (hour >= 5 && hour < 12) {
            return {
                title: "Good Morning",
                subtitle: "Rise and get after it.",
                emoji: "🌅",
                gradient: "linear-gradient(135deg, #0b2e33 0%, #155e75 65%, #1c7a94 100%)",
                shadow: "#155e7550",
            };
        } else if (hour >= 12 && hour < 17) {
            return {
                title: "Good Afternoon",
                subtitle: "Keep the momentum going.",
                emoji: "🌞",
                gradient: "linear-gradient(135deg, #16234a 0%, #24377a 65%, #33489c 100%)",
                shadow: "#24377a50",
            };
        } else if (hour >= 17 && hour < 21) {
            return {
                title: "Good Evening",
                subtitle: "Wrap up strong.",
                emoji: "🌇",
                gradient: "linear-gradient(135deg, #2c1a3d 0%, #542e6b 65%, #7c3aed 100%)",
                shadow: "#7c3aed40",
            };
        } else {
            return {
                title: "Good Night",
                subtitle: "Rest up — tomorrow's another round.",
                emoji: "🌙",
                gradient: "linear-gradient(135deg, #04060d 0%, #0d1930 65%, #142544 100%)",
                shadow: "#0d193050",
            };
        }
    };

    const formatTime = () => {
        const hours = currentTime.getHours() % 12 || 12;
        const minutes = currentTime.getMinutes().toString().padStart(2, '0');
        const period = currentTime.getHours() >= 12 ? 'PM' : 'AM';
        return { time: `${hours}:${minutes}`, period };
    };

    const formatDate = () => {
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${days[currentTime.getDay()]}, ${currentTime.getDate()} ${months[currentTime.getMonth()]}`;
    };

    const greeting = getTimeBasedGreeting();
    const { time, period } = formatTime();

    return (
        <div
            className="dtw-card"
            style={{ background: greeting.gradient, boxShadow: `0 16px 32px -8px ${greeting.shadow}` }}
        >
            <style>{`
                .dtw-card {
                    border-radius: 20px;
                    padding: 24px;
                    position: relative;
                    overflow: hidden;
                    transition: box-shadow 0.3s ease;
                }
                .dtw-overlay {
                    position: absolute;
                    inset: 0;
                    background: linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 100%);
                    pointer-events: none;
                }
                .dtw-inner { position: relative; z-index: 1; }
                .dtw-header { display: flex; align-items: center; margin-bottom: 20px; }
                .dtw-emoji { font-size: 30px; margin-right: 12px; line-height: 1; }
                .dtw-title { font-size: 21px; font-weight: 700; color: #fff; margin: 0; letter-spacing: -0.02em; font-family: 'Sora','Inter',sans-serif; }
                .dtw-subtitle { font-size: 13.5px; color: rgba(255,255,255,0.75); margin: 3px 0 0 0; font-weight: 500; }

                .dtw-clock-row { display: grid; grid-template-columns: auto 1fr; gap: 20px; align-items: center; margin-bottom: 20px; }
                .dtw-analog-wrap { width: 88px; height: 88px; border-radius: 50%; box-shadow: 0 4px 14px rgba(0,0,0,0.25); }

                .dtw-time-row { display: flex; align-items: baseline; gap: 6px; }
                .dtw-time { font-size: 38px; font-weight: 800; color: #fff; line-height: 1; letter-spacing: -0.03em; font-family: 'Sora','Inter',sans-serif; }
                .dtw-period { font-size: 16px; font-weight: 700; color: rgba(255,255,255,0.75); }
                .dtw-date-chip {
                    display: inline-flex; align-items: center; gap: 7px; margin-top: 10px;
                    padding: 6px 12px; background: rgba(255,255,255,0.12); border-radius: 20px;
                    border: 1px solid rgba(255,255,255,0.18);
                }
                .dtw-date-text { font-size: 12px; font-weight: 700; color: #fff; letter-spacing: 0.02em; }

                .dtw-quote-card {
                    padding: 16px; background: rgba(255,255,255,0.10); border-radius: 16px;
                    border: 1px solid rgba(255,255,255,0.16); display: flex; gap: 12px;
                    animation: dtw-fade 0.35s ease;
                }
                @keyframes dtw-fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
                .dtw-quote-icon { padding: 7px; background: rgba(255,255,255,0.14); border-radius: 10px; height: fit-content; font-size: 18px; }
                .dtw-quote-text { font-size: 14px; font-weight: 500; color: rgba(255,255,255,0.92); font-style: italic; margin: 0 0 10px 0; line-height: 1.55; }
                .dtw-quote-footer { display: flex; justify-content: space-between; align-items: center; }
                .dtw-quote-author { font-size: 12.5px; font-weight: 700; color: rgba(255,255,255,0.7); }
                .dtw-refresh-btn {
                    padding: 7px; background: rgba(255,255,255,0.14); border: none; border-radius: 10px;
                    cursor: pointer; display: flex; align-items: center; justify-content: center;
                    color: #fff; font-size: 16px; transition: background 0.2s ease, transform 0.3s ease;
                }
                .dtw-refresh-btn:hover { background: rgba(255,255,255,0.24); transform: rotate(180deg); }

                .dtw-loading-row { padding: 16px; background: rgba(255,255,255,0.10); border-radius: 16px; display: flex; align-items: center; gap: 14px; }
                .dtw-loading-text { color: rgba(255,255,255,0.75); font-weight: 600; font-size: 13.5px; }
                .dtw-spinner {
                    width: 18px; height: 18px; border-radius: 50%;
                    border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff;
                    animation: dtw-spin 0.8s linear infinite;
                }
                @keyframes dtw-spin { to { transform: rotate(360deg); } }
            `}</style>

            <div className="dtw-overlay" />

            <div className="dtw-inner">
                <div className="dtw-header">
                    <span className="dtw-emoji">{greeting.emoji}</span>
                    <div>
                        <h2 className="dtw-title">{greeting.title}</h2>
                        <p className="dtw-subtitle">{greeting.subtitle}</p>
                    </div>
                </div>

                <div className="dtw-clock-row">
                    <div className="dtw-analog-wrap">
                        <AnalogClock time={currentTime} />
                    </div>

                    <div>
                        <div className="dtw-time-row">
                            <span className="dtw-time">{time}</span>
                            <span className="dtw-period">{period}</span>
                        </div>
                        <div className="dtw-date-chip">
                            <span style={{ fontSize: '13px' }}>📅</span>
                            <span className="dtw-date-text">{formatDate()}</span>
                        </div>
                    </div>
                </div>

                {!isLoadingQuote && quote ? (
                    <div className="dtw-quote-card" key={quote.text}>
                        <div className="dtw-quote-icon">💭</div>
                        <div style={{ flex: 1 }}>
                            <p className="dtw-quote-text">"{quote.text}"</p>
                            <div className="dtw-quote-footer">
                                <span className="dtw-quote-author">— {quote.author}</span>
                                <button className="dtw-refresh-btn" onClick={fetchQuote} aria-label="Get another quote">
                                    🔄
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="dtw-loading-row">
                        <div className="dtw-spinner" />
                        <span className="dtw-loading-text">Loading inspiration…</span>
                    </div>
                )}
            </div>
        </div>
    );
};

// Analog Clock Component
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
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Hour marks
        for (let i = 0; i < 60; i++) {
            const angle = (i / 60) * 2 * Math.PI - Math.PI / 2;
            const isHourMark = i % 5 === 0;
            const markLength = isHourMark ? 7 : 3.5;

            ctx.beginPath();
            ctx.strokeStyle = isHourMark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.25)';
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
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.moveTo(center, center);
        ctx.lineTo(center + radius * 0.4 * Math.cos(hourAngle), center + radius * 0.4 * Math.sin(hourAngle));
        ctx.stroke();

        // Minute hand
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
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
        ctx.moveTo(center - radius * 0.15 * Math.cos(secondAngle), center - radius * 0.15 * Math.sin(secondAngle));
        ctx.lineTo(center + radius * 0.75 * Math.cos(secondAngle), center + radius * 0.75 * Math.sin(secondAngle));
        ctx.stroke();

        // Center dot
        ctx.beginPath();
        ctx.arc(center, center, 4, 0, 2 * Math.PI);
        ctx.fillStyle = 'white';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(center, center, 2.2, 0, 2 * Math.PI);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
    }, [time]);

    return <canvas ref={canvasRef} width={88} height={88} style={{ display: 'block', borderRadius: '50%' }} />;
};

export default DayTimeWidget;