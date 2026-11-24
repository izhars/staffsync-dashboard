// src/admin/screen/SupportTicketsScreen.js
import React, { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "react-toastify";
import TicketsApi from "../api/TicketsApi";
import EmployeesApi from "../api/EmployeesApi";
import UploadApi from "../api/UploadApi";
import {
  GlobalStyles, Card, Badge, Spinner,
  PAGE_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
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
  ticket: ["M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z", "M13 5v2M13 11v2M13 17v2"],
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  info: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 16v-4", "M12 8h.01"],
  user: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  lock: ["M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z", "M7 11V7a5 5 0 0110 0v4"],
  paperclip: ["M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"],
  send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"],
  plus: ["M12 5v14", "M5 12h14"],
  filter: ["M22 3H2l8 9.46V19l4 2v-8.54L22 3z"],
  alertCircle: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 8v4", "M12 16h.01"],
  chevronDown: "M6 9l6 6 6-6",
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"]
};

// ─── Status and Priority Configurations ──────────────────────────────────────
const STATUS_CONFIG = {
  Open: { tone: "blue", label: "Open" },
  "In Progress": { tone: "amber", label: "In Progress" },
  Waiting: { tone: "purple", label: "Waiting" },
  Resolved: { tone: "green", label: "Resolved" },
  Closed: { tone: "slate", label: "Closed" },
  Reopened: { tone: "red", label: "Reopened" },
};

const PRIORITY_CONFIG = {
  Low: { tone: "slate", label: "Low" },
  Medium: { tone: "blue", label: "Medium" },
  High: { tone: "amber", label: "High" },
  Urgent: { tone: "red", label: "Urgent" },
};

const CATEGORIES = ["Attendance", "Payroll", "Leave", "Technical", "HR", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const STATUSES = ["Open", "In Progress", "Waiting", "Resolved", "Closed", "Reopened"];

export default function SupportTicketsScreen() {
  // State
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    byStatus: { Open: 0, "In Progress": 0, Waiting: 0, Resolved: 0, Closed: 0, Reopened: 0 },
    byPriority: { Low: 0, Medium: 0, High: 0, Urgent: 0 },
    byCategory: {}
  });
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");

  // Selected ticket / Details modal
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState("");
  const [isPrivateNote, setIsPrivateNote] = useState(false);
  const [replyAttachments, setReplyAttachments] = useState([]);
  const [uploadingReplyAttachment, setUploadingReplyAttachment] = useState(false);
  const [submittingReply, setSubmittingReply] = useState(false);
  const replyFileRef = useRef(null);

  // Create ticket modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    subject: "",
    category: "Technical",
    priority: "Medium",
    description: "",
    attachments: []
  });
  const [uploadingCreateAttachment, setUploadingCreateAttachment] = useState(false);
  const [creatingTicket, setCreatingTicket] = useState(false);
  const createFileRef = useRef(null);

  // Status update modal / notes state
  const [statusNote, setStatusNote] = useState("");

  // ─── Fetch tickets & stats ──────────────────────────────────────────────────
  const fetchTickets = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [ticketsRes, statsRes] = await Promise.all([
        TicketsApi.getTickets({
          page,
          limit: 20,
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
          assignedTo: assigneeFilter,
          search: search.trim()
        }),
        TicketsApi.getStats()
      ]);

      const rawTickets =
        ticketsRes?.data?.data ||
        ticketsRes?.data?.tickets ||
        ticketsRes?.data ||
        ticketsRes?.tickets ||
        [];
      const safeTickets = Array.isArray(rawTickets) ? rawTickets : [];
      setTickets(safeTickets);

      const pag = ticketsRes?.data?.pagination || ticketsRes?.pagination;
      if (pag) {
        setPagination(pag);
      }

      const rawStats = statsRes?.data?.data || statsRes?.data;
      if (rawStats && typeof rawStats === 'object') {
        setStats({
          total: rawStats.total ?? 0,
          byStatus: rawStats.byStatus ?? { Open: 0, "In Progress": 0, Waiting: 0, Resolved: 0, Closed: 0, Reopened: 0 },
          byPriority: rawStats.byPriority ?? { Low: 0, Medium: 0, High: 0, Urgent: 0 },
          byCategory: rawStats.byCategory ?? {}
        });
      }
    } catch (err) {
      console.error("Error loading tickets:", err);
      toast.error(err.message || "Failed to load support tickets");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, statusFilter, categoryFilter, priorityFilter, assigneeFilter, search]);

  // Load team members for assignments
  useEffect(() => {
    EmployeesApi.getAllEmployees().then(res => {
      if (res.success && res.employees) {
        setEmployees(res.employees);
      }
    }).catch(err => console.warn("Failed to load employees for assignment:", err));
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleRefresh = () => {
    fetchTickets(true);
  };

  // Open ticket detail
  const handleOpenDetail = async (ticket) => {
    setSelectedTicket(ticket);
    setDetailLoading(true);
    setReplyText("");
    setIsPrivateNote(false);
    setReplyAttachments([]);
    try {
      const res = await TicketsApi.getTicket(ticket._id);
      const ticketData = res?.data?.data || res?.data?.ticket || res?.data || res?.ticket;
      if (ticketData && typeof ticketData === "object") {
        setSelectedTicket(ticketData);
      }
    } catch (err) {
      console.error("Failed to load ticket detail:", err);
      toast.error("Could not load fresh ticket details");
    } finally {
      setDetailLoading(false);
    }
  };

  // Assign ticket
  const handleAssignTicket = async (ticketId, assigneeId) => {
    try {
      const res = await TicketsApi.assignTicket(ticketId, assigneeId || null);
      if (res.success) {
        toast.success(res.message || "Ticket assignment updated");
        const updated = res?.data?.data || res?.data?.ticket || res?.data || res?.ticket;
        if (selectedTicket && selectedTicket._id === ticketId && updated) {
          setSelectedTicket(updated);
        }
        fetchTickets(false);
      }
    } catch (err) {
      toast.error(err.message || "Failed to assign ticket");
    }
  };

  // Update Status
  const handleStatusChange = async (ticketId, newStatus) => {
    try {
      const res = await TicketsApi.updateStatus(ticketId, {
        status: newStatus,
        notes: statusNote.trim() || undefined
      });
      if (res.success) {
        toast.success(`Status updated to ${newStatus}`);
        setStatusNote("");
        const updated = res?.data?.data || res?.data?.ticket || res?.data || res?.ticket;
        if (selectedTicket && selectedTicket._id === ticketId && updated) {
          setSelectedTicket(updated);
        }
        fetchTickets(false);
      }
    } catch (err) {
      toast.error(err.message || "Failed to update ticket status");
    }
  };

  // Update Priority
  const handlePriorityChange = async (ticketId, newPriority) => {
    try {
      const res = await TicketsApi.updatePriority(ticketId, newPriority);
      if (res.success) {
        toast.success(`Priority updated to ${newPriority}`);
        const updated = res?.data?.data || res?.data?.ticket || res?.data || res?.ticket;
        if (selectedTicket && selectedTicket._id === ticketId && updated) {
          setSelectedTicket(updated);
        }
        fetchTickets(false);
      }
    } catch (err) {
      toast.error(err.message || "Failed to update priority");
    }
  };

  // File Upload Helper
  const uploadFile = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "chat");
    const res = await UploadApi.upload("/upload/upload", formData);
    if (res.data?.success && res.data?.file) {
      return {
        url: res.data.file.url,
        filename: res.data.file.originalName || file.name,
        originalName: res.data.file.originalName || file.name,
        mimeType: res.data.file.mimeType,
        size: res.data.file.size
      };
    }
    throw new Error(res.data?.error || "Upload failed");
  };

  // Handle reply file attach
  const handleReplyFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingReplyAttachment(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const fileInfo = await uploadFile(file);
        uploaded.push(fileInfo);
      }
      setReplyAttachments(prev => [...prev, ...uploaded]);
      toast.success(`${files.length} file(s) attached`);
    } catch (err) {
      toast.error(err.message || "Failed to upload attachment");
    } finally {
      setUploadingReplyAttachment(false);
      if (replyFileRef.current) replyFileRef.current.value = "";
    }
  };

  // Handle create ticket file attach
  const handleCreateFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingCreateAttachment(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const fileInfo = await uploadFile(file);
        uploaded.push(fileInfo);
      }
      setCreateForm(prev => ({
        ...prev,
        attachments: [...prev.attachments, ...uploaded]
      }));
      toast.success(`${files.length} file(s) attached`);
    } catch (err) {
      toast.error(err.message || "Failed to upload attachment");
    } finally {
      setUploadingCreateAttachment(false);
      if (createFileRef.current) createFileRef.current.value = "";
    }
  };

  // Submit reply
  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) {
      toast.warning("Please type a reply message");
      return;
    }
    if (!selectedTicket) return;

    setSubmittingReply(true);
    try {
      const res = await TicketsApi.addReply(selectedTicket._id, {
        message: replyText.trim(),
        attachments: replyAttachments,
        isPrivateNote
      });
      if (res.success) {
        toast.success(isPrivateNote ? "Private note added" : "Reply sent to employee");
        setReplyText("");
        setReplyAttachments([]);
        const updated = res?.data?.data || res?.data?.ticket || res?.data || res?.ticket;
        if (updated) {
          setSelectedTicket(updated);
        }
        fetchTickets(false);
      }
    } catch (err) {
      toast.error(err.message || "Failed to send reply");
    } finally {
      setSubmittingReply(false);
    }
  };

  // Submit new ticket
  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!createForm.subject.trim()) {
      toast.warning("Subject is required");
      return;
    }
    if (!createForm.description.trim()) {
      toast.warning("Description is required");
      return;
    }

    setCreatingTicket(true);
    try {
      const res = await TicketsApi.createTicket(createForm);
      if (res.success) {
        toast.success("Support ticket created successfully");
        setShowCreateModal(false);
        setCreateForm({
          subject: "",
          category: "Technical",
          priority: "Medium",
          description: "",
          attachments: []
        });
        fetchTickets(false);
      }
    } catch (err) {
      toast.error(err.message || "Failed to create ticket");
    } finally {
      setCreatingTicket(false);
    }
  };

  // Delete ticket
  const handleDeleteTicket = async (ticketId) => {
    if (!window.confirm("Are you sure you want to permanently delete this support ticket?")) {
      return;
    }
    try {
      const res = await TicketsApi.deleteTicket(ticketId);
      if (res.success) {
        toast.success("Ticket deleted");
        if (selectedTicket && selectedTicket._id === ticketId) {
          setSelectedTicket(null);
        }
        fetchTickets(false);
      }
    } catch (err) {
      toast.error(err.message || "Failed to delete ticket");
    }
  };

  const getRequesterName = (ticket) => {
    if (!ticket?.user) return "Unknown User";
    return `${ticket.user.firstName || ""} ${ticket.user.lastName || ""}`.trim() || ticket.user.employeeId || "Staff Member";
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const ticketsList = Array.isArray(tickets) ? tickets : [];
  const employeesList = Array.isArray(employees) ? employees : [];

  return (
    <div className="ds-root" style={{ background: PAGE_BG, minHeight: "100vh", padding: "24px 28px" }}>
      <GlobalStyles />

      {/* ── HEADER ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, color: "#111827", display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ color: PRIMARY }}>
              <Icon d={Icons.ticket} size={26} color={PRIMARY} />
            </span>
            Support Tickets
          </h1>
          <p style={{ margin: "4px 0 0", color: "#6b7280", fontSize: 13 }}>
            Monitor, assign, and resolve employee support requests across all departments.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={handleRefresh}
            style={btnGhost}
            className="ds-btn-ghost"
            disabled={refreshing || loading}
            title="Refresh tickets"
          >
            <Icon d={Icons.refresh} size={15} color="#4b5563" />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            style={btnPrimary}
            className="ds-btn-primary"
          >
            <Icon d={Icons.plus} size={16} color="#fff" />
            <span>Raise Ticket</span>
          </button>
        </div>
      </div>

      {/* ── STATS CARDS ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 24 }}>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${PRIMARY}` }}>
          <div style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, textTransform: "uppercase" }}>Total Tickets</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#111827", marginTop: 4, fontFamily: mono }}>{stats.total || 0}</div>
        </Card>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${COLORS.blue.text}` }}>
          <div style={{ fontSize: 11, color: COLORS.blue.text, fontWeight: 600, textTransform: "uppercase" }}>Open</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.blue.text, marginTop: 4, fontFamily: mono }}>{stats.byStatus?.Open || 0}</div>
        </Card>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${COLORS.amber.text}` }}>
          <div style={{ fontSize: 11, color: COLORS.amber.text, fontWeight: 600, textTransform: "uppercase" }}>In Progress</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.amber.text, marginTop: 4, fontFamily: mono }}>{stats.byStatus?.["In Progress"] || 0}</div>
        </Card>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${COLORS.purple.text}` }}>
          <div style={{ fontSize: 11, color: COLORS.purple.text, fontWeight: 600, textTransform: "uppercase" }}>Waiting</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.purple.text, marginTop: 4, fontFamily: mono }}>{stats.byStatus?.Waiting || 0}</div>
        </Card>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${COLORS.green.text}` }}>
          <div style={{ fontSize: 11, color: COLORS.green.text, fontWeight: 600, textTransform: "uppercase" }}>Resolved</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.green.text, marginTop: 4, fontFamily: mono }}>{stats.byStatus?.Resolved || 0}</div>
        </Card>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${COLORS.slate.text}` }}>
          <div style={{ fontSize: 11, color: COLORS.slate.text, fontWeight: 600, textTransform: "uppercase" }}>Closed</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.slate.text, marginTop: 4, fontFamily: mono }}>{stats.byStatus?.Closed || 0}</div>
        </Card>
        <Card style={{ padding: "14px 18px", borderLeft: `4px solid ${COLORS.red.text}` }}>
          <div style={{ fontSize: 11, color: COLORS.red.text, fontWeight: 600, textTransform: "uppercase" }}>Reopened</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: COLORS.red.text, marginTop: 4, fontFamily: mono }}>{stats.byStatus?.Reopened || 0}</div>
        </Card>
      </div>

      {/* ── FILTER TOOLBAR ── */}
      <Card style={{ padding: "14px 18px", marginBottom: 18 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 240px", minWidth: 200 }}>
            <span style={{ position: "absolute", left: 10, top: 10, color: "#9ca3af" }}>
              <Icon d={Icons.search} size={15} />
            </span>
            <input
              type="text"
              placeholder="Search by ticket #, subject, description..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              style={{ ...inputStyle, paddingLeft: 34 }}
              className="ds-input"
            />
          </div>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            style={selectStyle}
            className="ds-select"
          >
            <option value="all">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            style={selectStyle}
            className="ds-select"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
            style={selectStyle}
            className="ds-select"
          >
            <option value="all">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          {/* Assignee filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => { setAssigneeFilter(e.target.value); setPage(1); }}
            style={selectStyle}
            className="ds-select"
          >
            <option value="all">All Assignees</option>
            {employeesList.map(emp => (
              <option key={emp._id} value={emp._id}>
                {emp.firstName} {emp.lastName} ({emp.employeeId})
              </option>
            ))}
          </select>

          {/* Reset button */}
          {(statusFilter !== "all" || categoryFilter !== "all" || priorityFilter !== "all" || assigneeFilter !== "all" || search) && (
            <button
              onClick={() => {
                setStatusFilter("all");
                setCategoryFilter("all");
                setPriorityFilter("all");
                setAssigneeFilter("all");
                setSearch("");
                setPage(1);
              }}
              style={{ ...btnGhost, color: COLORS.red.text, borderColor: COLORS.red.border }}
              className="ds-btn-ghost"
            >
              <Icon d={Icons.cancel} size={14} color={COLORS.red.text} />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </Card>

      {/* ── TICKETS TABLE ── */}
      <Card style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 0" }}>
            <Spinner size={32} />
            <span style={{ fontSize: 13, color: "#6b7280", marginTop: 12 }}>Loading support tickets...</span>
          </div>
        ) : ticketsList.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <Icon d={Icons.ticket} size={48} color="#9ca3af" />
            <h3 style={{ fontSize: 16, fontWeight: 600, color: "#374151", margin: "12px 0 4px" }}>No tickets found</h3>
            <p style={{ fontSize: 13, color: "#6b7280", maxWidth: 360, margin: "0 auto" }}>
              {search || statusFilter !== "all" || categoryFilter !== "all"
                ? "Try adjusting your filters or search keywords to find what you're looking for."
                : "No support tickets have been created yet."}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f9fafb", borderBottom: "1px solid #e5e7eb", color: "#6b7280" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Ticket ID</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Subject & Category</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Requester</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Priority</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Status</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Assigned To</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase" }}>Created</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600, fontSize: 11, textTransform: "uppercase", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {ticketsList.map((t) => {
                  const sConf = STATUS_CONFIG[t.status] || STATUS_CONFIG.Open;
                  const pConf = PRIORITY_CONFIG[t.priority] || PRIORITY_CONFIG.Medium;
                  const requesterName = getRequesterName(t);

                  return (
                    <tr
                      key={t._id}
                      style={{ borderBottom: "1px solid #f3f4f6", cursor: "pointer", transition: "background 0.15s ease" }}
                      onClick={() => handleOpenDetail(t)}
                      onMouseEnter={(e) => e.currentTarget.style.background = "#fcfdfd"}
                      onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                    >
                      {/* Ticket ID */}
                      <td style={{ padding: "14px 16px", fontFamily: mono, fontWeight: 600, color: PRIMARY }}>
                        {t.ticketId || `TIC-${t._id.slice(-6).toUpperCase()}`}
                      </td>

                      {/* Subject & Category */}
                      <td style={{ padding: "14px 16px", maxWidth: 260 }}>
                        <div style={{ fontWeight: 600, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {t.subject}
                        </div>
                        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
                          <span style={{ fontSize: 11, color: "#6b7280" }}>{t.category}</span>
                          {(t.attachments?.length > 0 || t.replies?.length > 0) && (
                            <span style={{ fontSize: 11, color: "#9ca3af" }}>
                              • {t.replies?.length || 0} replies
                              {t.attachments?.length > 0 && ` • 📎 ${t.attachments.length}`}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Requester */}
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {t.user?.profilePicture ? (
                            <img
                              src={t.user.profilePicture}
                              alt=""
                              style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover" }}
                            />
                          ) : (
                            <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#e0e7ff", color: "#4338ca", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700 }}>
                              {requesterName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 500, color: "#1f2937" }}>{requesterName}</div>
                            {t.user?.department?.name && (
                              <div style={{ fontSize: 11, color: "#6b7280" }}>{t.user.department.name}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Priority */}
                      <td style={{ padding: "14px 16px" }}>
                        <Badge tone={pConf.tone} dot>{pConf.label}</Badge>
                      </td>

                      {/* Status */}
                      <td style={{ padding: "14px 16px" }}>
                        <Badge tone={sConf.tone}>{sConf.label}</Badge>
                      </td>

                      {/* Assigned To */}
                      <td style={{ padding: "14px 16px" }}>
                        {t.assignedTo ? (
                          <span style={{ fontSize: 12, color: "#374151", fontWeight: 500 }}>
                            {t.assignedTo.firstName} {t.assignedTo.lastName}
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: "#9ca3af", fontStyle: "italic" }}>Unassigned</span>
                        )}
                      </td>

                      {/* Created */}
                      <td style={{ padding: "14px 16px", color: "#6b7280", fontSize: 12 }}>
                        {formatDate(t.createdAt)}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "14px 16px", textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                          <button
                            onClick={() => handleOpenDetail(t)}
                            style={{ ...btnGhost, height: 28, padding: "0 10px", fontSize: 11.5 }}
                            className="ds-btn-ghost"
                            title="View details and conversation"
                          >
                            <Icon d={Icons.eye} size={14} />
                            <span>View</span>
                          </button>
                          <button
                            onClick={() => handleDeleteTicket(t._id)}
                            style={{ ...btnGhost, height: 28, padding: "0 8px", color: COLORS.red.text, borderColor: COLORS.red.border }}
                            className="ds-btn-ghost"
                            title="Delete Ticket"
                          >
                            <Icon d={Icons.trash} size={13} color={COLORS.red.text} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── PAGINATION ── */}
        {pagination.pages > 1 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderTop: "1px solid #f3f4f6", fontSize: 12, color: "#6b7280" }}>
            <div>
              Showing {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} tickets
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                style={btnGhost}
                className="ds-btn-ghost"
              >
                Previous
              </button>
              <span style={{ padding: "6px 12px", fontWeight: 600, color: "#111827" }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                disabled={pagination.page >= pagination.pages}
                style={btnGhost}
                className="ds-btn-ghost"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* ── TICKET DETAIL MODAL / SLIDE-OVER ── */}
      {selectedTicket && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(15, 23, 42, 0.45)", zIndex: 9999,
          display: "flex", justifyContent: "flex-end", backdropFilter: "blur(2px)"
        }}>
          <div style={{
            width: "100%", maxWidth: 650, background: "#fff", height: "100%",
            boxShadow: "-4px 0 24px rgba(0,0,0,0.12)", display: "flex", flexDirection: "column",
            animation: "fadeUp 0.2s ease"
          }}>
            {/* Modal Header */}
            <div style={{ padding: "18px 24px", borderBottom: "1px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "flex-start", background: "#fcfdfd" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontFamily: mono, fontWeight: 700, color: PRIMARY, fontSize: 13 }}>
                    {selectedTicket.ticketId || `TIC-${selectedTicket._id.slice(-6).toUpperCase()}`}
                  </span>
                  <Badge tone={STATUS_CONFIG[selectedTicket.status]?.tone || "slate"}>
                    {selectedTicket.status}
                  </Badge>
                  <Badge tone={PRIORITY_CONFIG[selectedTicket.priority]?.tone || "slate"} dot>
                    {selectedTicket.priority} Priority
                  </Badge>
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "#111827", margin: "8px 0 4px" }}>
                  {selectedTicket.subject}
                </h2>
                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  Category: <strong style={{ color: "#374151" }}>{selectedTicket.category}</strong> • Raised by <strong style={{ color: "#374151" }}>{getRequesterName(selectedTicket)}</strong> on {formatDate(selectedTicket.createdAt)}
                </div>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#6b7280", padding: 4 }}
                title="Close drawer"
              >
                <Icon d={Icons.cancel} size={20} />
              </button>
            </div>

            {/* Quick Control Bar (Status, Priority, Assignee) */}
            <div style={{ padding: "12px 24px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
              {/* Status Selector */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Status:</span>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => handleStatusChange(selectedTicket._id, e.target.value)}
                  style={{ ...selectStyle, height: 30, fontSize: 12, padding: "0 8px" }}
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              {/* Priority Selector */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Priority:</span>
                <select
                  value={selectedTicket.priority}
                  onChange={(e) => handlePriorityChange(selectedTicket._id, e.target.value)}
                  style={{ ...selectStyle, height: 30, fontSize: 12, padding: "0 8px" }}
                >
                  {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              {/* Assignee Selector */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, flex: "1 1 auto" }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase" }}>Assign:</span>
                <select
                  value={selectedTicket.assignedTo?._id || selectedTicket.assignedTo || ""}
                  onChange={(e) => handleAssignTicket(selectedTicket._id, e.target.value)}
                  style={{ ...selectStyle, height: 30, fontSize: 12, padding: "0 8px", width: "100%" }}
                >
                  <option value="">Unassigned</option>
                  {employeesList.map(emp => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Conversation / Content Body */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
              {detailLoading ? (
                <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
                  <Spinner size={24} />
                </div>
              ) : (
                <>
                  {/* Initial Description Card */}
                  <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "16px 18px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 12, color: "#64748b" }}>
                      <strong>{getRequesterName(selectedTicket)} (Requester)</strong>
                      <span>{formatDate(selectedTicket.createdAt)}</span>
                    </div>
                    <div style={{ fontSize: 13.5, color: "#1e293b", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                      {selectedTicket.description}
                    </div>

                    {/* Original Attachments */}
                    {selectedTicket.attachments?.length > 0 && (
                      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed #cbd5e1" }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", textTransform: "uppercase", marginBottom: 6 }}>
                          Attachments ({selectedTicket.attachments.length}):
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                          {selectedTicket.attachments.map((att, i) => (
                            <a
                              key={i}
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex", alignItems: "center", gap: 6,
                                padding: "4px 10px", background: "#fff", border: "1px solid #cbd5e1",
                                borderRadius: 6, fontSize: 12, color: PRIMARY, textDecoration: "none"
                              }}
                            >
                              <Icon d={Icons.paperclip} size={13} color={PRIMARY} />
                              <span style={{ maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {att.filename || att.originalName || `File ${i + 1}`}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Conversation Replies & Notes */}
                  {selectedTicket.replies?.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Conversation & Activity ({selectedTicket.replies.length})
                      </div>

                      {selectedTicket.replies.map((reply, index) => {
                        const isInternal = reply.isPrivateNote;
                        const senderName = reply.sender ? `${reply.sender.firstName || ""} ${reply.sender.lastName || ""}`.trim() : "Support Staff";

                        return (
                          <div
                            key={reply._id || index}
                            style={{
                              padding: "14px 16px",
                              borderRadius: 10,
                              background: isInternal ? "#fffbeb" : "#fff",
                              border: isInternal ? "1px solid #fde68a" : "1px solid #e2e8f0",
                              boxShadow: "0 1px 2px rgba(0,0,0,0.02)"
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ fontWeight: 600, fontSize: 13, color: isInternal ? "#92400e" : "#1e293b" }}>
                                  {senderName}
                                </span>
                                {isInternal ? (
                                  <Badge tone="amber">
                                    <Icon d={Icons.lock} size={11} color={COLORS.amber.text} />
                                    <span>Internal Note</span>
                                  </Badge>
                                ) : (
                                  <span style={{ fontSize: 11, color: "#64748b" }}>
                                    ({reply.sender?.role || "user"})
                                  </span>
                                )}
                              </div>
                              <span style={{ fontSize: 11, color: "#94a3b8" }}>
                                {formatDate(reply.createdAt)}
                              </span>
                            </div>

                            <div style={{ fontSize: 13, color: isInternal ? "#78350f" : "#334155", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>
                              {reply.message}
                            </div>

                            {/* Reply Attachments */}
                            {reply.attachments?.length > 0 && (
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                                {reply.attachments.map((att, attIdx) => (
                                  <a
                                    key={attIdx}
                                    href={att.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                      display: "inline-flex", alignItems: "center", gap: 5,
                                      padding: "3px 8px", background: isInternal ? "#fef3c7" : "#f1f5f9",
                                      border: "1px solid rgba(0,0,0,0.06)", borderRadius: 4,
                                      fontSize: 11.5, color: isInternal ? "#92400e" : PRIMARY, textDecoration: "none"
                                    }}
                                  >
                                    <Icon d={Icons.paperclip} size={12} />
                                    <span>{att.filename || att.originalName || "Attachment"}</span>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Reply Composer Form */}
            <form onSubmit={handleSubmitReply} style={{ padding: "16px 24px", borderTop: "1px solid #f3f4f6", background: "#fcfdfd" }}>
              {/* Reply mode switch: Public vs Private Note */}
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsPrivateNote(false)}
                  style={{
                    padding: "4px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600,
                    cursor: "pointer", border: "1px solid",
                    background: !isPrivateNote ? "#eff6ff" : "transparent",
                    color: !isPrivateNote ? PRIMARY : "#64748b",
                    borderColor: !isPrivateNote ? "#bfdbfe" : "#cbd5e1"
                  }}
                >
                  Reply to Requester
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivateNote(true)}
                  style={{
                    padding: "4px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600,
                    cursor: "pointer", border: "1px solid", display: "inline-flex", alignItems: "center", gap: 5,
                    background: isPrivateNote ? "#fffbeb" : "transparent",
                    color: isPrivateNote ? "#b45309" : "#64748b",
                    borderColor: isPrivateNote ? "#fde68a" : "#cbd5e1"
                  }}
                >
                  <Icon d={Icons.lock} size={12} color={isPrivateNote ? "#b45309" : "#64748b"} />
                  Private Internal Note
                </button>
                <span style={{ fontSize: 11, color: "#94a3b8", marginLeft: "auto" }}>
                  {isPrivateNote ? "Only visible to staff" : "Requester will receive notification"}
                </span>
              </div>

              {/* Textarea */}
              <textarea
                rows={3}
                placeholder={isPrivateNote ? "Add an internal note for staff members..." : "Write a reply to the requester..."}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                style={{
                  width: "100%", padding: "10px 12px", borderRadius: 8,
                  border: isPrivateNote ? "1px solid #fde68a" : "1px solid #cbd5e1",
                  background: isPrivateNote ? "#fffdf5" : "#fff",
                  fontSize: 13, fontFamily: font, outline: "none", resize: "vertical"
                }}
              />

              {/* Attachments preview */}
              {replyAttachments.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {replyAttachments.map((att, i) => (
                    <span
                      key={i}
                      style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        background: "#e2e8f0", padding: "2px 8px", borderRadius: 4, fontSize: 11
                      }}
                    >
                      📎 {att.filename}
                      <button
                        type="button"
                        onClick={() => setReplyAttachments(prev => prev.filter((_, idx) => idx !== i))}
                        style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b", padding: 0 }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Actions row */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                <div>
                  <input
                    ref={replyFileRef}
                    type="file"
                    multiple
                    style={{ display: "none" }}
                    onChange={handleReplyFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => replyFileRef.current?.click()}
                    disabled={uploadingReplyAttachment}
                    style={{ ...btnGhost, height: 32, fontSize: 12, padding: "0 10px" }}
                    className="ds-btn-ghost"
                  >
                    <Icon d={Icons.paperclip} size={14} color="#64748b" />
                    <span>{uploadingReplyAttachment ? "Uploading..." : "Attach Files"}</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submittingReply || !replyText.trim()}
                  style={{
                    ...btnPrimary,
                    background: isPrivateNote ? "#d97706" : PRIMARY,
                    height: 32, padding: "0 18px", fontSize: 12.5
                  }}
                  className="ds-btn-primary"
                >
                  <Icon d={Icons.send} size={13} color="#fff" />
                  <span>{submittingReply ? "Posting..." : isPrivateNote ? "Add Note" : "Send Reply"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── CREATE TICKET MODAL ── */}
      {showCreateModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(15, 23, 42, 0.45)", zIndex: 9999,
          display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(2px)",
          padding: 20
        }}>
          <div style={{
            background: "#fff", borderRadius: 14, width: "100%", maxWidth: 540,
            boxShadow: "0 20px 40px rgba(0,0,0,0.15)", overflow: "hidden", animation: "fadeUp 0.2s ease"
          }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#111827" }}>
                Raise a Support Ticket
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#6b7280" }}
              >
                <Icon d={Icons.cancel} size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} style={{ padding: "20px 22px" }}>
              {/* Subject */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                  Subject *
                </label>
                <input
                  type="text"
                  placeholder="e.g. October Reimbursement Query / Laptop Display Issue"
                  value={createForm.subject}
                  onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })}
                  style={inputStyle}
                  required
                />
              </div>

              {/* Category & Priority Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                    Category *
                  </label>
                  <select
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                    style={{ ...selectStyle, width: "100%" }}
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                    Priority *
                  </label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                    style={{ ...selectStyle, width: "100%" }}
                  >
                    {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                  Description *
                </label>
                <textarea
                  rows={4}
                  placeholder="Provide detailed description of the issue or inquiry..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  style={{ ...inputStyle, height: "auto", padding: "10px 12px", resize: "vertical" }}
                  required
                />
              </div>

              {/* Attachments */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                  Attachments (Optional)
                </label>
                <input
                  ref={createFileRef}
                  type="file"
                  multiple
                  style={{ display: "none" }}
                  onChange={handleCreateFileChange}
                />
                <button
                  type="button"
                  onClick={() => createFileRef.current?.click()}
                  disabled={uploadingCreateAttachment}
                  style={{ ...btnGhost, fontSize: 12 }}
                  className="ds-btn-ghost"
                >
                  <Icon d={Icons.paperclip} size={14} color="#64748b" />
                  <span>{uploadingCreateAttachment ? "Uploading..." : "Attach Files / Screenshots"}</span>
                </button>

                {createForm.attachments.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {createForm.attachments.map((att, i) => (
                      <span
                        key={i}
                        style={{
                          display: "inline-flex", alignItems: "center", gap: 5,
                          background: "#f1f5f9", padding: "2px 8px", borderRadius: 4, fontSize: 11
                        }}
                      >
                        📎 {att.filename}
                        <button
                          type="button"
                          onClick={() => setCreateForm(prev => ({
                            ...prev,
                            attachments: prev.attachments.filter((_, idx) => idx !== i)
                          }))}
                          style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b", padding: 0 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Form Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={btnGhost}
                  className="ds-btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingTicket || !createForm.subject.trim() || !createForm.description.trim()}
                  style={btnPrimary}
                  className="ds-btn-primary"
                >
                  <span>{creatingTicket ? "Submitting..." : "Submit Ticket"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
