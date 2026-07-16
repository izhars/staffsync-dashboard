// src/components/ExpenseManagementScreen.js
import React, { useEffect, useState, useContext } from 'react';
import { useTheme } from '../context/ThemeContext';
import { AdminContext } from '../context/AdminContext';
import Sidebar from '../component/Sidebar'; // Adjust path as per your structure
import Navbar from '../component/Navbar'; // Adjust path as per your structure
import ExpenseApiService from '../api/ExpenseApiService';

const ExpenseManagementScreen = () => {
  const { isDarkMode } = useTheme();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  // Sidebar collapsing state (local to this component)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionStatus, setActionStatus] = useState('');
  const [comments, setComments] = useState('');
  const [processingAction, setProcessingAction] = useState(false);

  // Theme colors
  const theme = {
    background: isDarkMode ? '#0f172a' : '#f8f9fa',
    cardBg: isDarkMode ? '#1e293b' : 'white',
    textPrimary: isDarkMode ? '#e2e8f0' : '#1f2937',
    textSecondary: isDarkMode ? '#94a3b8' : '#6b7280',
    border: isDarkMode ? '#334155' : '#e5e7eb',
    accent: isDarkMode ? '#3b82f6' : '#2563eb',
    success: isDarkMode ? '#10b981' : '#059669',
    danger: isDarkMode ? '#ef4444' : '#dc2626',
    warning: isDarkMode ? '#f59e0b' : '#d97706',
    tableHeaderBg: isDarkMode ? '#0f172a' : '#f9fafb',
    hoverBg: isDarkMode ? '#334155' : '#f9fafb',
    inputBg: isDarkMode ? '#334155' : '#f9fafb',
    inputBorder: isDarkMode ? '#475569' : '#d1d5db',
  };

  const sidebarWidth = sidebarCollapsed ? '80px' : '280px';

  useEffect(() => {
    fetchExpenses();
  }, [statusFilter]);

  const fetchExpenses = async () => {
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
  };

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

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const getStatusBadge = (status) => {
    const config = {
      submitted: { bg: '#fef3c7', color: '#d97706', label: 'Submitted' },
      pending: { bg: '#fef3c7', color: '#d97706', label: 'Pending' },
      approved: { bg: '#d1fae5', color: theme.success, label: 'Approved' },
      rejected: { bg: '#fee2e2', color: theme.danger, label: 'Rejected' },
      draft: { bg: '#f3f4f6', color: theme.textSecondary, label: 'Draft' }
    };
    const badge = config[status] || config.pending;

    return (
      <span style={{
        padding: '6px 12px',
        borderRadius: '20px',
        fontSize: '13px',
        fontWeight: '600',
        backgroundColor: badge.bg,
        color: badge.color,
      }}>
        {badge.label}
      </span>
    );
  };

  // Stats
  const expensesArray = Array.isArray(expenses) ? expenses : [];
  const totalAmount = expensesArray.reduce((sum, exp) => sum + (exp.amount || 0), 0);
  const avgAmount = expensesArray.length > 0 ? totalAmount / expensesArray.length : 0;

  // Loading & Error States
  {/* Global Loader Overlay */ }
  {
    (adminLoading || loading) && (
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000
      }}>
        <div style={{
          background: theme.cardBg,
          padding: '24px 32px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
        }}>
          <div style={{
            border: `4px solid ${theme.border}`,
            borderTopColor: theme.accent,
            borderRadius: '50%',
            width: '32px',
            height: '32px',
            animation: 'spin 1s linear infinite'
          }} />
          <span style={{ color: theme.textPrimary, fontWeight: 500 }}>
            Loading expenses…
          </span>
        </div>
      </div>
    )
  }


  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      backgroundColor: theme.background,
    }}>
      {/* Sidebar */}
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(prev => !prev)}
        isDarkMode={isDarkMode}
      />

      {/* Main content area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        marginLeft: sidebarWidth,
        transition: 'margin-left 0.3s ease',
        backgroundColor: theme.background,
      }}>
        {/* Navbar */}
        <Navbar
          onMenuClick={() => setSidebarCollapsed(prev => !prev)}
          isCollapsed={sidebarCollapsed}
          isDarkMode={isDarkMode}
          admin={admin}
        />

        {/* Main Content */}
        <main style={{
          flex: 1,
          overflow: 'auto',
          padding: '30px',
          paddingTop: '94px',
          backgroundColor: theme.background,
          color: theme.textPrimary,
        }}>
          {/* Header */}
          <div style={{
            background: theme.cardBg,
            padding: '24px',
            borderRadius: '12px',
            border: `1px solid ${theme.border}`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            marginBottom: '32px'
          }}>
            <h1 style={{
              fontSize: '28px',
              fontWeight: '700',
              color: theme.textPrimary,
              margin: 0,
              marginBottom: '8px'
            }}>
              Expense Management
            </h1>
            <p style={{ color: theme.textSecondary, fontSize: '16px', margin: 0 }}>
              Review and process employee expense claims ({expenses.length} total)
            </p>
          </div>

          {/* Filters */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '32px',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {['pending', 'approved', 'rejected'].map((status) => {
                const isActive = statusFilter === status;
                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    style={{
                      padding: '12px 20px',
                      borderRadius: '8px',
                      border: `1px solid ${theme.border}`,
                      backgroundColor: isActive ? theme.accent : theme.cardBg,
                      color: isActive ? 'white' : theme.textPrimary,
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      boxShadow: isActive ? '0 2px 8px rgba(59,130,246,0.3)' : 'none'
                    }}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                    {isActive && expenses.length > 0 && (
                      <span style={{
                        marginLeft: '8px',
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px'
                      }}>
                        {expenses.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={fetchExpenses}
              disabled={loading}
              style={{
                padding: '12px 20px',
                backgroundColor: theme.cardBg,
                border: `1px solid ${theme.border}`,
                borderRadius: '8px',
                color: theme.textPrimary,
                fontWeight: '500',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {loading ? '⟳ Refreshing...' : '⟳ Refresh'}
            </button>
          </div>

          {/* Stats Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '20px',
            marginBottom: '32px'
          }}>
            <div style={{
              background: theme.cardBg,
              padding: '24px',
              borderRadius: '12px',
              border: `1px solid ${theme.border}`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ fontSize: '14px', color: theme.textSecondary, margin: '0 0 8px 0' }}>
                Total Expenses
              </h3>
              <p style={{ fontSize: '32px', fontWeight: '700', color: theme.textPrimary, margin: 0 }}>
                {expenses.length}
              </p>
            </div>

            <div style={{
              background: theme.cardBg,
              padding: '24px',
              borderRadius: '12px',
              border: `1px solid ${theme.border}`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ fontSize: '14px', color: theme.textSecondary, margin: '0 0 8px 0' }}>
                Total Amount
              </h3>
              <p style={{ fontSize: '32px', fontWeight: '700', color: theme.success, margin: 0 }}>
                {formatCurrency(totalAmount)}
              </p>
            </div>

            <div style={{
              background: theme.cardBg,
              padding: '24px',
              borderRadius: '12px',
              border: `1px solid ${theme.border}`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ fontSize: '14px', color: theme.textSecondary, margin: '0 0 8px 0' }}>
                Avg. Amount
              </h3>
              <p style={{ fontSize: '32px', fontWeight: '700', color: theme.accent, margin: 0 }}>
                {formatCurrency(avgAmount)}
              </p>
            </div>
          </div>

          {/* Expenses Table */}
          {expenses.length === 0 ? (
            <div style={{
              background: theme.cardBg,
              padding: '80px 24px',
              borderRadius: '12px',
              border: `1px solid ${theme.border}`,
              textAlign: 'center',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <div style={{ fontSize: '64px', marginBottom: '24px', opacity: 0.6 }}>📄</div>
              <h3 style={{ fontSize: '20px', color: theme.textPrimary, marginBottom: '12px' }}>
                No {statusFilter} expenses found
              </h3>
              <p style={{ color: theme.textSecondary }}>
                When employees submit expenses, they'll appear here.
              </p>
            </div>
          ) : (
            <div style={{
              background: theme.cardBg,
              borderRadius: '12px',
              border: `1px solid ${theme.border}`,
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1000px' }}>
                  <thead>
                    <tr>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Employee</th>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Category</th>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Description</th>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Amount</th>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Date</th>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Status</th>
                      <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Receipt</th>
                      {statusFilter === 'pending' && (
                        <th style={{ background: theme.tableHeaderBg, padding: '16px', textAlign: 'left', fontWeight: '600', color: theme.textSecondary, borderBottom: `2px solid ${theme.border}` }}>Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((expense) => (
                      <tr
                        key={expense._id}
                        style={{ transition: 'background-color 0.2s' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = theme.hoverBg}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}
                      >
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}` }}>
                          <div style={{ fontWeight: '500', color: theme.textPrimary }}>
                            {expense.employee?.fullName || 'Unknown'}
                          </div>
                          <div style={{ fontSize: '13px', color: theme.textSecondary, marginTop: '4px' }}>
                            {expense.employee?.email}
                          </div>
                        </td>
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}` }}>
                          <span style={{
                            background: isDarkMode ? '#1e40af' : '#e0f2fe',
                            color: isDarkMode ? '#93c5fd' : '#0369a1',
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '13px',
                            fontWeight: '500'
                          }}>
                            {expense.category?.name || 'Uncategorized'}
                          </span>
                        </td>
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}`, color: theme.textSecondary }}>
                          {expense.description || 'No description'}
                        </td>
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}`, fontWeight: '600', color: theme.success }}>
                          {formatCurrency(expense.amount)}
                        </td>
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}`, color: theme.textSecondary }}>
                          {formatDate(expense.date)}
                        </td>
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}` }}>
                          {getStatusBadge(expense.status)}
                        </td>
                        <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}` }}>
                          {expense.receipt ? (
                            <a
                              href={expense.receipt}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: theme.accent,
                                textDecoration: 'none',
                                fontWeight: '500',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <span>📄</span> View
                            </a>
                          ) : (
                            <span style={{ color: theme.textSecondary, fontStyle: 'italic' }}>
                              No receipt
                            </span>
                          )}
                        </td>
                        {statusFilter === 'pending' && (
                          <td style={{ padding: '16px', borderBottom: `1px solid ${theme.border}` }}>
                            {(expense.status === 'submitted' || expense.status === 'pending') && (
                              <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                  onClick={() => handleApproveReject(expense, 'approved')}
                                  style={{
                                    padding: '8px 16px',
                                    backgroundColor: theme.success,
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: '500',
                                    transition: 'background-color 0.2s'
                                  }}
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleApproveReject(expense, 'rejected')}
                                  style={{
                                    padding: '8px 16px',
                                    backgroundColor: theme.danger,
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: '500',
                                    transition: 'background-color 0.2s'
                                  }}
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Approval/Rejection Modal */}
          {showModal && selectedExpense && (
            <div style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '16px'
            }}>
              <div style={{
                background: theme.cardBg,
                borderRadius: '16px',
                width: '100%',
                maxWidth: '520px',
                maxHeight: '90vh',
                overflowY: 'auto',
                border: `1px solid ${theme.border}`,
                boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
              }}>
                <div style={{
                  padding: '24px',
                  borderBottom: `1px solid ${theme.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <h2 style={{ fontSize: '20px', fontWeight: '700', color: theme.textPrimary, margin: 0 }}>
                    {actionStatus === 'approved' ? 'Approve' : 'Reject'} Expense
                  </h2>
                  <button
                    onClick={() => setShowModal(false)}
                    disabled={processingAction}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '28px',
                      color: theme.textSecondary,
                      cursor: 'pointer'
                    }}
                  >
                    ×
                  </button>
                </div>

                <div style={{ padding: '24px' }}>
                  <div style={{
                    background: theme.background,
                    padding: '20px',
                    borderRadius: '12px',
                    marginBottom: '24px',
                    border: `1px solid ${theme.border}`
                  }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '12px 16px', color: theme.textSecondary }}>
                      <strong style={{ color: theme.textPrimary }}>Employee:</strong>
                      <span>{selectedExpense.employee?.fullName || selectedExpense.employee?.email}</span>
                      <strong style={{ color: theme.textPrimary }}>Category:</strong>
                      <span>{selectedExpense.category?.name || 'Uncategorized'}</span>
                      <strong style={{ color: theme.textPrimary }}>Amount:</strong>
                      <span style={{ color: theme.success, fontWeight: '600' }}>
                        {formatCurrency(selectedExpense.amount)}
                      </span>
                      <strong style={{ color: theme.textPrimary }}>Date:</strong>
                      <span>{formatDate(selectedExpense.date)}</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '24px' }}>
                    <label
                      htmlFor="comments"
                      style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: theme.textPrimary }}
                    >
                      {actionStatus === 'approved' ? 'Approval Comments (Optional)' : 'Rejection Reason *'}
                    </label>
                    <textarea
                      id="comments"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      placeholder={
                        actionStatus === 'approved' ? 'Add any additional comments...' : 'Please provide a clear reason for rejection...'
                      }
                      required={actionStatus === 'rejected'}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: `1px solid ${theme.inputBorder}`,
                        borderRadius: '8px',
                        background: theme.inputBg,
                        color: theme.textPrimary,
                        minHeight: '100px',
                        resize: 'vertical',
                        fontSize: '15px'
                      }}
                    />
                    {actionStatus === 'rejected' && !comments.trim() && (
                      <p style={{ color: theme.danger, fontSize: '13px', marginTop: '6px' }}>
                        Rejection reason is required
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px' }}>
                    <button
                      onClick={() => setShowModal(false)}
                      disabled={processingAction}
                      style={{
                        padding: '12px 24px',
                        background: 'transparent',
                        border: `1px solid ${theme.border}`,
                        borderRadius: '8px',
                        color: theme.textSecondary,
                        fontWeight: '500',
                        cursor: processingAction ? 'not-allowed' : 'pointer'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={submitAction}
                      disabled={processingAction || (actionStatus === 'rejected' && !comments.trim())}
                      style={{
                        padding: '12px 32px',
                        backgroundColor: actionStatus === 'approved' ? theme.success : theme.danger,
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: '600',
                        cursor: processingAction || (actionStatus === 'rejected' && !comments.trim()) ? 'not-allowed' : 'pointer',
                        opacity: processingAction ? 0.7 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      {processingAction ? (
                        <>
                          <span style={{
                            border: '2px solid rgba(255,255,255,0.3)',
                            borderTopColor: 'white',
                            borderRadius: '50%',
                            width: '16px',
                            height: '16px',
                            animation: 'spin 1s linear infinite'
                          }} />
                          Processing...
                        </>
                      ) : (
                        `Confirm ${actionStatus === 'approved' ? 'Approval' : 'Rejection'}`
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </main>
      </div>
    </div>
  );
};

export default ExpenseManagementScreen;