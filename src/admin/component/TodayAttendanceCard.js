import React from "react";
import PunchButton from "../component/PunchButton";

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
  } = attendanceData;

  const location = checkIn?.location || checkOut?.location || {};
  const address = location?.address || "Auto-detected location";

  let deviceInfo = checkIn?.deviceInfo || checkOut?.deviceInfo;
  if (typeof deviceInfo === "string") {
    try {
      deviceInfo = JSON.parse(deviceInfo);
    } catch (e) {
      deviceInfo = { raw: deviceInfo };
    }
  }

  const getStatusColor = (s) => {
    switch (s?.toLowerCase()) {
      case "present": return "var(--success)";
      case "absent": return "var(--error)";
      case "half-day": return "var(--warning)";
      case "holiday": return "var(--accent)";
      default: return "var(--text-muted)";
    }
  };

  const formattedDate = attendanceDate
    ? new Date(attendanceDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "N/A";

  return (
    <div className={`tac-card${isLate ? " is-late" : ""}`}>
      <style>{`
        .tac-card {
          background: var(--card);
          border-radius: 14px;
          padding: 22px;
          border: 1px solid var(--border);
          border-left: 3px solid var(--border);
          box-shadow: 0 1px 2px rgba(15,23,42,0.04);
          animation: tac-fade-in 0.3s ease;
          height: 100%;
          position: relative;
          overflow: hidden;
        }
        .tac-card.is-late { border-left-color: var(--warning); }
        @keyframes tac-fade-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

        .tac-late-ribbon {
          position: absolute; top: 0; right: 0; background: var(--warning); color: #fff;
          padding: 4px 12px; font-size: 11.5px; font-weight: 700; border-bottom-left-radius: 10px;
        }
        .tac-header {
          font-size: 17px; font-weight: 700; margin-bottom: 18px; color: var(--text-primary);
          display: flex; align-items: center; gap: 8px; font-family: 'Sora','Inter',sans-serif;
        }
        .tac-header-date { font-size: 13px; color: var(--text-muted); margin-left: auto; font-weight: 500; }

        .tac-punch-row {
          display: flex; justify-content: center; gap: 12px; margin-bottom: 18px;
          padding: 16px; background: var(--card-secondary); border-radius: 12px; border: 1px solid var(--border-light);
        }
        .tac-status-msg {
          font-size: 12.5px; color: var(--text-muted); text-align: center; padding: 8px;
          background: var(--card-secondary); border-radius: 8px; margin-bottom: 18px;
        }

        .tac-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 20px; }
        .tac-info-item {
          display: flex; align-items: center; gap: 12px; padding: 12px;
          background: var(--card-secondary); border-radius: 10px; border: 1px solid var(--border-light);
        }
        .tac-info-icon {
          width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center;
          justify-content: center; font-size: 16px; flex-shrink: 0;
        }
        .tac-info-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .tac-info-label { font-size: 12.5px; color: var(--text-secondary); margin-bottom: 2px; }
        .tac-info-value { font-size: 15px; font-weight: 700; color: var(--text-primary); text-transform: capitalize; }

        .tac-section { margin-bottom: 20px; }
        .tac-section-title {
          font-size: 12.5px; font-weight: 700; color: var(--text-secondary); margin-bottom: 10px;
          text-transform: uppercase; letter-spacing: 0.06em;
        }
        .tac-detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
        .tac-detail-card { padding: 14px; background: var(--card-secondary); border-radius: 10px; border: 1px solid var(--border-light); }
        .tac-detail-label {
          font-size: 11.5px; color: var(--text-secondary); margin-bottom: 4px; font-weight: 600;
          display: flex; align-items: center; gap: 6px;
        }
        .tac-detail-value { font-size: 14.5px; color: var(--text-primary); font-weight: 600; }
        .tac-detail-value.truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        .tac-device-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
        .tac-device-label { font-size: 11.5px; color: var(--text-secondary); margin-bottom: 3px; }
        .tac-device-value { font-size: 13px; color: var(--text-primary); }
      `}</style>

      {isLate && <div className="tac-late-ribbon">⏰ Late Entry</div>}

      <h3 className="tac-header">
        <span style={{ fontSize: "19px" }}>📅</span>
        Today's Attendance
        {attendanceDate && <span className="tac-header-date">{formattedDate}</span>}
      </h3>

      <div className="tac-punch-row">
        <PunchButton type="in" onClick={onPunchIn} disabled={!canPunchIn} loading={punchLoading} />
        <PunchButton type="out" onClick={onPunchOut} disabled={!canPunchOut} loading={punchLoading} />
      </div>

      <div className="tac-status-msg">
        {canPunchIn ? "Ready to start your day?" : canPunchOut ? "Working… ready to punch out?" : "Great work today!"}
      </div>

      <div className="tac-grid">
        <div className="tac-info-item">
          <div className="tac-info-dot" style={{ background: getStatusColor(status) }} />
          <div>
            <div className="tac-info-label">Status</div>
            <div className="tac-info-value" style={{ color: getStatusColor(status) }}>{status}</div>
          </div>
        </div>

        <div className="tac-info-item">
          <div className="tac-info-dot" style={{ background: isCheckedIn ? "var(--success)" : "var(--error)" }} />
          <div>
            <div className="tac-info-label">Punch Status</div>
            <div className="tac-info-value">
              {isCheckedIn ? "Checked In" : "Not Checked In"}
              {isCheckedOut && " & Out"}
            </div>
          </div>
        </div>

        {isLate && (
          <div className="tac-info-item">
            <div className="tac-info-icon" style={{ background: "rgba(217,119,6,0.12)" }}>⏰</div>
            <div>
              <div className="tac-info-label" style={{ color: "var(--warning)" }}>Late By</div>
              <div className="tac-info-value">{lateBy} minutes</div>
            </div>
          </div>
        )}

        <div className="tac-info-item">
          <div className="tac-info-icon" style={{ background: "rgba(21,94,117,0.12)" }}>⏱️</div>
          <div>
            <div className="tac-info-label">Work Hours</div>
            <div className="tac-info-value" style={{ color: "var(--primary)" }}>
              {(currentWorkHours?.toFixed ? currentWorkHours.toFixed(2) : Number(currentWorkHours || 0).toFixed(2))} hours
            </div>
          </div>
        </div>

        {isShortAttendance && (
          <div className="tac-info-item">
            <div className="tac-info-icon" style={{ background: "rgba(220,38,38,0.10)" }}>⚠️</div>
            <div>
              <div className="tac-info-label" style={{ color: "var(--error)" }}>Short Attendance</div>
              <div className="tac-info-value">Short by {shortByMinutes} minutes</div>
            </div>
          </div>
        )}

        {isComboOff && (
          <div className="tac-info-item">
            <div className="tac-info-icon" style={{ background: "rgba(124,58,237,0.12)" }}>🎯</div>
            <div>
              <div className="tac-info-label" style={{ color: "var(--accent)" }}>Combo Off</div>
              <div className="tac-info-value">Active</div>
            </div>
          </div>
        )}
      </div>

      <div className="tac-section">
        <h4 className="tac-section-title">Time Details</h4>
        <div className="tac-detail-grid">
          {checkInTimeFormatted && (
            <div className="tac-detail-card">
              <div className="tac-detail-label"><span>⏰</span> Check In Time</div>
              <div className="tac-detail-value">
                {new Date(checkInTimeFormatted.replace(" ", "T")).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                  hour12: true,
                })}
              </div>
            </div>
          )}

          {checkOutTimeFormatted && (
            <div className="tac-detail-card">
              <div className="tac-detail-label"><span>🏃</span> Check Out Time</div>
              <div className="tac-detail-value">{checkOutTimeFormatted}</div>
            </div>
          )}
        </div>
      </div>

      {location && address && (
        <div className="tac-section">
          <h4 className="tac-section-title">Location Information</h4>
          <div className="tac-detail-card">
            <div className="tac-detail-label"><span>📍</span> Check-in Location</div>
            <div className="tac-detail-value" style={{ fontWeight: 500 }}>{address}</div>
          </div>
        </div>
      )}

      {deviceInfo && (
        <div className="tac-section">
          <h4 className="tac-section-title">Device Information</h4>
          <div className="tac-detail-card">
            <div className="tac-device-grid">
              {deviceInfo.userAgent && (
                <div>
                  <div className="tac-device-label">Browser</div>
                  <div className="tac-device-value tac-detail-value truncate" style={{ fontSize: "13px" }}>
                    {deviceInfo.userAgent.split("/")[0]}
                  </div>
                </div>
              )}
              {deviceInfo.platform && (
                <div>
                  <div className="tac-device-label">Platform</div>
                  <div className="tac-device-value">{deviceInfo.platform}</div>
                </div>
              )}
              {deviceInfo.language && (
                <div>
                  <div className="tac-device-label">Language</div>
                  <div className="tac-device-value">{deviceInfo.language}</div>
                </div>
              )}
              {deviceInfo.timezone && (
                <div>
                  <div className="tac-device-label">Timezone</div>
                  <div className="tac-device-value">{deviceInfo.timezone}</div>
                </div>
              )}
              {deviceInfo.screenResolution && (
                <div>
                  <div className="tac-device-label">Resolution</div>
                  <div className="tac-device-value">{deviceInfo.screenResolution}</div>
                </div>
              )}
              {deviceInfo.timestamp && (
                <div>
                  <div className="tac-device-label">Device Time</div>
                  <div className="tac-device-value">{new Date(deviceInfo.timestamp).toLocaleString()}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default TodayAttendanceCard;