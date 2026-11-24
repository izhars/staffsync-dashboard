// src/component/TodayAttendanceCard.js
import React from "react";
import PunchButton from "../component/PunchButton";
import {
  Card, Badge, IconChip,
  CARD_BG, PRIMARY, COLORS, font, mono,
} from "../designSystem";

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
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  check: "M20 6L9 17l-5-5",
  login: ["M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4", "M10 17l5-5-5-5", "M15 12H3"],
  logout: ["M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  location: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 13a3 3 0 100-6 3 3 0 000 6z"],
  monitor: ["M20 3H4a2 2 0 00-2 2v11a2 2 0 002 2h16a2 2 0 002-2V5a2 2 0 00-2-2z", "M8 21h8", "M12 17v4"],
  phone: ["M5 2h14a2 2 0 012 2v16a2 2 0 01-2 2H5a2 2 0 01-2-2V4a2 2 0 012-2z", "M12 18h.01"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  target: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 8a4 4 0 100 8 4 4 0 000-8z", "M12 12h.01"],
  timer: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  shieldOff: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M4 4l16 16"],
  fingerprint: ["M12 2a10 10 0 00-6.88 17.23", "M12 6a6 6 0 00-6 6c0 1.5.5 3 1.5 4", "M12 10a2 2 0 00-2 2c0 2 1 4 2 5", "M17 8a8 8 0 011 8", "M14 22a10 10 0 006-12"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const STATUS_TONE = {
  present: "green", absent: "red",
  "half-day": "amber", holiday: "purple",
};

const statusTone = (s) => STATUS_TONE[s?.toLowerCase()] || "slate";

const fmtCheckInTime = (raw) => {
  if (!raw) return "";
  try {
    return new Date(raw.replace(" ", "T")).toLocaleString("en-US", {
      month: "short", day: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true,
    });
  } catch { return raw; }
};

const fmtWorkHours = (h) => {
  const n = h?.toFixed ? h.toFixed(2) : Number(h || 0).toFixed(2);
  return `${n} hours`;
};

const VERIFICATION_LABEL = {
  OFFICE_NETWORK: "Office network",
  GPS: "GPS",
  FACE: "Face",
  MANUAL: "Manual",
  NONE: "None",
};

const prettyVerification = (v) =>
  VERIFICATION_LABEL[v] || (v ? v.replace(/_/g, " ").toLowerCase() : "—");

const prettySource = (p) => {
  if (!p) return "—";
  if (p === "desktop") return "Desktop";
  if (p === "mobile") return "Mobile";
  return p.charAt(0).toUpperCase() + p.slice(1);
};

const toneForVerification = (v) => {
  if (v === "FACE") return "green";
  if (v === "GPS") return "blue";
  if (v === "OFFICE_NETWORK") return "purple";
  if (v === "MANUAL") return "amber";
  return "slate";
};

// ─── Grid cell primitives ───────────────────────────────────────────────────
const InfoTile = ({ tone = "slate", icon, label, value, valueColor }) => {
  const c = COLORS[tone] || COLORS.slate;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10, padding: 10,
      background: "#f9fafb", borderRadius: 10, border: "0.5px solid #f3f4f6",
      minWidth: 0,
    }}>
      {icon ? (
        <IconChip tone={tone} size={30}>
          <Icon d={icon} size={14} color={c.text} />
        </IconChip>
      ) : (
        <span style={{
          width: 8, height: 8, borderRadius: "50%",
          background: c.text, flexShrink: 0, marginLeft: 4,
        }} />
      )}
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 2 }}>{label}</div>
        <div style={{
          fontSize: 13.5, fontWeight: 700,
          color: valueColor || "#1a1d29",
          textTransform: "capitalize",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>{value}</div>
      </div>
    </div>
  );
};

const DetailTile = ({ icon, label, value, monoValue, truncate, tone, valueColor }) => {
  const c = tone ? (COLORS[tone] || COLORS.slate) : null;
  return (
    <div style={{
      padding: 10, background: "#f9fafb", borderRadius: 10,
      border: "0.5px solid #f3f4f6", minWidth: 0,
    }}>
      <div style={{
        fontSize: 11, color: "#9ca3af", marginBottom: 3, fontWeight: 600,
        display: "flex", alignItems: "center", gap: 5,
      }}>
        {icon && <Icon d={icon} size={11} color={c ? c.text : "#9ca3af"} />}
        {label}
      </div>
      <div
        title={truncate ? value : undefined}
        style={{
          fontSize: 13, color: valueColor || "#1a1d29", fontWeight: 600,
          fontFamily: monoValue ? mono : font,
          whiteSpace: truncate ? "nowrap" : "normal",
          overflow: truncate ? "hidden" : "visible",
          textOverflow: truncate ? "ellipsis" : "clip",
        }}
      >{value}</div>
    </div>
  );
};

const SectionTitle = ({ children }) => (
  <div style={{
    gridColumn: "1 / -1",
    fontSize: 10.5, fontWeight: 700, color: "#9ca3af",
    textTransform: "uppercase", letterSpacing: "0.06em",
    marginTop: 2,
  }}>
    {children}
  </div>
);

// ─── Main Component ─────────────────────────────────────────────────────────
const TodayAttendanceCard = React.memo(({
  attendance,
  onPunchIn,
  onPunchOut,
  canPunchIn,
  canPunchOut,
  punchLoading,
}) => {
  if (!attendance) return null;

  const {
    isComboOff = false,
    isCheckedIn = false,
    isCheckedOut = false,
    checkInTimeFormatted = "",
    checkOutTimeFormatted = "",
    currentWorkHours = 0,
  } = attendance;

  const attendanceData = attendance.attendance || {};
  const {
    status = "N/A",
    date: attendanceDate = "",
    checkIn = {},
    checkOut = {},
    isLate = false,
    lateBy = 0,
    isShortAttendance = false,
    shortByMinutes = 0,
    workHours = 0,
  } = attendanceData;

  const location = checkIn?.location || checkOut?.location || {};
  const address = location?.address || "Auto-detected location";

  let deviceInfo = checkIn?.deviceInfo || checkOut?.deviceInfo;
  if (typeof deviceInfo === "string") {
    try { deviceInfo = JSON.parse(deviceInfo); }
    catch { deviceInfo = { raw: deviceInfo }; }
  }

  // ── Punch meta ──────────────────────────────────────────────────────────
  const inGpsBypassed = checkIn?.isGpsBypassed === true;
  const inBypassReason = checkIn?.bypassReason;
  const inClientIp = checkIn?.clientIp;

  const outPunchedFrom = checkOut?.punchedFrom;
  const outVerification = checkOut?.verificationMethod;
  const outGpsBypassed = checkOut?.isGpsBypassed === true;

  const faceVerified = checkIn?.faceVerified || checkOut?.faceVerified;
  const faceSimilarity = checkIn?.faceSimilarity ?? checkOut?.faceSimilarity;
  const faceModel = checkIn?.faceModel || checkOut?.faceModel;
  const faceLiveness = checkIn?.faceLivenessPassed || checkOut?.faceLivenessPassed;
  const faceThreshold = checkIn?.faceThreshold ?? checkOut?.faceThreshold;

  const tone = statusTone(status);
  const formattedDate = attendanceDate
    ? new Date(attendanceDate).toLocaleDateString("en-GB", {
        day: "numeric", month: "short", year: "numeric",
      })
    : "N/A";

  const punchMsg = canPunchIn
    ? "Ready to start your day?"
    : canPunchOut
      ? "Working… ready to punch out?"
      : "Great work today!";

  // Pick which punch's meta to show (prefer check-in, fall back to check-out)
  const activePunch = isCheckedIn ? checkIn : checkOut;
  const activeVerification = activePunch?.verificationMethod;
  const activeSource = activePunch?.punchedFrom;

  return (
    <Card style={{
      padding: 16,
      position: "relative",
      overflow: "hidden",
      borderLeft: `3px solid ${isLate ? COLORS.amber.text : "#f3f4f6"}`,
    }}>

      {/* ── Late ribbon ─────────────────────────────────────────────────── */}
      {isLate && (
        <div style={{
          position: "absolute", top: 0, right: 0,
          background: COLORS.amber.text, color: "#fff",
          padding: "3px 10px", fontSize: 11, fontWeight: 700,
          borderBottomLeftRadius: 10,
          display: "flex", alignItems: "center", gap: 4,
        }}>
          <Icon d={Icons.clock} size={10} color="#fff" />
          Late entry
        </div>
      )}

      {/* ── Grid body ───────────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: 8,
      }}>

        {/* Header row */}
        <div style={{
          gridColumn: "1 / -1",
          display: "flex", alignItems: "center", gap: 8,
          marginBottom: 4, paddingRight: isLate ? 90 : 0,
        }}>
          <IconChip tone="blue" size={28}>
            <Icon d={Icons.calendar} size={14} color={COLORS.blue.text} />
          </IconChip>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1d29" }}>
            Today's attendance
          </div>
          {attendanceDate && (
            <div style={{ fontSize: 11.5, color: "#9ca3af", marginLeft: "auto", fontWeight: 500 }}>
              {formattedDate}
            </div>
          )}
        </div>

        {/* Punch buttons row */}
        <div style={{
          gridColumn: "1 / -1",
          display: "flex", justifyContent: "center", gap: 10,
          padding: 12, background: "#f9fafb", borderRadius: 12,
          border: "0.5px solid #f3f4f6",
        }}>
          <PunchButton type="in"  onClick={onPunchIn}  disabled={!canPunchIn}  loading={punchLoading} />
          <PunchButton type="out" onClick={onPunchOut} disabled={!canPunchOut} loading={punchLoading} />
        </div>

        {/* Status message row */}
        <div style={{
          gridColumn: "1 / -1",
          fontSize: 12, color: "#6b7280", textAlign: "center",
          padding: 6, background: "#f9fafb", borderRadius: 8,
        }}>
          {punchMsg}
        </div>

        {/* ── Info tiles ──────────────────────────────────────────────── */}
        <InfoTile
          tone={tone}
          label="Status"
          value={status}
          valueColor={COLORS[tone]?.text}
        />

        <InfoTile
          tone={isCheckedIn ? "green" : "red"}
          label="Punch status"
          value={
            isCheckedIn
              ? `Checked in${isCheckedOut ? " & out" : ""}`
              : "Not checked in"
          }
        />

        {isLate && (
          <InfoTile
            tone="amber"
            icon={Icons.clock}
            label="Late by"
            value={`${lateBy} minutes`}
            valueColor={COLORS.amber.text}
          />
        )}

        <InfoTile
          tone="blue"
          icon={Icons.timer}
          label="Work hours"
          value={fmtWorkHours(workHours || currentWorkHours)}
          valueColor={COLORS.blue.text}
        />

        {isShortAttendance && (
          <InfoTile
            tone="red"
            icon={Icons.warning}
            label="Short attendance"
            value={`Short by ${shortByMinutes} minutes`}
            valueColor={COLORS.red.text}
          />
        )}

        {isComboOff && (
          <InfoTile
            tone="purple"
            icon={Icons.target}
            label="Combo off"
            value="Active"
            valueColor={COLORS.purple.text}
          />
        )}

        {/* ── Punch meta: source + verification ──────────────────────── */}
        {(activeSource || activeVerification) && (
          <SectionTitle>Punch details</SectionTitle>
        )}

        {activeSource && (
          <DetailTile
            icon={activeSource === "mobile" ? Icons.phone : Icons.monitor}
            label="Punched from"
            value={prettySource(activeSource)}
          />
        )}

        {activeVerification && (
          <DetailTile
            icon={Icons.shield}
            label="Verification"
            value={prettyVerification(activeVerification)}
            tone={toneForVerification(activeVerification)}
            valueColor={(COLORS[toneForVerification(activeVerification)] || COLORS.slate).text}
          />
        )}

        {inClientIp && (
          <DetailTile
            label="Client IP"
            value={inClientIp}
            monoValue
          />
        )}

        {/* GPS bypass — important to surface */}
        {inGpsBypassed && (
          <DetailTile
            icon={Icons.shieldOff}
            label="GPS bypassed"
            value={inBypassReason || "Yes"}
            tone="amber"
            valueColor={COLORS.amber.text}
          />
        )}

        {outGpsBypassed && !inGpsBypassed && (
          <DetailTile
            icon={Icons.shieldOff}
            label="GPS bypassed (out)"
            value="Yes"
            tone="amber"
            valueColor={COLORS.amber.text}
          />
        )}

        {/* ── Face verification (only if any face data exists) ───────── */}
        {(faceVerified || faceSimilarity != null || faceModel) && (
          <>
            <SectionTitle>Face verification</SectionTitle>

            <DetailTile
              icon={Icons.fingerprint}
              label="Verified"
              value={faceVerified ? "Yes" : "No"}
              tone={faceVerified ? "green" : "red"}
              valueColor={(faceVerified ? COLORS.green : COLORS.red).text}
            />

            {faceSimilarity != null && (
              <DetailTile
                label="Similarity"
                value={`${(faceSimilarity * 100).toFixed(1)}%`}
                monoValue
              />
            )}

            {faceThreshold != null && (
              <DetailTile
                label="Threshold"
                value={`${(faceThreshold * 100).toFixed(0)}%`}
                monoValue
              />
            )}

            {faceModel && (
              <DetailTile label="Model" value={faceModel} monoValue />
            )}

            <DetailTile
              icon={Icons.check}
              label="Liveness"
              value={faceLiveness ? "Passed" : "Not passed"}
              tone={faceLiveness ? "green" : "slate"}
              valueColor={(faceLiveness ? COLORS.green : COLORS.slate).text}
            />
          </>
        )}

        {/* ── Time + Location details ─────────────────────────────────── */}
        {(checkInTimeFormatted || checkOutTimeFormatted || (location && address)) && (
          <SectionTitle>Time &amp; location</SectionTitle>
        )}

        {checkInTimeFormatted && (
          <DetailTile
            icon={Icons.login}
            label="Check in"
            value={fmtCheckInTime(checkInTimeFormatted)}
          />
        )}

        {checkOutTimeFormatted && (
          <DetailTile
            icon={Icons.logout}
            label="Check out"
            value={checkOutTimeFormatted}
          />
        )}

        {location && address && (
          <DetailTile
            icon={Icons.location}
            label="Location"
            value={address}
            truncate
          />
        )}

        {/* ── Check-out method (if punched out) ──────────────────────── */}
        {isCheckedOut && outVerification && (
          <DetailTile
            icon={Icons.logout}
            label="Check-out via"
            value={`${prettyVerification(outVerification)} · ${prettySource(outPunchedFrom)}`}
          />
        )}

        {/* ── Browser (only remaining device field) ──────────────────── */}
        {deviceInfo?.userAgent && (
          <>
            <SectionTitle>Device information</SectionTitle>
            <DetailTile
              label="Browser"
              value={deviceInfo.userAgent.split("/")[0]}
              monoValue
              truncate
            />
          </>
        )}
      </div>
    </Card>
  );
});

export default TodayAttendanceCard;