import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  BarChart3,
  CheckCircle2,
  Lock,
  Layers,
  Clock,
  Users,
} from "lucide-react";
import PollApi from "../api/PollApi";
import {
  GlobalStyles,
  Card,
  Badge,
  Spinner,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  COLORS,
  font,
  mono,
  btnGhost,
} from "../designSystem";

const BAR_COLORS = ["#2563EB", "#16A34A", "#D97706", "#DC2626", "#7C3AED", "#0D9488"];

const fmtDate = (raw) => {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export default function PollDetails() {
  const { pollId } = useParams();
  const navigate = useNavigate();

  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPoll = useCallback(async () => {
    if (!pollId) return;
    setLoading(true);
    setError("");
    try {
      const res = await PollApi.getById(pollId);
      const pollData = res?.data?.poll || res?.poll || res?.polls?.[0] || res?.data;
      if (!pollData) throw new Error("Poll not found");
      setPoll(pollData);
    } catch (err) {
      setError(err?.message || "Failed to fetch poll details");
    } finally {
      setLoading(false);
    }
  }, [pollId]);

  useEffect(() => {
    fetchPoll();
  }, [fetchPoll]);

  const totalVotes = poll?.totalVotes || (poll?.options || []).reduce((s, o) => s + (o.votes || 0), 0);
  const isExpired = Boolean(poll?.expiresAt && new Date(poll.expiresAt) < new Date());
  const isClosed = Boolean(poll?.isClosed || isExpired);

  return (
    <div style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font, padding: "24px 28px", maxWidth: 1120, margin: "0 auto" }}>
      <GlobalStyles />

      {/* Top Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
        <button
          onClick={() => navigate("/admin/polls")}
          style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 8 }}
        >
          <ArrowLeft size={15} /> Back to Polls
        </button>

        <button
          onClick={fetchPoll}
          disabled={loading}
          style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <RefreshCw size={14} /> {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading ? (
        <Card style={{ padding: 60, display: "flex", justifyContent: "center" }}>
          <Spinner />
        </Card>
      ) : error ? (
        <Card style={{ padding: 36, textAlign: "center" }}>
          <div style={{ color: COLORS.red.text, fontWeight: 700, marginBottom: 12 }}>{error}</div>
          <button onClick={fetchPoll} style={{ ...btnGhost, color: PRIMARY, borderColor: "#BFDBFE" }}>
            Retry
          </button>
        </Card>
      ) : (
        poll && (
          <div style={{ display: "grid", gap: 18 }}>
            {/* Header Card */}
            <Card style={{ padding: 24, background: CARD_BG }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                    <Badge tone={isClosed ? "red" : "green"}>
                      {isClosed ? "Closed" : "Active"}
                    </Badge>
                    <Badge tone={poll.allowMultiple ? "purple" : "slate"}>
                      <Layers size={10} /> {poll.allowMultiple ? "Multi-choice" : "Single choice"}
                    </Badge>
                    <Badge tone={poll.isAnonymous ? "amber" : "blue"}>
                      <Lock size={10} /> {poll.isAnonymous ? "Anonymous" : "Identified"}
                    </Badge>
                    {poll.expiresAt && (
                      <Badge tone="slate">
                        <Clock size={10} /> {isExpired ? `Expired ${fmtDate(poll.expiresAt)}` : `Ends ${fmtDate(poll.expiresAt)}`}
                      </Badge>
                    )}
                  </div>
                  <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#0F172A", lineHeight: 1.3 }}>
                    {poll.question}
                  </h1>
                </div>

                <div style={{ textAlign: "right", padding: "10px 16px", borderRadius: 12, background: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748B", textTransform: "uppercase" }}>Total Votes</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: PRIMARY, fontFamily: mono }}>{totalVotes}</div>
                </div>
              </div>
            </Card>

            {/* Quick Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              <Card style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Users size={18} color={PRIMARY} />
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#0F172A", fontFamily: mono }}>{totalVotes}</div>
                  <div style={{ fontSize: 12, color: "#64748B" }}>Total Responses</div>
                </div>
              </Card>

              <Card style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: "#F0FDF4", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <BarChart3 size={18} color="#16A34A" />
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#0F172A", fontFamily: mono }}>{poll.options?.length || 0}</div>
                  <div style={{ fontSize: 12, color: "#64748B" }}>Poll Options</div>
                </div>
              </Card>

              <Card style={{ padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: "#FEF3C7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CheckCircle2 size={18} color="#D97706" />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>{fmtDate(poll.createdAt)}</div>
                  <div style={{ fontSize: 12, color: "#64748B" }}>Created On</div>
                </div>
              </Card>
            </div>

            {/* Results Breakdown */}
            <Card style={{ padding: 22 }}>
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, color: "#0F172A" }}>
                Results Breakdown
              </h3>

              <div style={{ display: "grid", gap: 14 }}>
                {(poll.options || []).map((opt, idx) => {
                  const votes = opt.votes || 0;
                  const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 1000) / 10 : 0;
                  const color = BAR_COLORS[idx % BAR_COLORS.length];

                  return (
                    <div
                      key={opt._id || idx}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        border: "1px solid #E2E8F0",
                        background: "#F8FAFC",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>
                          {opt.text}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 700, color, fontFamily: mono, whiteSpace: "nowrap" }}>
                          {votes} vote{votes === 1 ? "" : "s"} ({pct}%)
                        </span>
                      </div>

                      <div style={{ width: "100%", height: 10, borderRadius: 999, background: "#E2E8F0", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: "100%",
                            borderRadius: 999,
                            background: color,
                            transition: "width 0.35s ease",
                          }}
                        />
                      </div>

                      {!poll.isAnonymous && Array.isArray(opt.voters) && opt.voters.length > 0 && (
                        <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {opt.voters.map((v, vIdx) => {
                            const name = typeof v === "object"
                              ? `${v.firstName || ""} ${v.lastName || ""}`.trim() || v.email || "User"
                              : String(v);
                            return (
                              <span
                                key={vIdx}
                                style={{
                                  fontSize: 11.5,
                                  padding: "2px 8px",
                                  borderRadius: 999,
                                  background: "#FFFFFF",
                                  border: "1px solid #E2E8F0",
                                  color: "#475569",
                                }}
                              >
                                {name}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )
      )}
    </div>
  );
}
