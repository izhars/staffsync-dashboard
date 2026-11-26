// src/admin/screen/ProjectManagement.js
import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import { AdminContext } from '../context/AdminContext';
import projectApi from '../api/ProjectApi';
import EmployeesApi from '../api/EmployeesApi';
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
  folder: ["M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"],
  plus: ["M12 5v14", "M5 12h14"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  edit: ["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7", "M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  check: "M20 6L9 17l-5-5",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  chat: ["M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"],
  send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"],
  paperclip: ["M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"],
  tasks: ["M9 11l3 3L22 4", "M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"],
  close: ["M18 6L6 18", "M6 6l12 12"],
  dollar: ["M12 1v22", "M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"],
};

const STATUS_TONES = {
  planning: 'slate',
  active: 'blue',
  'in-progress': 'indigo',
  'on-hold': 'amber',
  completed: 'green',
  cancelled: 'red',
};

const PRIORITY_TONES = {
  low: 'slate',
  medium: 'blue',
  high: 'amber',
  urgent: 'red',
};

// ─── Explicit Light Theme Design Tokens (Strict Light Mode) ──────────────────
const TEXT_MAIN = '#1a1d29';
const TEXT_MUTED = '#6b7280';
const TEXT_SECONDARY = '#4b5563';
const BORDER_LIGHT = '#e5e7eb';
const BG_WHITE = '#ffffff';
const BG_PAGE_LIGHT = '#f9fafb';

const lightInputStyle = {
  ...inputStyle,
  background: '#ffffff',
  color: TEXT_MAIN,
  border: `1px solid ${BORDER_LIGHT}`,
};

const lightSelectStyle = {
  ...selectStyle,
  background: '#ffffff',
  color: TEXT_MAIN,
  border: `1px solid ${BORDER_LIGHT}`,
};

const lightBtnGhost = {
  ...btnGhost,
  background: '#ffffff',
  color: TEXT_SECONDARY,
  border: `1px solid ${BORDER_LIGHT}`,
};

export default function ProjectManagement() {
  const { admin } = useContext(AdminContext);

  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Active Project for Drawer / Modal
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'tasks' | 'team' | 'chat'

  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Project form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    startDate: '',
    endDate: '',
    budget: '',
    status: 'planning',
    priority: 'medium',
    progress: 0,
    manager: '',
    tags: '',
  });

  // Project Tasks state
  const [projectTasks, setProjectTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('medium');

  // Project Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const chatBottomRef = useRef(null);
  const fileInputRef = useRef(null);

  // Add Member state
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberAllocation, setNewMemberAllocation] = useState(100);

  // Enforce clean light mode on this screen (removes any dark background bleeding from dashboard theme)
  useEffect(() => {
    const prevBg = document.body.style.backgroundColor;
    const prevColor = document.body.style.color;
    document.body.style.backgroundColor = BG_PAGE_LIGHT;
    document.body.style.color = TEXT_MAIN;
    return () => {
      document.body.style.backgroundColor = prevBg;
      document.body.style.color = prevColor;
    };
  }, []);

  const canManageProjects = useMemo(() => {
    const role = admin?.role?.toLowerCase() || '';
    return ['superadmin', 'hr_admin', 'admin', 'hr', 'manager'].includes(role);
  }, [admin]);

  // Fetch projects list
  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await projectApi.getProjects({
        limit: 100,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      const data = res?.data?.projects || res?.projects || [];
      setProjects(data);
    } catch (err) {
      console.error('Fetch projects error:', err);
      setError(err.message || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  // Fetch employees for assignment
  const fetchEmployees = useCallback(async () => {
    try {
      const res = await EmployeesApi.getAllEmployees({ limit: 200 });
      const list = res?.data?.employees || res?.employees || res?.data || [];
      setEmployees(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Fetch employees error:', err);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
    fetchEmployees();
  }, [fetchProjects, fetchEmployees]);

  // Load project-specific data when drawer opens or tab switches
  const loadProjectDetails = useCallback(async (projectId) => {
    try {
      const res = await projectApi.getProject(projectId);
      const p = res?.data || res;
      setSelectedProject(p);
    } catch (err) {
      console.error('Failed to load project details:', err);
    }
  }, []);

  const loadProjectTasks = useCallback(async (projectId) => {
    try {
      setTasksLoading(true);
      const res = await projectApi.getProjectTasks(projectId);
      setProjectTasks(res?.data || []);
    } catch (err) {
      console.error('Failed to load project tasks:', err);
    } finally {
      setTasksLoading(false);
    }
  }, []);

  const loadProjectMessages = useCallback(async (projectId) => {
    try {
      setChatLoading(true);
      const res = await projectApi.getProjectMessages(projectId);
      setChatMessages(res?.data || []);
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      console.error('Failed to load project messages:', err);
    } finally {
      setChatLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedProject?._id) return;

    if (activeTab === 'tasks') {
      loadProjectTasks(selectedProject._id);
    } else if (activeTab === 'chat') {
      loadProjectMessages(selectedProject._id);
    }
  }, [selectedProject?._id, activeTab, loadProjectTasks, loadProjectMessages]);

  // Handlers for Project actions
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.code || !formData.startDate || !formData.endDate) {
      setError('Please fill in all required fields.');
      return;
    }
    try {
      setIsSubmitting(true);
      setError(null);
      const payload = {
        name: formData.name,
        code: formData.code.toUpperCase(),
        description: formData.description,
        startDate: formData.startDate,
        endDate: formData.endDate,
        status: formData.status,
        priority: formData.priority,
        budget: {
          allocated: Number(formData.budget) || 0,
        },
        manager: formData.manager || undefined,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      };

      await projectApi.createProject(payload);
      setSuccess('Project created successfully!');
      setIsCreateModalOpen(false);
      fetchProjects();
    } catch (err) {
      console.error('Create project error:', err);
      setError(err.message || 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    if (!selectedProject?._id) return;
    try {
      setIsSubmitting(true);
      setError(null);
      const payload = {
        name: formData.name,
        description: formData.description,
        startDate: formData.startDate,
        endDate: formData.endDate,
        status: formData.status,
        priority: formData.priority,
        budget: {
          ...selectedProject.budget,
          allocated: Number(formData.budget) || 0,
        },
        progress: Number(formData.progress) || 0,
        manager: formData.manager || undefined,
      };

      const res = await projectApi.updateProject(selectedProject._id, payload);
      setSuccess('Project updated successfully!');
      setIsEditModalOpen(false);
      setSelectedProject(res?.data || res);
      fetchProjects();
    } catch (err) {
      console.error('Update project error:', err);
      setError(err.message || 'Failed to update project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (!window.confirm('Are you sure you want to cancel and delete this project?')) return;
    try {
      await projectApi.deleteProject(projectId);
      setSuccess('Project removed successfully');
      setSelectedProject(null);
      fetchProjects();
    } catch (err) {
      setError(err.message || 'Failed to delete project');
    }
  };

  const handleUpdateProgress = async (newProgress) => {
    if (!selectedProject?._id) return;
    try {
      await projectApi.updateProgress(selectedProject._id, { progress: newProgress });
      setSelectedProject(prev => ({ ...prev, progress: newProgress }));
      setProjects(prev => prev.map(p => p._id === selectedProject._id ? { ...p, progress: newProgress } : p));
    } catch (err) {
      console.error('Progress update error:', err);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !selectedProject?._id) return;
    try {
      const payload = {
        title: newTaskTitle.trim(),
        assignee: newTaskAssignee || undefined,
        dueDate: newTaskDueDate || undefined,
        priority: newTaskPriority,
      };
      const res = await projectApi.createProjectTask(selectedProject._id, payload);
      setProjectTasks(prev => [...prev, res.data]);
      setNewTaskTitle('');
      setNewTaskDueDate('');
    } catch (err) {
      setError(err.message || 'Failed to create task');
    }
  };

  const handleToggleTask = async (task) => {
    try {
      const nextStatus = task.status === 'completed' ? 'in-progress' : 'completed';
      const res = await projectApi.updateProjectTask(selectedProject._id, task._id, { status: nextStatus });
      setProjectTasks(prev => prev.map(t => t._id === task._id ? res.data : t));
    } catch (err) {
      console.error('Toggle task error:', err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await projectApi.deleteProjectTask(selectedProject._id, taskId);
      setProjectTasks(prev => prev.filter(t => t._id !== taskId));
    } catch (err) {
      setError(err.message || 'Failed to delete task');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedProject?._id || sendingMessage) return;
    try {
      setSendingMessage(true);
      const res = await projectApi.sendProjectMessage(selectedProject._id, { text: messageText.trim() });
      setChatMessages(prev => [...prev, res.data]);
      setMessageText('');
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProject?._id) return;
    try {
      setUploadingAttachment(true);
      const uploadRes = await projectApi.uploadAttachment(file);
      const attachmentUrl = uploadRes?.data?.url || uploadRes?.url;

      if (attachmentUrl) {
        const res = await projectApi.sendProjectMessage(selectedProject._id, {
          text: `Shared a file: ${file.name}`,
          attachments: [{
            name: file.name,
            url: attachmentUrl,
            type: file.type.startsWith('image/') ? 'image' : 'file',
            size: file.size,
          }],
        });
        setChatMessages(prev => [...prev, res.data]);
      }
    } catch (err) {
      setError(err.message || 'File upload failed');
    } finally {
      setUploadingAttachment(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberId || !selectedProject?._id) return;
    try {
      await projectApi.assignTeamMember(selectedProject._id, {
        employeeId: newMemberId,
        allocation: Number(newMemberAllocation) || 100,
      });
      setSuccess('Team member assigned successfully');
      setNewMemberId('');
      loadProjectDetails(selectedProject._id);
      fetchProjects();
    } catch (err) {
      setError(err.message || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Remove this member from the project?')) return;
    try {
      await projectApi.removeTeamMember(selectedProject._id, memberId);
      setSuccess('Member removed');
      loadProjectDetails(selectedProject._id);
      fetchProjects();
    } catch (err) {
      setError(err.message || 'Failed to remove member');
    }
  };

  const handleOpenProjectDrawer = (p) => {
    setSelectedProject(p);
    setActiveTab('overview');
    loadProjectDetails(p._id);
  };

  const handleOpenEditModal = (p) => {
    setFormData({
      name: p.name || '',
      code: p.code || '',
      description: p.description || '',
      startDate: p.startDate ? p.startDate.split('T')[0] : '',
      endDate: p.endDate ? p.endDate.split('T')[0] : '',
      budget: p.budget?.allocated || '',
      status: p.status || 'planning',
      priority: p.priority || 'medium',
      progress: p.progress || 0,
      manager: p.manager?._id || p.manager || '',
      tags: p.tags?.join(', ') || '',
    });
    setSelectedProject(p);
    setIsEditModalOpen(true);
  };

  // Metrics
  const metrics = useMemo(() => {
    const total = projects.length;
    const active = projects.filter(p => ['active', 'in-progress'].includes(p.status)).length;
    const completed = projects.filter(p => p.status === 'completed').length;
    const planning = projects.filter(p => p.status === 'planning').length;
    return { total, active, completed, planning };
  }, [projects]);

  return (
    <div className="ds-root" style={{ minHeight: '100vh', background: BG_PAGE_LIGHT, color: TEXT_MAIN, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky Top Bar ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: BG_PAGE_LIGHT,
          padding: '12px 16px 0',
        }}
      >
        <div
          style={{
            background: BG_WHITE,
            border: `1px solid ${BORDER_LIGHT}`,
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <IconChip tone="blue" size={32}>
              <Icon d={Icons.folder} size={16} color={COLORS.blue.text} />
            </IconChip>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: TEXT_MAIN }}>Project Management</div>
              <div style={{ fontSize: 12, color: TEXT_MUTED }}>
                Manage team assignments, milestones, progress updates, and project chat
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Badge tone="blue" dot>{projects.length} Projects</Badge>
            <button onClick={fetchProjects} style={lightBtnGhost} title="Refresh">
              <Icon d={Icons.refresh} size={14} />
              Refresh
            </button>
            {canManageProjects && (
              <button
                onClick={() => {
                  setFormData({
                    name: '', code: '', description: '', startDate: '', endDate: '',
                    budget: '', status: 'planning', priority: 'medium', progress: 0, manager: '', tags: ''
                  });
                  setIsCreateModalOpen(true);
                }}
                style={btnPrimary}
              >
                <Icon d={Icons.plus} size={14} color="#fff" />
                Create Project
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ padding: '20px 16px 48px', maxWidth: '1400px', margin: '0 auto' }}>
        {/* Notifications */}
        {error && (
          <div style={{ padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', color: '#991B1B', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{error}</span>
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#991B1B' }}>✕</button>
          </div>
        )}
        {success && (
          <div style={{ padding: '12px 16px', background: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '8px', color: '#166534', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{success}</span>
            <button onClick={() => setSuccess(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#166534' }}>✕</button>
          </div>
        )}

        {/* Stat Metric Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <Card style={{ padding: '18px', background: BG_WHITE, border: `1px solid ${BORDER_LIGHT}` }}>
            <div style={{ color: TEXT_MUTED, fontSize: '13px', fontWeight: '500' }}>Total Projects</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: TEXT_MAIN, marginTop: '4px' }}>{metrics.total}</div>
          </Card>
          <Card style={{ padding: '18px', background: BG_WHITE, border: `1px solid ${BORDER_LIGHT}` }}>
            <div style={{ color: TEXT_MUTED, fontSize: '13px', fontWeight: '500' }}>Active & In-Progress</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#2563EB', marginTop: '4px' }}>{metrics.active}</div>
          </Card>
          <Card style={{ padding: '18px', background: BG_WHITE, border: `1px solid ${BORDER_LIGHT}` }}>
            <div style={{ color: TEXT_MUTED, fontSize: '13px', fontWeight: '500' }}>Planning</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#D97706', marginTop: '4px' }}>{metrics.planning}</div>
          </Card>
          <Card style={{ padding: '18px', background: BG_WHITE, border: `1px solid ${BORDER_LIGHT}` }}>
            <div style={{ color: TEXT_MUTED, fontSize: '13px', fontWeight: '500' }}>Completed</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#16A34A', marginTop: '4px' }}>{metrics.completed}</div>
          </Card>
        </div>

        {/* Search & Filter Bar */}
        <Card style={{ padding: '16px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', background: BG_WHITE, border: `1px solid ${BORDER_LIGHT}` }}>
          <div style={{ flex: '1', minWidth: '240px' }}>
            <input
              type="text"
              placeholder="Search by project name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={lightInputStyle}
            />
          </div>
          <div style={{ minWidth: '180px' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={lightSelectStyle}
            >
              <option value="">All Statuses</option>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="in-progress">In Progress</option>
              <option value="on-hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </Card>

        {/* Projects Grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <Spinner size={36} />
          </div>
        ) : projects.length === 0 ? (
          <Card style={{ padding: '48px', textAlign: 'center', color: TEXT_MUTED, background: BG_WHITE, border: `1px solid ${BORDER_LIGHT}` }}>
            <Icon d={Icons.folder} size={48} color="#9CA3AF" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: TEXT_MAIN, margin: '0 0 6px' }}>No Projects Found</h3>
            <p style={{ margin: 0, fontSize: '14px', color: TEXT_MUTED }}>Create your first project or adjust search filters.</p>
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
            {projects.map((p) => {
              const prog = p.progress || 0;
              const managerName = p.manager ? `${p.manager.firstName || ''} ${p.manager.lastName || ''}`.trim() : 'Unassigned';

              return (
                <Card
                  key={p._id}
                  style={{
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    borderRadius: '12px',
                    border: `1px solid ${BORDER_LIGHT}`,
                    background: BG_WHITE,
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    cursor: 'pointer'
                  }}
                  onClick={() => handleOpenProjectDrawer(p)}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', padding: '4px 8px', borderRadius: '4px', background: '#EFF6FF', color: '#1D4ED8', fontFamily: mono }}>
                        {p.code}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <Badge tone={STATUS_TONES[p.status] || 'slate'}>{p.status}</Badge>
                        <Badge tone={PRIORITY_TONES[p.priority] || 'blue'}>{p.priority || 'medium'}</Badge>
                      </div>
                    </div>

                    <h3 style={{ fontSize: '17px', fontWeight: '600', color: TEXT_MAIN, margin: '0 0 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </h3>
                    <p style={{ fontSize: '13px', color: TEXT_MUTED, margin: '0 0 16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '36px' }}>
                      {p.description || 'No description provided.'}
                    </p>

                    {/* Progress Bar */}
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                        <span style={{ color: TEXT_MUTED }}>Progress</span>
                        <span style={{ fontWeight: '600', color: TEXT_MAIN }}>{prog}%</span>
                      </div>
                      <div style={{ width: '100%', height: '7px', background: '#E5E7EB', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${prog}%`, height: '100%', background: prog === 100 ? '#10B981' : '#3B82F6', transition: 'width 0.3s ease' }} />
                      </div>
                    </div>

                    {/* Manager and Team info */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: TEXT_MUTED, marginBottom: '14px', paddingTop: '10px', borderTop: '1px solid #F3F4F6' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Icon d={Icons.users} size={14} color="#6B7280" />
                        <span style={{ color: TEXT_SECONDARY }}>{managerName}</span>
                      </div>
                      <span style={{ color: TEXT_MUTED }}>{p.teamMembers?.length || 0} Members</span>
                    </div>
                  </div>

                  {/* Footer dates & actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #F3F4F6' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: TEXT_MUTED }}>
                      <Icon d={Icons.calendar} size={14} color="#6B7280" />
                      <span>{p.endDate ? new Date(p.endDate).toLocaleDateString() : 'No deadline'}</span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleOpenProjectDrawer(p)}
                        style={{ padding: '6px 10px', borderRadius: '6px', border: `1px solid ${BORDER_LIGHT}`, background: '#F9FAFB', color: TEXT_MAIN, cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="View & Chat"
                      >
                        <Icon d={Icons.eye} size={14} color={TEXT_SECONDARY} /> View
                      </button>
                      {canManageProjects && (
                        <button
                          onClick={() => handleOpenEditModal(p)}
                          style={{ padding: '6px 10px', borderRadius: '6px', border: `1px solid ${BORDER_LIGHT}`, background: '#F9FAFB', color: TEXT_MAIN, cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Edit"
                        >
                          <Icon d={Icons.edit} size={14} color={TEXT_SECONDARY} />
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* 🚀 PROJECT DETAILS DRAWER */}
      {selectedProject && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', maxWidth: '780px', height: '100%', background: BG_WHITE, color: TEXT_MAIN, display: 'flex', flexDirection: 'column', boxShadow: '-4px 0 24px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
            
            {/* Drawer Header */}
            <div style={{ padding: '20px 24px', borderBottom: `1px solid ${BORDER_LIGHT}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F9FAFB' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 6px', borderRadius: '4px', background: '#EFF6FF', color: '#1D4ED8', fontFamily: mono }}>
                    {selectedProject.code}
                  </span>
                  <Badge tone={STATUS_TONES[selectedProject.status] || 'blue'}>{selectedProject.status}</Badge>
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: '700', color: TEXT_MAIN, margin: 0 }}>
                  {selectedProject.name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px', borderRadius: '6px', color: '#6B7280' }}
              >
                <Icon d={Icons.close} size={20} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', borderBottom: `1px solid ${BORDER_LIGHT}`, padding: '0 24px', gap: '24px', background: BG_WHITE }}>
              {[
                { id: 'overview', label: 'Overview & Progress', icon: Icons.folder },
                { id: 'tasks', label: 'Tasks & Milestones', icon: Icons.tasks },
                { id: 'team', label: 'Team Members', icon: Icons.users },
                { id: 'chat', label: 'Project Chat', icon: Icons.chat },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '14px 0',
                    border: 'none',
                    background: 'none',
                    borderBottom: activeTab === tab.id ? '2px solid #2563EB' : '2px solid transparent',
                    color: activeTab === tab.id ? '#2563EB' : '#6B7280',
                    fontWeight: activeTab === tab.id ? '600' : '500',
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Icon d={tab.icon} size={16} />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Drawer Body Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', background: BG_WHITE, color: TEXT_MAIN }}>
              
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div>
                  <div style={{ marginBottom: '24px' }}>
                    <h4 style={{ fontSize: '13px', fontWeight: '600', color: TEXT_MUTED, textTransform: 'uppercase', marginBottom: '8px' }}>Description</h4>
                    <p style={{ fontSize: '14px', color: TEXT_MAIN, lineHeight: '1.6', background: '#F9FAFB', padding: '16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}` }}>
                      {selectedProject.description || 'No description entered.'}
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '24px' }}>
                    <div style={{ padding: '16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, background: BG_WHITE }}>
                      <div style={{ color: TEXT_MUTED, fontSize: '12px' }}>Start Date</div>
                      <div style={{ fontWeight: '600', color: TEXT_MAIN, marginTop: '4px' }}>{selectedProject.startDate ? new Date(selectedProject.startDate).toLocaleDateString() : 'N/A'}</div>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, background: BG_WHITE }}>
                      <div style={{ color: TEXT_MUTED, fontSize: '12px' }}>End Date (Deadline)</div>
                      <div style={{ fontWeight: '600', color: TEXT_MAIN, marginTop: '4px' }}>{selectedProject.endDate ? new Date(selectedProject.endDate).toLocaleDateString() : 'N/A'}</div>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, background: BG_WHITE }}>
                      <div style={{ color: TEXT_MUTED, fontSize: '12px' }}>Allocated Budget</div>
                      <div style={{ fontWeight: '600', color: TEXT_MAIN, marginTop: '4px' }}>₹{selectedProject.budget?.allocated?.toLocaleString() || 0}</div>
                    </div>
                    <div style={{ padding: '16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, background: BG_WHITE }}>
                      <div style={{ color: TEXT_MUTED, fontSize: '12px' }}>Project Manager</div>
                      <div style={{ fontWeight: '600', color: TEXT_MAIN, marginTop: '4px' }}>
                        {selectedProject.manager ? `${selectedProject.manager.firstName || ''} ${selectedProject.manager.lastName || ''}` : 'Unassigned'}
                      </div>
                    </div>
                  </div>

                  {/* Live Progress Slider */}
                  <div style={{ padding: '20px', borderRadius: '8px', background: '#F8FAFC', border: '1px solid #E2E8F0', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <span style={{ fontWeight: '600', fontSize: '14px', color: TEXT_MAIN }}>Update Completion Progress</span>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: '#2563EB' }}>{selectedProject.progress || 0}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={selectedProject.progress || 0}
                      onChange={(e) => handleUpdateProgress(Number(e.target.value))}
                      style={{ width: '100%', cursor: 'pointer' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748B', marginTop: '6px' }}>
                      <span>0% (Not Started)</span>
                      <span>50% (Halfway)</span>
                      <span>100% (Completed)</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button onClick={() => handleOpenEditModal(selectedProject)} style={btnPrimary}>
                      <Icon d={Icons.edit} size={15} /> Edit Project Info
                    </button>
                    {canManageProjects && (
                      <button onClick={() => handleDeleteProject(selectedProject._id)} style={{ ...lightBtnGhost, color: '#DC2626', borderColor: '#FCA5A5' }}>
                        <Icon d={Icons.trash} size={15} /> Cancel Project
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: TASKS */}
              {activeTab === 'tasks' && (
                <div>
                  <form onSubmit={handleCreateTask} style={{ padding: '16px', background: '#F9FAFB', borderRadius: '8px', marginBottom: '20px', border: `1px solid ${BORDER_LIGHT}` }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: '600', color: TEXT_MAIN }}>Add Task / Milestone</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                      <input
                        type="text"
                        placeholder="Task title..."
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        style={lightInputStyle}
                        required
                      />
                      <select
                        value={newTaskAssignee}
                        onChange={(e) => setNewTaskAssignee(e.target.value)}
                        style={lightSelectStyle}
                        required
                      >
                        <option value="">Assignee...</option>
                        {employees.map(emp => (
                          <option key={emp._id} value={emp._id}>
                            {emp.firstName} {emp.lastName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px' }}>
                      <input
                        type="date"
                        value={newTaskDueDate}
                        onChange={(e) => setNewTaskDueDate(e.target.value)}
                        style={lightInputStyle}
                      />
                      <select
                        value={newTaskPriority}
                        onChange={(e) => setNewTaskPriority(e.target.value)}
                        style={lightSelectStyle}
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority</option>
                        <option value="urgent">Urgent</option>
                      </select>
                      <button type="submit" style={btnPrimary}>Add Task</button>
                    </div>
                  </form>

                  {tasksLoading ? (
                    <div style={{ textAlign: 'center', padding: '30px' }}><Spinner size={28} /></div>
                  ) : projectTasks.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: TEXT_MUTED }}>No tasks assigned yet.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {projectTasks.map(t => (
                        <div key={t._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, background: t.status === 'completed' ? '#F0FDF4' : BG_WHITE }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <input
                              type="checkbox"
                              checked={t.status === 'completed'}
                              onChange={() => handleToggleTask(t)}
                              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                            />
                            <div>
                              <div style={{ fontWeight: '500', fontSize: '14px', textDecoration: t.status === 'completed' ? 'line-through' : 'none', color: t.status === 'completed' ? '#6B7280' : TEXT_MAIN }}>
                                {t.title}
                              </div>
                              <div style={{ fontSize: '12px', color: TEXT_MUTED, marginTop: '2px' }}>
                                Assigned to: {t.assignee ? `${t.assignee.firstName || ''} ${t.assignee.lastName || ''}` : 'Unassigned'} • Due: {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No date'}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Badge tone={t.status === 'completed' ? 'green' : (PRIORITY_TONES[t.priority] || 'blue')}>
                              {t.status === 'completed' ? 'Completed' : t.priority}
                            </Badge>
                            {canManageProjects && (
                              <button
                                onClick={() => handleDeleteTask(t._id)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  color: '#DC2626',
                                  padding: '4px',
                                  display: 'flex',
                                  alignItems: 'center'
                                }}
                                title="Delete Task"
                              >
                                <Icon d={Icons.trash} size={15} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: TEAM MEMBERS */}
              {activeTab === 'team' && (
                <div>
                  <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                    <select
                      value={newMemberId}
                      onChange={(e) => setNewMemberId(e.target.value)}
                      style={{ ...lightSelectStyle, flex: 2 }}
                      required
                    >
                      <option value="">Select Employee to Add...</option>
                      {employees.map(emp => (
                        <option key={emp._id} value={emp._id}>
                          {emp.firstName} {emp.lastName} ({emp.email})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder="Allocation %"
                      value={newMemberAllocation}
                      onChange={(e) => setNewMemberAllocation(e.target.value)}
                      style={{ ...lightInputStyle, width: '120px' }}
                      min="10"
                      max="100"
                    />
                    <button type="submit" style={btnPrimary}>Assign Member</button>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {selectedProject.teamMembers?.map(m => {
                      const emp = m.employee;
                      if (!emp) return null;
                      return (
                        <div key={m._id || emp._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, background: BG_WHITE }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#E0E7FF', color: '#3730A3', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600' }}>
                              {(emp.firstName?.[0] || 'U').toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: '600', fontSize: '14px', color: TEXT_MAIN }}>{emp.firstName} {emp.lastName}</div>
                              <div style={{ fontSize: '12px', color: TEXT_MUTED }}>{emp.email} • {m.allocation || 100}% allocation</div>
                            </div>
                          </div>
                          {canManageProjects && (
                            <button
                              onClick={() => handleRemoveMember(m._id)}
                              style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', padding: '6px' }}
                              title="Remove"
                            >
                              <Icon d={Icons.trash} size={16} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: PROJECT CHAT */}
              {activeTab === 'chat' && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '520px' }}>
                  {/* Messages Area */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: '12px', background: '#F9FAFB', borderRadius: '8px', border: `1px solid ${BORDER_LIGHT}`, marginBottom: '16px' }}>
                    {chatLoading ? (
                      <div style={{ textAlign: 'center', padding: '30px' }}><Spinner size={28} /></div>
                    ) : chatMessages.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '60px 20px', color: '#9CA3AF' }}>
                        <Icon d={Icons.chat} size={36} color="#D1D5DB" style={{ margin: '0 auto 10px' }} />
                        <p style={{ margin: 0, fontSize: '14px', color: TEXT_MUTED }}>No messages yet. Start the project conversation!</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {chatMessages.map(msg => {
                          const isMe = msg.sender?._id === admin?._id || msg.sender === admin?._id;
                          const senderName = msg.sender ? `${msg.sender.firstName || ''} ${msg.sender.lastName || ''}`.trim() : 'Unknown';

                          return (
                            <div
                              key={msg._id}
                              style={{
                                alignSelf: isMe ? 'flex-end' : 'flex-start',
                                maxWidth: '75%',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: isMe ? 'flex-end' : 'flex-start',
                              }}
                            >
                              {!isMe && (
                                <span style={{ fontSize: '11px', color: TEXT_MUTED, marginBottom: '2px', fontWeight: '600' }}>
                                  {senderName}
                                </span>
                              )}
                              <div
                                style={{
                                  padding: '10px 14px',
                                  borderRadius: isMe ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                                  background: isMe ? '#2563EB' : BG_WHITE,
                                  color: isMe ? '#FFFFFF' : '#1F2937',
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                                  border: isMe ? 'none' : `1px solid ${BORDER_LIGHT}`,
                                  fontSize: '14px',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {msg.text}

                                {msg.attachments?.map((att, i) => (
                                  <div key={i} style={{ marginTop: '8px' }}>
                                    {att.type === 'image' ? (
                                      <a href={att.url} target="_blank" rel="noreferrer">
                                        <img src={att.url} alt={att.name} style={{ maxWidth: '200px', maxHeight: '160px', borderRadius: '8px', objectFit: 'cover' }} />
                                      </a>
                                    ) : (
                                      <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          color: isMe ? '#FFFFFF' : '#2563EB',
                                          textDecoration: 'underline',
                                          fontSize: '12px'
                                        }}
                                      >
                                        <Icon d={Icons.paperclip} size={14} />
                                        {att.name || 'Attachment'}
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                              <span style={{ fontSize: '10px', color: '#9CA3AF', marginTop: '3px' }}>
                                {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                              </span>
                            </div>
                          );
                        })}
                        <div ref={chatBottomRef} />
                      </div>
                    )}
                  </div>

                  {/* Message Input Bar */}
                  <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="file"
                      ref={fileInputRef}
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingAttachment}
                      style={{ ...lightBtnGhost, padding: '10px 12px' }}
                      title="Attach file"
                    >
                      {uploadingAttachment ? <Spinner size={16} /> : <Icon d={Icons.paperclip} size={18} />}
                    </button>
                    <input
                      type="text"
                      placeholder="Type your message to project members..."
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      style={{ ...lightInputStyle, flex: 1 }}
                    />
                    <button
                      type="submit"
                      disabled={sendingMessage || !messageText.trim()}
                      style={{ ...btnPrimary, padding: '10px 16px' }}
                    >
                      {sendingMessage ? <Spinner size={16} /> : <Icon d={Icons.send} size={16} />}
                    </button>
                  </form>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* 📝 CREATE PROJECT MODAL */}
      {isCreateModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: BG_WHITE, color: TEXT_MAIN, borderRadius: '12px', width: '90%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', border: `1px solid ${BORDER_LIGHT}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: TEXT_MAIN, margin: 0 }}>Create New Project</h2>
              <button onClick={() => setIsCreateModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: TEXT_MUTED }}>✕</button>
            </div>

            <form onSubmit={handleCreateProject}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Project Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={lightInputStyle}
                    placeholder="e.g. Website Redesign"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Project Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    style={lightInputStyle}
                    placeholder="e.g. WEB-2026"
                  />
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Description</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ ...lightInputStyle, resize: 'vertical' }}
                  placeholder="Outline objectives, deliverables, and scope..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Start Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    style={lightInputStyle}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>End Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    style={lightInputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Manager</label>
                  <select
                    value={formData.manager}
                    onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
                    style={lightSelectStyle}
                  >
                    <option value="">Select Project Manager...</option>
                    {employees.map(emp => (
                      <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Allocated Budget (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    style={lightInputStyle}
                    placeholder="0"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    style={lightSelectStyle}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Initial Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={lightSelectStyle}
                  >
                    <option value="planning">Planning</option>
                    <option value="active">Active</option>
                    <option value="in-progress">In Progress</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" onClick={() => setIsCreateModalOpen(false)} style={lightBtnGhost}>Cancel</button>
                <button type="submit" disabled={isSubmitting} style={btnPrimary}>
                  {isSubmitting ? <Spinner size={16} /> : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ✏️ EDIT PROJECT MODAL */}
      {isEditModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: BG_WHITE, color: TEXT_MAIN, borderRadius: '12px', width: '90%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', border: `1px solid ${BORDER_LIGHT}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '700', color: TEXT_MAIN, margin: 0 }}>Edit Project Details</h2>
              <button onClick={() => setIsEditModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: TEXT_MUTED }}>✕</button>
            </div>

            <form onSubmit={handleUpdateProject}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Project Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={lightInputStyle}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Description</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ ...lightInputStyle, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Start Date</label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    style={lightInputStyle}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>End Date</label>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    style={lightInputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={lightSelectStyle}
                  >
                    <option value="planning">Planning</option>
                    <option value="active">Active</option>
                    <option value="in-progress">In Progress</option>
                    <option value="on-hold">On Hold</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    style={lightSelectStyle}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Allocated Budget (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    style={lightInputStyle}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '500', color: TEXT_MAIN }}>Progress (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.progress}
                    onChange={(e) => setFormData({ ...formData, progress: e.target.value })}
                    style={lightInputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" onClick={() => setIsEditModalOpen(false)} style={lightBtnGhost}>Cancel</button>
                <button type="submit" disabled={isSubmitting} style={btnPrimary}>
                  {isSubmitting ? <Spinner size={16} /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
