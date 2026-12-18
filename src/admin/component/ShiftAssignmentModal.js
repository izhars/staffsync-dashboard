// src/components/ShiftAssignmentModal.jsx
import React, { useState, useEffect } from 'react';
import {
  getTheme,
  CardV2,
  SectionLabelV2,
  BadgeV2,
  IconChipV2,
  InfoRowV2,
  SkeletonV2,
  SpinnerV2,
  btnGhostV2,
  btnPrimaryV2,
  inputStyleV2,
  mono,
  font,
} from '../designSystem';
import shiftApi from '../api/ShiftApi';
import userApi from '../api/AuthApi'; // Assuming you have this

const ShiftAssignmentModal = ({ isOpen, onClose, shift, onSuccess }) => {
  const [users, setUsers] = useState([]);
  const [assignedUsers, setAssignedUsers] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [assignedSearch, setAssignedSearch] = useState('');
  const [assignPage, setAssignPage] = useState(1);
  const [assignedPage, setAssignedPage] = useState(1);
  const [activeTab, setActiveTab] = useState('assign'); // 'assign' | 'assigned'

  const t = getTheme();

  useEffect(() => {
    if (isOpen && shift) {
      fetchData();
    }
  }, [isOpen, shift]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch all users and users assigned to this shift
      const [allUsersRes, assignedUsersRes] = await Promise.all([
        userApi.getUsers({ isActive: true, limit: 500 }),
        shiftApi.getShiftUsers(shift._id),
      ]);

      const allUsers = allUsersRes?.data || [];
      const assigned = assignedUsersRes?.data || [];

      setUsers(allUsers);
      setAssignedUsers(assigned);
      setSelectedUserIds([]);
    } catch (err) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUser = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    const availableUserIds = filteredUsers
      .filter((u) => !assignedUsers.some((a) => a._id === u._id))
      .map((u) => u._id);

    if (selectedUserIds.length === availableUserIds.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(availableUserIds);
    }
  };

  const handleAssign = async () => {
    if (selectedUserIds.length === 0) {
      setMessage({ type: 'error', text: 'Please select at least one user' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const result = await shiftApi.assignShift({
        userIds: selectedUserIds,
        shiftId: shift._id,
      });

      if (result?.success) {
        setMessage({ type: 'success', text: result.message });
        setSelectedUserIds([]);
        await fetchData();
        onSuccess?.();
      } else {
        throw new Error(result?.message || 'Failed to assign shift');
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async (userIds) => {
    setSubmitting(true);
    setMessage(null);

    try {
      const result = await shiftApi.unassignShift({ userIds, shiftId: shift._id });

      if (result?.success) {
        setMessage({ type: 'success', text: result.message });
        await fetchData();
        onSuccess?.();
      } else {
        throw new Error(result?.message || 'Failed to unassign shift');
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const search = searchTerm.toLowerCase();
    return (
      fullName.includes(search) ||
      user.employeeId?.toLowerCase().includes(search) ||
      user.email?.toLowerCase().includes(search) ||
      user.designation?.toLowerCase().includes(search)
    );
  });

  const availableUsers = filteredUsers.filter(
    (u) => !assignedUsers.some((a) => a._id === u._id)
  );
  const PAGE_SIZE = 20;
  const assignTotalPages = Math.max(1, Math.ceil(availableUsers.length / PAGE_SIZE));
  const safeAssignPage = Math.min(assignPage, assignTotalPages);
  const pagedAvailableUsers = availableUsers.slice((safeAssignPage - 1) * PAGE_SIZE, safeAssignPage * PAGE_SIZE);

  const filteredAssignedUsers = assignedUsers.filter((user) => {
    const q = assignedSearch.trim().toLowerCase();
    if (!q) return true;
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase();
    return (
      fullName.includes(q) ||
      user.employeeId?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q)
    );
  });
  const assignedTotalPages = Math.max(1, Math.ceil(filteredAssignedUsers.length / PAGE_SIZE));
  const safeAssignedPage = Math.min(assignedPage, assignedTotalPages);
  const pagedAssignedUsers = filteredAssignedUsers.slice((safeAssignedPage - 1) * PAGE_SIZE, safeAssignedPage * PAGE_SIZE);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 16,
      }}
      onClick={onClose}
    >
      <CardV2
        style={{
          width: '100%',
          maxWidth: 600,
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: `0.5px solid ${t.borderLight}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: t.textPrimary }}>
              Manage Shift Assignment
            </div>
            <div style={{ fontSize: 12, color: t.textMuted, marginTop: 2 }}>
              {shift?.name} ({shift?.code})
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              ...btnGhostV2(),
              width: 32,
              height: 32,
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 16,
            }}
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            borderBottom: `0.5px solid ${t.borderLight}`,
            padding: '0 20px',
          }}
        >
          {['assign', 'assigned'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '12px 16px',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab ? `2px solid ${t.colors.blue?.text || '#3b82f6'}` : '2px solid transparent',
                color: activeTab === tab ? t.textPrimary : t.textMuted,
                fontSize: 13,
                fontWeight: activeTab === tab ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab === 'assign' ? `Assign Users (${availableUsers.length})` : `Assigned (${assignedUsers.length})`}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[1, 2, 3].map((i) => (
                <SkeletonV2 key={i} width="100%" height={48} />
              ))}
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <div style={{ color: t.colors.red?.text, marginBottom: 12 }}>⚠️ {error}</div>
              <button onClick={fetchData} style={btnGhostV2()}>
                Try Again
              </button>
            </div>
          ) : activeTab === 'assign' ? (
            <>
              {/* Search */}
              <input
                type="text"
                placeholder="Search users by name, ID, or email..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setAssignPage(1); }}
                style={{ ...inputStyleV2(), marginBottom: 12, width: '100%' }}
              />

              {/* Select All */}
              {availableUsers.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                    padding: '8px 12px',
                    background: t.bgSubtle,
                    borderRadius: 8,
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12,
                      color: t.textSecondary,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={
                        selectedUserIds.length === availableUsers.length &&
                        availableUsers.length > 0
                      }
                      onChange={handleSelectAll}
                    />
                    Select All ({availableUsers.length})
                  </label>
                  <span style={{ fontSize: 11, color: t.textMuted }}>
                    {selectedUserIds.length} selected
                  </span>
                </div>
              )}

              {/* User List */}
              {availableUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: t.textMuted }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>👥</div>
                  <div style={{ fontSize: 13 }}>
                    {searchTerm ? 'No users match your search' : 'All users are already assigned'}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {pagedAvailableUsers.map((user) => (
                    <label
                      key={user._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: selectedUserIds.includes(user._id)
                          ? t.colors.blue?.bg || 'rgba(59,130,246,0.1)'
                          : t.bgSubtle,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(user._id)}
                        onChange={() => handleToggleUser(user._id)}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 500,
                            color: t.textPrimary,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {user.firstName} {user.lastName}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: t.textMuted,
                            fontFamily: mono,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {user.employeeId} • {user.designation || 'N/A'}
                        </div>
                      </div>
                      {user.department && (
                        <BadgeV2 tone="slate">
                          {user.department.name || user.department}
                        </BadgeV2>
                      )}
                    </label>
                  ))}
                </div>
              )}
              {assignTotalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: `0.5px solid ${t.borderLight}` }}>
                  <button
                    type="button"
                    disabled={safeAssignPage <= 1}
                    onClick={() => setAssignPage((p) => Math.max(1, p - 1))}
                    style={{ ...btnGhostV2(), padding: '5px 12px', fontSize: 12, opacity: safeAssignPage <= 1 ? 0.45 : 1 }}
                  >
                    Prev
                  </button>
                  <span style={{ fontSize: 12, color: t.textMuted }}>
                    Page {safeAssignPage} of {assignTotalPages} ({availableUsers.length})
                  </span>
                  <button
                    type="button"
                    disabled={safeAssignPage >= assignTotalPages}
                    onClick={() => setAssignPage((p) => Math.min(assignTotalPages, p + 1))}
                    style={{ ...btnGhostV2(), padding: '5px 12px', fontSize: 12, opacity: safeAssignPage >= assignTotalPages ? 0.45 : 1 }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            // Assigned Users Tab
            <>
              <input
                type="text"
                placeholder="Search assigned users by name, ID, or email..."
                value={assignedSearch}
                onChange={(e) => { setAssignedSearch(e.target.value); setAssignedPage(1); }}
                style={{ ...inputStyleV2(), marginBottom: 12, width: '100%' }}
              />
              {filteredAssignedUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: t.textMuted }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>📭</div>
                  <div style={{ fontSize: 13 }}>
                    {assignedSearch ? 'No assigned users match your search' : 'No users assigned to this shift'}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {pagedAssignedUsers.map((user) => (
                    <div
                      key={user._id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: t.bgSubtle,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 500,
                            color: t.textPrimary,
                          }}
                        >
                          {user.firstName} {user.lastName}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: t.textMuted,
                            fontFamily: mono,
                          }}
                        >
                          {user.employeeId} • {user.email}
                        </div>
                      </div>
                      <button
                        onClick={() => handleUnassign([user._id])}
                        disabled={submitting}
                        style={{
                          ...btnGhostV2(),
                          fontSize: 11,
                          padding: '4px 10px',
                          color: t.colors.red?.text,
                          opacity: submitting ? 0.5 : 1,
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {assignedTotalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTop: `0.5px solid ${t.borderLight}` }}>
                  <button
                    type="button"
                    disabled={safeAssignedPage <= 1}
                    onClick={() => setAssignedPage((p) => Math.max(1, p - 1))}
                    style={{ ...btnGhostV2(), padding: '5px 12px', fontSize: 12, opacity: safeAssignedPage <= 1 ? 0.45 : 1 }}
                  >
                    Prev
                  </button>
                  <span style={{ fontSize: 12, color: t.textMuted }}>
                    Page {safeAssignedPage} of {assignedTotalPages} ({filteredAssignedUsers.length})
                  </span>
                  <button
                    type="button"
                    disabled={safeAssignedPage >= assignedTotalPages}
                    onClick={() => setAssignedPage((p) => Math.min(assignedTotalPages, p + 1))}
                    style={{ ...btnGhostV2(), padding: '5px 12px', fontSize: 12, opacity: safeAssignedPage >= assignedTotalPages ? 0.45 : 1 }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {/* Message */}
          {message && (
            <div
              style={{
                marginTop: 16,
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: 12,
                background:
                  message.type === 'success'
                    ? t.colors.green?.bg
                    : t.colors.red?.bg,
                color:
                  message.type === 'success'
                    ? t.colors.green?.text
                    : t.colors.red?.text,
              }}
            >
              {message.text}
            </div>
          )}
        </div>

        {/* Footer */}
        {activeTab === 'assign' && availableUsers.length > 0 && (
          <div
            style={{
              padding: '16px 20px',
              borderTop: `0.5px solid ${t.borderLight}`,
              display: 'flex',
              gap: 12,
              justifyContent: 'flex-end',
            }}
          >
            <button onClick={onClose} style={btnGhostV2()}>
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={submitting || selectedUserIds.length === 0}
              style={{
                ...btnPrimaryV2(),
                opacity: submitting || selectedUserIds.length === 0 ? 0.5 : 1,
              }}
            >
              {submitting ? (
                <SpinnerV2 size={14} />
              ) : (
                `Assign ${selectedUserIds.length} User${selectedUserIds.length !== 1 ? 's' : ''}`
              )}
            </button>
          </div>
        )}
      </CardV2>
    </div>
  );
};

export default ShiftAssignmentModal;