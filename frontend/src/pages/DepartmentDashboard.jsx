"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaSpinner,
  FaCheckCircle,
  FaExclamationTriangle,
  FaBars,
  FaTimes,
  FaEye,
  FaEyeSlash,
  FaClipboardCheck,
  FaFilter,
  FaRocket,
  FaHourglassHalf,
  FaClock,
  FaSearch,
  FaBell,
  FaComments,
  FaChartBar,
  FaHome,
  FaUserCircle,
  FaKey,
  FaSignOutAlt,
  FaSync,
} from "react-icons/fa";
import { MdCancel } from "react-icons/md";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import LoadingScreen from "../components/LoadingScreen";
import DashboardSelect from "../components/DashboardSelect";
import MonthYearPicker from "../components/MonthYearPicker";

// Countdown Timer Component
const CountdownTimer = ({ deadline, status, submittedAt }) => {
  const [display, setDisplay] = useState("");
  const [isStatic, setIsStatic] = useState(false);

  useEffect(() => {
    // If resolved or rejected, calculate time relative to deadline and keep it static
    if (status === "Resolved" || status === "Rejected") {
      if (!isStatic) {
        const deadlineDate = new Date(deadline);
        const now = new Date();
        
        const diffToDeadline = deadlineDate - now;
        
        let timeStr;
        if (diffToDeadline > 0) {
          // Resolved BEFORE deadline - show time remaining to deadline
          const totalHours = Math.floor(diffToDeadline / (1000 * 60 * 60));
          const minutes = Math.floor((diffToDeadline % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diffToDeadline % (1000 * 60)) / 1000);
          
          if (totalHours >= 24) {
            const days = Math.floor(totalHours / 24);
            const hours = totalHours % 24;
            timeStr = `${days} day${days > 1 ? 's' : ''} ${hours} : ${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} sec`;
          } else {
            timeStr = `${totalHours} : ${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} sec`;
          }
          setDisplay(`${status} before time (${timeStr})`);
        } else {
          // Resolved AFTER deadline - show time overdue (past deadline)
          const overdueTime = Math.abs(diffToDeadline);
          const totalHours = Math.floor(overdueTime / (1000 * 60 * 60));
          const minutes = Math.floor((overdueTime % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((overdueTime % (1000 * 60)) / 1000);
          
          if (totalHours >= 24) {
            const days = Math.floor(totalHours / 24);
            const hours = totalHours % 24;
            timeStr = `${days} day${days > 1 ? 's' : ''} ${hours} : ${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} sec`;
          } else {
            timeStr = `${String(totalHours).padStart(2, '0')} : ${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} sec`;
          }
          setDisplay(`${status} due time (${timeStr})`);
        }
        setIsStatic(true);
      }
      return;
    }

    const calculateTimeLeft = () => {
      const now = new Date();
      const deadlineDate = new Date(deadline);
      const diff = deadlineDate - now;

      if (diff <= 0) {
        setDisplay("OVERDUE");
        return;
      }

      const totalHours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (totalHours >= 24) {
        const days = Math.floor(totalHours / 24);
        const hours = totalHours % 24;
        setDisplay(`${days} day${days > 1 ? 's' : ''} ${hours} : ${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} sec`);
      } else {
        setDisplay(`${totalHours} : ${String(minutes).padStart(2, '0')} : ${String(seconds).padStart(2, '0')} sec`);
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [deadline, status, submittedAt, isStatic]);

  const getColor = () => {
    if (status === "Resolved") return "text-green-600 bg-green-50 px-2 py-1 rounded-full";
    if (status === "Rejected") return "text-red-600 bg-red-50 px-2 py-1 rounded-full";
    if (display === "OVERDUE") return "text-red-600";
    return "text-[#4D6175]";
  };

  return (
    <div className={`text-xs font-mono font-bold ${getColor()}`}>
      {display}
    </div>
  );
};

// Format department name based on role
const formatDepartmentName = (department) => {
  if (!department) return "Department";
  
  // Handle IT-AB I, II, III, IV, V or IT - AB I, II, III, IV, V
  // Match patterns like: IT-AB II, IT - AB II, IT AB II, IT-AB-II, "IT – AB II"
  const itAbMatch = department.match(/IT[\s\-–]*AB[\s\-–]*([IVX]+)/i);
  if (itAbMatch) {
    const blockNumber = itAbMatch[1].toUpperCase();
    return `Academic Block ${blockNumber} Department`;
  }
  
  // For other departments, add "Department" if not already present
  if (!department.toLowerCase().includes("department")) {
    return `${department} Department`;
  }
  
  return department;
};

const COMPLAINTS_PER_PAGE = 4;

export default function DepartmentDashboard() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState("dashboard");
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutProgress, setLogoutProgress] = useState(0);
  const [showRemarks, setShowRemarks] = useState(false);
  const [remarksComplaint, setRemarksComplaint] = useState(null);
  const [remarksText, setRemarksText] = useState("");
  const [isSendingRemarks, setIsSendingRemarks] = useState(false);
  const [remarksAction, setRemarksAction] = useState(null); // 'resolve' or 'reject'
  const [updatingStatus, setUpdatingStatus] = useState(null); // Track which complaint is being updated
  const [unassigningComplaint, setUnassigningComplaint] = useState(null); // Track which complaint is being unassigned
  const [showUnassignConfirm, setShowUnassignConfirm] = useState(false); // Show unassign confirmation modal
  const [complaintToUnassign, setComplaintToUnassign] = useState(null); // Track complaint for unassign confirmation
  const [toast, setToast] = useState({ show: false, message: '', type: '' }); // Toast notification state
  const [isDownloadingReport, setIsDownloadingReport] = useState(false); // Track report download state
  const [passwordData, setPasswordData] = useState({
    current: "",
    newPass: "",
    confirm: ""
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [userData, setUserData] = useState({ name: "", role: "", department: "" });
  const [showPasswordFields, setShowPasswordFields] = useState({
    current: false,
    newPass: false,
    confirm: false
  });
  const [passwordMessage, setPasswordMessage] = useState({ type: "", text: "" });
  const logoutProgressIntervalRef = useRef(null);
  const toastTimeoutRef = useRef(null);

  // Auto-dismiss password alerts (success/error) after 5 seconds
  useEffect(() => {
    if (!passwordMessage.text) return;

    const timer = setTimeout(() => {
      setPasswordMessage({ type: "", text: "" });
    }, 5000);

    return () => clearTimeout(timer);
  }, [passwordMessage.text]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const clearLogoutProgressInterval = () => {
    if (logoutProgressIntervalRef.current) {
      clearInterval(logoutProgressIntervalRef.current);
      logoutProgressIntervalRef.current = null;
    }
  };

  const dismissToast = () => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }
    setToast({ show: false, message: "", type: "" });
  };

  const showThemedToast = (message, type = "success", duration = 4000) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
      toastTimeoutRef.current = null;
    }

    setToast({ show: true, message, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToast({ show: false, message: "", type: "" });
      toastTimeoutRef.current = null;
    }, duration);
  };

  const getConnection = () => {
    if (typeof navigator === "undefined") return null;
    return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  };

  const getServerBaseUrl = () => {
    return API_BASE_URL.replace(/\/api\/?$/, "");
  };

  const getAdaptiveLogoutBaseDuration = () => {
    if (typeof navigator === "undefined") return 1800;

    const connection = getConnection();
    let duration = 1800;

    if (!navigator.onLine) duration += 1800;

    switch (connection?.effectiveType) {
      case "slow-2g":
        duration += 2800;
        break;
      case "2g":
        duration += 1800;
        break;
      case "3g":
        duration += 900;
        break;
      case "4g":
        duration -= 300;
        break;
      default:
        break;
    }

    if (typeof connection?.rtt === "number") {
      if (connection.rtt > 600) duration += 1600;
      else if (connection.rtt > 300) duration += 900;
      else if (connection.rtt < 90) duration -= 200;
    }

    if (connection?.saveData) duration += 600;

    return Math.min(7000, Math.max(1200, duration));
  };

  const measureServerHealthLatency = async () => {
    const start = performance.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      await fetch(`${getServerBaseUrl()}/health`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      return performance.now() - start;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  };

  const animateLogoutProgress = (from, to, duration) => {
    clearLogoutProgressInterval();

    return new Promise((resolve) => {
      const start = performance.now();
      const safeDuration = Math.max(200, duration);

      logoutProgressIntervalRef.current = setInterval(() => {
        const elapsed = performance.now() - start;
        const ratio = Math.min(1, elapsed / safeDuration);
        const next = Math.round(from + (to - from) * ratio);
        setLogoutProgress(next);

        if (ratio >= 1) {
          clearLogoutProgressInterval();
          resolve();
        }
      }, 40);
    });
  };

  useEffect(() => {
    return () => {
      clearLogoutProgressInterval();
    };
  }, []);

  // Check authentication and load user data
  useEffect(() => {
    const departmentAuth = localStorage.getItem("departmentAuth");
    if (!departmentAuth) {
      navigate("/department-login");
    } else {
      try {
        const auth = JSON.parse(departmentAuth);
        if (!auth.isAuthenticated || !auth.token) {
          navigate("/department-login");
        } else {
          // Fetch user data from API to get latest info
          fetchUserData(auth.token);
        }
      } catch (error) {
        console.error("Auth parsing error:", error);
        navigate("/department-login");
      }
    }
  }, [navigate]);

  const fetchUserData = async (token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/department/me`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const department = data.user.department || "";
        setUserData({
          name: data.user.name || "User",
          role: data.user.role || "Department User",
          department: department
        });
        
        // Update localStorage with latest data
        const auth = JSON.parse(localStorage.getItem("departmentAuth"));
        auth.name = data.user.name;
        auth.role = data.user.role;
        auth.department = data.user.department;
        localStorage.setItem("departmentAuth", JSON.stringify(auth));

        // Fetch complaints for this department
        if (department) {
          fetchComplaints(token, department);
        }
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      // Fallback to localStorage data
      const auth = JSON.parse(localStorage.getItem("departmentAuth") || "{}");
      const department = auth.department || "";
      setUserData({
        name: auth.name || "User",
        role: auth.role || "Department User",
        department: department
      });
      if (department) {
        fetchComplaints(auth.token, department);
      }
    }
  };

  const fetchComplaints = async (token, department) => {
    setComplaintsLoading(true);
    try {
      console.log("Fetching complaints for department:", department);
      const response = await fetch(`${API_BASE_URL}/complaints/by-department/${encodeURIComponent(department)}`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      const data = await response.json();
      console.log("API Response:", data);

      if (response.ok && data.success) {
        console.log("Setting complaints:", data.complaints);
        setComplaints(data.complaints);
      } else {
        console.log("No complaints or error:", data);
        setComplaints([]);
      }
    } catch (error) {
      console.error("Error fetching complaints:", error);
      setComplaints([]);
    } finally {
      setComplaintsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 768;
      setIsDesktop(desktop);
      if (desktop) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [complaints, setComplaints] = useState([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintsPage, setComplaintsPage] = useState(1);

  const [filters, setFilters] = useState({
    status: "All Status",
    priority: "All Priorities",
    selectedMonth: "",
  });

  const [tempFilters, setTempFilters] = useState({
    status: "All Status",
    priority: "All Priorities",
    selectedMonth: "",
  });

  const stats = useMemo(() => {
    const assigned = complaints.filter((c) => c.status === "Assigned").length;
    const inProgress = complaints.filter((c) => c.status === "In Progress").length;
    const resolved = complaints.filter((c) => c.status === "Resolved").length;
    const overdue = complaints.filter((c) => new Date(c.deadline) < new Date() && c.status !== "Resolved").length;

    return { assigned, inProgress, resolved, overdue };
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const filtered = complaints.filter((c) => {
      // Status filter with Overdue check
      let statusMatch;
      if (filters.status === "All Status" || filters.status.includes("All")) {
        statusMatch = true;
      } else if (filters.status === "Overdue") {
        statusMatch = new Date(c.deadline) < new Date() && c.status !== "Resolved" && c.status !== "Rejected";
      } else {
        statusMatch = c.status === filters.status;
      }

      const priorityMatch = filters.priority === "All Priorities" || filters.priority.includes("All") || c.priority === filters.priority;
      
      // Month/Year filter
      let dateMatch = true;
      if (filters.selectedMonth) {
        const complaintDate = new Date(c.submittedAt || c.submitted || c.createdAt);
        const [filterYear, filterMonth] = filters.selectedMonth.split('-');
        
        if (complaintDate.getFullYear() !== parseInt(filterYear) || 
            complaintDate.getMonth() !== parseInt(filterMonth) - 1) {
          dateMatch = false;
        }
      }
      
      return statusMatch && priorityMatch && dateMatch;
    });

    // Sort by status/urgency: keep Resolved complaints at the end, then High > Medium > Low
    return filtered.sort((a, b) => {
      const isResolvedA = (a.status || "").toLowerCase() === "resolved";
      const isResolvedB = (b.status || "").toLowerCase() === "resolved";

      if (isResolvedA !== isResolvedB) {
        return isResolvedA ? 1 : -1;
      }

      const urgencyOrder = { high: 3, critical: 3, medium: 2, low: 1 };
      const urgencyA = (a.urgency || a.priority || "medium").toLowerCase();
      const urgencyB = (b.urgency || b.priority || "medium").toLowerCase();
      const urgencyComparison = (urgencyOrder[urgencyB] || 2) - (urgencyOrder[urgencyA] || 2);
      if (urgencyComparison !== 0) {
        return urgencyComparison;
      }

      const dateA = new Date(a.submittedAt || a.submitted || a.createdAt || 0).getTime();
      const dateB = new Date(b.submittedAt || b.submitted || b.createdAt || 0).getTime();
      return dateB - dateA;
    });
  }, [complaints, filters]);

  const complaintsTotalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / COMPLAINTS_PER_PAGE),
  );

  const paginatedComplaints = useMemo(() => {
    const start = (complaintsPage - 1) * COMPLAINTS_PER_PAGE;
    return filteredComplaints.slice(start, start + COMPLAINTS_PER_PAGE);
  }, [filteredComplaints, complaintsPage]);

  useEffect(() => {
    setComplaintsPage((current) => Math.min(current, complaintsTotalPages));
  }, [complaintsTotalPages]);

  const handleTempFilterChange = (e) => {
    const updatedFilters = { ...tempFilters, [e.target.name]: e.target.value };
    setTempFilters(updatedFilters);
    
    // Auto-apply month filter immediately
    if (e.target.name === 'selectedMonth') {
      setFilters({ ...filters, selectedMonth: e.target.value });
    }
  };

  const handleSearch = () => {
    setFilters(tempFilters);
    setComplaintsPage(1);
  };

  function handleView(id) {
    const c = complaints.find((x) => x.id === id);
    setSelected(c || null);
  }

  const handleMarkInProgress = async (id) => {
    try {
      setUpdatingStatus(id); // Show loading spinner
      const complaint = complaints.find((c) => c.id === id);
      if (!complaint) return;

      const departmentAuth = JSON.parse(localStorage.getItem("departmentAuth") || "{}");
      const token = departmentAuth.token;

      console.log("Updating status to In Progress for:", complaint.trackingId);

      const response = await fetch(`${API_BASE_URL}/complaints/tracking/${complaint.trackingId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "In Progress" }),
      });

      const data = await response.json();
      console.log("Status update response:", data);

      if (response.ok && data.success) {
        setComplaints((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: "In Progress" } : c))
        );
      } else {
        console.error("Failed to update status:", data);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setUpdatingStatus(null); // Hide loading spinner
    }
  };

  const handleMarkResolved = async (id) => {
    const complaint = complaints.find((c) => c.id === id);
    if (!complaint) return;

    // Open remarks dialog for resolve
    setRemarksComplaint(complaint);
    setRemarksAction('resolve');
    setRemarksText("");
    setShowRemarks(true);
  };

  const handleMarkRejected = async (id) => {
    const complaint = complaints.find((c) => c.id === id);
    if (!complaint) return;

    // Open remarks dialog for reject
    setRemarksComplaint(complaint);
    setRemarksAction('reject');
    setRemarksText("");
    setShowRemarks(true);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setLogoutProgress(0);

    const baseDuration = getAdaptiveLogoutBaseDuration();
    const healthPromise = measureServerHealthLatency();

    // Phase 1: connection-dependent progress
    await animateLogoutProgress(0, 90, baseDuration);

    // Phase 2: server-response-dependent completion
    const latency = await healthPromise;
    const finalizeDuration = latency === null
      ? 1700
      : Math.min(2600, Math.max(500, latency + 500));

    await animateLogoutProgress(90, 100, finalizeDuration);

    clearLogoutProgressInterval();
    setShowLogoutConfirm(false);
    setIsLoggingOut(false);
    setLogoutProgress(0);
    localStorage.removeItem("departmentAuth");
    navigate("/department-login");
  };

  const handleOpenRemarks = (complaint) => {
    setRemarksComplaint(complaint);
    setRemarksAction('view'); // View only mode
    setRemarksText("");
    setShowRemarks(true);
  };

  const handleSendRemarks = async () => {
    try {
      if (!remarksComplaint || !remarksAction) return;

      // For view mode, just close
      if (remarksAction === 'view') {
        setShowRemarks(false);
        return;
      }

      setIsSendingRemarks(true);

      const departmentAuth = JSON.parse(localStorage.getItem("departmentAuth") || "{}");
      const token = departmentAuth.token;

      // Combine user remarks with predefined message
      const predefinedMessage = "\n\n---\nThank you for using our AI-based intelligent Smart Complaint System.";
      const fullRemarks = remarksText.trim() + predefinedMessage;

      const newStatus = remarksAction === 'resolve' ? 'Resolved' : 'Rejected';
      console.log(`Updating status to ${newStatus} for:`, remarksComplaint.trackingId);

      const response = await fetch(`${API_BASE_URL}/complaints/tracking/${remarksComplaint.trackingId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus, remarks: fullRemarks }),
      });

      const data = await response.json();
      console.log("Status update response:", data);

      if (response.ok && data.success) {
        setComplaints((prev) =>
          prev.map((c) => (c.id === remarksComplaint.id ? { ...c, status: newStatus } : c))
        );
        setShowRemarks(false);
        setRemarksText("");
        setRemarksAction(null);
        showThemedToast(
          newStatus === "Resolved" ? "Complaint Resolved Successfully" : "Complaint Rejected Successfully",
          newStatus === "Resolved" ? "resolved" : "rejected"
        );
      } else {
        console.error("Failed to update status:", data);
        showThemedToast("Failed to update complaint status. Please try again.", "error");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      showThemedToast("An error occurred. Please try again.", "error");
    } finally {
      setIsSendingRemarks(false);
    }
  };

  const handleUnassignComplaint = async (complaint) => {
    setComplaintToUnassign(complaint);
    setShowUnassignConfirm(true);
  };

  const confirmUnassign = async () => {
    if (!complaintToUnassign) return;

    try {
      setUnassigningComplaint(complaintToUnassign.id);

      const departmentAuth = JSON.parse(localStorage.getItem("departmentAuth") || "{}");
      const token = departmentAuth.token;

      const response = await fetch(`${API_BASE_URL}/complaints/unassign/${complaintToUnassign.trackingId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Remove the complaint from the current department's view
        setComplaints((prev) => prev.filter((c) => c.id !== complaintToUnassign.id));
        setShowUnassignConfirm(false);
        setComplaintToUnassign(null);
        // Show success toast
        showThemedToast("Complaint unassigned successfully!", "success");
      } else {
        console.error("Failed to unassign complaint:", data);
        // Show error toast
        showThemedToast(data.message || "Failed to unassign complaint. Please try again.", "error");
      }
    } catch (error) {
      console.error("Error unassigning complaint:", error);
      // Show error toast
      showThemedToast("An error occurred. Please try again.", "error");
    } finally {
      setUnassigningComplaint(null);
    }
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswordFields({ ...showPasswordFields, [field]: !showPasswordFields[field] });
  };

  const handleUpdatePassword = async () => {
    setPasswordMessage({ type: "", text: "" });

    if (passwordData.current.length < 8 || passwordData.newPass.length < 8 || passwordData.confirm.length < 8) {
      setPasswordMessage({ type: "error", text: "All password fields must be at least 8 characters long!" });
      return;
    }

    if (passwordData.current === passwordData.newPass) {
      setPasswordMessage({ type: "error", text: "Current password and new password cannot be the same!" });
      return;
    }

    if (passwordData.newPass !== passwordData.confirm) {
      setPasswordMessage({ type: "error", text: "New password and confirm password do not match!" });
      return;
    }

    if (passwordData.newPass.length < 8) {
      setPasswordMessage({ type: "error", text: "New password must be at least 8 characters long!" });
      return;
    }

    setIsUpdatingPassword(true);

    try {
      const departmentAuth = JSON.parse(localStorage.getItem("departmentAuth") || "{}");
      const token = departmentAuth.token;

      const response = await fetch(`${API_BASE_URL}/auth/department/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwordData.current,
          newPassword: passwordData.newPass,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setPasswordMessage({ type: "success", text: "Password updated successfully!" });
        setPasswordData({ current: "", newPass: "", confirm: "" });
      } else {
        setPasswordMessage({ type: "error", text: data.error || "Failed to update password" });
      }
    } catch (error) {
      console.error("Password update error:", error);
      setPasswordMessage({ type: "error", text: "Failed to update password. Please try again." });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const getPriorityColor = (priority) => {
    const p = (priority || "").toLowerCase();
    switch (p) {
      case "critical":
      case "high":
        return "bg-red-100 text-red-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Assigned":
        return "bg-[#E3EAF0] text-[#4D6175]";
      case "In Progress":
        return "bg-blue-100 text-blue-800";
      case "Resolved":
        return "bg-green-100 text-green-800";
      case "Rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  function renderContent() {
    if (activeView === "dashboard") return renderDashboard();
    if (activeView === "complaints") return renderComplaints();
    if (activeView === "reports") return renderReports();
    if (activeView === "feedback") return renderFeedback();
    if (activeView === "profile") return renderProfile();
    if (activeView === "changePassword") return renderChangePassword();
    return renderDashboard();
  }

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen flex bg-[#ECEDE3] text-[#2E4256] overflow-x-hidden">
      {/* Animated Sidebar */}
      <AnimatePresence>
        {(menuOpen || isDesktop) && (
          <motion.aside
            initial={{ x: -288 }}
            animate={{ x: 0 }}
            exit={{ x: -288 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`fixed left-0 top-0 z-50 h-full w-72 bg-gradient-to-b from-[#42566A] via-[#5C7084] to-[#6D8196] text-white shadow-2xl ${
              menuOpen ? "block" : "hidden md:block"
            }`}
          >
            <div className="h-full flex flex-col p-6">
              <div className="flex items-center justify-between mb-2">
                <button
                  onClick={() => setMenuOpen(false)}
                  className="md:hidden p-2 rounded-md hover:bg-white/10 transition"
                >
                  <FaTimes />
                </button>
              </div>

              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center mb-6"
              >
                <motion.h2
                  whileHover={{ scale: 1.05, letterSpacing: "0.05em" }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="text-xl font-bold bg-gradient-to-r from-white via-[#F4F5DD] to-white bg-clip-text text-transparent cursor-default"
                >
                  {userData.name}
                </motion.h2>
                <p className="text-sm opacity-90 mt-1">{userData.role}</p>
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="h-0.5 bg-gradient-to-r from-transparent via-white to-transparent mt-2"
                />
              </motion.div>

              <nav className="space-y-2">
                <SidebarButton
                  icon={<FaHome />}
                  label="Dashboard"
                  active={activeView === "dashboard"}
                  onClick={() => {
                    setActiveView("dashboard");
                    setMenuOpen(false);
                  }}
                />
                <SidebarButton
                  icon={<FaBell />}
                  label="Complaints"
                  active={activeView === "complaints"}
                  onClick={() => {
                    setActiveView("complaints");
                    setMenuOpen(false);
                  }}
                />
                <SidebarButton
                  icon={<FaComments />}
                  label="Feedback"
                  active={activeView === "feedback"}
                  onClick={() => {
                    setActiveView("feedback");
                    setMenuOpen(false);
                  }}
                />
                <SidebarButton
                  icon={<FaChartBar />}
                  label="Reports"
                  active={activeView === "reports"}
                  onClick={() => {
                    setActiveView("reports");
                    setMenuOpen(false);
                  }}
                />

                <div className="pt-4 mt-4 border-t border-white/20">
                  <SidebarButton
                    icon={<FaUserCircle />}
                    label="Profile"
                    active={activeView === "profile"}
                    onClick={() => {
                      setActiveView("profile");
                      setMenuOpen(false);
                    }}
                  />
                  <SidebarButton
                    icon={<FaKey />}
                    label="Change Password"
                    active={activeView === "changePassword"}
                    onClick={() => {
                      setActiveView("changePassword");
                      setMenuOpen(false);
                    }}
                  />
                </div>
              </nav>

              <div className="mt-auto">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowLogoutConfirm(true)}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-br from-[#6B7F93] via-[#53697D] to-[#3F5569] border border-white/20 ring-1 ring-white/10 shadow-[0_14px_30px_-14px_rgba(6,18,30,0.95)] hover:shadow-[0_20px_38px_-14px_rgba(6,18,30,1)] transition-all text-[#F7F9F4] font-semibold"
                >
                  <FaSignOutAlt size={18} />
                  <span>Logout</span>
                </motion.button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Overlay for mobile */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* Main area */}
      <div className="flex-1 md:ml-72 transition-all overflow-x-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center justify-between p-4 bg-gradient-to-r from-[#42566A] via-[#5C7084] to-[#6D8196] text-white shadow-md sticky top-0 z-30">
          <button
            onClick={() => setMenuOpen(true)}
            className="p-2 rounded-md hover:bg-white/10 transition"
          >
            <FaBars className="text-xl" />
          </button>
          <div className="text-lg font-semibold">
            {activeView === "dashboard" && "Dashboard"}
            {activeView === "complaints" && "Complaints"}
            {activeView === "reports" && "Reports"}
            {activeView === "feedback" && "Feedback"}
            {activeView === "profile" && "Profile"}
            {activeView === "changePassword" && "Change Password"}
          </div>
          <div className="w-10" /> {/* Spacer */}
        </div>

        <main className="p-4 md:p-8">{renderContent()}</main>
      </div>

      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl p-6 max-w-md w-full"
            >
              {!isLoggingOut ? (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring" }}
                    className="flex justify-center mb-6"
                  >
                    <div className="p-4 bg-gradient-to-br from-[#4D6175] to-[#6D8196] rounded-full">
                      <FaSignOutAlt className="text-4xl text-white" />
                    </div>
                  </motion.div>

                  <motion.h3
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-2xl font-bold text-[#2E4256] mb-3 text-center"
                  >
                    Confirm Logout
                  </motion.h3>

                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-[#5A6E82] mb-8 text-center"
                  >
                    Are you sure you want to logout from your department account?
                  </motion.p>

                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex gap-3"
                  >
                    <button
                      onClick={() => setShowLogoutConfirm(false)}
                      className="flex-1 px-6 py-3 border-2 border-[#B7C3CF] rounded-xl text-[#44586B] font-semibold hover:bg-[#ECEDE3] hover:border-[#8FA0B1] transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white rounded-xl font-semibold hover:from-[#5C7084] hover:to-[#5C7084] hover:scale-105 transition-all duration-300"
                    >
                      Logout
                    </button>
                  </motion.div>
                </>
              ) : (
                <div className="text-center py-8">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="inline-block mb-4"
                  >
                    <FaSpinner className="text-5xl text-[#6D8196]" />
                  </motion.div>

                  <motion.h3
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xl font-bold text-[#2E4256] mb-2"
                  >
                    Logging Out...
                  </motion.h3>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-[#5A6E82]"
                  >
                    Please wait while we securely sign you out
                  </motion.p>

                  {/* Progress bar */}
                  <div className="mt-6 w-full h-2 bg-[#DDE3D8] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ width: `${logoutProgress}%` }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="h-full bg-gradient-to-r from-[#4D6175] to-[#6D8196]"
                    />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-[#4D6175]">
                    {logoutProgress}%
                  </p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unassign Confirmation Modal */}
      <AnimatePresence>
        {showUnassignConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl p-4 sm:p-6 max-w-md w-full"
            >
              {!unassigningComplaint ? (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring" }}
                    className="flex justify-center mb-4 sm:mb-6"
                  >
                    <div className="p-3 sm:p-4 bg-gradient-to-br from-[#8A5A5A] to-[#734646] rounded-full shadow-lg">
                      <MdCancel className="text-3xl sm:text-4xl text-white" />
                    </div>
                  </motion.div>

                  <motion.h3
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-xl sm:text-2xl font-bold text-[#2E4256] mb-2 sm:mb-3 text-center"
                  >
                    Wrong Department?
                  </motion.h3>

                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-sm sm:text-base text-[#5A6E82] mb-6 sm:mb-8 text-center px-2"
                  >
                    Are you sure this complaint was wrongly assigned to your department? It will be marked as unassigned and removed from your list.
                  </motion.p>

                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex flex-col sm:flex-row gap-3"
                  >
                    <button
                      onClick={() => {
                        setShowUnassignConfirm(false);
                        setComplaintToUnassign(null);
                      }}
                      className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 border-2 border-[#B7C3CF] bg-[#F8FAFC] rounded-xl text-sm sm:text-base text-[#44586B] font-semibold hover:bg-[#EEF3F8] hover:border-[#8FA0B1] transition-all"
                    >
                      No, Cancel
                    </button>
                    <button
                      onClick={confirmUnassign}
                      className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 bg-gradient-to-r from-[#8A5A5A] to-[#734646] text-white text-sm sm:text-base rounded-xl font-semibold hover:from-[#7A4E4E] hover:to-[#643B3B] hover:scale-105 transition-all duration-300"
                    >
                      Yes, Unassign
                    </button>
                  </motion.div>
                </>
              ) : (
                <div className="text-center py-8">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="inline-block text-6xl text-[#8A5A5A] mb-6"
                  >
                    <FaSpinner />
                  </motion.div>

                  <motion.h3
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="text-xl font-bold text-[#2E4256] mb-2"
                  >
                    Unassigning Complaint...
                  </motion.h3>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-[#5A6E82]"
                  >
                    Marking this complaint as unassigned
                  </motion.p>

                  {/* Progress bar */}
                  <div className="mt-6 w-full h-2 bg-[#DDE3D8] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 2, ease: "easeInOut" }}
                      className="h-full bg-gradient-to-r from-red-500 to-red-600"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Beautiful Animated Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.95 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="fixed top-4 right-4 z-[200] w-[calc(100%-2rem)] max-w-sm pointer-events-none"
          >
            <div className="pointer-events-auto relative overflow-hidden rounded-3xl border border-[#6D8196]/35 bg-gradient-to-br from-[#E9F1F8] via-[#F1F6FB] to-[#FAFCFE] shadow-[0_24px_48px_rgba(46,66,86,0.28)]">
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -top-12 -right-10 w-28 h-28 rounded-full bg-[#7D93A7]/25 blur-2xl" />
                <div className="absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-[#4D6175]/20 blur-2xl" />
              </div>

              <div
                className={`relative h-1.5 bg-gradient-to-r ${
                  toast.type === "rejected" || toast.type === "error"
                    ? "from-[#9C5050] via-[#C16A6A] to-[#E79B9B]"
                    : "from-[#4D6175] via-[#6D8196] to-[#8EA5B9]"
                }`}
              />

              <div className="relative p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="relative mt-0.5 shrink-0">
                    <div
                      className={`absolute inset-0 rounded-2xl blur-md ${
                        toast.type === "rejected" || toast.type === "error" ? "bg-[#C16A6A]/35" : "bg-[#6D8196]/35"
                      }`}
                    />
                    <div
                      className={`relative w-11 h-11 rounded-2xl bg-gradient-to-br text-white flex items-center justify-center shadow-lg ${
                        toast.type === "rejected" || toast.type === "error"
                          ? "from-[#8A4848] via-[#A95A5A] to-[#C16A6A]"
                          : "from-[#3D5266] via-[#4D6175] to-[#6D8196]"
                      }`}
                    >
                      {toast.type === "rejected" || toast.type === "error" ? (
                        <MdCancel className="w-5 h-5" />
                      ) : (
                        <FaCheckCircle className="w-5 h-5" />
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm sm:text-base font-extrabold tracking-wide text-[#24384A]">{toast.message}</p>
                  </div>

                  <button
                    onClick={dismissToast}
                    className="shrink-0 text-[#4D6175]/70 hover:text-[#4D6175] transition-colors"
                  >
                    <FaTimes className="text-base" />
                  </button>
                </div>

                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 4, ease: "linear" }}
                  className={`h-1 mt-3 rounded-full origin-left bg-gradient-to-r ${
                    toast.type === "rejected" || toast.type === "error"
                      ? "from-[#9C5050] to-[#C16A6A]"
                      : "from-[#6D8196] to-[#4D6175]"
                  }`}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  function renderDashboard() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.01 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="bg-gradient-to-r from-[#4D6175] via-[#5C7084] to-[#2E4256] text-white p-6 md:p-8 rounded-xl shadow-lg mb-8 relative overflow-hidden"
        >
          {/* Animated Background Particles */}
          <motion.div
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 0.8, 0.5],
              x: [0, 60, 0],
              y: [0, -40, 0],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute -top-16 -right-16 w-80 h-80 bg-white/30 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1.4, 1, 1.4],
              opacity: [0.4, 0.7, 0.4],
              x: [0, -40, 0],
              y: [0, 50, 0],
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.3
            }}
            className="absolute -bottom-16 -left-16 w-80 h-80 bg-white/30 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1, 1.7, 1],
              opacity: [0.3, 0.5, 0.3],
              x: [0, 30, -30, 0],
              y: [0, -30, 30, 0],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.8
            }}
            className="absolute top-8 right-24 w-64 h-64 bg-[#6D8196]/30 rounded-full blur-2xl"
          />
          <motion.div
            animate={{
              scale: [1.3, 1, 1.3],
              opacity: [0.2, 0.45, 0.2],
              x: [-30, 30, -30],
              y: [30, -30, 30],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1.2
            }}
            className="absolute bottom-8 left-24 w-72 h-72 bg-[#8AA0B4]/30 rounded-full blur-2xl"
          />
          <motion.div
            animate={{
              rotate: [0, 360],
              scale: [1, 1.4, 1],
              opacity: [0.15, 0.35, 0.15],
            }}
            transition={{
              duration: 10,
              repeat: Infinity,
              ease: "linear"
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-r from-[#6D8196]/12 via-[#8AA0B4]/10 to-[#B08968]/10 rounded-full blur-3xl"
          />
          
          {/* Bubble Particles */}
          <motion.div
            animate={{
              y: [0, -300],
              opacity: [0, 0.6, 0],
              scale: [0.3, 1, 0.8],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeOut",
              delay: 0
            }}
            className="absolute bottom-0 left-[10%] w-12 h-12 bg-white/40 rounded-full backdrop-blur-sm border border-white/30"
          />
          <motion.div
            animate={{
              y: [0, -350],
              opacity: [0, 0.5, 0],
              scale: [0.4, 1.2, 0.6],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: "easeOut",
              delay: 1
            }}
            className="absolute bottom-0 left-[25%] w-8 h-8 bg-white/30 rounded-full backdrop-blur-sm border border-white/20"
          />
          <motion.div
            animate={{
              y: [0, -280],
              opacity: [0, 0.7, 0],
              scale: [0.2, 0.9, 0.5],
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeOut",
              delay: 2
            }}
            className="absolute bottom-0 right-[30%] w-10 h-10 bg-white/35 rounded-full backdrop-blur-sm border border-white/25"
          />
          <motion.div
            animate={{
              y: [0, -320],
              opacity: [0, 0.6, 0],
              scale: [0.3, 1.1, 0.7],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeOut",
              delay: 3.5
            }}
            className="absolute bottom-0 right-[15%] w-14 h-14 bg-white/40 rounded-full backdrop-blur-sm border border-white/30"
          />
          <motion.div
            animate={{
              y: [0, -300],
              opacity: [0, 0.5, 0],
              scale: [0.5, 1, 0.4],
            }}
            transition={{
              duration: 6.5,
              repeat: Infinity,
              ease: "easeOut",
              delay: 4.5
            }}
            className="absolute bottom-0 left-[45%] w-9 h-9 bg-white/30 rounded-full backdrop-blur-sm border border-white/20"
          />
          <motion.div
            animate={{
              y: [0, -330],
              opacity: [0, 0.6, 0],
              scale: [0.4, 1.3, 0.6],
            }}
            transition={{
              duration: 7.5,
              repeat: Infinity,
              ease: "easeOut",
              delay: 2.5
            }}
            className="absolute bottom-0 right-[50%] w-11 h-11 bg-white/35 rounded-full backdrop-blur-sm border border-white/25"
          />
          <motion.div
            animate={{
              y: [0, -290],
              opacity: [0, 0.7, 0],
              scale: [0.3, 1, 0.5],
            }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: "easeOut",
              delay: 1.5
            }}
            className="absolute bottom-0 left-[70%] w-13 h-13 bg-white/40 rounded-full backdrop-blur-sm border border-white/30"
          />
          <motion.div
            animate={{
              y: [0, -310],
              opacity: [0, 0.5, 0],
              scale: [0.4, 1.1, 0.6],
            }}
            transition={{
              duration: 6.8,
              repeat: Infinity,
              ease: "easeOut",
              delay: 3
            }}
            className="absolute bottom-0 right-[8%] w-10 h-10 bg-white/30 rounded-full backdrop-blur-sm border border-white/20"
          />
          
          <div className="relative z-10">
            <motion.h1
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ 
                delay: 0.3, 
                type: "spring", 
                stiffness: 200,
                damping: 20
              }}
              className="text-2xl md:text-3xl font-bold mb-2"
            >
              Welcome back, {userData.name}!{" "}
              <motion.span
                animate={{
                  rotate: [0, 14, -8, 14, -4, 10, 0],
                  scale: [1, 1.2, 1, 1.1, 1, 1.1, 1]
                }}
                transition={{
                  duration: 2.5,
                  repeat: Infinity,
                  repeatDelay: 3,
                  ease: "easeInOut"
                }}
                className="inline-block origin-bottom"
              >
                👋
              </motion.span>
            </motion.h1>
            <motion.p
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ 
                delay: 0.5, 
                type: "spring", 
                stiffness: 200,
                damping: 20
              }}
              className="text-white/90 text-sm md:text-base leading-relaxed"
            >
              Manage complaints assigned to the{" "}
              <span className="text-white font-bold bg-white/20 px-2 sm:px-3 py-1 rounded-lg backdrop-blur-sm inline-block mt-2">
                {userData.department ? formatDepartmentName(userData.department) : 'Department'}
              </span>
            </motion.p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <StatsCard
            icon={<FaClipboardCheck />}
            label="Assigned"
            value={stats.assigned}
            color="from-[#4D6175] to-[#6D8196]"
            delay={0.1}
          />
          <StatsCard
            icon={<FaHourglassHalf />}
            label="In Progress"
            value={stats.inProgress}
            color="from-[#5F7387] to-[#7B8FA4]"
            delay={0.2}
          />
          <StatsCard
            icon={<FaCheckCircle />}
            label="Resolved"
            value={stats.resolved}
            color="from-[#6D8196] to-[#8AA0B4]"
            delay={0.3}
          />
          <StatsCard
            icon={<FaClock />}
            label="Overdue"
            value={stats.overdue}
            color="from-[#8B6B4A] to-[#B08968]"
            delay={0.4}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <QuickActionCard
            icon={<FaBell />}
            title="View Complaints"
            description="Check all assigned complaints"
            onClick={() => setActiveView("complaints")}
          />
          <QuickActionCard
            icon={<FaChartBar />}
            title="View Reports"
            description="Check department analytics"
            onClick={() => setActiveView("reports")}
          />
        </motion.div>
      </motion.div>
    );
  }

  function renderComplaints() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md">
          <div className="p-4 md:p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <h2 className="text-xl md:text-2xl font-semibold">
              Department Complaints
            </h2>
            <span className="inline-flex w-fit items-center rounded-full border border-[#A9B7C5] bg-gradient-to-r from-[#E8EEF5] to-[#DDE7F1] px-3 py-1 text-xs sm:text-sm font-semibold text-[#2E4256] shadow-[0_10px_24px_rgba(46,66,86,0.22)]">
              Total {filteredComplaints.length} Complaint{filteredComplaints.length === 1 ? "" : "s"}
            </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative group">
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 180 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    const auth = JSON.parse(localStorage.getItem("departmentAuth") || "{}");
                    if (auth.token && userData.department) {
                      fetchComplaints(auth.token, userData.department);
                    }
                  }}
                  disabled={complaintsLoading}
                  className="p-2 rounded-lg border-2 border-[#B7C3CF] hover:border-[#4D6175] hover:bg-[#E8ECE4] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaSync className="text-lg text-[#5A6E82] hover:text-[#4D6175]" />
                </motion.button>
                <span className="absolute -bottom-8 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:block">
                  Reload complaints
                </span>
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white rounded-lg hover:shadow-lg transition md:hidden"
              >
                <FaFilter />
                <span>Filters</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          <motion.div
            initial={false}
            animate={{ height: showFilters || window.innerWidth >= 768 ? "auto" : 0, opacity: showFilters || window.innerWidth >= 768 ? 1 : 0 }}
            className={`${showFilters || window.innerWidth >= 768 ? "mb-4" : ""}`}
          >
            <div className="p-3 md:p-4 bg-gradient-to-r from-[#F1F2E8] to-[#E8ECE4] rounded-xl border border-[#C7D0C2]">
              <div className="flex items-center gap-2 mb-3">
                <FaFilter className="text-[#4D6175] text-lg" />
                <h3 className="text-sm md:text-base font-semibold text-[#44586B]">Filter Complaints</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_140px] gap-3 items-end">
                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#44586B] mb-1.5">
                    Status
                  </label>
                  <DashboardSelect
                    name="status"
                    value={tempFilters.status}
                    onChange={handleTempFilterChange}
                    options={["All Status", "Assigned", "In Progress", "Resolved", "Rejected", "Overdue"]}
                    placeholder="All Status"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#44586B] mb-1.5">
                    Priority
                  </label>
                  <DashboardSelect
                    name="priority"
                    value={tempFilters.priority}
                    onChange={handleTempFilterChange}
                    options={["All Priorities", "High", "Medium", "Low"]}
                    placeholder="All Priorities"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#44586B] mb-1.5">
                    Month
                  </label>
                  <MonthYearPicker
                    name="selectedMonth"
                    value={tempFilters.selectedMonth || ""}
                    onChange={handleTempFilterChange}
                    placeholder="All Months"
                  />
                </div>

                <div className="flex items-end">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSearch}
                    className="w-full px-4 py-2.5 bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white rounded-lg font-semibold text-sm md:text-base hover:shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <FaSearch />
                    <span>Search</span>
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
          </div>

          <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
            <table className="w-full divide-y divide-[#D3DACE]">
              <thead className="bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium whitespace-nowrap">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium whitespace-nowrap">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium whitespace-nowrap">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium whitespace-nowrap">
                    Deadline
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-medium whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-[#F7F7F0] divide-y divide-[#DDE3D8]">
                {complaintsLoading ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center">
                      <FaSpinner className="animate-spin inline-block text-2xl text-[#4D6175]" />
                      <p className="mt-2 text-[#5A6E82]">Loading complaints...</p>
                    </td>
                  </tr>
                ) : filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center">
                      <div className="flex flex-col items-center justify-center text-[#8FA0B1]">
                        <FaBell className="text-4xl mb-3 opacity-50" />
                        <p className="text-base font-semibold text-[#5A6E82]">No complaints yet</p>
                        <p className="text-sm mt-1">Complaints for your department will appear here</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedComplaints.map((c, idx) => (
                      <motion.tr
                        key={c.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="hover:bg-[#ECEDE3] transition"
                      >
                        <td className="px-4 py-3 text-sm font-medium whitespace-nowrap">{c.id}</td>

                        <td className="px-4 py-3 text-sm">
                          <div className="font-semibold">{c.type || c.category}</div>
                          <div className="text-xs text-[#6B7F93] mt-1 max-w-[200px] line-clamp-2">
                            {c.description || ""}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-sm">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(
                              c.urgency || c.priority
                            )}`}
                          >
                            {(c.urgency || c.priority || "medium").charAt(0).toUpperCase() + (c.urgency || c.priority || "medium").slice(1)}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-sm">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                              c.status
                            )}`}
                          >
                            {c.status}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-sm whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            {c.deadline && <CountdownTimer deadline={c.deadline} status={c.status} submittedAt={c.submittedAt || c.submitted} />}
                            <div className="font-semibold text-red-600">
                              {c.deadline ? new Date(c.deadline).toLocaleString('en-US', { 
                                year: 'numeric', 
                                month: 'short', 
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              }) : 'N/A'}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-sm">
                          <div className="flex flex-nowrap gap-1.5 sm:gap-2">
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleView(c.id)}
                              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-xs sm:text-sm hover:bg-[#ECEDE3] hover:border-[#8FA0B1] transition-all whitespace-nowrap"
                            >
                              <FaEye className="flex-shrink-0" />
                              <span className="hidden sm:inline">View</span>
                            </motion.button>

                            {/* Wrong Department Button - Only show when status is Assigned */}
                            {c.status === "Assigned" && (
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleUnassignComplaint(c)}
                                disabled={unassigningComplaint === c.id}
                                className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1.5 border-2 border-[#D7B1B1] rounded-lg text-xs text-[#8A4343] bg-[#FDF5F5] hover:bg-[#F8EAEA] hover:border-[#C98E8E] transition-all whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Mark as wrongly assigned"
                              >
                                {unassigningComplaint === c.id ? (
                                  <FaSpinner className="animate-spin flex-shrink-0" />
                                ) : (
                                  <MdCancel className="flex-shrink-0" />
                                )}
                                <span className="hidden lg:inline">Wrong</span>
                              </motion.button>
                            )}

                            {c.status === "Assigned" && (
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleMarkInProgress(c.id)}
                                disabled={updatingStatus === c.id}
                                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white rounded-lg text-xs sm:text-sm hover:from-[#3F5569] hover:to-[#5F7387] shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                {updatingStatus === c.id ? (
                                  <>
                                    <motion.div
                                      animate={{ rotate: 360 }}
                                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                    >
                                      <FaSpinner className="flex-shrink-0" />
                                    </motion.div>
                                    <span className="hidden xs:inline">Starting...</span>
                                  </>
                                ) : (
                                  "Start"
                                )}
                              </motion.button>
                            )}

                            {c.status === "In Progress" && (
                              <>
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => handleMarkResolved(c.id)}
                                  className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-gradient-to-r from-[#4F7A64] to-[#3F6854] text-white rounded-lg text-xs sm:text-sm hover:from-[#456D5A] hover:to-[#375947] shadow-sm hover:shadow-md transition-all whitespace-nowrap"
                                >
                                  <FaCheckCircle className="flex-shrink-0 sm:hidden" />
                                  <span>Resolve</span>
                                </motion.button>
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => handleMarkRejected(c.id)}
                                  className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-gradient-to-r from-[#8A5A5A] to-[#734646] text-white rounded-lg text-xs sm:text-sm hover:from-[#7A4E4E] hover:to-[#643B3B] shadow-sm hover:shadow-md transition-all whitespace-nowrap"
                                >
                                  <FaTimes className="flex-shrink-0 sm:hidden" />
                                  <span>Reject</span>
                                </motion.button>
                              </>
                            )}

                            {c.status === "Resolved" && (
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleOpenRemarks(c)}
                                className="inline-flex items-center gap-1 px-2 md:px-3 py-1 md:py-1.5 bg-gradient-to-r from-[#5A6E82] to-[#6D8196] text-white rounded-lg text-xs md:text-sm border border-[#8EA2B5]/50 hover:from-[#4D6175] hover:to-[#5F7387] hover:shadow-lg transition-all"
                              >
                                <FaComments />
                                <span className="hidden md:inline">Remarks</span>
                              </motion.button>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))
                )}
                  </tbody>
                </table>
          </div>

          <div className="p-4 md:px-6 md:pb-6 flex items-center justify-center gap-3">
            <button
              onClick={() => setComplaintsPage((current) => Math.max(1, current - 1))}
              disabled={complaintsPage === 1 || filteredComplaints.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-sm font-semibold text-[#3F5569] hover:bg-[#ECEDE3] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{"<"}</span>
              <span>Previous</span>
            </button>

            <span className="text-sm font-semibold text-[#4D6175]">
              Page {filteredComplaints.length === 0 ? 0 : complaintsPage} of {filteredComplaints.length === 0 ? 0 : complaintsTotalPages}
            </span>

            <button
              onClick={() =>
                setComplaintsPage((current) => Math.min(complaintsTotalPages, current + 1))
              }
              disabled={complaintsPage >= complaintsTotalPages || filteredComplaints.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-sm font-semibold text-[#3F5569] hover:bg-[#ECEDE3] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <span>{">"}</span>
            </button>
          </div>
        </div>

        {/* View Modal */}
        <AnimatePresence>
          {selected && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4"
            >
              <div
                className="absolute inset-0 bg-black/50"
                onClick={() => setSelected(null)}
              ></div>

              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative z-10 w-full max-w-xl bg-[#F7F7F0] border border-[#D3DACE] rounded-xl md:rounded-2xl shadow-2xl mx-auto max-h-[95vh] flex flex-col"
              >
                <div className="p-3 md:p-4 border-b flex justify-between items-start bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white flex-shrink-0">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base md:text-lg font-semibold truncate">
                      {selected.category}
                    </h3>
                    <p className="text-xs opacity-90 truncate">{selected.department}</p>
                  </div>

                  <button
                    onClick={() => setSelected(null)}
                    className="text-white hover:bg-white/20 p-2 rounded transition flex-shrink-0 ml-2"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="p-4 md:p-6 space-y-3 overflow-y-auto flex-1">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      ID:
                    </span>
                    <span className="text-xs md:text-sm text-[#2E4256] font-medium">{selected.id}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Category:
                    </span>
                    <span className="text-xs md:text-sm text-[#2E4256] text-right break-words">{selected.category}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Department:
                    </span>
                    <span className="text-xs md:text-sm text-[#2E4256] text-right break-words">{selected.department}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Assigned To:
                    </span>
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-[#E3EAF0] text-[#4D6175] rounded-full">
                      {selected.assignedTo || selected.assignedRole || "N/A"}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Priority:
                    </span>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(
                        selected.urgency || selected.priority
                      )}`}
                    >
                      {((selected.urgency || selected.priority || "medium").charAt(0).toUpperCase() + (selected.urgency || selected.priority || "medium").slice(1))}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Status:
                    </span>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                        selected.status
                      )}`}
                    >
                      {selected.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Submitted:
                    </span>
                    <span className="text-xs md:text-sm text-[#2E4256] text-right">
                      {selected.submitted ? new Date(selected.submitted).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      }) : selected.submitted}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B]">
                      Deadline:
                    </span>
                    <span className="text-xs md:text-sm text-red-600 font-semibold text-right">
                      {selected.deadline ? new Date(selected.deadline).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      }) : 'N/A'}
                    </span>
                  </div>

                  <div className="pt-3 border-t">
                    <span className="text-xs md:text-sm font-semibold text-[#44586B] block mb-2">
                      Description:
                    </span>
                    <p className="text-xs md:text-sm text-[#44586B] leading-relaxed">
                      {selected.description}
                    </p>
                  </div>
                </div>

                <div className="p-3 md:p-4 border-t flex flex-col sm:flex-row gap-2 bg-[#ECEDE3] flex-shrink-0">
                  <button
                    onClick={() => setSelected(null)}
                    className="w-full sm:flex-1 px-4 py-2.5 md:py-2 border-2 border-[#B7C3CF] bg-[#F7F7F0] rounded-lg text-sm md:text-sm font-medium hover:bg-[#ECEDE3] transition-all"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Remarks Modal */}
        <AnimatePresence>
          {showRemarks && remarksComplaint && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4"
            >
              <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={() => setShowRemarks(false)}
              ></div>

              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="relative z-10 w-full max-w-2xl bg-[#F7F7F0] border border-[#D3DACE] rounded-xl sm:rounded-2xl shadow-2xl mx-auto overflow-hidden"
              >
                <div className="p-3 sm:p-4 md:p-6 border-b flex justify-between items-start bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white">
                  <div className="flex-1 min-w-0">
                    <motion.h3
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="text-base sm:text-lg md:text-xl font-bold truncate flex items-center gap-2"
                    >
                      <FaComments className="flex-shrink-0" />
                      <span className="truncate">
                        {remarksAction === 'resolve' && 'Resolve Complaint'}
                        {remarksAction === 'reject' && 'Reject Complaint'}
                        {remarksAction === 'view' && 'View Remarks'}
                      </span>
                    </motion.h3>
                    <motion.p
                      initial={{ x: -20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="text-xs sm:text-sm opacity-90 truncate mt-1"
                    >
                      {remarksComplaint.id} - {remarksComplaint.category}
                    </motion.p>
                  </div>

                  <motion.button
                    whileHover={{ rotate: 90, scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowRemarks(false)}
                    className="text-white hover:bg-white/20 p-2 rounded-full transition flex-shrink-0 ml-2"
                  >
                    <FaTimes size={20} />
                  </motion.button>
                </div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="p-4 sm:p-6 md:p-8"
                >
                  {remarksAction === 'view' ? (
                    <div>
                      <label className="block text-xs sm:text-sm md:text-base font-semibold text-[#44586B] mb-2 sm:mb-3">
                        Remarks:
                      </label>
                      <div className="w-full border-2 border-[#B7C3CF] rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm md:text-base bg-gradient-to-r from-[#F4F8FB] to-[#EAF0F5] text-[#2E4256] min-h-[120px] sm:min-h-[150px] whitespace-pre-wrap break-words">
                        {remarksComplaint.remarks || 'No remarks available for this complaint.'}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs sm:text-sm md:text-base font-semibold text-[#44586B] mb-2 sm:mb-3">
                        {remarksAction === 'resolve' ? 'Resolution Remarks:' : 'Rejection Reason:'}
                      </label>
                      <textarea
                        value={remarksText}
                        onChange={(e) => setRemarksText(e.target.value)}
                        placeholder="Write your remarks here...\n\n(A system message will be automatically added below your remarks)"
                        rows={5}
                        className="w-full border-2 border-[#B7C3CF] rounded-lg sm:rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm md:text-base bg-[#FCFDFC] text-[#2E4256] placeholder:text-[#7B8FA4] focus:outline-none focus:border-[#4D6175] focus:ring-2 sm:ring-4 focus:ring-[#6D8196]/25 transition-all resize-none"
                      />
                      <div className="mt-2 sm:mt-3 p-2 sm:p-3 bg-gradient-to-r from-[#F1F5F8] to-[#E8EEF4] rounded-lg border border-[#D0DBE5]">
                        <p className="text-[10px] sm:text-xs text-[#6B7F93] font-semibold mb-1 sm:mb-2">System Message (Auto-added):</p>
                        <p className="text-xs sm:text-sm text-[#5A6E82] italic">
                          Thank you for using our AI-based intelligent Smart Complaint System. Your complaint has been processed by our department.
                        </p>
                      </div>
                    </div>
                  )}

                  <motion.div
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-4 sm:mt-6 flex flex-col sm:flex-row gap-2 sm:gap-3"
                  >
                    <button
                      onClick={() => setShowRemarks(false)}
                      className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 border-2 border-[#B7C3CF] bg-[#F8FAFC] rounded-lg sm:rounded-xl text-xs sm:text-sm md:text-base text-[#44586B] font-semibold hover:bg-[#EEF3F8] hover:border-[#8FA0B1] transition-all"
                    >
                      {remarksAction === 'view' ? 'Close' : 'Cancel'}
                    </button>
                    {remarksAction !== 'view' && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSendRemarks}
                        disabled={!remarksText.trim() || isSendingRemarks}
                        className={`flex-1 px-4 sm:px-6 py-2.5 sm:py-3 text-white rounded-lg sm:rounded-xl font-semibold text-xs sm:text-sm md:text-base hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                          remarksAction === 'resolve' 
                            ? 'bg-gradient-to-r from-[#4F7A64] to-[#3F6854] hover:from-[#456D5A] hover:to-[#375947]' 
                            : 'bg-gradient-to-r from-[#8A5A5A] to-[#734646] hover:from-[#7A4E4E] hover:to-[#643B3B]'
                        }`}
                      >
                        {isSendingRemarks ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            >
                              <FaSpinner className="flex-shrink-0" />
                            </motion.div>
                            <span className="truncate">{remarksAction === 'resolve' ? 'Resolving...' : 'Rejecting...'}</span>
                          </>
                        ) : (
                          <>
                            {remarksAction === 'resolve' ? <FaCheckCircle className="flex-shrink-0" /> : <FaTimes className="flex-shrink-0" />}
                            <span className="truncate">{remarksAction === 'resolve' ? 'Resolve' : 'Reject'}</span>
                          </>
                        )}
                      </motion.button>
                    )}
                  </motion.div>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  function generatePDF() {
    setIsDownloadingReport(true);
    
    // Small delay to allow UI to update
    setTimeout(() => {
      // Calculate report data from actual complaints
      const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const monthlyData = {};
      
      complaints.forEach(complaint => {
        const date = new Date(complaint.submittedAt || complaint.submitted || complaint.createdAt);
        const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
        const monthName = monthNames[date.getMonth()];
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = {
            month: monthName,
            year: date.getFullYear(),
            assigned: 0,
            resolved: 0,
            rejected: 0,
            pending: 0
          };
        }
        
        monthlyData[monthKey].assigned++;
        
        if (complaint.status === "Resolved") {
          monthlyData[monthKey].resolved++;
        } else if (complaint.status === "Rejected") {
          monthlyData[monthKey].rejected++;
        } else {
          monthlyData[monthKey].pending++;
        }
      });

      const reportData = Object.values(monthlyData).sort((a, b) => {
        const monthA = monthNames.indexOf(a.month);
        const monthB = monthNames.indexOf(b.month);
        return monthA - monthB;
      });

      const totalComplaints = complaints.length;
      const totalResolved = complaints.filter(c => c.status === "Resolved").length;
      const totalPending = complaints.filter(c => c.status !== "Resolved" && c.status !== "Rejected").length;
      const totalRejected = complaints.filter(c => c.status === "Rejected").length;
      const successRate = totalComplaints > 0 ? Math.round((totalResolved / totalComplaints) * 100) : 0;

      // Create PDF using jsPDF
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;

      // Helper function to add header
      const addHeader = () => {
        // Add gradient background for header
        doc.setFillColor(66, 86, 106);
        doc.rect(0, 0, pageWidth, 50, "F");
        
        // Soft slate overlay
        doc.setFillColor(109, 129, 150);
        doc.setGState(doc.GState({opacity: 0.3}));
        doc.rect(0, 0, pageWidth, 50, "F");
        doc.setGState(doc.GState({opacity: 1}));
        
        // Header text - all centered
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(28);
        doc.setFont("helvetica", "bold");
        doc.text("Smart Complaint System", pageWidth / 2, 15, { align: "center" });
        
        doc.setFontSize(11);
        doc.setFont("helvetica", "normal");
        doc.text("AI Enabled Automation", pageWidth / 2, 22, { align: "center" });
        
        doc.setFontSize(16);
        doc.setFont("helvetica", "bold");
        doc.text("Sukkur IBA University", pageWidth / 2, 30, { align: "center" });
        
        // Divider line
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.5);
        doc.line(margin, 35, pageWidth - margin, 35);
        
        // Report title centered at bottom
        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text("Department Performance Report", pageWidth / 2, 44, { align: "center" });
      };

      // Helper function to add footer
      const addFooter = (pageNumber) => {
        // Footer background
        doc.setFillColor(46, 66, 86);
        doc.rect(0, pageHeight - 25, pageWidth, 25, "F");
        
        doc.setTextColor(255, 255, 255);
        
        // Left side
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Smart Complaint System", margin, pageHeight - 15);
        
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text("Sukkur IBA University", margin, pageHeight - 10);
        
        // Right side
        const reportDate = new Date().toLocaleString("en-US", { 
          year: "numeric", 
          month: "long", 
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        });
        doc.setFontSize(9);
        doc.text(`Generated: ${reportDate}`, pageWidth - margin, pageHeight - 15, { align: "right" });
        doc.text(`Page ${pageNumber}`, pageWidth - margin, pageHeight - 10, { align: "right" });
      };

      // Add first page header
      addHeader();

      let yPos = 60;

      // Department name
      doc.setFillColor(241, 242, 232);
      doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 12, 3, 3, "F");
      doc.setTextColor(46, 66, 86);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(`${userData.department || 'Department'} - Performance Analysis`, pageWidth / 2, yPos + 8, { align: "center" });
      
      yPos += 20;

      // Stats boxes
      const statBoxWidth = (pageWidth - 2 * margin - 12) / 4;
      const stats = [
        { label: "Total", value: totalComplaints, color: [77, 97, 117] },
        { label: "Resolved", value: totalResolved, color: [95, 115, 135] },
        { label: "Pending", value: totalPending, color: [109, 129, 150] },
        { label: "Rate", value: `${successRate}%`, color: [139, 107, 74] }
      ];

      stats.forEach((stat, idx) => {
        const xPos = margin + idx * (statBoxWidth + 4);
        
        // Draw stat box
        doc.setFillColor(...stat.color);
        doc.roundedRect(xPos, yPos, statBoxWidth, 20, 2, 2, "F");
        
        // Value
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text(stat.value.toString(), xPos + statBoxWidth / 2, yPos + 10, { align: "center" });
        
        // Label
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text(stat.label, xPos + statBoxWidth / 2, yPos + 16, { align: "center" });
      });

      yPos += 30;

      // Monthly Performance Table
      doc.setTextColor(46, 66, 86);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Monthly Performance Breakdown", margin, yPos);
      
      // Add line below title in the same color
      yPos += 2;
      doc.setDrawColor(77, 97, 117);
      doc.setLineWidth(0.8);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      
      yPos += 6;

      // Table data
      const tableData = reportData.map(row => {
        const rate = row.assigned > 0 ? Math.round((row.resolved / row.assigned) * 100) : 0;
        return [
          `${row.month} ${row.year}`,
          row.assigned.toString(),
          row.resolved.toString(),
          row.pending.toString(),
          `${rate}%`
        ];
      });

      if (tableData.length === 0) {
        tableData.push(['No data available', '-', '-', '-', '-']);
      }

      // Calculate column widths to match stats boxes width
      const tableWidth = pageWidth - 2 * margin;
      const col1Width = tableWidth * 0.35; // 35% for month
      const colWidth = tableWidth * 0.1625; // 16.25% for each of the 4 remaining columns

      autoTable(doc, {
        startY: yPos,
        head: [['Month', 'Assigned', 'Resolved', 'Pending', 'Rate']],
        body: tableData,
        theme: 'grid',
        headStyles: {
          fillColor: [77, 97, 117],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 11,
          halign: 'left'
        },
        bodyStyles: {
          fontSize: 10,
          textColor: [46, 66, 86]
        },
        alternateRowStyles: {
          fillColor: [247, 247, 240]
        },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: col1Width },
          1: { halign: 'center', cellWidth: colWidth },
          2: { halign: 'center', cellWidth: colWidth, textColor: [5, 150, 105] },
          3: { halign: 'center', cellWidth: colWidth, textColor: [220, 38, 38] },
          4: { halign: 'center', cellWidth: colWidth, fontStyle: 'bold' }
        },
        margin: { left: margin, right: margin, bottom: 35 },
        tableWidth: 'auto',
        didDrawPage: function(data) {
          // Don't add header/footer in didDrawPage as we'll add them manually
        }
      });

      // Get Y position after table
      const finalY = doc.lastAutoTable.finalY + 15;

      // Key Insights Section
      if (finalY < pageHeight - 80) { // Check if there's space on current page
        doc.setTextColor(46, 66, 86);
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("Key Insights", margin, finalY);
        
        // Add line below title
        doc.setDrawColor(77, 97, 117);
        doc.setLineWidth(0.8);
        doc.line(margin, finalY + 2, pageWidth - margin, finalY + 2);

        let insightY = finalY + 10;

        // Generate insights based on data
        const avgResolutionRate = reportData.length > 0 
          ? Math.round(reportData.reduce((acc, row) => {
              const rate = row.assigned > 0 ? (row.resolved / row.assigned) * 100 : 0;
              return acc + rate;
            }, 0) / reportData.length) 
          : 0;

        const bestMonth = reportData.reduce((best, row) => {
          const rate = row.assigned > 0 ? (row.resolved / row.assigned) * 100 : 0;
          const bestRate = best.assigned > 0 ? (best.resolved / best.assigned) * 100 : 0;
          return rate > bestRate ? row : best;
        }, reportData[0] || { month: 'N/A', year: '', resolved: 0, assigned: 1 });

        const totalRejected = complaints.filter(c => c.status === "Rejected").length;

        // Insight box background
        doc.setFillColor(241, 242, 232);
        doc.roundedRect(margin, insightY, pageWidth - 2 * margin, 32, 2, 2, "F");

        // Add border
        doc.setDrawColor(211, 218, 206);
        doc.setLineWidth(0.5);
        doc.roundedRect(margin, insightY, pageWidth - 2 * margin, 32, 2, 2, "S");

        insightY += 11;

        doc.setTextColor(46, 66, 86);
        doc.setFontSize(10);

        // Insight 1
        doc.setFont("helvetica", "bold");
        doc.text("• Overall Performance:", margin + 5, insightY);
        const textWidth1 = doc.getTextWidth("• Overall Performance: ");
        doc.setFont("helvetica", "normal");
        doc.text(`The department has handled ${totalComplaints} complaint${totalComplaints !== 1 ? 's' : ''} with a ${successRate}% resolution rate.`, margin + 5 + textWidth1, insightY);
        insightY += 5;

        // Insight 2
        if (bestMonth && bestMonth.month !== 'N/A') {
          const bestRate = bestMonth.assigned > 0 ? Math.round((bestMonth.resolved / bestMonth.assigned) * 100) : 0;
          doc.setFont("helvetica", "bold");
          doc.text("• Best Performance:", margin + 5, insightY);
          const textWidth2 = doc.getTextWidth("• Best Performance: ");
          doc.setFont("helvetica", "normal");
          doc.text(`${bestMonth.month} ${bestMonth.year} achieved the highest resolution rate of ${bestRate}%.`, margin + 5 + textWidth2, insightY);
          insightY += 5;
        }

        // Insight 3
        const statusText = totalPending > 0 
          ? `${totalPending} complaint${totalPending !== 1 ? 's are' : ' is'} currently pending and require${totalPending === 1 ? 's' : ''} attention.`
          : `All complaints have been addressed with no pending items.`;
        doc.setFont("helvetica", "bold");
        doc.text("• Current Status:", margin + 5, insightY);
        const textWidth3 = doc.getTextWidth("• Current Status: ");
        doc.setFont("helvetica", "normal");
        doc.text(statusText, margin + 5 + textWidth3, insightY);
        insightY += 5;

        // Insight 4 - Trend
        if (reportData.length >= 2) {
          const recentMonth = reportData[reportData.length - 1];
          const previousMonth = reportData[reportData.length - 2];
          const recentRate = recentMonth.assigned > 0 ? Math.round((recentMonth.resolved / recentMonth.assigned) * 100) : 0;
          const previousRate = previousMonth.assigned > 0 ? Math.round((previousMonth.resolved / previousMonth.assigned) * 100) : 0;
          const trend = recentRate > previousRate ? "improved" : recentRate < previousRate ? "decreased" : "remained stable";
          doc.setFont("helvetica", "bold");
          doc.text("• Recent Trend:", margin + 5, insightY);
          const textWidth4 = doc.getTextWidth("• Recent Trend: ");
          doc.setFont("helvetica", "normal");
          doc.text(`Performance has ${trend} compared to the previous month.`, margin + 5 + textWidth4, insightY);
        }
      }

      // Add footers to all pages
      const totalPages = doc.internal.pages.length - 1;
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(i);
      }

      // Save the PDF
      const fileName = `${userData.department || 'Department'}_Report_${new Date().toISOString().split("T")[0]}.pdf`;
      doc.save(fileName);
      
      // Reset downloading state
      setTimeout(() => {
        setIsDownloadingReport(false);
      }, 500);
    }, 100);
  }

  function renderReports() {
    // Calculate report data from actual complaints
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthlyData = {};
    
    complaints.forEach(complaint => {
      const date = new Date(complaint.submittedAt || complaint.submitted || complaint.createdAt);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      const monthName = monthNames[date.getMonth()];
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: monthName,
          year: date.getFullYear(),
          assigned: 0,
          resolved: 0,
          rejected: 0,
          pending: 0
        };
      }
      
      monthlyData[monthKey].assigned++;
      
      if (complaint.status === "Resolved") {
        monthlyData[monthKey].resolved++;
      } else if (complaint.status === "Rejected") {
        monthlyData[monthKey].rejected++;
      } else {
        monthlyData[monthKey].pending++;
      }
    });

    const reportData = Object.values(monthlyData).sort((a, b) => {
      const monthA = monthNames.indexOf(a.month);
      const monthB = monthNames.indexOf(b.month);
      return monthA - monthB;
    });

    const totalComplaints = complaints.length;
    const totalResolved = complaints.filter(c => c.status === "Resolved").length;
    const totalPending = complaints.filter(c => c.status !== "Resolved" && c.status !== "Rejected").length;
    const successRate = totalComplaints > 0 ? Math.round((totalResolved / totalComplaints) * 100) : 0;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md p-3 sm:p-4 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
            <motion.h2
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="text-lg sm:text-xl md:text-2xl font-semibold flex items-center gap-2"
            >
              <FaChartBar className="text-[#4D6175] flex-shrink-0" />
              <span className="truncate">Department Report</span>
            </motion.h2>

            <motion.button
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              whileHover={{ scale: isDownloadingReport ? 1 : 1.05 }}
              whileTap={{ scale: isDownloadingReport ? 1 : 0.95 }}
              onClick={generatePDF}
              disabled={isDownloadingReport}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white rounded-lg hover:shadow-lg transition text-sm sm:text-base whitespace-nowrap disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isDownloadingReport ? (
                <FaSpinner className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 animate-spin" />
              ) : (
                <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )}
              <span>{isDownloadingReport ? 'Generating...' : 'Download Report'}</span>
            </motion.button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4 mb-4 sm:mb-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 260, damping: 20 }}
              whileHover={{ 
                scale: 1.05, 
                y: -8,
                transition: { type: "spring", stiffness: 400, damping: 10 }
              }}
              className="bg-gradient-to-br from-[#4D6175] to-[#6D8196] p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl text-white shadow-lg cursor-pointer relative overflow-hidden"
            >
              <motion.div
                animate={{
                  rotate: [0, 360],
                  scale: [1, 1.2, 1],
                  opacity: [0.3, 0.5, 0.3]
                }}
                transition={{
                  duration: 8,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute -top-8 -right-8 w-32 h-32 bg-white/20 rounded-full blur-2xl"
              />
              <div className="relative z-10">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 500 }}
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                >
                  {totalComplaints}
                </motion.div>
                <div className="text-xs sm:text-sm font-bold opacity-90">Total Complaints</div>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 260, damping: 20 }}
              whileHover={{ 
                scale: 1.05, 
                y: -8,
                transition: { type: "spring", stiffness: 400, damping: 10 }
              }}
              className="bg-gradient-to-br from-[#5F7387] to-[#7B8FA4] p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl text-white shadow-lg cursor-pointer relative overflow-hidden"
            >
              <motion.div
                animate={{
                  rotate: [0, -360],
                  scale: [1, 1.3, 1],
                  opacity: [0.3, 0.5, 0.3]
                }}
                transition={{
                  duration: 10,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute -bottom-8 -left-8 w-32 h-32 bg-white/20 rounded-full blur-2xl"
              />
              <div className="relative z-10">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.4, type: "spring", stiffness: 500 }}
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                >
                  {totalResolved}
                </motion.div>
                <div className="text-xs sm:text-sm font-bold opacity-90">Resolved</div>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, type: "spring", stiffness: 260, damping: 20 }}
              whileHover={{ 
                scale: 1.05, 
                y: -8,
                transition: { type: "spring", stiffness: 400, damping: 10 }
              }}
              className="bg-gradient-to-br from-[#6D8196] to-[#8AA0B4] p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl text-white shadow-lg cursor-pointer relative overflow-hidden"
            >
              <motion.div
                animate={{
                  rotate: [0, 360],
                  scale: [1.1, 1, 1.1],
                  opacity: [0.3, 0.5, 0.3]
                }}
                transition={{
                  duration: 9,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 bg-white/20 rounded-full blur-2xl"
              />
              <div className="relative z-10">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.45, type: "spring", stiffness: 500 }}
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                >
                  {totalPending}
                </motion.div>
                <div className="text-xs sm:text-sm font-bold opacity-90">Pending</div>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 260, damping: 20 }}
              whileHover={{ 
                scale: 1.05, 
                y: -8,
                transition: { type: "spring", stiffness: 400, damping: 10 }
              }}
              className="bg-gradient-to-br from-[#8B6B4A] to-[#B08968] p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl text-white shadow-lg cursor-pointer relative overflow-hidden"
            >
              <motion.div
                animate={{
                  rotate: [0, 360],
                  scale: [1.2, 1, 1.2],
                  opacity: [0.3, 0.5, 0.3]
                }}
                transition={{
                  duration: 12,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-white/20 rounded-full blur-2xl"
              />
              <div className="relative z-10">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: "spring", stiffness: 500 }}
                  className="text-2xl sm:text-3xl md:text-4xl font-bold mb-1 sm:mb-2"
                >
                  {successRate}%
                </motion.div>
                <div className="text-xs sm:text-sm font-bold opacity-90">Success Rate</div>
              </div>
            </motion.div>
          </div>

          <div className="overflow-x-auto -mx-3 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-full divide-y divide-[#D3DACE]">
                <thead className="bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white">
                  <tr>
                    <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-medium">Month</th>
                    <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-medium">Assigned</th>
                    <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-medium">Resolved</th>
                    <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-medium">Pending</th>
                    <th className="px-3 sm:px-4 py-2 sm:py-3 text-left text-xs sm:text-sm font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody className="bg-[#F7F7F0] divide-y divide-[#DDE3D8]">
                  {reportData.length > 0 ? reportData.map((row, idx) => {
                    const rate = row.assigned > 0 ? Math.round((row.resolved / row.assigned) * 100) : 0;
                    const rateColor = rate >= 85 ? 'bg-green-100 text-green-700' : rate >= 70 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';
                    
                    return (
                      <motion.tr
                        key={`${row.month}-${row.year}`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="hover:bg-[#ECEDE3] transition"
                      >
                        <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-medium text-[#2E4256] whitespace-nowrap">{row.month} {row.year}</td>
                        <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-[#44586B]">{row.assigned}</td>
                        <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-green-600 font-semibold">{row.resolved}</td>
                        <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-red-600 font-semibold">{row.pending}</td>
                        <td className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">
                          <span className={`inline-flex px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold ${rateColor}`}>
                            {rate}%
                          </span>
                        </td>
                      </motion.tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan="5" className="px-4 py-8 sm:py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-[#8FA0B1]">
                          <FaChartBar className="text-3xl sm:text-4xl md:text-5xl mb-3 sm:mb-4 opacity-50" />
                          <p className="text-sm sm:text-base md:text-lg font-semibold text-[#5A6E82]">No complaints yet</p>
                          <p className="text-xs sm:text-sm mt-2">Report data will appear here once complaints are assigned</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  function renderFeedback() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center min-h-[60vh]"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="text-center p-8 bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-xl max-w-md"
        >
          <motion.div
            animate={{ 
              rotate: [0, 10, -10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              repeatDelay: 1
            }}
            className="inline-block"
          >
            <FaComments className="text-7xl text-[#4D6175] mx-auto mb-4" />
          </motion.div>
          <motion.h2
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-2xl md:text-3xl font-bold mb-3 bg-gradient-to-r from-[#4D6175] to-[#2E4256] bg-clip-text text-transparent"
          >
            Feedback Module
          </motion.h2>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-[#5A6E82] text-lg"
          >
            Coming Soon...
          </motion.p>
          <motion.div
            animate={{ width: ["0%", "100%"] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="h-1 bg-gradient-to-r from-[#4D6175] to-[#2E4256] rounded-full mt-6"
          />
        </motion.div>
      </motion.div>
    );
  }

  function renderProfile() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-center min-h-[60vh]"
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="text-center p-8 bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-xl max-w-md"
        >
          <motion.div
            animate={{ 
              rotate: [0, -10, 10, 0],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              repeatDelay: 1
            }}
            className="inline-block"
          >
            <FaUserCircle className="text-7xl text-[#4D6175] mx-auto mb-4" />
          </motion.div>
          <motion.h2
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-2xl md:text-3xl font-bold mb-3 bg-gradient-to-r from-[#4D6175] to-[#2E4256] bg-clip-text text-transparent"
          >
            Profile Settings
          </motion.h2>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-[#5A6E82] text-lg"
          >
            Coming Soon...
          </motion.p>
          <motion.div
            animate={{ width: ["0%", "100%"] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="h-1 bg-gradient-to-r from-[#4D6175] to-[#2E4256] rounded-full mt-6"
          />
        </motion.div>
      </motion.div>
    );
  }

  function renderChangePassword() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-center min-h-[60vh] p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="w-full max-w-md bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl overflow-hidden"
        >
          <div className="p-6 bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white">
            <motion.div
              initial={{ rotate: -180, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4"
            >
              <FaKey className="text-3xl" />
            </motion.div>
            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-bold text-center"
            >
              Change Password
            </motion.h2>
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-center text-white/90 text-sm mt-2"
            >
              Update your account password securely
            </motion.p>
          </div>

          <motion.form
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="p-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              handleUpdatePassword();
            }}
          >
            {passwordMessage.text && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl flex items-center gap-3 ${
                  passwordMessage.type === "success"
                    ? "bg-green-50 border-2 border-green-200 text-green-700"
                    : "bg-red-50 border-2 border-red-200 text-red-700"
                }`}
              >
                {passwordMessage.type === "success" ? (
                  <FaCheckCircle className="text-xl flex-shrink-0" />
                ) : (
                  <FaExclamationTriangle className="text-xl flex-shrink-0" />
                )}
                <p className="font-semibold text-sm">{passwordMessage.text}</p>
              </motion.div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#44586B] mb-2">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showPasswordFields.current ? "text" : "password"}
                  name="current"
                  value={passwordData.current}
                  onChange={handlePasswordChange}
                  placeholder="Enter current password"
                  required
                  minLength={8}
                  className="w-full border-2 border-[#B7C3CF] rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-[#4D6175] focus:ring-4 focus:ring-[#6D8196]/25 transition-all"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('current')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7F93] hover:text-[#44586B] transition-colors"
                >
                  {showPasswordFields.current ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#44586B] mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswordFields.newPass ? "text" : "password"}
                  name="newPass"
                  value={passwordData.newPass}
                  onChange={handlePasswordChange}
                  placeholder="Enter new password"
                  required
                  minLength={8}
                  className="w-full border-2 border-[#B7C3CF] rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-[#4D6175] focus:ring-4 focus:ring-[#6D8196]/25 transition-all"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('newPass')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7F93] hover:text-[#44586B] transition-colors"
                >
                  {showPasswordFields.newPass ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#44586B] mb-2">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showPasswordFields.confirm ? "text" : "password"}
                  name="confirm"
                  value={passwordData.confirm}
                  onChange={handlePasswordChange}
                  placeholder="Confirm new password"
                  required
                  minLength={8}
                  className="w-full border-2 border-[#B7C3CF] rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:border-[#4D6175] focus:ring-4 focus:ring-[#6D8196]/25 transition-all"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('confirm')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6B7F93] hover:text-[#44586B] transition-colors"
                >
                  {showPasswordFields.confirm ? <FaEyeSlash className="w-5 h-5" /> : <FaEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={!passwordData.current || !passwordData.newPass || !passwordData.confirm || isUpdatingPassword}
              className="w-full px-6 py-3 bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdatingPassword ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    <FaSpinner />
                  </motion.div>
                  Updating...
                </>
              ) : (
                <>
                  <FaCheckCircle />
                  Update Password
                </>
              )}
            </motion.button>
          </motion.form>
        </motion.div>
      </motion.div>
    );
  }
}

function SidebarButton({ icon, label, active, onClick }) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, x: 5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
        active
          ? "bg-[#ECEDE3] text-[#2E4256] shadow-lg"
          : "hover:bg-white/10 text-white"
      }`}
    >
      <span className="text-xl">{icon}</span>
      <span>{label}</span>
    </motion.button>
  );
}

function StatsCard({ icon, label, value, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        delay,
        type: "spring",
        stiffness: 260,
        damping: 20
      }}
      whileHover={{ 
        scale: 1.05, 
        y: -8,
        transition: {
          type: "spring",
          stiffness: 400,
          damping: 10
        }
      }}
      className={`bg-gradient-to-br ${color} p-6 rounded-xl shadow-lg text-white cursor-pointer relative overflow-hidden`}
    >
      <motion.div
        animate={{
          rotate: [0, 360],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear"
        }}
        className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"
      />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <motion.span 
            whileHover={{ rotate: 360, scale: 1.2 }}
            transition={{ type: "spring", stiffness: 300 }}
            className="text-3xl"
          >
            {icon}
          </motion.span>
          <motion.span 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: delay + 0.2, type: "spring", stiffness: 500 }}
            className="text-3xl font-bold"
          >
            {value}
          </motion.span>
        </div>
        <h3 className="text-lg font-semibold">{label}</h3>
      </div>
    </motion.div>
  );
}

function QuickActionCard({ icon, title, description, onClick }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-[#F7F7F0] p-6 rounded-xl shadow-md border-2 border-[#D3DACE] hover:border-[#4D6175] hover:shadow-lg transition-all cursor-pointer"
    >
      <div className="flex items-start gap-4">
        <div className="p-3 bg-gradient-to-br from-[#4D6175] to-[#2E4256] rounded-lg text-white text-2xl">
          {icon}
        </div>
        <div>
          <h3 className="text-lg font-bold text-[#2E4256] mb-1">{title}</h3>
          <p className="text-[#5A6E82] text-sm">{description}</p>
        </div>
      </div>
    </motion.div>
  );
}
