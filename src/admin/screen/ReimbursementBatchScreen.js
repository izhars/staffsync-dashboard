// src/components/ReimbursementBatchScreen.js
import React, { useEffect, useState, useCallback } from 'react';
import reimbursementApi from '../api/ReimbursementApi';
import ExpenseApiService from '../api/ExpenseApiService';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from '../designSystem';

const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  wallet: ["M21 12V7H5a2 2 0 010-4h14v4", "M3 5v14a2 2 0 002 2h16v-5", "M18 12a2 2 0 000 4h4v-4z"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
  plus: ["M12 5v14", "M5 12h14"],
  send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"],
};

const fmtCurrency = (a) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0,
}).format(a || 0);

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric',
}) : 'N/A';

const STATUS_TONE = {
  pending: 'amber', scheduled: 'blue', paid: 'green', cancelled: 'slate',
};
const statusTone = (s) => STATUS_TONE[s] || 'amber';

const ReimbursementBatchScreen = () => {
  const [tab, setTab] = useState('unbatched'); // 'unbatched' | 'batches'
  const [unbatched, setUnbatched] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState('payroll');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [submitting, setSubmitting] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [txnId, setTxnId] = useState('');
  const [payRef, setPayRef] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (tab === 'unbatched') {
        const res = await ExpenseApiService.getApprovedExpenses();
        const arr = res?.data?.data || res?.data || [];
        // only those without a reimbursement
        setUnbatched(arr.filter(e => !e.reimbursement));
      } else {
        const res = await reimbursementApi.listReimbursements();
        setBatches(res?.reimbursements || res?.data?.reimbursements || []);
      }
    } catch (e) {
      console.error(e);
      setError(e.message || 'Failed to load');
      if (tab === 'unbatched') setUnbatched([]); else setBatches([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectedEmployee = (() => {
    const first = unbatched.find(e => selectedIds.includes(e._id));
    return first?.employee?._id;
  })();
  const allSameEmployee = selectedIds.every(id => {
    const e = unbatched.find(x => x._id === id);
    return e?.employee?._id === selectedEmployee;
  });

  const selectedTotal = unbatched
    .filter(e => selectedIds.includes(e._id))
    .reduce((s, e) => s + (e.amount || 0), 0);

  const submitCreate = async () => {
    if (selectedIds.length === 0) return;
    if (!allSameEmployee) { alert('All selected claims must belong to the same employee'); return; }
    if (payoutMethod === 'payroll' && (!month || !year)) {
      alert('Month and year required for payroll payout'); return;
    }

    try {
      setSubmitting(true);
      const res = await reimbursementApi.createReimbursement({
        claimIds: selectedIds,
        payoutMethod,
        month: payoutMethod === 'payroll' ? Number(month) : undefined,
        year: payoutMethod === 'payroll' ? Number(year) : undefined,
      });
      if (res?.success) {
        setShowCreate(false);
        setSelectedIds([]);
        alert('Reimbursement batch created');
        setTab('batches');
      } else {
        throw new Error(res?.message || 'Failed');
      }
    } catch (e) {
      alert(`Failed to create batch: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const submitPay = async () => {
    if (!payTarget) return;
    try {
      setSubmitting(true);
      await reimbursementApi.payReimbursement(payTarget._id, {
        transactionId: txnId || undefined,
        paymentReference: payRef || undefined,
      });
      setPayTarget(null); setTxnId(''); setPayRef('');
      alert('Reimbursement paid');
      fetchAll();
    } catch (e) {
      alert(`Payment failed: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const cancelBatch = async (b) => {
    if (!window.confirm(`Cancel batch of ${fmtCurrency(b.totalAmount)}?`)) return;
    try {
      await reimbursementApi.cancelReimbursement(b._id, 'Cancelled by Finance');
      fetchAll();
    } catch (e) {
      alert(`Cancel failed: ${e.message}`);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* Header */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: PAGE_BG, padding: '12px 12px 0' }}>
        <div style={{ background: CARD_BG, border: '0.5px solid #f3f4f6', borderRadius: 14,
          boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)' }}>
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="green" size={28}><Icon d={Icons.wallet} size={14} color={COLORS.green.text} /></IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Reimbursements</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Batch approved expenses and pay them</div>
              </div>
            </div>
            <button style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={fetchAll} disabled={loading}>
              <Icon d={Icons.refresh} size={12} /> Refresh
            </button>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>
        {/* Tabs */}
        <Card style={{ padding: 14, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 4, background: '#f9fafb', padding: 4, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
            {[
              { id: 'unbatched', label: 'Approved & unbatched' },
              { id: 'batches',   label: 'All batches' },
            ].map(t => {
              const active = tab === t.id;
              return (
                <button key={t.id}
                  onClick={() => { setTab(t.id); setSelectedIds([]); }}
                  style={{ ...btnGhost, flex: 1, height: 36,
                    background: active ? PRIMARY : 'transparent',
                    color: active ? '#fff' : '#6b7280',
                    border: active ? `0.5px solid ${PRIMARY}` : '0.5px solid transparent',
                    fontWeight: active ? 600 : 500, justifyContent: 'center' }}>
                  {t.label}
                </button>
              );
            })}
          </div>
        </Card>

        {error && (
          <Card style={{ padding: 14, marginBottom: 16, background: COLORS.red.bg, borderColor: COLORS.red.border }}>
            <span style={{ color: COLORS.red.text, fontSize: 12.5 }}>{error}</span>
          </Card>
        )}

        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}><Spinner size={30} /></Card>
        ) : tab === 'unbatched' ? (
          <>
            <Card style={{ padding: 14, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ fontSize: 13, color: '#6b7280' }}>
                {selectedIds.length} selected · {fmtCurrency(selectedTotal)}
                {!allSameEmployee && selectedIds.length > 0 && (
                  <span style={{ marginLeft: 8, color: COLORS.red.text, fontWeight: 600 }}>
                    (mixed employees — must be one)
                  </span>
                )}
              </div>
              <button className="ds-btn-primary"
                style={{ ...btnPrimary, height: 34, padding: '0 14px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => setShowCreate(true)}
                disabled={selectedIds.length === 0 || !allSameEmployee}>
                <Icon d={Icons.plus} size={12} /> Create batch
              </button>
            </Card>

            {unbatched.length === 0 ? (
              <Card style={{ padding: 60, textAlign: 'center' }}>
                <IconChip tone="slate" size={48}><Icon d={Icons.inbox} size={22} color="#9ca3af" /></IconChip>
                <h3 style={{ marginTop: 14, fontSize: 16, color: '#1a1d29' }}>No unbatched approved expenses</h3>
                <p style={{ color: '#9ca3af', fontSize: 13 }}>HR approvals will land here for batching.</p>
              </Card>
            ) : (
              <Card style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'separate', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f9fafb' }}>
                      <th style={{ padding: 12, width: 32 }}></th>
                      {['Employee', 'Category', 'Amount', 'Date'].map(h => (
                        <th key={h} style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#9ca3af',
                          textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {unbatched.map(exp => (
                      <tr key={exp._id} style={{ borderBottom: '0.5px solid #f3f4f6' }}>
                        <td style={{ padding: 12 }}>
                          <input type="checkbox"
                            checked={selectedIds.includes(exp._id)}
                            onChange={() => toggleSelect(exp._id)} />
                        </td>
                        <td style={{ padding: 12, fontWeight: 600 }}>
                          {exp.employee?.firstName
                            ? `${exp.employee.firstName} ${exp.employee.lastName || ''}`.trim()
                            : exp.employee?.email || '—'}
                        </td>
                        <td style={{ padding: 12 }}>
                          <Badge tone="blue">{exp.category?.name || '—'}</Badge>
                        </td>
                        <td style={{ padding: 12, fontWeight: 700, color: COLORS.green.text, fontFamily: mono }}>
                          {fmtCurrency(exp.amount)}
                        </td>
                        <td style={{ padding: 12, color: '#6b7280' }}>{fmtDate(exp.date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </>
        ) : (
          <>
            {batches.length === 0 ? (
              <Card style={{ padding: 60, textAlign: 'center' }}>
                <IconChip tone="slate" size={48}><Icon d={Icons.inbox} size={22} color="#9ca3af" /></IconChip>
                <h3 style={{ marginTop: 14, fontSize: 16, color: '#1a1d29' }}>No batches yet</h3>
              </Card>
            ) : (
              <Card style={{ overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'separate', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f9fafb' }}>
                      {['Employee', 'Amount', 'Method', 'Period', 'Status', 'Actions'].map(h => (
                        <th key={h} style={{ padding: 12, textAlign: 'left', fontSize: 11, color: '#9ca3af',
                          textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map(b => (
                      <tr key={b._id} style={{ borderBottom: '0.5px solid #f3f4f6' }}>
                        <td style={{ padding: 12, fontWeight: 600 }}>
                          {b.employee?.firstName
                            ? `${b.employee.firstName} ${b.employee.lastName || ''}`.trim()
                            : b.employee?.email || '—'}
                        </td>
                        <td style={{ padding: 12, fontWeight: 700, color: COLORS.green.text, fontFamily: mono }}>
                          {fmtCurrency(b.totalAmount)}
                        </td>
                        <td style={{ padding: 12 }}>
                          <Badge tone={b.payoutMethod === 'payroll' ? 'purple' : 'blue'}>
                            {b.payoutMethod}
                          </Badge>
                        </td>
                        <td style={{ padding: 12, color: '#6b7280' }}>
                          {b.month ? `${b.month}/${b.year}` : '—'}
                        </td>
                        <td style={{ padding: 12 }}>
                          <Badge tone={statusTone(b.status)} dot>{b.status}</Badge>
                        </td>
                        <td style={{ padding: 12 }}>
                          {b.payoutMethod !== 'payroll' && b.status === 'pending' && (
                            <button style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5,
                              color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border,
                              display: 'inline-flex', alignItems: 'center', gap: 5 }}
                              onClick={() => { setPayTarget(b); setTxnId(''); setPayRef(''); }}>
                              <Icon d={Icons.send} size={11} /> Pay
                            </button>
                          )}
                          {b.status === 'pending' && (
                            <button style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, marginLeft: 6,
                              color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border }}
                              onClick={() => cancelBatch(b)}>
                              Cancel
                            </button>
                          )}
                          {b.payoutMethod === 'payroll' && b.status === 'scheduled' && (
                            <span style={{ fontSize: 11.5, color: '#9ca3af', fontStyle: 'italic' }}>
                              Linked to payroll
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </>
        )}
      </main>

      {/* Create batch modal */}
      {showCreate && (
        <ModalShell onClose={() => setShowCreate(false)} title="Create reimbursement batch" maxWidth={480}>
          <div style={{ padding: 24 }}>
            <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
              {selectedIds.length} claim(s) · {fmtCurrency(selectedTotal)}
            </div>

            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
              Payout method
            </label>
            <select value={payoutMethod} onChange={e => setPayoutMethod(e.target.value)} style={selectStyle}>
              <option value="payroll">Payroll (with next salary)</option>
              <option value="bank-transfer">Bank transfer (direct)</option>
              <option value="cash">Cash (direct)</option>
            </select>

            {payoutMethod === 'payroll' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Month</label>
                  <input type="number" min={1} max={12} value={month}
                    onChange={e => setMonth(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Year</label>
                  <input type="number" value={year} onChange={e => setYear(e.target.value)} style={inputStyle} />
                </div>
              </div>
            )}
          </div>
          <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button style={btnGhost} onClick={() => setShowCreate(false)} disabled={submitting}>Cancel</button>
            <button className="ds-btn-primary" style={btnPrimary} onClick={submitCreate} disabled={submitting}>
              {submitting ? 'Creating…' : 'Create batch'}
            </button>
          </div>
        </ModalShell>
      )}

      {/* Pay modal */}
      {payTarget && (
        <ModalShell onClose={() => setPayTarget(null)} title="Pay reimbursement" maxWidth={440}>
          <div style={{ padding: 24 }}>
            <div style={{ marginBottom: 14, fontSize: 13, color: '#6b7280' }}>
              Paying {fmtCurrency(payTarget.totalAmount)} to{' '}
              <strong style={{ color: '#1a1d29' }}>
                {payTarget.employee?.firstName
                  ? `${payTarget.employee.firstName} ${payTarget.employee.lastName || ''}`.trim()
                  : payTarget.employee?.email}
              </strong>
            </div>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Transaction ID</label>
            <input value={txnId} onChange={e => setTxnId(e.target.value)} style={inputStyle} placeholder="UTR / reference" />
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginTop: 14, marginBottom: 6 }}>Payment reference</label>
            <input value={payRef} onChange={e => setPayRef(e.target.value)} style={inputStyle} placeholder="Internal note" />
          </div>
          <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button style={btnGhost} onClick={() => setPayTarget(null)} disabled={submitting}>Cancel</button>
            <button className="ds-btn-primary" style={btnPrimary} onClick={submitPay} disabled={submitting}>
              {submitting ? 'Paying…' : 'Confirm payment'}
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
};

// ─── Tiny modal shell (reused) ─────────────────────────────────
const ModalShell = ({ children, title, onClose, maxWidth = 520 }) => (
  <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
    <div onClick={e => e.stopPropagation()} style={{ background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
      maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)' }}>
      <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
        <button onClick={onClose} style={{ background: '#f3f4f6', border: 'none', width: 32, height: 32,
          borderRadius: 8, cursor: 'pointer', fontSize: 18 }}>×</button>
      </div>
      {children}
    </div>
  </div>
);

export default ReimbursementBatchScreen;