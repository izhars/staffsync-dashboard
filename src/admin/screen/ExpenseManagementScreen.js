// src/components/ExpenseManagementScreen.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminContext } from '../context/AdminContext';
import ExpenseApiService from '../api/ExpenseApiService';
import CategoryManager from './CategoryManager';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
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
  receipt: ["M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z", "M6 9h12M6 13h12M6 17h8"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  file: ["M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z", "M13 2v7h7"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  wallet: ["M21 12V7H5a2 2 0 010-4h14v4", "M3 5v14a2 2 0 002 2h16v-5", "M18 12a2 2 0 000 4h4v-4z"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const fmtCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 0,
  }).format(amount || 0);
};

const fmtDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch { return 'Invalid Date'; }
};

const STATUS_TONE = {
  submitted: 'amber', pending: 'amber',
  approved: 'green', rejected: 'red', draft: 'slate',
  reimbursed: 'green',
};

const STATUS_LABEL = {
  submitted: 'Submitted', pending: 'Pending',
  approved: 'Approved', rejected: 'Rejected', draft: 'Draft',
  reimbursed: 'Reimbursed',
};

const statusTone = (s) => STATUS_TONE[s] || 'amber';
const statusLabel = (s) => STATUS_LABEL[s] || s;

const ExpenseDetailModal = ({ expense, onClose }) => {
  const rows = [
    ['Employee', expense.employee?.fullName || expense.employee?.email || '—'],
    ['Department', expense.employee?.department || '—'],
    ['Category', expense.category?.name || '—'],
    ['Amount', fmtCurrency(expense.amount)],
    ['Date', fmtDate(expense.date)],
    ['Status', statusLabel(expense.status)],
    ['Description', expense.description || '—'],
    ['Submitted at', fmtDate(expense.submittedAt)],
    ['Approved by', expense.approvedBy
        ? `${expense.approvedBy.firstName || ''} ${expense.approvedBy.lastName || ''}`.trim()
        : '—'],
    ['Approval comments', expense.approvalComments || '—'],
    ['Rejected by', expense.rejectedBy
        ? `${expense.rejectedBy.firstName || ''} ${expense.rejectedBy.lastName || ''}`.trim()
        : '—'],
    ['Rejection reason', expense.rejectionReason || '—'],
    ['Reimbursement', expense.reimbursement
        ? `${expense.reimbursement.status} · ${fmtCurrency(expense.reimbursement.totalAmount)}`
        : 'Not batched yet'],
  ];

  return (
    <DialogShell onClose={onClose} maxWidth={560}>
      <DialogHeader title="Expense details" onClose={onClose} />
      <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '10px 16px', fontSize: 13 }}>
          {rows.map(([k, v]) => (
            <React.Fragment key={k}>
              <span style={{ color: '#9ca3af', fontWeight: 600 }}>{k}</span>
              <span style={{ color: '#1a1d29', wordBreak: 'break-word' }}>{v}</span>
            </React.Fragment>
          ))}
        </div>
        {expense.receipt && (
          <a href={expense.receipt} target="_blank" rel="noopener noreferrer"
             style={{ display: 'inline-block', marginTop: 20, color: COLORS.blue.text, fontWeight: 600, fontSize: 13 }}>
            Open receipt ↗
          </a>
        )}
      </div>
      <DialogFooter>
        <button style={btnGhost} onClick={onClose}>Close</button>
      </DialogFooter>
    </DialogShell>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const ExpenseManagementScreen = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = searchParams.get('tab') === 'categories' ? 'categories' : 'expenses';
  const setActiveSection = (tab) => {
    setSearchParams(tab === 'categories' ? { tab: 'categories' } : {});
  };

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionStatus, setActionStatus] = useState('');
  const [comments, setComments] = useState('');
  const [processingAction, setProcessingAction] = useState(false);
  const [detailExpense, setDetailExpense] = useState(null);

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let response;
      switch (statusFilter) {
        case 'pending':
          response = await ExpenseApiService.getPendingExpenses();
          break;
        case 'approved':
          response = await ExpenseApiService.getApprovedExpenses();
          break;
        case 'rejected':
          response = await ExpenseApiService.getRejectedExpenses();
          break;
        default:
          response = await ExpenseApiService.getPendingExpenses();
      }

      let expensesArray = [];
      if (response?.success) {
        expensesArray = Array.isArray(response.data) ? response.data : response.data?.data || [];
      }
      setExpenses(expensesArray);
    } catch (err) {
      console.error('Error fetching expenses:', err);
      setError('Failed to load expenses. Please try again.');
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchExpenses();
    setTimeout(() => setRefreshing(false), 800);
  };

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleApproveReject = (expense, action) => {
    setSelectedExpense(expense);
    setActionStatus(action);
    setComments('');
    setShowModal(true);
  };

  const submitAction = async () => {
    if (!selectedExpense || !actionStatus) return;
    if (actionStatus === 'rejected' && !comments.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      setProcessingAction(true);
      const response = await ExpenseApiService.hrApproveExpense(
        selectedExpense._id,
        { status: actionStatus, comments: comments || undefined }
      );

      if (response.success) {
        setExpenses(prev => prev.filter(exp => exp._id !== selectedExpense._id));
        alert(`Expense ${actionStatus === 'approved' ? 'approved' : 'rejected'} successfully!`);
        setShowModal(false);
        setSelectedExpense(null);
        setActionStatus('');
        setComments('');
      } else {
        throw new Error(response.message || 'Failed to process expense');
      }
    } catch (err) {
      console.error('Error processing action:', err);
      alert(`Failed to ${actionStatus} expense: ${err.message}`);
    } finally {
      setProcessingAction(false);
    }
  };

  // ─── Derived ──────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const arr = Array.isArray(expenses) ? expenses : [];
    const totalAmount = arr.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const avgAmount = arr.length > 0 ? totalAmount / arr.length : 0;
    return { total: arr.length, totalAmount, avgAmount };
  }, [expenses]);

  const tabs = [
    { id: 'pending', label: 'Pending', tone: 'amber', icon: Icons.clock },
    { id: 'approved', label: 'Approved', tone: 'green', icon: Icons.check },
    { id: 'rejected', label: 'Rejected', tone: 'red', icon: Icons.cancel },
  ];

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
  const metrics = [
    { label: 'Total expenses', value: stats.total, icon: Icons.receipt, tone: 'blue', trend: statusLabel(statusFilter), sub: `${statusFilter} records` },
    { label: 'Total amount', value: fmtCurrency(stats.totalAmount), icon: Icons.wallet, tone: 'green', trend: 'Sum', sub: 'Sum of claims' },
    { label: 'Average amount', value: fmtCurrency(stats.avgAmount), icon: Icons.chart, tone: 'purple', trend: 'Avg', sub: 'Per expense' },
  ];

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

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
              <IconChip tone="blue" size={28}>
                <Icon d={Icons.receipt} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Expense management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Review and process employee expense claims</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 3, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                {[
                  { id: 'expenses', label: 'Expense Claims' },
                  { id: 'categories', label: 'Categories' },
                ].map((sec) => {
                  const isActive = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveSection(sec.id)}
                      style={{
                        border: 'none',
                        background: isActive ? '#ffffff' : 'transparent',
                        color: isActive ? '#0f172a' : '#64748b',
                        fontWeight: isActive ? 700 : 500,
                        fontSize: 12,
                        padding: '6px 12px',
                        borderRadius: 7,
                        cursor: 'pointer',
                        boxShadow: isActive ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                      }}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
              {activeSection === 'expenses' && (
                <>
                  <Badge tone={statusTone(statusFilter)} dot>{statusLabel(statusFilter)}: {stats.total}</Badge>
                  <button
                    className="ds-btn-ghost"
                    style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={handleRefresh}
                    disabled={refreshing || loading}
                  >
                    {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                    {refreshing ? "Refreshing…" : "Refresh"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>
        {activeSection === 'categories' ? (
          <CategoryManager embedded />
        ) : (
          <>

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
                {m.trend && <Badge tone={m.tone}>{m.trend}</Badge>}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1.1, marginBottom: 4 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {/* ── Filter Tabs ───────────────────────────────────────────────── */}
        <Card style={{ padding: 14, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 4, background: '#f9fafb', padding: 4, borderRadius: 10, border: '0.5px solid #f3f4f6', flexWrap: 'wrap' }}>
            {tabs.map((t) => {
              const active = statusFilter === t.id;
              const c = COLORS[t.tone] || COLORS.slate;
              return (
                <button
                  key={t.id}
                  onClick={() => setStatusFilter(t.id)}
                  style={{
                    ...btnGhost,
                    flex: 1,
                    minWidth: 140,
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
                  {active && stats.total > 0 && (
                    <span style={{
                      marginLeft: 6, padding: '1px 7px', borderRadius: 4,
                      background: 'rgba(255,255,255,0.25)', color: '#fff',
                      fontSize: 10, fontWeight: 700, fontFamily: mono,
                    }}>
                      {stats.total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, borderColor: COLORS.red.border, background: COLORS.red.bg }}>
            <Icon d={Icons.warning} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button
              onClick={fetchExpenses}
              className="ds-btn-primary"
              style={{ ...btnPrimary, height: 28, padding: '0 12px', fontSize: 12 }}
            >
              Retry
            </button>
          </Card>
        )}

        {/* ── Table ─────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading expenses…</p>
          </Card>
        ) : expenses.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ display: 'inline-flex', marginBottom: 14 }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.inbox} size={22} color="#9ca3af" />
              </IconChip>
            </div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              No {statusFilter} expenses found
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 400, margin: '0 auto' }}>
              When employees submit expenses, they'll appear here.
            </p>
          </Card>
        ) : (
          <Card style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 1000 }}>
                <thead>
                  <tr style={{ background: '#f9fafb' }}>
                    {['Employee', 'Category', 'Description', 'Amount', 'Date', 'Status', 'Receipt', ...(statusFilter === 'pending' ? ['Actions'] : [])].map((h, idx) => (
                      <th key={idx} style={{
                        padding: '12px 16px', textAlign: 'left', fontWeight: 600,
                        color: '#9ca3af', fontSize: 11, textTransform: 'uppercase',
                        letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6',
                        whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr
                      key={expense._id}
                      style={{ borderBottom: '0.5px solid #f3f4f6', transition: 'background 0.15s ease' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {/* Employee */}
                      <td style={{ padding: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <IconChip tone="blue" size={36}>
                            {(expense.employee?.fullName?.charAt(0) || 'E').toUpperCase()}
                          </IconChip>
                          <div>
                            <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13 }}>
                              {expense.employee?.fullName || 'Unknown'}
                            </div>
                            {expense.employee?.email && (
                              <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                                {expense.employee.email}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: 14 }}>
                        <Badge tone="blue">{expense.category?.name || 'Uncategorized'}</Badge>
                      </td>

                      {/* Description */}
                      <td style={{ padding: 14 }}>
                        <div title={expense.description} style={{
                          maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap', color: '#6b7280', fontSize: 12.5, cursor: 'help',
                        }}>
                          {expense.description || 'No description'}
                        </div>
                      </td>

                      {/* Amount */}
                      <td style={{ padding: 14 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.green.text, fontFamily: mono }}>
                          {fmtCurrency(expense.amount)}
                        </span>
                      </td>

                      {/* Date */}
                      <td style={{ padding: 14 }}>
                        <span style={{ fontSize: 12, color: '#6b7280' }}>
                          {fmtDate(expense.date)}
                        </span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: 14 }}>
                        <Badge tone={statusTone(expense.status)} dot>
                          {statusLabel(expense.status)}
                        </Badge>
                      </td>

                      {/* Receipt */}
                      <td style={{ padding: 14 }}>
                        {expense.receipt ? (
                          <a
                            href={expense.receipt}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 5,
                              color: COLORS.blue.text, textDecoration: 'none',
                              fontSize: 12, fontWeight: 600,
                            }}
                          >
                            <button onClick={() => setDetailExpense(expense)} style={btnGhost}>View</button>

                          </a>
                        ) : (
                          <span style={{ fontSize: 12, color: '#d1d5db', fontStyle: 'italic' }}>
                            No receipt
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      {statusFilter === 'pending' && (
                        <td style={{ padding: 14 }}>
                          {(expense.status === 'submitted' || expense.status === 'pending') ? (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                onClick={() => handleApproveReject(expense, 'approved')}
                                style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              >
                                <Icon d={Icons.check} size={11} color={COLORS.green.text} /> Approve
                              </button>
                              <button
                                onClick={() => handleApproveReject(expense, 'rejected')}
                                style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              >
                                <Icon d={Icons.cancel} size={11} color={COLORS.red.text} /> Reject
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic' }}>
                              {statusLabel(expense.status)}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
          </>
        )}
      </main>

      {/* ── Approve/Reject Modal ──────────────────────────────────────────── */}
      {showModal && selectedExpense && (
        <DialogShell onClose={() => setShowModal(false)} maxWidth={520}>
          <DialogHeader
            title={actionStatus === 'approved' ? 'Approve expense' : 'Reject expense'}
            onClose={() => setShowModal(false)}
            disabled={processingAction}
          />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            {/* Summary card */}
            <div style={{
              background: '#f9fafb', padding: 16, borderRadius: 10,
              border: '0.5px solid #f3f4f6', marginBottom: 20,
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '10px 14px', fontSize: 13 }}>
                <span style={{ color: '#9ca3af', fontWeight: 600 }}>Employee</span>
                <span style={{ color: '#1a1d29', fontWeight: 600 }}>
                  {selectedExpense.employee?.fullName || selectedExpense.employee?.email}
                </span>
                <span style={{ color: '#9ca3af', fontWeight: 600 }}>Category</span>
                <span style={{ color: '#1a1d29' }}>{selectedExpense.category?.name || 'Uncategorized'}</span>
                <span style={{ color: '#9ca3af', fontWeight: 600 }}>Amount</span>
                <span style={{ color: COLORS.green.text, fontWeight: 700, fontFamily: mono }}>
                  {fmtCurrency(selectedExpense.amount)}
                </span>
                <span style={{ color: '#9ca3af', fontWeight: 600 }}>Date</span>
                <span style={{ color: '#1a1d29' }}>{fmtDate(selectedExpense.date)}</span>
              </div>
            </div>

            {/* Comments textarea */}
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                {actionStatus === 'approved' ? 'Approval comments (optional)' : 'Rejection reason *'}
              </label>
              <textarea
                rows={4}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={actionStatus === 'approved' ? 'Add any additional comments…' : 'Please provide a clear reason for rejection…'}
                style={{
                  ...inputStyle, height: 'auto', padding: 12, resize: 'vertical',
                  fontFamily: font,
                  borderColor: actionStatus === 'rejected' && !comments.trim() ? COLORS.red.border : '#e5e7eb',
                }}
              />
              {actionStatus === 'rejected' && !comments.trim() && (
                <div style={{ fontSize: 11.5, color: COLORS.red.text, marginTop: 6 }}>
                  Rejection reason is required
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <button
              className="ds-btn-ghost"
              style={btnGhost}
              onClick={() => setShowModal(false)}
              disabled={processingAction}
            >
              Cancel
            </button>
            <button
              className="ds-btn-primary"
              style={{
                ...btnPrimary,
                background: actionStatus === 'approved' ? COLORS.green.text : COLORS.red.text,
                display: 'inline-flex', alignItems: 'center', gap: 6,
              }}
              onClick={submitAction}
              disabled={processingAction || (actionStatus === 'rejected' && !comments.trim())}
            >
              {processingAction ? (
                <>
                  <Spinner size={12} color="#fff" accent="#fff" />
                  Processing…
                </>
              ) : (
                `Confirm ${actionStatus === 'approved' ? 'approval' : 'rejection'}`
              )}
            </button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
};

// ─── Dialog Shell Components ────────────────────────────────────────────────
const DialogShell = ({ children, onClose, maxWidth = 560 }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000, padding: 20,
  }}>
    <div onClick={(e) => e.stopPropagation()} style={{
      background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
      maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)',
      animation: 'fadeUp 0.2s ease',
    }}>
      {children}
    </div>
  </div>
);

const DialogHeader = ({ title, onClose, disabled }) => (
  <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
    <button
      onClick={onClose}
      disabled={disabled}
      style={{
        background: '#f3f4f6', border: 'none', color: '#374151',
        cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
        fontSize: 18, width: 32, height: 32, borderRadius: 8,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >×</button>
  </div>
);

const DialogFooter = ({ children }) => (
  <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
    {children}
  </div>
);

export default ExpenseManagementScreen;