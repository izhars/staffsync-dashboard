// src/pages/GithubPushDashboard.js
import React, { useEffect, useState, useContext, useCallback } from "react";
import { AdminContext } from "../context/AdminContext";
import GithubApi from "../api/GithubApi";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle,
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
  github: [
    "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22",
  ],
  upload: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M17 8l-5-5-5 5", "M12 3v12"],
  check: "M20 6L9 17l-5-5",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  branch: ["M6 3v12", "M18 9a3 3 0 100-6 3 3 0 000 6z", "M6 21a3 3 0 100-6 3 3 0 000 6z", "M18 9a9 9 0 01-9 9"],
  commit: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 8v8", "M8 12h8"],
  gitBranch: ["M6 3v12", "M18 9a3 3 0 100-6 3 3 0 000 6z", "M6 21a3 3 0 100-6 3 3 0 000 6z"],
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  message: ["M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
};

// ─── Main Component ─────────────────────────────────────────────────────────
const GithubPushDashboard = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [commitMessage, setCommitMessage] = useState("");
  const [lastPush, setLastPush] = useState(null);

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(null), 3500); };

  // ─── Fetch Status ─────────────────────────────────────────────────────────
  const fetchStatus = useCallback(async () => {
    try {
      setError(null);
      const result = await GithubApi.getStatus();
      console.log("STATUS RESULT:", result);          // 👈 add this
      console.log("STATUS DATA:", result?.data);      // 👈 and this
      if (result.success) {
        setStatus(result.data);
      } else {
        setError(result.message || "Failed to fetch repo status");
      }
    } catch (err) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStatus();
  };

  // ─── Push Action ──────────────────────────────────────────────────────────
  const handlePush = async () => {
    if (!window.confirm("Push all changes to GitHub? This will force-push to the configured branch.")) return;

    setPushing(true);
    setError(null);
    try {
      const result = await GithubApi.pushCode(commitMessage.trim());
      if (result.success) {
        setLastPush({
          at: new Date().toISOString(),
          message: commitMessage || "Auto commit",
          branch: result.data?.branch,
          repo: result.data?.repo,
          by: result.pushedBy?.name,
        });
        setCommitMessage("");
        showSuccess("✅ Code pushed to GitHub successfully");
        fetchStatus();
      } else {
        setError(result.message || "Push failed");
      }
    } catch (err) {
      setError(err.message || "Push failed");
    } finally {
      setPushing(false);
    }
  };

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
            <Icon d={Icons.alert} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Derived metrics ──────────────────────────────────────────────────────
  const recentCommits = status?.recentCommits || [];
  const modifiedCount = (status?.modified?.length || 0) + (status?.not_added?.length || 0);
  const isClean = modifiedCount === 0;

  const metrics = [
    { label: "Branch", value: status?.branch || "—", icon: Icons.gitBranch, tone: "blue", sub: "Active branch" },
    { label: "Pending changes", value: modifiedCount, icon: Icons.commit, tone: modifiedCount > 0 ? "amber" : "green", sub: isClean ? "Working tree clean" : "Files to commit" },
    { label: "Ahead", value: status?.ahead ?? 0, icon: Icons.upload, tone: "blue", sub: "Local commits ahead" },
    { label: "Behind", value: status?.behind ?? 0, icon: Icons.refresh, tone: status?.behind > 0 ? "red" : "green", sub: "Remote commits behind" },
  ];

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky Sub-Header ─────────────────────────────────────────────── */}
      <div style={{ position: "sticky", top: 0, zIndex: 10, background: CARD_BG, borderBottom: "0.5px solid #f3f4f6" }}>
        <div style={{ padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <IconChip tone="blue" size={28}>
              <Icon d={Icons.github} size={14} color={COLORS.blue.text} />
            </IconChip>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>GitHub deployment</div>
              <div style={{ fontSize: 12, color: "#9ca3af" }}>Push your codebase directly to GitHub</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Badge tone={isClean ? "green" : "amber"} dot>
              {isClean ? "Clean" : `${modifiedCount} pending`}
            </Badge>
            <button
              className="ds-btn-ghost"
              style={{ ...btnGhost, height: 32, padding: "0 12px", fontSize: 12 }}
              onClick={handleRefresh}
              disabled={refreshing || loading}
            >
              {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      <main style={{ padding: "24px 24px 48px" }}>

        {/* ── Notifications ─────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button onClick={handleRefresh} className="ds-btn-primary" style={{ ...btnPrimary, height: 28, padding: "0 12px", fontSize: 12 }}>
              Retry
            </button>
            <button onClick={() => setError(null)} style={{ background: "none", border: "none", color: COLORS.red.text, cursor: "pointer", fontSize: 16 }}>×</button>
          </Card>
        )}
        {success && (
          <Card style={{ padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 12, borderColor: COLORS.green.border, background: COLORS.green.bg }}>
            <Icon d={Icons.check} size={16} color={COLORS.green.text} />
            <span style={{ color: COLORS.green.text, fontSize: 12.5, flex: 1 }}>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: "none", border: "none", color: COLORS.green.text, cursor: "pointer", fontSize: 16 }}>×</button>
          </Card>
        )}

        {/* ── Stats ─────────────────────────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: "#9ca3af" }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Push Panel ────────────────────────────────────────────────── */}
        <Card style={{ padding: 22, marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <IconChip tone="green" size={34}>
              <Icon d={Icons.upload} size={16} color={COLORS.green.text} />
            </IconChip>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>Push to GitHub</div>
              <div style={{ fontSize: 11.5, color: "#9ca3af" }}>
                All changes will be committed and force-pushed to <strong>{status?.branch || "main"}</strong>
              </div>
            </div>
          </div>

          <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#9ca3af", marginBottom: 6 }}>
            Commit message (optional)
          </label>
          <div style={{ position: "relative", marginBottom: 14 }}>
            <Icon d={Icons.message} size={14} color="#9ca3af" style={{ position: "absolute", left: 12, top: 13 }} />
            <input
              style={{ ...inputStyle, paddingLeft: 34 }}
              placeholder="e.g. Deploy v1.2.3 — attendance module fixes"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              disabled={pushing}
              onKeyDown={(e) => { if (e.key === "Enter" && !pushing) handlePush(); }}
            />
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              onClick={handlePush}
              disabled={pushing || loading}
              className="ds-btn-primary"
              style={{
                ...btnPrimary,
                background: pushing ? COLORS.slate?.text || "#9ca3af" : COLORS.green.text,
                cursor: pushing ? "not-allowed" : "pointer",
                minWidth: 160,
                justifyContent: "center",
              }}
            >
              {pushing ? <Spinner size={12} /> : <Icon d={Icons.upload} size={13} color="#fff" />}
              {pushing ? "Pushing…" : "Push now"}
            </button>
            <button
              onClick={handleRefresh}
              disabled={refreshing || loading || pushing}
              className="ds-btn-ghost"
              style={{ ...btnGhost, justifyContent: "center" }}
            >
              <Icon d={Icons.refresh} size={12} />
              Check status
            </button>
          </div>

          {isClean && !pushing && (
            <div style={{
              marginTop: 14, padding: "10px 14px", borderRadius: 8,
              background: COLORS.green.bg, border: `0.5px solid ${COLORS.green.border}`,
              fontSize: 12, color: COLORS.green.text, display: "flex", alignItems: "center", gap: 8,
            }}>
              <Icon d={Icons.check} size={13} color={COLORS.green.text} />
              Working tree is clean — nothing new to commit, but force push will still run.
            </div>
          )}

          {!isClean && !pushing && (
            <div style={{
              marginTop: 14, padding: "10px 14px", borderRadius: 8,
              background: COLORS.amber.bg, border: `0.5px solid ${COLORS.amber.border}`,
              fontSize: 12, color: COLORS.amber.text, display: "flex", alignItems: "center", gap: 8,
            }}>
              <Icon d={Icons.alert} size={13} color={COLORS.amber.text} />
              {modifiedCount} file{modifiedCount > 1 ? "s" : ""} will be committed and pushed.
            </div>
          )}

          {lastPush && (
            <div style={{
              marginTop: 14, padding: "12px 14px", borderRadius: 8,
              background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
              fontSize: 11.5, color: COLORS.blue.text,
            }}>
              <div style={{ fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                <Icon d={Icons.check} size={12} color={COLORS.blue.text} /> Last push
              </div>
              <div>“{lastPush.message}” → <strong>{lastPush.branch}</strong></div>
              <div style={{ opacity: 0.75, marginTop: 2 }}>
                {new Date(lastPush.at).toLocaleString()} {lastPush.by && `· by ${lastPush.by}`}
              </div>
            </div>
          )}
        </Card>

        {/* ── Pending Changes (file list) ──────────────────────────────── */}
        {modifiedCount > 0 && (
          <Card style={{ padding: 22, marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <IconChip tone="amber" size={34}>
                <Icon d={Icons.alert} size={16} color={COLORS.amber.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>
                  Pending changes
                </div>
                <div style={{ fontSize: 11.5, color: "#9ca3af" }}>
                  {modifiedCount} file{modifiedCount > 1 ? "s" : ""} modified but not yet committed
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {/* Modified files */}
              {(status?.modified || []).map((file, i) => (
                <div key={`m-${i}`} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 12px", background: "#fffbeb",
                  borderRadius: 6, border: `0.5px solid ${COLORS.amber.border}`,
                }}>
                  <span style={{
                    fontSize: 10, fontWeight: 700, fontFamily: mono,
                    color: COLORS.amber.text, background: "#fef3c7",
                    padding: "2px 6px", borderRadius: 4, letterSpacing: 0.5,
                  }}>M</span>
                  <span style={{
                    fontSize: 12, color: "#374151", fontFamily: mono,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {file}
                  </span>
                </div>
              ))}

              {/* Untracked / new files */}
              {(status?.not_added || []).map((file, i) => (
                <div key={`u-${i}`} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 12px", background: COLORS.green.bg,
                  borderRadius: 6, border: `0.5px solid ${COLORS.green.border}`,
                }}>
                  <span style={{
                    fontSize: 10, fontWeight: 700, fontFamily: mono,
                    color: COLORS.green.text, background: "#dcfce7",
                    padding: "2px 6px", borderRadius: 4, letterSpacing: 0.5,
                  }}>U</span>
                  <span style={{
                    fontSize: 12, color: "#374151", fontFamily: mono,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {file}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* ── Repo Status ───────────────────────────────────────────────── */}
        <Card style={{ padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <IconChip tone="blue" size={34}>
              <Icon d={Icons.branch} size={16} color={COLORS.blue.text} />
            </IconChip>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>Recent commits</div>
              <div style={{ fontSize: 11.5, color: "#9ca3af" }}>Last 5 commits on this branch</div>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center" }}>
              <Spinner size={26} />
              <p style={{ color: "#6b7280", fontSize: 13, marginTop: 12 }}>Loading repository status…</p>
            </div>
          ) : recentCommits.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{ display: "inline-flex", marginBottom: 14 }}>
                <IconChip tone="slate" size={48}>
                  <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                </IconChip>
              </div>
              <h3 style={{ color: "#1a1d29", marginBottom: 6, fontSize: 15, fontWeight: 600 }}>No commits yet</h3>
              <p style={{ color: "#9ca3af", fontSize: 12.5, margin: 0 }}>Push some code to see commit history here.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {recentCommits.map((c, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 14px", background: "#f9fafb", borderRadius: 8,
                  border: "0.5px solid #f3f4f6",
                }}>
                  <IconChip tone="slate" size={30}>
                    <Icon d={Icons.commit} size={13} color="#6b7280" />
                  </IconChip>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#1a1d29", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {c.message}
                    </div>
                    <div style={{ fontSize: 11, color: "#9ca3af", display: "flex", gap: 10, marginTop: 2, flexWrap: "wrap" }}>
                      <span style={{ fontFamily: mono }}>{c.hash}</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Icon d={Icons.user} size={10} color="#9ca3af" /> {c.author}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Icon d={Icons.clock} size={10} color="#9ca3af" /> {new Date(c.date).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {status?.repo && (
            <div style={{
              marginTop: 16, padding: "10px 14px", borderRadius: 8,
              background: "#f9fafb", border: "0.5px solid #f3f4f6",
              fontSize: 11.5, color: "#6b7280", display: "flex", alignItems: "center", gap: 8,
              fontFamily: mono, wordBreak: "break-all",
            }}>
              <Icon d={Icons.shield} size={12} color="#9ca3af" />
              {status.repo}
            </div>
          )}
        </Card>

      </main>
    </div>
  );
};

export default GithubPushDashboard;