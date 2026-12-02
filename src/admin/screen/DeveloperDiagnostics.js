// src/admin/screen/DeveloperDiagnostics.js
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DevDiagnosticsApi from '../api/DevDiagnosticsApi';
import { useTheme } from '../context/ThemeContext';
import {
  GlobalStyles,
  GlobalStylesV2,
  CardV2,
  SectionLabelV2,
  BadgeV2,
  IconChipV2,
  InfoRowV2,
  ProgressBarV2,
  SpinnerV2,
  btnGhostV2,
  btnPrimaryV2,
  inputStyleV2,
  selectStyleV2,
  getTheme,
  font,
  mono,
} from '../designSystem';

const AUTO_REFRESH_SECONDS = 30;

const formatUptime = (sec = 0) => {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${rem}s`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
};

const fmtTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

const METHOD_TONES = {
  GET: 'blue',
  POST: 'green',
  PUT: 'amber',
  PATCH: 'purple',
  DELETE: 'red',
};

const API_STATUS_TONES = {
  ok: 'green',
  warning: 'amber',
  failing: 'red',
  untested: 'slate',
};

export default function DeveloperDiagnostics() {
  const { isDarkMode, toggleTheme } = useTheme();
  const t = useMemo(() => getTheme(isDarkMode), [isDarkMode]);
  const btnGhost = useMemo(() => btnGhostV2(isDarkMode), [isDarkMode]);
  const btnPrimary = useMemo(() => btnPrimaryV2(isDarkMode), [isDarkMode]);
  const inputSt = useMemo(() => inputStyleV2(isDarkMode), [isDarkMode]);
  const selectSt = useMemo(() => selectStyleV2(isDarkMode), [isDarkMode]);

  // Core Diagnostic Payloads
  const [health, setHealth] = useState(null);
  const [dbDiag, setDbDiag] = useState(null);
  const [apis, setApis] = useState([]);
  const [errors, setErrors] = useState([]);
  const [authDiag, setAuthDiag] = useState(null);
  const [configDiag, setConfigDiag] = useState(null);

  // UX Controls
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);
  const [toast, setToast] = useState(null);

  // Registry Filters
  const [apiSearch, setApiSearch] = useState('');
  const [apiMethodFilter, setApiMethodFilter] = useState('');
  const [apiStatusFilter, setApiStatusFilter] = useState('');

  // Error Monitor Filters & Expanded Stack
  const [errSearch, setErrSearch] = useState('');
  const [errMethodFilter, setErrMethodFilter] = useState('');
  const [expandedErrorId, setExpandedErrorId] = useState(null);

  // API Explorer State
  const [testMethod, setTestMethod] = useState('GET');
  const [selectedRoutePath, setSelectedRoutePath] = useState('/api/health');
  const [pathParamValues, setPathParamValues] = useState({});
  const [queryText, setQueryText] = useState('{}');
  const [headersText, setHeadersText] = useState('{}');
  const [bodyText, setBodyText] = useState('{}');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testError, setTestError] = useState('');

  const explorerRef = useRef(null);

  const showToast = useCallback((tone, text) => {
    setToast({ tone, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchAllDiagnostics = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setLoadError('');
    try {
      const [hRes, dRes, aRes, eRes, authRes, cfgRes] = await Promise.allSettled([
        DevDiagnosticsApi.getHealth(),
        DevDiagnosticsApi.getDatabase(),
        DevDiagnosticsApi.getApis(),
        DevDiagnosticsApi.getErrors(),
        DevDiagnosticsApi.getAuth(),
        DevDiagnosticsApi.getConfig(),
      ]);

      const failures = [];
      if (hRes.status === 'fulfilled' && hRes.value?.success) setHealth(hRes.value.data);
      else if (hRes.status === 'rejected') failures.push(hRes.reason?.message);

      if (dRes.status === 'fulfilled' && dRes.value?.success) setDbDiag(dRes.value.data);
      else if (dRes.status === 'rejected') failures.push(dRes.reason?.message);

      if (aRes.status === 'fulfilled' && aRes.value?.success) {
        const list = aRes.value.data || [];
        setApis(list);
      } else if (aRes.status === 'rejected') failures.push(aRes.reason?.message);

      if (eRes.status === 'fulfilled' && eRes.value?.success) setErrors(eRes.value.data || []);
      if (authRes.status === 'fulfilled' && authRes.value?.success) setAuthDiag(authRes.value.data);
      if (cfgRes.status === 'fulfilled' && cfgRes.value?.success) setConfigDiag(cfgRes.value.data);

      if (failures.length && failures.length >= 3) {
        setLoadError(failures[0] || 'Unable to reach diagnostic endpoints');
      }
      setLastUpdated(new Date().toISOString());
      setCountdown(AUTO_REFRESH_SECONDS);
    } catch (err) {
      setLoadError(err.message || 'Diagnostics fetch failed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllDiagnostics(false);
  }, [fetchAllDiagnostics]);

  // Auto-refresh every 30s with pause/resume
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchAllDiagnostics(false);
          return AUTO_REFRESH_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchAllDiagnostics]);

  // Routes matching chosen method for strict allowlisted selector
  const endpointsForMethod = useMemo(() => {
    const matched = apis.filter((r) => r.method === testMethod);
    return matched.length ? matched : apis;
  }, [apis, testMethod]);

  // Keep selectedRoutePath valid when method switches
  useEffect(() => {
    if (!endpointsForMethod.length) return;
    const exists = endpointsForMethod.some((r) => r.path === selectedRoutePath);
    if (!exists) {
      setSelectedRoutePath(endpointsForMethod[0].path);
      setPathParamValues({});
    }
  }, [endpointsForMethod, selectedRoutePath]);

  // Detect dynamic :param segments in selected route
  const routeParamNames = useMemo(() => {
    const matches = String(selectedRoutePath || '').match(/:([a-zA-Z0-9_]+)/g) || [];
    return matches.map((m) => m.slice(1));
  }, [selectedRoutePath]);

  const resolvedTestPath = useMemo(() => {
    let p = selectedRoutePath || '';
    for (const name of routeParamNames) {
      const val = (pathParamValues[name] || '').trim();
      if (val) p = p.replace(`:${name}`, encodeURIComponent(val));
    }
    return p;
  }, [selectedRoutePath, routeParamNames, pathParamValues]);

  // Filtered API registry
  const filteredApis = useMemo(() => {
    return apis.filter((r) => {
      if (apiMethodFilter && r.method !== apiMethodFilter) return false;
      if (apiStatusFilter && r.status !== apiStatusFilter) return false;
      if (apiSearch.trim()) {
        const q = apiSearch.toLowerCase();
        const hay = `${r.method} ${r.path} ${(r.middleware || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [apis, apiMethodFilter, apiStatusFilter, apiSearch]);

  // Filtered errors
  const filteredErrors = useMemo(() => {
    return errors.filter((e) => {
      if (errMethodFilter && e.method !== errMethodFilter) return false;
      if (errSearch.trim()) {
        const q = errSearch.toLowerCase();
        const hay = `${e.message} ${e.endpoint} ${e.requestId || ''} ${e.statusCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [errors, errMethodFilter, errSearch]);

  // Handlers
  const handleRunApiTest = async (e) => {
    e.preventDefault();
    setTesting(true);
    setTestError('');
    setTestResult(null);

    let parsedQuery = {};
    let parsedHeaders = {};
    let parsedBody = undefined;

    try {
      parsedQuery = queryText.trim() ? JSON.parse(queryText) : {};
    } catch {
      setTestError('Invalid JSON in Query Parameters');
      setTesting(false);
      return;
    }

    try {
      parsedHeaders = headersText.trim() ? JSON.parse(headersText) : {};
    } catch {
      setTestError('Invalid JSON in Headers');
      setTesting(false);
      return;
    }

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(testMethod) && bodyText.trim()) {
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        setTestError('Invalid JSON in Request Body');
        setTesting(false);
        return;
      }
    }

    try {
      const res = await DevDiagnosticsApi.testApi({
        method: testMethod,
        path: resolvedTestPath,
        query: parsedQuery,
        headers: parsedHeaders,
        body: parsedBody,
      });
      if (res?.success) {
        setTestResult(res.data);
        fetchAllDiagnostics(false);
      }
    } catch (err) {
      setTestError(err.message || 'API test request failed');
    } finally {
      setTesting(false);
    }
  };

  const handleLoadInExplorer = (route) => {
    setTestMethod(route.method);
    setSelectedRoutePath(route.path);
    setPathParamValues({});
    setTestResult(null);
    setTestError('');
    explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleClearErrors = async () => {
    try {
      const res = await DevDiagnosticsApi.clearErrors();
      if (res?.success) {
        showToast('green', res.message || 'Diagnostic logs cleared');
        fetchAllDiagnostics(false);
      }
    } catch (err) {
      showToast('red', err.message || 'Failed to clear logs');
    }
  };

  const handleCopyText = (data, label) => {
    const str = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    navigator.clipboard?.writeText(str);
    showToast('green', `${label} copied to clipboard`);
  };

  const handleExportReport = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      health,
      database: dbDiag,
      auth: authDiag,
      config: configDiag,
      apiRegistrySummary: {
        total: apis.length,
        endpoints: apis,
      },
      recentErrors: errors,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `staffsync-diagnostics-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('green', 'Diagnostic JSON report exported');
  };

  const codeBoxStyle = {
    background: isDarkMode ? '#0b1120' : '#f8fafc',
    color: isDarkMode ? '#e2e8f0' : '#0f172a',
    border: `0.5px solid ${t.border}`,
    borderRadius: 8,
    padding: 12,
    fontFamily: mono,
    fontSize: 11.5,
    overflowX: 'auto',
    maxHeight: 280,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    margin: 0,
  };

  return (
    <div
      className="ds-root"
      style={{
        minHeight: '100vh',
        background: t.pageBg,
        color: t.textPrimary,
        fontFamily: font,
        padding: '12px 14px 64px',
      }}
    >
      <GlobalStyles />
      <GlobalStylesV2 />

      {/* Sticky Header Bar */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: t.pageBg, padding: '8px 0 14px' }}>
        <div
          style={{
            background: t.cardBg,
            border: `0.5px solid ${t.borderLight}`,
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.06), 0 8px 24px rgba(15,23,42,0.04)',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <IconChipV2 isDark={isDarkMode} tone="purple" size={36}>🛠️</IconChipV2>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: t.textPrimary }}>
                  Developer Diagnostics & API Health
                </span>
                <BadgeV2 isDark={isDarkMode} tone={health?.environment === 'development' ? 'blue' : 'amber'} dot>
                  {health?.environment || 'development'}
                </BadgeV2>
              </div>
              <div style={{ fontSize: 11.5, color: t.textSecondary, marginTop: 2 }}>
                Last updated: {lastUpdated ? fmtTime(lastUpdated) : 'Loading…'} ·{' '}
                {autoRefresh ? `Auto-refresh in ${countdown}s` : 'Auto-refresh paused'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" style={btnGhost} onClick={toggleTheme} title="Toggle dark/light theme">
              {isDarkMode ? '☀️ Light' : '🌙 Dark'}
            </button>
            <button
              type="button"
              style={btnGhost}
              onClick={() => setAutoRefresh((v) => !v)}
            >
              {autoRefresh ? '⏸ Pause 30s' : '▶ Resume 30s'}
            </button>
            <button type="button" style={btnGhost} onClick={handleExportReport} disabled={!health}>
              ⬇ Export JSON
            </button>
            <button
              type="button"
              style={{ ...btnPrimary, minWidth: 105 }}
              onClick={() => fetchAllDiagnostics(true)}
              disabled={refreshing}
            >
              {refreshing ? <SpinnerV2 isDark={isDarkMode} size={12} accent="#fff" /> : '↻ Refresh'}
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: '0 auto', display: 'grid', gap: 22 }}>
        {/* Toast Alert */}
        {toast && (
          <div
            style={{
              padding: '10px 16px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 500,
              background: (t.colors[toast.tone] || t.colors.blue).bg,
              border: `0.5px solid ${(t.colors[toast.tone] || t.colors.blue).border}`,
              color: (t.colors[toast.tone] || t.colors.blue).text,
            }}
          >
            {toast.text}
          </div>
        )}

        {loadError && (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 500,
              background: t.colors.red.bg,
              border: `0.5px solid ${t.colors.red.border}`,
              color: t.colors.red.text,
            }}
          >
            ⚠️ {loadError}
          </div>
        )}

        {loading && !health ? (
          <CardV2 isDark={isDarkMode} style={{ padding: 48, textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <SpinnerV2 isDark={isDarkMode} size={24} />
              <span style={{ fontSize: 13, color: t.textSecondary }}>
                Collecting server, database, API, and auth diagnostics…
              </span>
            </div>
          </CardV2>
        ) : (
          <>
            {/* ═══════════════════════════════════════════════════════════
                1. OVERVIEW CARDS
               ═══════════════════════════════════════════════════════════ */}
            <div>
              <SectionLabelV2 isDark={isDarkMode}>1 · Overview</SectionLabelV2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 12 }}>
                <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <IconChipV2 isDark={isDarkMode} tone={health?.status === 'healthy' ? 'green' : 'red'} size={30}>🖥️</IconChipV2>
                    <BadgeV2 isDark={isDarkMode} tone={health?.status === 'healthy' ? 'green' : 'red'} dot>
                      {health?.status || 'unknown'}
                    </BadgeV2>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono }}>
                    {formatUptime(health?.uptimeSeconds)}
                  </div>
                  <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 2 }}>Server Status & Uptime</div>
                </CardV2>

                <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <IconChipV2 isDark={isDarkMode} tone={dbDiag?.status === 'connected' ? 'green' : 'red'} size={30}>🗄️</IconChipV2>
                    <BadgeV2 isDark={isDarkMode} tone={dbDiag?.status === 'connected' ? 'green' : 'red'} dot>
                      {dbDiag?.status || 'unknown'}
                    </BadgeV2>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono }}>
                    {dbDiag?.latencyMs != null ? `${dbDiag.latencyMs} ms` : '—'}
                  </div>
                  <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 2 }}>
                    {dbDiag?.provider || 'Database'} Latency
                  </div>
                </CardV2>

                <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <IconChipV2 isDark={isDarkMode} tone="blue" size={30}>🔌</IconChipV2>
                    <BadgeV2 isDark={isDarkMode} tone="blue">Registered</BadgeV2>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono }}>{apis.length}</div>
                  <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 2 }}>Total API Endpoints</div>
                </CardV2>

                <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <IconChipV2 isDark={isDarkMode} tone={health?.telemetry?.failedRequests > 0 ? 'amber' : 'green'} size={30}>📉</IconChipV2>
                    <BadgeV2 isDark={isDarkMode} tone={health?.telemetry?.failedRequests > 0 ? 'amber' : 'green'}>
                      {health?.telemetry?.totalRequests || 0} total
                    </BadgeV2>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono }}>
                    {health?.telemetry?.failedRequests ?? 0}
                  </div>
                  <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 2 }}>Failed API Requests</div>
                </CardV2>

                <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <IconChipV2 isDark={isDarkMode} tone="purple" size={30}>⚡</IconChipV2>
                    <BadgeV2 isDark={isDarkMode} tone="purple">Mean</BadgeV2>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono }}>
                    {health?.telemetry?.avgResponseTimeMs ?? 0} ms
                  </div>
                  <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 2 }}>Avg Response Time</div>
                </CardV2>

                <CardV2 isDark={isDarkMode} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <IconChipV2 isDark={isDarkMode} tone={errors.length > 0 ? 'red' : 'green'} size={30}>🚨</IconChipV2>
                    <BadgeV2 isDark={isDarkMode} tone={errors.length > 0 ? 'red' : 'green'}>
                      {errors.length > 0 ? 'Attention' : 'Clean'}
                    </BadgeV2>
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 700, fontFamily: mono }}>{errors.length}</div>
                  <div style={{ fontSize: 12, color: t.textSecondary, marginTop: 2 }}>Recent Server Errors</div>
                </CardV2>
              </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                2 & 3. SYSTEM HEALTH + DATABASE MONITOR
               ═══════════════════════════════════════════════════════════ */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
              {/* 2. System Health */}
              <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
                <SectionLabelV2 isDark={isDarkMode}>2 · System Health</SectionLabelV2>
                <div style={{ display: 'grid', gap: 14 }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                      <span style={{ color: t.textSecondary }}>CPU Usage ({health?.cpu?.cores || 0} cores)</span>
                      <span style={{ fontFamily: mono, fontWeight: 600 }}>{health?.cpu?.usagePercent ?? 0}%</span>
                    </div>
                    <ProgressBarV2
                      isDark={isDarkMode}
                      value={health?.cpu?.usagePercent || 0}
                      max={100}
                      tone={(health?.cpu?.usagePercent || 0) > 80 ? 'red' : 'blue'}
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                      <span style={{ color: t.textSecondary }}>Node Heap Memory</span>
                      <span style={{ fontFamily: mono, fontWeight: 600 }}>
                        {health?.memory?.heapUsedMb ?? 0} / {health?.memory?.heapTotalMb ?? 0} MB
                      </span>
                    </div>
                    <ProgressBarV2
                      isDark={isDarkMode}
                      value={health?.memory?.heapUsedMb || 0}
                      max={health?.memory?.heapTotalMb || 1}
                      tone="purple"
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                      <span style={{ color: t.textSecondary }}>System Memory (Used / Total)</span>
                      <span style={{ fontFamily: mono, fontWeight: 600 }}>
                        {health?.memory?.systemUsedMb ?? 0} / {health?.memory?.systemTotalMb ?? 0} MB ({health?.memory?.systemUsedPercent ?? 0}%)
                      </span>
                    </div>
                    <ProgressBarV2
                      isDark={isDarkMode}
                      value={health?.memory?.systemUsedPercent || 0}
                      max={100}
                      tone={(health?.memory?.systemUsedPercent || 0) > 85 ? 'amber' : 'green'}
                    />
                  </div>

                  <div style={{ marginTop: 4 }}>
                    <InfoRowV2 isDark={isDarkMode} label="Server Uptime" value={formatUptime(health?.uptimeSeconds)} isMono />
                    <InfoRowV2 isDark={isDarkMode} label="RSS Memory" value={`${health?.memory?.rssMb ?? 0} MB`} isMono />
                    <InfoRowV2 isDark={isDarkMode} label="Node.js Version" value={health?.nodeVersion || '—'} isMono />
                    <InfoRowV2 isDark={isDarkMode} label="Environment" value={health?.environment || '—'} isMono />
                    <InfoRowV2 isDark={isDarkMode} label="App Version" value={`v${health?.appVersion || '1.0.0'}`} isMono />
                    <InfoRowV2 isDark={isDarkMode} label="Last Health Check" value={fmtTime(health?.timestamp)} isMono />
                  </div>
                </div>
              </CardV2>

              {/* 3. Database Monitor */}
              <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
                <SectionLabelV2 isDark={isDarkMode}>3 · Database Monitor</SectionLabelV2>
                <div style={{ marginBottom: 14 }}>
                  <InfoRowV2
                    isDark={isDarkMode}
                    label="Connection Status"
                    value={String(dbDiag?.status || 'unknown').toUpperCase()}
                    valueColor={dbDiag?.status === 'connected' ? t.colors.green.text : t.colors.red.text}
                    isMono
                  />
                  <InfoRowV2 isDark={isDarkMode} label="Database Name" value={dbDiag?.databaseName || '—'} />
                  <InfoRowV2 isDark={isDarkMode} label="Connection State" value={dbDiag?.connectionState || '—'} isMono />
                  <InfoRowV2
                    isDark={isDarkMode}
                    label="Connection Latency"
                    value={dbDiag?.latencyMs != null ? `${dbDiag.latencyMs} ms` : '—'}
                    isMono
                  />
                  {dbDiag?.storageBucket && (
                    <InfoRowV2 isDark={isDarkMode} label="Storage Bucket" value={dbDiag.storageBucket} isMono />
                  )}
                  <InfoRowV2
                    isDark={isDarkMode}
                    label="Last Successful Check"
                    value={fmtTime(dbDiag?.lastSuccessfulCheck)}
                    isMono
                  />
                </div>

                <div style={{ fontSize: 12, fontWeight: 600, color: t.textSecondary, marginBottom: 8 }}>
                  Connection Errors ({dbDiag?.errors?.length || 0})
                </div>
                {dbDiag?.errors?.length ? (
                  <div style={{ display: 'grid', gap: 6, maxHeight: 150, overflowY: 'auto' }}>
                    {dbDiag.errors.map((err, i) => (
                      <div
                        key={i}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: t.colors.red.bg,
                          color: t.colors.red.text,
                          fontSize: 11.5,
                        }}
                      >
                        <strong>{fmtTime(err.timestamp)}:</strong> {err.message}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 8,
                      background: t.inputBg,
                      fontSize: 12,
                      color: t.textSecondary,
                      textAlign: 'center',
                    }}
                  >
                    No database connection errors recorded.
                  </div>
                )}
              </CardV2>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                4. INTERACTIVE API EXPLORER
               ═══════════════════════════════════════════════════════════ */}
            <div ref={explorerRef}>
              <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
                <SectionLabelV2 isDark={isDarkMode}>4 · API Explorer (Allowlisted & SSRF-Protected)</SectionLabelV2>
                <form onSubmit={handleRunApiTest} style={{ display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      style={{ ...selectSt, minWidth: 110, fontFamily: mono, fontWeight: 700 }}
                      value={testMethod}
                      onChange={(e) => setTestMethod(e.target.value)}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="PATCH">PATCH</option>
                      <option value="DELETE">DELETE</option>
                    </select>

                    <select
                      style={{ ...inputSt, flex: 1, minWidth: 260, fontFamily: mono }}
                      value={selectedRoutePath}
                      onChange={(e) => {
                        setSelectedRoutePath(e.target.value);
                        setPathParamValues({});
                      }}
                    >
                      {endpointsForMethod.map((r) => (
                        <option key={`${r.method}-${r.path}`} value={r.path}>
                          {r.path} {r.authRequired ? '🔒' : '🌐'}
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      style={{ ...btnPrimary, minWidth: 140, height: 36 }}
                      disabled={testing || !selectedRoutePath}
                    >
                      {testing ? 'Sending…' : '▶ Send Request'}
                    </button>
                  </div>

                  {/* Dynamic Path Param Inputs */}
                  {routeParamNames.length > 0 && (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      {routeParamNames.map((pName) => (
                        <div key={pName} style={{ flex: 1, minWidth: 180 }}>
                          <label style={{ fontSize: 11, fontWeight: 600, color: t.textSecondary, display: 'block', marginBottom: 4 }}>
                            Path Param :{pName}
                          </label>
                          <input
                            style={{ ...inputSt, fontFamily: mono }}
                            value={pathParamValues[pName] || ''}
                            onChange={(e) =>
                              setPathParamValues((prev) => ({ ...prev, [pName]: e.target.value }))
                            }
                            placeholder={`Enter ${pName}`}
                          />
                        </div>
                      ))}
                      <div style={{ fontSize: 11.5, fontFamily: mono, color: t.textSecondary, paddingTop: 18 }}>
                        Target: {resolvedTestPath}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: t.textSecondary, display: 'block', marginBottom: 4 }}>
                        Query Parameters (JSON)
                      </label>
                      <textarea
                        rows={4}
                        style={{ ...inputSt, height: 'auto', padding: 10, fontFamily: mono, fontSize: 12 }}
                        value={queryText}
                        onChange={(e) => setQueryText(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: t.textSecondary, display: 'block', marginBottom: 4 }}>
                        Extra Headers (JSON)
                      </label>
                      <textarea
                        rows={4}
                        style={{ ...inputSt, height: 'auto', padding: 10, fontFamily: mono, fontSize: 12 }}
                        value={headersText}
                        onChange={(e) => setHeadersText(e.target.value)}
                      />
                    </div>
                    {['POST', 'PUT', 'PATCH', 'DELETE'].includes(testMethod) && (
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: t.textSecondary, display: 'block', marginBottom: 4 }}>
                          Request Body (JSON)
                        </label>
                        <textarea
                          rows={4}
                          style={{ ...inputSt, height: 'auto', padding: 10, fontFamily: mono, fontSize: 12 }}
                          value={bodyText}
                          onChange={(e) => setBodyText(e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                </form>

                {testError && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: '10px 14px',
                      borderRadius: 8,
                      background: t.colors.red.bg,
                      color: t.colors.red.text,
                      fontSize: 12.5,
                    }}
                  >
                    ❌ {testError}
                  </div>
                )}

                {testResult && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: `0.5px solid ${t.borderLight}`, display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <BadgeV2
                          isDark={isDarkMode}
                          tone={testResult.status >= 500 ? 'red' : testResult.status >= 400 ? 'amber' : 'green'}
                        >
                          HTTP {testResult.status} {testResult.statusText}
                        </BadgeV2>
                        <BadgeV2 isDark={isDarkMode} tone="purple">{testResult.executionTimeMs} ms</BadgeV2>
                        <span style={{ fontSize: 12, fontFamily: mono, color: t.textSecondary }}>
                          {testResult.request?.method} {testResult.request?.path}
                        </span>
                      </div>
                      <button
                        type="button"
                        style={btnGhost}
                        onClick={() => handleCopyText(testResult.body, 'API response')}
                      >
                        📋 Copy Response
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: t.textSecondary, marginBottom: 4 }}>
                          Response Body
                        </div>
                        <pre style={codeBoxStyle}>
                          {typeof testResult.body === 'string'
                            ? testResult.body
                            : JSON.stringify(testResult.body, null, 2)}
                        </pre>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: t.textSecondary, marginBottom: 4 }}>
                          Response Headers
                        </div>
                        <pre style={codeBoxStyle}>
                          {JSON.stringify(testResult.headers, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </CardV2>
            </div>

            {/* ═══════════════════════════════════════════════════════════
                5. API REGISTRY
               ═══════════════════════════════════════════════════════════ */}
            <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
              <SectionLabelV2 isDark={isDarkMode}>5 · API Registry ({filteredApis.length} / {apis.length})</SectionLabelV2>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                <input
                  style={{ ...inputSt, maxWidth: 300 }}
                  placeholder="Search endpoint path or middleware..."
                  value={apiSearch}
                  onChange={(e) => setApiSearch(e.target.value)}
                />
                <select style={selectSt} value={apiMethodFilter} onChange={(e) => setApiMethodFilter(e.target.value)}>
                  <option value="">All Methods</option>
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <select style={selectSt} value={apiStatusFilter} onChange={(e) => setApiStatusFilter(e.target.value)}>
                  <option value="">All Statuses</option>
                  <option value="ok">OK</option>
                  <option value="warning">4xx Warning</option>
                  <option value="failing">5xx Failing</option>
                  <option value="untested">Untested</option>
                </select>
              </div>

              {filteredApis.length === 0 ? (
                <div style={{ padding: 28, textAlign: 'center', color: t.textSecondary, fontSize: 13 }}>
                  No endpoints match the current filters.
                </div>
              ) : (
                <div style={{ overflowX: 'auto', maxHeight: 380 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: t.inputBg, textAlign: 'left', borderBottom: `0.5px solid ${t.border}` }}>
                        <th style={{ padding: '10px 12px' }}>Method</th>
                        <th style={{ padding: '10px 12px' }}>Endpoint</th>
                        <th style={{ padding: '10px 12px' }}>Auth</th>
                        <th style={{ padding: '10px 12px' }}>Status</th>
                        <th style={{ padding: '10px 12px' }}>Avg Latency</th>
                        <th style={{ padding: '10px 12px' }}>Last Tested</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApis.map((r) => (
                        <tr key={`${r.method}-${r.path}`} style={{ borderBottom: `0.5px solid ${t.borderLight}` }}>
                          <td style={{ padding: '9px 12px' }}>
                            <BadgeV2 isDark={isDarkMode} tone={METHOD_TONES[r.method] || 'slate'}>{r.method}</BadgeV2>
                          </td>
                          <td style={{ padding: '9px 12px', fontFamily: mono, color: t.textPrimary }}>{r.path}</td>
                          <td style={{ padding: '9px 12px' }}>
                            <BadgeV2 isDark={isDarkMode} tone={r.authRequired ? 'purple' : 'slate'}>
                              {r.authRequired ? 'Protected' : 'Public'}
                            </BadgeV2>
                          </td>
                          <td style={{ padding: '9px 12px' }}>
                            <BadgeV2 isDark={isDarkMode} tone={API_STATUS_TONES[r.status] || 'slate'} dot>
                              {r.lastStatus ? `${r.status} (${r.lastStatus})` : r.status}
                            </BadgeV2>
                          </td>
                          <td style={{ padding: '9px 12px', fontFamily: mono }}>
                            {r.avgResponseTimeMs != null ? `${r.avgResponseTimeMs} ms` : '—'}
                          </td>
                          <td style={{ padding: '9px 12px', fontSize: 11, color: t.textSecondary }}>
                            {fmtTime(r.lastTested)}
                          </td>
                          <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                            <button
                              type="button"
                              style={{ ...btnGhost, height: 26, padding: '0 10px', fontSize: 11.5 }}
                              onClick={() => handleLoadInExplorer(r)}
                            >
                              Test →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardV2>

            {/* ═══════════════════════════════════════════════════════════
                6. ERROR MONITOR
               ═══════════════════════════════════════════════════════════ */}
            <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: t.textMuted }}>
                  6 · Error Monitor ({filteredErrors.length})
                </div>
                {errors.length > 0 && (
                  <button
                    type="button"
                    style={{ ...btnGhost, color: t.colors.red.text, borderColor: t.colors.red.border, height: 28, fontSize: 11.5 }}
                    onClick={handleClearErrors}
                  >
                    🗑 Clear Logs
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
                <input
                  style={{ ...inputSt, maxWidth: 320 }}
                  placeholder="Search error message, endpoint, requestId..."
                  value={errSearch}
                  onChange={(e) => setErrSearch(e.target.value)}
                />
                <select style={selectSt} value={errMethodFilter} onChange={(e) => setErrMethodFilter(e.target.value)}>
                  <option value="">All Methods</option>
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>

              {filteredErrors.length === 0 ? (
                <div
                  style={{
                    padding: 28,
                    borderRadius: 10,
                    background: t.inputBg,
                    textAlign: 'center',
                    color: t.textSecondary,
                    fontSize: 13,
                  }}
                >
                  ✅ No server errors captured in the recent buffer.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: t.inputBg, textAlign: 'left', borderBottom: `0.5px solid ${t.border}` }}>
                        <th style={{ padding: '10px 12px' }}>Timestamp</th>
                        <th style={{ padding: '10px 12px' }}>Method</th>
                        <th style={{ padding: '10px 12px' }}>Endpoint</th>
                        <th style={{ padding: '10px 12px' }}>Status</th>
                        <th style={{ padding: '10px 12px' }}>Message</th>
                        <th style={{ padding: '10px 12px' }}>Request ID</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredErrors.map((err) => {
                        const expanded = expandedErrorId === err.id;
                        return (
                          <React.Fragment key={err.id}>
                            <tr style={{ borderBottom: `0.5px solid ${t.borderLight}` }}>
                              <td style={{ padding: '9px 12px', fontSize: 11, color: t.textSecondary, whiteSpace: 'nowrap' }}>
                                {fmtTime(err.timestamp)}
                              </td>
                              <td style={{ padding: '9px 12px' }}>
                                <BadgeV2 isDark={isDarkMode} tone={METHOD_TONES[err.method] || 'slate'}>{err.method}</BadgeV2>
                              </td>
                              <td style={{ padding: '9px 12px', fontFamily: mono }}>{err.endpoint}</td>
                              <td style={{ padding: '9px 12px' }}>
                                <BadgeV2 isDark={isDarkMode} tone={err.statusCode >= 500 ? 'red' : 'amber'}>
                                  {err.statusCode} {err.frequency > 1 ? `×${err.frequency}` : ''}
                                </BadgeV2>
                              </td>
                              <td style={{ padding: '9px 12px', color: t.colors.red.text }}>{err.message}</td>
                              <td style={{ padding: '9px 12px', fontFamily: mono, fontSize: 11 }}>
                                {err.requestId ? err.requestId.slice(0, 12) : '—'}
                              </td>
                              <td style={{ padding: '9px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', gap: 6 }}>
                                  {err.stack && (
                                    <button
                                      type="button"
                                      style={{ ...btnGhost, height: 26, padding: '0 8px', fontSize: 11 }}
                                      onClick={() => setExpandedErrorId(expanded ? null : err.id)}
                                    >
                                      {expanded ? 'Hide Stack' : 'Stack'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    style={{ ...btnGhost, height: 26, padding: '0 8px', fontSize: 11 }}
                                    onClick={() => handleCopyText(err, 'Error details')}
                                  >
                                    Copy
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {expanded && err.stack && (
                              <tr>
                                <td colSpan={7} style={{ padding: '8px 12px 14px', background: t.inputBg }}>
                                  <pre style={codeBoxStyle}>{err.stack}</pre>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardV2>

            {/* ═══════════════════════════════════════════════════════════
                7 & 8. AUTHENTICATION INSPECTOR + ENVIRONMENT CHECKER
               ═══════════════════════════════════════════════════════════ */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
              {/* 7. Authentication Inspector */}
              <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
                <SectionLabelV2 isDark={isDarkMode}>7 · Authentication Inspector</SectionLabelV2>
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Login Status"
                  value={authDiag?.authenticated ? 'AUTHENTICATED' : 'NOT AUTHENTICATED'}
                  valueColor={authDiag?.authenticated ? t.colors.green.text : t.colors.red.text}
                  isMono
                />
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Current User"
                  value={
                    authDiag?.user
                      ? `${authDiag.user.fullName} (${authDiag.user.email})`
                      : '—'
                  }
                />
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Employee ID / Role"
                  value={
                    authDiag?.user
                      ? `${authDiag.user.employeeId || '—'} · ${authDiag.user.role}`
                      : '—'
                  }
                  isMono
                />
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Token Validity"
                  value={authDiag?.tokenValid ? 'VALID' : 'INVALID / EXPIRED'}
                  valueColor={authDiag?.tokenValid ? t.colors.green.text : t.colors.red.text}
                  isMono
                />
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Token Expires At"
                  value={fmtTime(authDiag?.tokenExpiresAt)}
                  isMono
                />
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Session Status"
                  value={`${authDiag?.session?.status || '—'} (${authDiag?.session?.sessionMode || 'single'})`}
                  isMono
                />
                <InfoRowV2
                  isDark={isDarkMode}
                  label="Auth Middleware"
                  value={`protect: ${authDiag?.middleware?.protect || '—'} · gate: ${authDiag?.middleware?.devEnvironmentGate || '—'}`}
                  isMono
                />
              </CardV2>

              {/* 8. Environment Checker */}
              <CardV2 isDark={isDarkMode} style={{ padding: 20 }}>
                <SectionLabelV2 isDark={isDarkMode}>
                  8 · Environment Checker ({configDiag?.configuredCount || 0} / {configDiag?.totalChecked || 0} configured)
                </SectionLabelV2>
                <div style={{ display: 'grid', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                  {(configDiag?.items || []).map((item) => (
                    <div
                      key={item.key}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: t.inputBg,
                        border: `0.5px solid ${t.borderLight}`,
                        fontSize: 12,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontFamily: mono, fontWeight: 700, color: t.textPrimary }}>
                            {item.key}
                          </span>
                          <BadgeV2 isDark={isDarkMode} tone={item.classification === 'required' ? 'purple' : 'slate'}>
                            {item.classification}
                          </BadgeV2>
                        </div>
                        <div style={{ fontSize: 11, color: t.textSecondary, marginTop: 2 }}>
                          {item.message}
                        </div>
                      </div>
                      <BadgeV2
                        isDark={isDarkMode}
                        tone={item.configured ? 'green' : item.classification === 'required' ? 'red' : 'amber'}
                        dot
                      >
                        {item.configured ? 'Configured' : 'Missing'}
                      </BadgeV2>
                    </div>
                  ))}
                </div>
              </CardV2>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
