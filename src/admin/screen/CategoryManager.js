// src/components/CategoryManager.js
import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { AdminContext } from '../context/AdminContext';
import Sidebar from '../component/Sidebar';
import Navbar from '../component/Navbar';
import CategoryApiService from '../api/CategoryApiService';

const CategoryManager = () => {
  const { isDarkMode } = useTheme();
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const navigate = useNavigate();

  // Category states
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterApproval, setFilterApproval] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    maxAmount: '',
    requiresApproval: true,
  });

  // UI states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Theme colors
  const themeColors = {
    background: isDarkMode ? "#0f172a" : "#f8f9fa",
    cardBg: isDarkMode ? "#1e293b" : "white",
    textPrimary: isDarkMode ? "#e2e8f0" : "#1e293b",
    textSecondary: isDarkMode ? "#94a3b8" : "#64748b",
    border: isDarkMode ? "#334155" : "#e2e8f0",
    accent: isDarkMode ? "#3b82f6" : "#2563eb",
    success: isDarkMode ? "#10b981" : "#16a34a",
    danger: isDarkMode ? "#ef4444" : "#dc2626",
    warning: isDarkMode ? "#f59e0b" : "#d97706",
    inputBg: isDarkMode ? "#334155" : "#f9fafb",
    inputBorder: isDarkMode ? "#475569" : "#d1d5db",
  };

  const sidebarWidth = sidebarCollapsed ? "80px" : "280px";

  // Check if user is admin or HR
  const isAdminOrHR = admin && (admin.role === 'admin' || admin.role === 'hr');

  // Memoized fetch function with pagination and filters
  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);

      const params = {
        page: currentPage,
        limit: limit,
      };

      if (searchTerm.trim()) {
        params.search = searchTerm.trim();
      }

      if (filterApproval !== 'all') {
        params.requiresApproval = filterApproval === 'required';
      }

      const response = await CategoryApiService.getExpenseCategories(params);

      let categoriesData = [];
      if (response?.success) {
        if (Array.isArray(response.data)) {
          categoriesData = response.data;
          setTotalItems(categoriesData.length);
          setTotalPages(1);
        } else {
          categoriesData = response.data?.data || response.data || [];
          setTotalItems(response.total || categoriesData.length);
          setTotalPages(Math.ceil((response.total || categoriesData.length) / limit));
        }
      }

      setCategories(categoriesData);
    } catch (error) {
      console.error("Failed to fetch categories:", error);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filterApproval, currentPage]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Handle search
  const handleSearch = () => {
    setCurrentPage(1);
    fetchCategories();
  };

  // Handle reset filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterApproval('all');
    setCurrentPage(1);
  };

  // Handle create category
  const handleCreateCategory = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert('Category name is required');
      return;
    }

    setIsCreating(true);

    try {
      const categoryData = {
        ...formData,
        maxAmount: parseFloat(formData.maxAmount) || 0,
      };

      const response = await CategoryApiService.createExpenseCategory(categoryData);

      if (response.success) {
        // Refresh categories list
        fetchCategories();

        // Reset form and close modal
        resetForm();
        setShowModal(false);
        alert('Category created successfully!');
      } else {
        alert('Failed to create category: ' + (response.message || 'Unknown error'));
      }
    } catch (error) {
      console.error("Failed to create category:", error);
      alert('Failed to create category: ' + (error.message || 'Unknown error'));
    } finally {
      setIsCreating(false);
    }
  };

  // Handle edit category
  const handleEditCategory = async (e) => {
    e.preventDefault();

    if (!selectedCategory) return;

    setIsUpdating(true);

    try {
      const categoryData = {
        ...formData,
        maxAmount: parseFloat(formData.maxAmount) || 0,
      };

      const response = await CategoryApiService.updateExpenseCategory(selectedCategory._id, categoryData);

      if (response.success) {
        // Refresh categories list
        fetchCategories();

        // Close modal
        setShowEditModal(false);
        setSelectedCategory(null);
        resetForm();
        alert('Category updated successfully!');
      } else {
        alert('Failed to update category: ' + (response.message || 'Unknown error'));
      }
    } catch (error) {
      console.error("Failed to update category:", error);
      alert('Failed to update category: ' + (error.message || 'Unknown error'));
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle delete category
  const handleDeleteCategory = async () => {
    if (!selectedCategory) return;

    setIsDeleting(true);

    try {
      const response = await CategoryApiService.deleteExpenseCategory(selectedCategory._id);

      if (response.success) {
        // Refresh categories list
        fetchCategories();

        // Close modal
        setShowDeleteModal(false);
        setSelectedCategory(null);
        alert('Category deactivated successfully!');
      } else {
        alert('Failed to deactivate category: ' + (response.message || 'Unknown error'));
      }
    } catch (error) {
      console.error("Failed to deactivate category:", error);
      alert('Failed to deactivate category: ' + (error.message || 'Unknown error'));
    } finally {
      setIsDeleting(false);
    }
  };

  // Open edit modal with category data
  const openEditModal = (category) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      maxAmount: category.maxAmount || '',
      requiresApproval: category.requiresApproval !== false,
    });
    setShowEditModal(true);
  };

  // Open delete confirmation modal
  const openDeleteModal = (category) => {
    setSelectedCategory(category);
    setShowDeleteModal(true);
  };

  // Reset form function
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      maxAmount: '',
      requiresApproval: true,
    });
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Sidebar toggle handler
  const handleMenuToggle = useCallback(() => {
    setSidebarCollapsed(prev => !prev);
  }, []);

  // Handle modal close
  const handleModalClose = () => {
    setShowModal(false);
    resetForm();
  };

  // Handle edit modal close
  const handleEditModalClose = () => {
    setShowEditModal(false);
    setSelectedCategory(null);
    resetForm();
  };

  // Handle delete modal close
  const handleDeleteModalClose = () => {
    setShowDeleteModal(false);
    setSelectedCategory(null);
  };

  // Loading state only for content
  if (adminLoading) {
    return (
      <div style={{
        padding: '50px',
        textAlign: 'center',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: themeColors.background,
        color: themeColors.textSecondary
      }}>
        <div style={{ fontSize: '18px' }}>
          Loading admin data...
        </div>
      </div>
    );
  }

  // Render main content only
  const renderMainContent = () => {
    if (loading) {
      return (
        <div style={{
          padding: '50px',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '300px',
          backgroundColor: themeColors.background,
          color: themeColors.textSecondary
        }}>
          <div style={{ fontSize: '18px' }}>
            Loading categories...
          </div>
        </div>
      );
    }

    return (
      <main style={{
        flex: 1,
        overflow: 'auto',
        padding: '30px',
        paddingTop: '94px',
      }}>
        {/* Header Card */}
        <div style={{
          background: themeColors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          border: `1px solid ${themeColors.border}`,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div>
              <h1 style={{
                fontSize: '28px',
                fontWeight: '700',
                color: themeColors.textPrimary,
                margin: 0
              }}>
                Expense Categories
              </h1>
              <div style={{
                display: 'inline-block',
                background: themeColors.accent + '20',
                color: themeColors.accent,
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: '500',
                border: `1px solid ${themeColors.accent}`
              }}>
                Total: {totalItems}
              </div>
            </div>

            {isAdminOrHR && (
              <button
                onClick={() => setShowModal(true)}
                style={{
                  backgroundColor: themeColors.accent,
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = isDarkMode ? '#2563eb' : '#1d4ed8';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = themeColors.accent;
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 4v16m8-8H4" />
                </svg>
                Add New Category
              </button>
            )}
          </div>

          {/* Search and Filter Section */}
          <div style={{
            marginTop: '24px',
            paddingTop: '24px',
            borderTop: `1px solid ${themeColors.border}`
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '16px',
              marginBottom: '16px'
            }}>
              {/* Search Input */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: themeColors.textPrimary
                }}>
                  Search Categories
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      border: `1px solid ${themeColors.inputBorder}`,
                      borderRadius: '8px',
                      background: themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '14px'
                    }}
                    placeholder="Search by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <button
                    onClick={handleSearch}
                    style={{
                      backgroundColor: themeColors.accent,
                      color: 'white',
                      border: 'none',
                      padding: '10px 20px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Search
                  </button>
                </div>
              </div>

              {/* Filter by Approval */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: themeColors.textPrimary
                }}>
                  Filter by Approval
                </label>
                <select
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    border: `1px solid ${themeColors.inputBorder}`,
                    borderRadius: '8px',
                    background: themeColors.inputBg,
                    color: themeColors.textPrimary,
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                  value={filterApproval}
                  onChange={(e) => setFilterApproval(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  <option value="required">Requires Approval</option>
                  <option value="not-required">No Approval Required</option>
                </select>
              </div>
            </div>

            {/* Reset Filters Button */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={handleResetFilters}
                style={{
                  backgroundColor: 'transparent',
                  color: themeColors.textSecondary,
                  border: `1px solid ${themeColors.border}`,
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = themeColors.border;
                  e.currentTarget.style.color = themeColors.textPrimary;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = themeColors.textSecondary;
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* Categories Grid */}
        <div style={{
          background: themeColors.cardBg,
          padding: '24px',
          borderRadius: '12px',
          border: `1px solid ${themeColors.border}`,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          {/* Section Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: '24px',
            paddingBottom: '16px',
            borderBottom: `1px solid ${themeColors.border}`
          }}>
            <div style={{
              background: '#dbeafe',
              padding: '8px',
              borderRadius: '8px',
              marginRight: '12px'
            }}>
              <span style={{ fontSize: '20px' }}>📁</span>
            </div>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '600',
              color: themeColors.textPrimary,
              margin: 0
            }}>
              All Categories ({totalItems})
            </h3>
          </div>

          {/* Empty State */}
          {categories.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 40px',
              color: themeColors.textSecondary
            }}>
              <div style={{
                fontSize: '64px',
                marginBottom: '24px',
                opacity: 0.5
              }}>📁</div>
              <h3 style={{
                fontSize: '20px',
                color: themeColors.textPrimary,
                marginBottom: '8px'
              }}>
                No categories found
              </h3>
              <p style={{ fontSize: '16px', margin: 0 }}>
                {searchTerm || filterApproval !== 'all'
                  ? 'Try adjusting your search or filters'
                  : isAdminOrHR
                    ? 'Create your first expense category to get started'
                    : 'No categories available'}
              </p>
            </div>
          ) : (
            <>
              {/* Categories Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '20px'
              }}>
                {categories.map((category) => (
                  <div
                    key={category._id}
                    style={{
                      background: themeColors.background,
                      padding: '24px',
                      borderRadius: '12px',
                      border: `1px solid ${themeColors.border}`,
                      transition: 'all 0.3s ease',
                      cursor: 'pointer',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '16px'
                    }}>
                      <h4 style={{
                        fontSize: '18px',
                        fontWeight: '700',
                        color: themeColors.textPrimary,
                        margin: 0,
                        lineHeight: '1.3'
                      }}>
                        {category.name}
                      </h4>
                      <span style={{
                        display: 'inline-block',
                        padding: '6px 14px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '600',
                        backgroundColor: category.isActive ? '#dcfce7' : '#fee2e2',
                        color: category.isActive ? themeColors.success : themeColors.danger
                      }}>
                        {category.isActive ? '✅ Active' : '❌ Inactive'}
                      </span>
                    </div>

                    {category.description && (
                      <p style={{
                        color: themeColors.textSecondary,
                        fontSize: '14px',
                        marginBottom: '20px',
                        lineHeight: '1.5'
                      }}>
                        {category.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '10px',
                        background: themeColors.cardBg + '20',
                        borderRadius: '8px',
                        fontSize: '14px'
                      }}>
                        <strong style={{ color: themeColors.textPrimary }}>
                          {(category.maxAmount || 0).toLocaleString('en-IN', {
                            style: 'currency',
                            currency: 'INR',
                          })}
                        </strong>
                      </div>

                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '10px',
                        background: themeColors.cardBg + '20',
                        borderRadius: '8px',
                        fontSize: '14px'
                      }}>
                        <span style={{ color: themeColors.textSecondary }}>Approval</span>
                        <strong style={{
                          color: category.requiresApproval ? themeColors.accent : themeColors.textSecondary
                        }}>
                          {category.requiresApproval ? 'Required' : 'Not Required'}
                        </strong>
                      </div>

                      {/* Action Buttons for Admin/HR */}
                      {isAdminOrHR && (
                        <div style={{
                          display: 'flex',
                          gap: '8px',
                          paddingTop: '12px',
                          borderTop: `1px solid ${themeColors.border}`
                        }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(category);
                            }}
                            style={{
                              flex: 1,
                              backgroundColor: 'transparent',
                              color: themeColors.accent,
                              border: `1px solid ${themeColors.accent}`,
                              padding: '8px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '13px',
                              fontWeight: '600',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = themeColors.accent + '20';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteModal(category);
                            }}
                            style={{
                              flex: 1,
                              backgroundColor: 'transparent',
                              color: themeColors.danger,
                              border: `1px solid ${themeColors.danger}`,
                              padding: '8px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '13px',
                              fontWeight: '600',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = themeColors.danger + '20';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            Deactivate
                          </button>
                        </div>
                      )}

                      <div style={{
                        fontSize: '12px',
                        color: themeColors.textSecondary,
                        paddingTop: '12px',
                        borderTop: `1px solid ${themeColors.border}`,
                        textAlign: 'right'
                      }}>
                        Created: {formatDate(category.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '12px',
                  marginTop: '32px',
                  paddingTop: '24px',
                  borderTop: `1px solid ${themeColors.border}`
                }}>
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    style={{
                      backgroundColor: currentPage === 1 ? themeColors.border : themeColors.accent,
                      color: currentPage === 1 ? themeColors.textSecondary : 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Previous
                  </button>

                  <span style={{
                    color: themeColors.textPrimary,
                    fontSize: '14px',
                    fontWeight: '500'
                  }}>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    style={{
                      backgroundColor: currentPage === totalPages ? themeColors.border : themeColors.accent,
                      color: currentPage === totalPages ? themeColors.textSecondary : 'white',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '6px',
                      cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    );
  };

  // Render modals
  const renderModals = () => {
    return (
      <>
        {/* Create Category Modal */}
        {showModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: sidebarWidth,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '20px',
              backdropFilter: 'blur(4px)'
            }}
            onClick={handleModalClose}
          >
            <div
              style={{
                background: themeColors.cardBg,
                borderRadius: '16px',
                padding: '32px',
                width: '100%',
                maxWidth: '500px',
                maxHeight: '90vh',
                overflowY: 'auto',
                border: `1px solid ${themeColors.border}`,
                boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '28px'
              }}>
                <h3 style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: themeColors.textPrimary,
                  margin: 0
                }}>
                  Create New Category
                </h3>
                <button
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '24px',
                    color: themeColors.textSecondary,
                    cursor: 'pointer',
                    padding: '8px',
                    borderRadius: '8px',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = themeColors.border;
                    e.currentTarget.style.color = themeColors.textPrimary;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = themeColors.textSecondary;
                  }}
                  onClick={handleModalClose}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreateCategory}>
                <div style={{ marginBottom: '24px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary
                  }}>
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isCreating}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${themeColors.inputBorder}`,
                      borderRadius: '10px',
                      background: isCreating ? `${themeColors.inputBg}80` : themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '15px',
                      transition: 'all 0.2s',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                    onBlur={(e) => e.target.style.borderColor = themeColors.inputBorder}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter category name..."
                  />
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary
                  }}>
                    Description (Optional)
                  </label>
                  <textarea
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${themeColors.inputBorder}`,
                      borderRadius: '10px',
                      background: isCreating ? `${themeColors.inputBg}80` : themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '15px',
                      minHeight: '100px',
                      resize: 'vertical',
                      transition: 'all 0.2s',
                      outline: 'none',
                      lineHeight: '1.5'
                    }}
                    onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                    onBlur={(e) => e.target.style.borderColor = themeColors.inputBorder}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter category description..."
                    disabled={isCreating}
                  />
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary
                  }}>
                    Maximum Amount ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${themeColors.inputBorder}`,
                      borderRadius: '10px',
                      background: isCreating ? `${themeColors.inputBg}80` : themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '15px',
                      transition: 'all 0.2s',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                    onBlur={(e) => e.target.style.borderColor = themeColors.inputBorder}
                    value={formData.maxAmount}
                    onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })}
                    placeholder="0.00"
                    disabled={isCreating}
                  />
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <label style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary,
                    marginBottom: '12px'
                  }}>
                    Requires Approval
                    <div style={{
                      position: 'relative',
                      display: 'inline-block',
                      width: '56px',
                      height: '30px'
                    }}>
                      <input
                        type="checkbox"
                        id="requiresApproval"
                        style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                        checked={formData.requiresApproval}
                        onChange={(e) => setFormData({ ...formData, requiresApproval: e.target.checked })}
                        disabled={isCreating}
                      />
                      <span style={{
                        position: 'absolute',
                        cursor: isCreating ? 'not-allowed' : 'pointer',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: formData.requiresApproval ? themeColors.accent : themeColors.inputBorder,
                        transition: '0.3s',
                        borderRadius: '20px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        opacity: isCreating ? 0.6 : 1
                      }}>
                        <span style={{
                          position: 'absolute',
                          height: '22px',
                          width: '22px',
                          left: formData.requiresApproval ? '28px' : '4px',
                          bottom: '4px',
                          backgroundColor: 'white',
                          transition: '0.3s',
                          borderRadius: '50%',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                        }} />
                      </span>
                    </div>
                  </label>
                </div>

                <div style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'flex-end'
                }}>
                  <button
                    type="button"
                    style={{
                      backgroundColor: 'transparent',
                      color: themeColors.textSecondary,
                      border: `2px solid ${themeColors.border}`,
                      padding: '12px 24px',
                      borderRadius: '10px',
                      cursor: isCreating ? 'not-allowed' : 'pointer',
                      fontSize: '15px',
                      fontWeight: '600',
                      flex: 1,
                      transition: 'all 0.2s',
                      opacity: isCreating ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!isCreating) {
                        e.currentTarget.style.backgroundColor = themeColors.border;
                        e.currentTarget.style.color = themeColors.textPrimary;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCreating) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = themeColors.textSecondary;
                      }
                    }}
                    onClick={handleModalClose}
                    disabled={isCreating}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      backgroundColor: isCreating ? `${themeColors.accent}80` : themeColors.accent,
                      color: 'white',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      cursor: isCreating ? 'not-allowed' : 'pointer',
                      fontSize: '15px',
                      fontWeight: '600',
                      flex: 1,
                      transition: 'all 0.2s',
                      boxShadow: '0 4px 12px rgba(59,130,246,0.4)',
                      opacity: isCreating ? 0.8 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!isCreating) {
                        e.currentTarget.style.backgroundColor = isDarkMode ? '#2563eb' : '#1d4ed8';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 6px 16px rgba(59,130,246,0.5)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCreating) {
                        e.currentTarget.style.backgroundColor = themeColors.accent;
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(59,130,246,0.4)';
                      }
                    }}
                    disabled={isCreating}
                  >
                    {isCreating ? 'Creating...' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Category Modal */}
        {showEditModal && selectedCategory && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: sidebarWidth,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '20px',
              backdropFilter: 'blur(4px)'
            }}
            onClick={handleEditModalClose}
          >
            <div
              style={{
                background: themeColors.cardBg,
                borderRadius: '16px',
                padding: '32px',
                width: '100%',
                maxWidth: '500px',
                maxHeight: '90vh',
                overflowY: 'auto',
                border: `1px solid ${themeColors.border}`,
                boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '28px'
              }}>
                <h3 style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: themeColors.textPrimary,
                  margin: 0
                }}>
                  Edit Category
                </h3>
                <button
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '24px',
                    color: themeColors.textSecondary,
                    cursor: 'pointer',
                    padding: '8px',
                    borderRadius: '8px',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = themeColors.border;
                    e.currentTarget.style.color = themeColors.textPrimary;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = themeColors.textSecondary;
                  }}
                  onClick={handleEditModalClose}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleEditCategory}>
                <div style={{ marginBottom: '24px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary
                  }}>
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isUpdating}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${themeColors.inputBorder}`,
                      borderRadius: '10px',
                      background: isUpdating ? `${themeColors.inputBg}80` : themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '15px',
                      transition: 'all 0.2s',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                    onBlur={(e) => e.target.style.borderColor = themeColors.inputBorder}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter category name..."
                  />
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary
                  }}>
                    Description (Optional)
                  </label>
                  <textarea
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${themeColors.inputBorder}`,
                      borderRadius: '10px',
                      background: isUpdating ? `${themeColors.inputBg}80` : themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '15px',
                      minHeight: '100px',
                      resize: 'vertical',
                      transition: 'all 0.2s',
                      outline: 'none',
                      lineHeight: '1.5'
                    }}
                    onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                    onBlur={(e) => e.target.style.borderColor = themeColors.inputBorder}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter category description..."
                    disabled={isUpdating}
                  />
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary
                  }}>
                    Maximum Amount ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${themeColors.inputBorder}`,
                      borderRadius: '10px',
                      background: isUpdating ? `${themeColors.inputBg}80` : themeColors.inputBg,
                      color: themeColors.textPrimary,
                      fontSize: '15px',
                      transition: 'all 0.2s',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.borderColor = themeColors.accent}
                    onBlur={(e) => e.target.style.borderColor = themeColors.inputBorder}
                    value={formData.maxAmount}
                    onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })}
                    placeholder="0.00"
                    disabled={isUpdating}
                  />
                </div>

                <div style={{ marginBottom: '32px' }}>
                  <label style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '14px',
                    fontWeight: '600',
                    color: themeColors.textPrimary,
                    marginBottom: '12px'
                  }}>
                    Requires Approval
                    <div style={{
                      position: 'relative',
                      display: 'inline-block',
                      width: '56px',
                      height: '30px'
                    }}>
                      <input
                        type="checkbox"
                        id="requiresApproval"
                        style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                        checked={formData.requiresApproval}
                        onChange={(e) => setFormData({ ...formData, requiresApproval: e.target.checked })}
                        disabled={isUpdating}
                      />
                      <span style={{
                        position: 'absolute',
                        cursor: isUpdating ? 'not-allowed' : 'pointer',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: formData.requiresApproval ? themeColors.accent : themeColors.inputBorder,
                        transition: '0.3s',
                        borderRadius: '20px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        opacity: isUpdating ? 0.6 : 1
                      }}>
                        <span style={{
                          position: 'absolute',
                          height: '22px',
                          width: '22px',
                          left: formData.requiresApproval ? '28px' : '4px',
                          bottom: '4px',
                          backgroundColor: 'white',
                          transition: '0.3s',
                          borderRadius: '50%',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                        }} />
                      </span>
                    </div>
                  </label>
                </div>

                <div style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'flex-end'
                }}>
                  <button
                    type="button"
                    style={{
                      backgroundColor: 'transparent',
                      color: themeColors.textSecondary,
                      border: `2px solid ${themeColors.border}`,
                      padding: '12px 24px',
                      borderRadius: '10px',
                      cursor: isUpdating ? 'not-allowed' : 'pointer',
                      fontSize: '15px',
                      fontWeight: '600',
                      flex: 1,
                      transition: 'all 0.2s',
                      opacity: isUpdating ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!isUpdating) {
                        e.currentTarget.style.backgroundColor = themeColors.border;
                        e.currentTarget.style.color = themeColors.textPrimary;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isUpdating) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = themeColors.textSecondary;
                      }
                    }}
                    onClick={handleEditModalClose}
                    disabled={isUpdating}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      backgroundColor: isUpdating ? `${themeColors.accent}80` : themeColors.accent,
                      color: 'white',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: '10px',
                      cursor: isUpdating ? 'not-allowed' : 'pointer',
                      fontSize: '15px',
                      fontWeight: '600',
                      flex: 1,
                      transition: 'all 0.2s',
                      boxShadow: '0 4px 12px rgba(59,130,246,0.4)',
                      opacity: isUpdating ? 0.8 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (!isUpdating) {
                        e.currentTarget.style.backgroundColor = isDarkMode ? '#2563eb' : '#1d4ed8';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 6px 16px rgba(59,130,246,0.5)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isUpdating) {
                        e.currentTarget.style.backgroundColor = themeColors.accent;
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(59,130,246,0.4)';
                      }
                    }}
                    disabled={isUpdating}
                  >
                    {isUpdating ? 'Updating...' : 'Update Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && selectedCategory && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: sidebarWidth,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '20px',
              backdropFilter: 'blur(4px)'
            }}
            onClick={handleDeleteModalClose}
          >
            <div
              style={{
                background: themeColors.cardBg,
                borderRadius: '16px',
                padding: '32px',
                width: '100%',
                maxWidth: '450px',
                border: `1px solid ${themeColors.border}`,
                boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                marginBottom: '24px'
              }}>
                <div style={{
                  background: '#fee2e2',
                  padding: '12px',
                  borderRadius: '50%',
                  marginRight: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '24px', color: themeColors.danger }}>⚠️</span>
                </div>
                <div>
                  <h3 style={{
                    fontSize: '22px',
                    fontWeight: '700',
                    color: themeColors.textPrimary,
                    margin: 0,
                    marginBottom: '4px'
                  }}>
                    Deactivate Category
                  </h3>
                  <p style={{
                    color: themeColors.textSecondary,
                    fontSize: '14px',
                    margin: 0
                  }}>
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <div style={{
                padding: '20px',
                background: themeColors.background + '80',
                borderRadius: '10px',
                marginBottom: '28px'
              }}>
                <p style={{
                  color: themeColors.textPrimary,
                  fontSize: '15px',
                  lineHeight: '1.5',
                  margin: 0
                }}>
                  Are you sure you want to deactivate <strong style={{ color: themeColors.danger }}>{selectedCategory.name}</strong>?
                  This will mark the category as inactive and it won't be available for new expense submissions.
                </p>
              </div>

              <div style={{
                display: 'flex',
                gap: '12px',
                justifyContent: 'flex-end'
              }}>
                <button
                  type="button"
                  style={{
                    backgroundColor: 'transparent',
                    color: themeColors.textSecondary,
                    border: `2px solid ${themeColors.border}`,
                    padding: '12px 24px',
                    borderRadius: '10px',
                    cursor: isDeleting ? 'not-allowed' : 'pointer',
                    fontSize: '15px',
                    fontWeight: '600',
                    flex: 1,
                    transition: 'all 0.2s',
                    opacity: isDeleting ? 0.6 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (!isDeleting) {
                      e.currentTarget.style.backgroundColor = themeColors.border;
                      e.currentTarget.style.color = themeColors.textPrimary;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isDeleting) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = themeColors.textSecondary;
                    }
                  }}
                  onClick={handleDeleteModalClose}
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteCategory}
                  style={{
                    backgroundColor: isDeleting ? `${themeColors.danger}80` : themeColors.danger,
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '10px',
                    cursor: isDeleting ? 'not-allowed' : 'pointer',
                    fontSize: '15px',
                    fontWeight: '600',
                    flex: 1,
                    transition: 'all 0.2s',
                    boxShadow: '0 4px 12px rgba(239,68,68,0.4)',
                    opacity: isDeleting ? 0.8 : 1
                  }}
                  onMouseEnter={(e) => {
                    if (!isDeleting) {
                      e.currentTarget.style.backgroundColor = isDarkMode ? '#dc2626' : '#b91c1c';
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(239,68,68,0.5)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isDeleting) {
                      e.currentTarget.style.backgroundColor = themeColors.danger;
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(239,68,68,0.4)';
                    }
                  }}
                  disabled={isDeleting}
                >
                  {isDeleting ? 'Deactivating...' : 'Deactivate Category'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <div style={{
      display: "flex",
      height: "100vh",
      backgroundColor: themeColors.background,
    }}>
      {/* Sidebar - Static, won't re-render unnecessarily */}
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={handleMenuToggle}
        isDarkMode={isDarkMode}
      />

      {/* Main Layout */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        marginLeft: sidebarWidth,
        backgroundColor: themeColors.background,
        transition: 'margin-left 0.3s ease'
      }}>
        {/* Navbar - Static */}
        <Navbar
          onMenuClick={handleMenuToggle}
          isCollapsed={sidebarCollapsed}
          isDarkMode={isDarkMode}
          admin={admin}
        />

        {/* Main Content Area - Only this part updates */}
        {renderMainContent()}

        {/* Render Modals */}
        {renderModals()}
      </div>
    </div>
  );
};

export default CategoryManager;