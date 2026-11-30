"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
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
  FaSync,
  FaClipboardCheck,
  FaFilter,
  FaRocket,
  FaHourglassHalf,
  FaClock,
  FaSearch,
} from "react-icons/fa";
import { CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

// Import sidebar components
import DashboardButton from "../components/sidebar/DashboardButton";
import ComplaintsButton from "../components/sidebar/ComplaintsButton";
import UnassignedComplaintsButton from "../components/sidebar/UnassignedComplaintsButton";
import DepartmentAccountsButton from "../components/sidebar/DepartmentAccountsButton";
import ReportsButton from "../components/sidebar/ReportsButton";
import ProfileButton from "../components/sidebar/ProfileButton";
import CreateRoleButton from "../components/sidebar/CreateRoleButton";
import LogoutButton from "../components/sidebar/LogoutButton";
import ReportsPanel from "../components/ReportsPanel";
import ReassignModal from "../components/ReassignModal";
import LoadingScreen from "../components/LoadingScreen";
import DashboardSelect from "../components/DashboardSelect";
import MonthYearPicker from "../components/MonthYearPicker";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const COMPLAINTS_PER_PAGE = 4;
const ACCOUNTS_PER_PAGE = 8;

const generateStrongPassword = (length = 8) => {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const all = `${upper}${lower}${numbers}`;

  const getChar = (chars) => chars[Math.floor(Math.random() * chars.length)];
  const generatedChars = [getChar(upper), getChar(lower), getChar(numbers)];

  while (generatedChars.length < length) {
    generatedChars.push(getChar(all));
  }

  for (let i = generatedChars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [generatedChars[i], generatedChars[j]] = [generatedChars[j], generatedChars[i]];
  }

  return generatedChars.join("");
};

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
          setDisplay(
            <div className="flex flex-col gap-1">
              <span className="font-medium">{status} before time</span>
              <span className="text-xs">({timeStr})</span>
            </div>
          );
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
          setDisplay(
            <div className="flex flex-col gap-1">
              <span className="font-medium">{status} due time</span>
              <span className="text-xs">({timeStr})</span>
            </div>
          );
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

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState("dashboard");
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [reassignComplaint, setReassignComplaint] = useState(null);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768);
  
  // Backend data states
  const [complaints, setComplaints] = useState([]);
  const [unassignedComplaints, setUnassignedComplaints] = useState([]);
  const [departmentAccounts, setDepartmentAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    overdue: 0,
    totalComplaints: 0,
    departmentCounts: {},
    avgResolutionTime: 0,
    resolutionRate: 0
  });
  
  // Static departments list
  const departments = [
    "Library",
    "IT – AB I",
    "IT – AB II",
    "IT – AB III",
    "IT – AB IV",
    "IT – AB V",
    "IT – Admin Block",
    "ICT Software (CMS Section)",
    "ICT Software (LMS Section)",
    "ICT Networking",
    "Admission",
    "Transportation",
    "Security",
    "Maintenance",
    "CDC (Students' Affairs)",
    "Examination",
    "Higher Management",
  ];
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [complaintsPage, setComplaintsPage] = useState(1);
  const [unassignedComplaintsPage, setUnassignedComplaintsPage] = useState(1);
  const [departmentAccountsPage, setDepartmentAccountsPage] = useState(1);
  const [passwordModalAccount, setPasswordModalAccount] = useState(null);
  const [isGeneratingPassword, setIsGeneratingPassword] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [showGeneratedPassword, setShowGeneratedPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [deleteModalAccount, setDeleteModalAccount] = useState(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const passwordGenerationTimerRef = useRef(null);

  const showSuccessPopup = (message) => {
    toast.custom(
      (t) => (
        <motion.div
          initial={{ opacity: 0, y: -14, scale: 0.95 }}
          animate={{
            opacity: t.visible ? 1 : 0,
            y: t.visible ? 0 : -14,
            scale: t.visible ? 1 : 0.95,
          }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#6D8196]/35 bg-gradient-to-br from-[#E9F1F8] via-[#F1F6FB] to-[#FAFCFE] shadow-[0_24px_48px_rgba(46,66,86,0.28)] font-sukkur"
        >
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-12 -right-10 w-28 h-28 rounded-full bg-[#7D93A7]/25 blur-2xl" />
            <div className="absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-[#4D6175]/20 blur-2xl" />
          </div>

          <div className="relative h-1.5 bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#8EA5B9]" />

          <div className="relative p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="relative mt-0.5 shrink-0">
                <div className="absolute inset-0 rounded-2xl bg-[#6D8196]/35 blur-md" />
                <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-[#3D5266] via-[#4D6175] to-[#6D8196] text-white flex items-center justify-center shadow-lg">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm sm:text-base font-extrabold tracking-wide text-[#24384A]">{message}</p>
              </div>

              <CheckCircle className="w-5 h-5 text-[#4D6175] mt-0.5 shrink-0" />
            </div>

            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 5, ease: "linear" }}
              className="h-1 mt-3 rounded-full bg-gradient-to-r from-[#6D8196] to-[#4D6175] origin-left"
            />
          </div>
        </motion.div>
      ),
      {
        id: "admin-success-popup",
        duration: 5000,
        position: "top-right",
      },
    );
  };

  // Fetch dashboard stats
  const fetchDashboardStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/dashboard-stats`);
      if (response.ok) {
        const data = await response.json();
        setDashboardStats(data);
      }
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      toast.error("Failed to load dashboard statistics");
    }
  };

  // Fetch all complaints with AI analysis
  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status && filters.status !== "All Status") params.append("status", filters.status);
      if (filters.department && filters.department !== "All Departments") params.append("department", filters.department);
      if (filters.priority && filters.priority !== "All Priorities") params.append("urgency", filters.priority);
      
      const response = await fetch(`${API_BASE_URL}/admin/complaints-with-analysis?${params}`);
      if (response.ok) {
        const data = await response.json();
        setComplaints(data.complaints || []);
      } else {
        toast.error("Failed to load complaints");
      }
    } catch (error) {
      console.error("Error fetching complaints:", error);
      toast.error("Error connecting to server");
    } finally {
      setLoading(false);
    }
  };

  // Fetch unassigned complaints
  const fetchUnassignedComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (unassignedFilters.urgency && unassignedFilters.urgency !== "All Priorities") params.append("urgency", unassignedFilters.urgency);
      if (unassignedFilters.department && unassignedFilters.department !== "All Departments") params.append("department", unassignedFilters.department);
      
      console.log("Fetching unassigned complaints from:", `${API_BASE_URL}/admin/unassigned-complaints?${params}`);
      const response = await fetch(`${API_BASE_URL}/admin/unassigned-complaints?${params}`);
      console.log("Response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("Unassigned complaints data:", data);
        setUnassignedComplaints(data.complaints || []);
      } else {
        const errorText = await response.text();
        console.error("Failed to load unassigned complaints:", errorText);
        toast.error("Failed to load unassigned complaints");
      }
    } catch (error) {
      console.error("Error fetching unassigned complaints:", error);
      toast.error("Error connecting to server");
    } finally {
      setLoading(false);
    }
  };

  const getAdminToken = () => {
    try {
      const adminAuth = JSON.parse(localStorage.getItem("adminAuth") || "{}");
      return adminAuth.token || "";
    } catch (error) {
      console.error("Error reading admin token:", error);
      return "";
    }
  };

  const fetchDepartmentAccounts = async () => {
    const token = getAdminToken();
    if (!token) {
      toast.error("Authentication required. Please login again.");
      return;
    }

    setAccountsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/departments/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        setDepartmentAccounts(data.users || []);
      } else {
        toast.error(data.error || "Failed to load department accounts");
      }
    } catch (error) {
      console.error("Error fetching department accounts:", error);
      toast.error("Error connecting to server");
    } finally {
      setAccountsLoading(false);
    }
  };

  const clearPasswordGenerationTimer = () => {
    if (passwordGenerationTimerRef.current) {
      clearTimeout(passwordGenerationTimerRef.current);
      passwordGenerationTimerRef.current = null;
    }
  };

  const closePasswordModal = () => {
    clearPasswordGenerationTimer();
    setPasswordModalAccount(null);
    setIsGeneratingPassword(false);
    setGeneratedPassword("");
    setShowGeneratedPassword(false);
    setIsUpdatingPassword(false);
  };

  const openPasswordUpdateModal = (account) => {
    clearPasswordGenerationTimer();
    setPasswordModalAccount(account);
    setIsGeneratingPassword(true);
    setGeneratedPassword("");
    setShowGeneratedPassword(false);

    passwordGenerationTimerRef.current = setTimeout(() => {
      setGeneratedPassword(generateStrongPassword(8));
      setIsGeneratingPassword(false);
      passwordGenerationTimerRef.current = null;
    }, 1400);
  };

  const handleDepartmentPasswordUpdate = async () => {
    if (!passwordModalAccount || !generatedPassword) return;

    const token = getAdminToken();
    if (!token) {
      toast.error("Authentication required. Please login again.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const response = await fetch(`${API_BASE_URL}/departments/users/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: passwordModalAccount.email,
          password: generatedPassword,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        showSuccessPopup("Password Updated Successfully");
        closePasswordModal();
        fetchDepartmentAccounts();
      } else {
        toast.error(data.error || "Failed to update password");
      }
    } catch (error) {
      console.error("Error updating department password:", error);
      toast.error("Error connecting to server");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const openDeleteAccountModal = (account) => {
    setDeleteModalAccount(account);
  };

  const closeDeleteAccountModal = () => {
    if (isDeletingAccount) return;
    setDeleteModalAccount(null);
  };

  const handleDeleteDepartmentAccount = async () => {
    if (!deleteModalAccount?._id) return;

    const token = getAdminToken();
    if (!token) {
      toast.error("Authentication required. Please login again.");
      return;
    }

    setIsDeletingAccount(true);
    try {
      const response = await fetch(`${API_BASE_URL}/departments/users/${deleteModalAccount._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        showSuccessPopup("Account deleted successfully");
        setDeleteModalAccount(null);
        fetchDepartmentAccounts();
      } else {
        toast.error(data.error || "Failed to delete account");
      }
    } catch (error) {
      console.error("Error deleting department account:", error);
      toast.error("Error connecting to server");
    } finally {
      setIsDeletingAccount(false);
    }
  };

  useEffect(() => {
    // Initial data load
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchDashboardStats(),
        fetchComplaints()
      ]);
      setIsLoading(false);
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Load data when view changes
    if (activeView === "complaints") {
      // Only fetch if complaints array is empty
      if (complaints.length === 0) {
        fetchComplaints();
      }
    } else if (activeView === "unassigned") {
      // Only fetch if unassigned complaints array is empty
      if (unassignedComplaints.length === 0) {
        fetchUnassignedComplaints();
      }
    } else if (activeView === "dashboard") {
      fetchDashboardStats();
    } else if (activeView === "departmentAccounts") {
      if (departmentAccounts.length === 0) {
        fetchDepartmentAccounts();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  // Fetch unassigned complaints on initial mount for badge count
  useEffect(() => {
    fetchUnassignedComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Handle window resize
    const handleResize = () => {
      const desktop = window.innerWidth >= 768;
      setIsDesktop(desktop);
      if (desktop) {
        setMenuOpen(false); // Close mobile menu when switching to desktop
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    return () => {
      clearPasswordGenerationTimer();
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    navigate("/admin-login");
  };

  const [filters, setFilters] = useState({
    status: "All Status",
    priority: "All Priorities",
    department: "All Departments",
    month: "",
  });

  const [tempFilters, setTempFilters] = useState({
    status: "All Status",
    priority: "All Priorities",
    department: "All Departments",
    month: "",
  });

  const [unassignedFilters, setUnassignedFilters] = useState({
    department: "All Departments",
    month: "",
  });

  const [tempUnassignedFilters, setTempUnassignedFilters] = useState({
    department: "All Departments",
    month: "",
  });

  const handleTempFilterChange = (e) => {
    const { name, value } = e.target;
    const updatedFilters = { ...tempFilters, [name]: value };
    setTempFilters(updatedFilters);
    
    console.log(`Filter changed: ${name} = ${value}`);
    console.log('Updated temp filters:', updatedFilters);
    
    // Auto-apply month filter immediately
    if (name === 'month') {
      setFilters(prev => ({ ...prev, month: value }));
      console.log('Applied month filter:', value);
    }
  };

  const handleTempUnassignedFilterChange = (e) => {
    const { name, value } = e.target;
    const updatedFilters = { ...tempUnassignedFilters, [name]: value };
    setTempUnassignedFilters(updatedFilters);
    
    // Auto-apply month filter immediately with the updated value
    if (name === 'month') {
      setUnassignedFilters({ ...tempUnassignedFilters, month: value });
    }
  };

  const handleSearch = () => {
    console.log('=== SEARCH CLICKED ===')
    console.log('tempFilters:', tempFilters);
    console.log('Current filters before update:', filters);
    setFilters(tempFilters);
    setComplaintsPage(1);
    console.log('Filters updated to:', tempFilters);
    // No need to fetch again, filtering happens client-side
  };

  const handleUnassignedSearch = () => {
    console.log('Applying unassigned filters:', tempUnassignedFilters);
    setUnassignedFilters(tempUnassignedFilters);
    setUnassignedComplaintsPage(1);
    // No need to fetch again, filtering happens client-side
  };

  // Generate unique complaint ID (CM-1, CM-2, etc)
  const getComplaintNumber = (index) => {
    return `CM-${index + 1}`;
  };

  // Normalize department names for comparison (handles different dash types)
  const normalizeDeptName = (name) => {
    if (!name) return '';
    // Replace en-dash, em-dash with regular hyphen, normalize whitespace
    return name.replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  };

  // Client-side filtering for complaints
  const filteredComplaints = useMemo(() => {
    console.log('=== FILTERING COMPLAINTS ===')
    console.log('Filtering complaints with filters:', filters);
    console.log('Total complaints before filter:', complaints.length);
    console.log('Sample complaint departments:', complaints.slice(0, 3).map(c => c.departmentName));
    
    const filtered = complaints.filter((c) => {
      // Exclude Unassigned complaints from main complaints view
      if (c.departmentName === "Unassigned" || c.department === "Unassigned") {
        return false;
      }
      
      // Filter by department
      if (filters.department && filters.department !== "All Departments") {
        const normalizedFilter = normalizeDeptName(filters.department);
        const normalizedComplaint = normalizeDeptName(c.departmentName);
        console.log(`Comparing normalized: "${normalizedComplaint}" with filter "${normalizedFilter}"`);
        if (normalizedComplaint !== normalizedFilter) return false;
      }
      
      // Filter by month
      if (filters.month) {
        const complaintDate = new Date(c.createdAt);
        const [filterYear, filterMonth] = filters.month.split('-');
        const complaintYear = complaintDate.getFullYear().toString();
        const complaintMonth = String(complaintDate.getMonth() + 1).padStart(2, '0');
        
        console.log(`Comparing: complaint date ${complaintYear}-${complaintMonth} with filter ${filterYear}-${filterMonth}`);
        
        if (complaintYear !== filterYear || complaintMonth !== filterMonth) {
          return false;
        }
      }
      
      // Filter by status
      if (filters.status && filters.status !== "All Status") {
        if (c.status !== filters.status) return false;
      }
      
      // Filter by priority
      if (filters.priority && filters.priority !== "All Priorities") {
        if (c.urgency !== filters.priority) return false;
      }
      
      return true;
    });
    
    // Sort by status/priority: keep Resolved complaints at the end, then High -> Medium -> Low
    const priorityOrder = { 'High': 1, 'Medium': 2, 'Low': 3 };
    const sorted = filtered.sort((a, b) => {
      const isResolvedA = (a.status || "").toLowerCase() === "resolved";
      const isResolvedB = (b.status || "").toLowerCase() === "resolved";

      if (isResolvedA !== isResolvedB) {
        return isResolvedA ? 1 : -1;
      }

      const orderA = priorityOrder[a.urgency] || 999;
      const orderB = priorityOrder[b.urgency] || 999;
      if (orderA !== orderB) {
        return orderA - orderB;
      }

      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return dateB - dateA;
    });
    
    console.log('Filtered and sorted complaints count:', sorted.length);
    return sorted;
  }, [complaints, filters]);

  const complaintsTotalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / COMPLAINTS_PER_PAGE),
  );

  const paginatedComplaints = useMemo(() => {
    const start = (complaintsPage - 1) * COMPLAINTS_PER_PAGE;
    return filteredComplaints.slice(start, start + COMPLAINTS_PER_PAGE);
  }, [filteredComplaints, complaintsPage]);

  // Client-side filtering for unassigned complaints
  const filteredUnassignedComplaints = useMemo(() => {
    console.log('=== UNASSIGNED FILTER DEBUG ===');
    console.log('Month filter:', unassignedFilters.month);
    console.log('Total unassigned complaints:', unassignedComplaints.length);
    
    return unassignedComplaints.filter((c) => {
      // Filter by department
      if (unassignedFilters.department && unassignedFilters.department !== "All Departments" && unassignedFilters.department !== "Unassigned") {
        const normalizeDeptName = (name) => {
          if (!name) return '';
          return name.replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
        };
        const normalizedFilter = normalizeDeptName(unassignedFilters.department);
        const normalizedComplaint = normalizeDeptName(c.departmentName);
        if (normalizedComplaint !== normalizedFilter) return false;
      }
      
      // Filter by month
      if (unassignedFilters.month) {
        const complaintDate = new Date(c.createdAt);
        const [filterYear, filterMonth] = unassignedFilters.month.split('-');
        const complaintYear = complaintDate.getFullYear().toString();
        const complaintMonth = String(complaintDate.getMonth() + 1).padStart(2, '0');
        
        console.log(`Complaint ${c.complaintNo}: createdAt=${c.createdAt}, year=${complaintYear}, month=${complaintMonth}, filter=${filterYear}-${filterMonth}`);
        
        if (complaintYear !== filterYear || complaintMonth !== filterMonth) {
          return false;
        }
      }
      
      return true;
    });
  }, [unassignedComplaints, unassignedFilters]);

  const unassignedComplaintsTotalPages = Math.max(
    1,
    Math.ceil(filteredUnassignedComplaints.length / COMPLAINTS_PER_PAGE),
  );

  const paginatedUnassignedComplaints = useMemo(() => {
    const start = (unassignedComplaintsPage - 1) * COMPLAINTS_PER_PAGE;
    return filteredUnassignedComplaints.slice(start, start + COMPLAINTS_PER_PAGE);
  }, [filteredUnassignedComplaints, unassignedComplaintsPage]);

  const departmentAccountsTotalPages = Math.max(
    1,
    Math.ceil(departmentAccounts.length / ACCOUNTS_PER_PAGE),
  );

  const paginatedDepartmentAccounts = useMemo(() => {
    const start = (departmentAccountsPage - 1) * ACCOUNTS_PER_PAGE;
    return departmentAccounts.slice(start, start + ACCOUNTS_PER_PAGE);
  }, [departmentAccounts, departmentAccountsPage]);

  useEffect(() => {
    setComplaintsPage((current) => Math.min(current, complaintsTotalPages));
  }, [complaintsTotalPages]);

  useEffect(() => {
    setUnassignedComplaintsPage((current) => Math.min(current, unassignedComplaintsTotalPages));
  }, [unassignedComplaintsTotalPages]);

  useEffect(() => {
    setDepartmentAccountsPage((current) => Math.min(current, departmentAccountsTotalPages));
  }, [departmentAccountsTotalPages]);

  function handleView(id) {
    const c = complaints.find((x) => x._id === id) || unassignedComplaints.find((x) => x._id === id);
    
    if (c) {
      setSelected(c);
    } else {
      toast.error("Complaint not found");
    }
  }

  function handleReassign(id, data) {
    setReassignComplaint(null);
    // Refresh data
    if (activeView === "complaints") {
      fetchComplaints();
    } else if (activeView === "unassigned") {
      fetchUnassignedComplaints();
    }
    fetchDashboardStats();
  }

  const coverImageUrl =
    "https://images.unsplash.com/photo-1521791136064-7986c2920216";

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
                className="text-center mb-8"
              >
                <motion.h2
                  whileHover={{ scale: 1.05, letterSpacing: "0.05em" }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="text-2xl font-bold bg-gradient-to-r from-white via-[#F4F5DD] to-white bg-clip-text text-transparent cursor-default"
                >
                  Admin Portal
                </motion.h2>
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="h-0.5 bg-gradient-to-r from-transparent via-white to-transparent mt-2"
                />
              </motion.div>

              <nav className="space-y-2">
                <DashboardButton
                  onClick={() => {
                    setActiveView("dashboard");
                    setMenuOpen(false);
                  }}
                  active={activeView === "dashboard"}
                />
                <ComplaintsButton
                  onClick={() => {
                    setActiveView("complaints");
                    setMenuOpen(false);
                  }}
                  active={activeView === "complaints"}
                />
                <UnassignedComplaintsButton
                  onClick={() => {
                    setActiveView("unassigned");
                    setMenuOpen(false);
                  }}
                  active={activeView === "unassigned"}
                  count={unassignedComplaints.length}
                />
                <ReportsButton
                  onClick={() => {
                    setActiveView("reports");
                    setMenuOpen(false);
                  }}
                  active={activeView === "reports"}
                />
                <ProfileButton
                  onClick={() => {
                    setActiveView("profile");
                    setMenuOpen(false);
                  }}
                  active={activeView === "profile"}
                />
                
                <div className="pt-4 mt-4 border-t border-white/20">
                  <CreateRoleButton active={false} />
                  <div className="mt-2">
                    <DepartmentAccountsButton
                      onClick={() => {
                        setActiveView("departmentAccounts");
                        setMenuOpen(false);
                      }}
                      active={activeView === "departmentAccounts"}
                    />
                  </div>
                </div>
              </nav>

              <div className="mt-auto">
                <LogoutButton onLogout={handleLogout} />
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
            {activeView === "unassigned" && "UnAssigned Complaints"}
            {activeView === "departmentAccounts" && "Department Accounts"}
            {activeView === "reports" && "Reports"}
            {activeView === "profile" && "Profile"}
          </div>
          <div className="w-10" /> {/* Spacer */}
        </div>

        <main className="p-4 md:p-8">{renderContent()}</main>
      </div>

      {/* Modal - Moved outside renderContent so it works for all views */}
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
                    {selected.categoryName}
                  </h3>
                  <p className="text-xs opacity-90 truncate">{selected.departmentName}</p>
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
                  <span className="text-xs md:text-sm font-semibold text-gray-700">
                    Complaint No:
                  </span>
                  <span className="text-xs md:text-sm text-gray-900 font-medium">{selected.complaintNo}</span>
                </div>
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <span className="text-xs md:text-sm font-semibold text-gray-700">
                    Tracking ID:
                  </span>
                  <span className="text-xs md:text-sm text-gray-900 font-medium">{selected.trackingId}</span>
                </div>
                {selected.departmentName !== 'Unassigned' && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
                      Category:
                    </span>
                    <span className="text-xs md:text-sm text-gray-900 text-right break-words">{selected.categoryName}</span>
                  </div>
                )}
                {selected.departmentName !== 'Unassigned' && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
                      Department:
                    </span>
                    <span className="text-xs md:text-sm text-gray-900 text-right break-words">{selected.departmentName}</span>
                  </div>
                )}
                {selected.assignedRoleName !== 'Unassigned' && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
                      Role:
                    </span>
                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                      {selected.assignedRoleName}
                    </span>
                  </div>
                )}
                {selected.urgency !== 'Unassigned' && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
                      Urgency:
                    </span>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(
                        selected.urgency
                      )}`}
                    >
                      {selected.urgency}
                    </span>
                  </div>
                )}
                {selected.departmentName !== 'Unassigned' && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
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
                )}
                {selected.confidence !== undefined && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
                      AI Confidence:
                    </span>
                    <span className="text-xs md:text-sm text-gray-900">
                      {Math.round(selected.confidence * 100)}%
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <span className="text-xs md:text-sm font-semibold text-gray-700">
                    Submitted:
                  </span>
                  <span className="text-xs md:text-sm text-gray-900 text-right">
                    {new Date(selected.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
                {selected.deadline && selected.status !== 'Pending' && selected.departmentName !== 'Unassigned' && (
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs md:text-sm font-semibold text-gray-700">
                      Deadline:
                    </span>
                    <span className="text-xs md:text-sm text-red-600 font-semibold text-right">
                      {new Date(selected.deadline).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                )}
                <div className="pt-3 border-t">
                  <span className="text-xs md:text-sm font-semibold text-gray-700 block mb-2">
                    {selected.complainant?.role === 'student' ? 'Student Information:' : 'Staff/Faculty Information:'}
                  </span>
                  <div className="space-y-1 text-xs md:text-sm">
                    <p><span className="font-medium">Name:</span> {selected.complainant?.fullName}</p>
                    {selected.complainant?.role === 'student' ? (
                      <>
                        <p><span className="font-medium">CMS ID:</span> {selected.complainant?.cmsId}</p>
                        {selected.complainant?.semester && (
                          <p><span className="font-medium">Semester:</span> {selected.complainant?.semester}</p>
                        )}
                        {selected.complainant?.year && (
                          <p><span className="font-medium">Year:</span> {selected.complainant?.year}</p>
                        )}
                      </>
                    ) : (
                      <>
                        <p><span className="font-medium">Department:</span> {selected.complainant?.department}</p>
                        {selected.complainant?.designation && (
                          <p><span className="font-medium">Designation:</span> {selected.complainant?.designation}</p>
                        )}
                      </>
                    )}
                    <p><span className="font-medium">Email:</span> {selected.complainant?.email}</p>
                  </div>
                </div>
                <div className="pt-3 border-t">
                  <span className="text-xs md:text-sm font-semibold text-gray-700 block mb-2">
                    Description:
                  </span>
                  <p className="text-xs md:text-sm text-gray-700 leading-relaxed">
                    {selected.description}
                  </p>
                </div>
              </div>

              <div className="p-3 md:p-4 border-t flex flex-col sm:flex-row gap-2 bg-[#ECEDE3] flex-shrink-0">
                <button
                  onClick={() => setSelected(null)}
                  className="w-full px-4 py-2.5 md:py-2 border-2 border-[#B7C3CF] bg-[#F7F7F0] rounded-lg text-sm md:text-sm font-medium hover:bg-[#ECEDE3] transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {passwordModalAccount && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => {
                if (!isUpdatingPassword) closePasswordModal();
              }}
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative z-10 w-full max-w-md bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-4 border-b bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Update Password</h3>
                  <p className="text-xs opacity-90">Department account credentials</p>
                </div>
                <button
                  onClick={closePasswordModal}
                  disabled={isUpdatingPassword}
                  className="p-2 rounded hover:bg-white/20 transition disabled:opacity-60"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="text-sm text-[#3F5569] bg-[#ECEDE3] border border-[#D3DACE] rounded-lg p-3">
                  <p><span className="font-semibold">Name:</span> {passwordModalAccount.name}</p>
                  <p><span className="font-semibold">Email:</span> {passwordModalAccount.email}</p>
                  <p><span className="font-semibold">Role:</span> {passwordModalAccount.role}</p>
                  <p><span className="font-semibold">Department:</span> {passwordModalAccount.department}</p>
                </div>

                {isGeneratingPassword ? (
                  <div className="flex flex-col items-center justify-center py-6 text-[#4D6175]">
                    <FaSpinner className="animate-spin text-3xl" />
                    <p className="mt-3 text-sm font-medium">Generating random password...</p>
                  </div>
                ) : (
                  <>
                    <label className="block text-sm font-semibold text-gray-700">
                      Generated Password
                    </label>
                    <div className="relative">
                      <input
                        type={showGeneratedPassword ? "text" : "password"}
                        value={generatedPassword}
                        readOnly
                        className="w-full border-2 border-[#B7C3CF] rounded-lg px-4 py-2.5 pr-12 text-gray-900 bg-[#F7F7F0]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowGeneratedPassword(!showGeneratedPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showGeneratedPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                    <p className="text-xs text-[#5A6E82]">
                      Auto-generated 8-character password using A-Z, a-z and 0-9.
                    </p>
                  </>
                )}
              </div>

              <div className="p-4 border-t bg-[#ECEDE3] flex gap-3">
                <button
                  onClick={closePasswordModal}
                  disabled={isUpdatingPassword}
                  className="flex-1 px-4 py-2.5 border-2 border-[#B7C3CF] rounded-lg text-gray-700 font-semibold hover:bg-[#F7F7F0] transition disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDepartmentPasswordUpdate}
                  disabled={isUpdatingPassword || isGeneratingPassword || !generatedPassword}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white rounded-lg font-semibold hover:shadow-xl transition disabled:opacity-60"
                >
                  {isUpdatingPassword ? (
                    <span className="inline-flex items-center gap-2">
                      <FaSpinner className="animate-spin" />
                      Updating...
                    </span>
                  ) : (
                    "Update"
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteModalAccount && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/50"
              onClick={closeDeleteAccountModal}
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative z-10 w-full max-w-md bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-4 border-b bg-gradient-to-r from-[#7A4B4B] to-[#A46060] text-white">
                <h3 className="text-lg font-semibold">Delete Account</h3>
                <p className="text-xs opacity-90">This action cannot be undone.</p>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3 text-[#3F5569]">
                  <FaExclamationTriangle className="text-[#B45D5D] text-2xl mt-0.5" />
                  <div>
                    <p className="font-semibold">Are you sure you want to delete this account?</p>
                    <p className="text-sm mt-1">All data related to this account will be removed from the database.</p>
                  </div>
                </div>

                <div className="text-sm text-[#3F5569] bg-[#ECEDE3] border border-[#D3DACE] rounded-lg p-3">
                  <p><span className="font-semibold">Name:</span> {deleteModalAccount.name}</p>
                  <p><span className="font-semibold">Email:</span> {deleteModalAccount.email}</p>
                  <p><span className="font-semibold">Role:</span> {deleteModalAccount.role}</p>
                  <p><span className="font-semibold">Department:</span> {deleteModalAccount.department}</p>
                </div>
              </div>

              <div className="p-4 border-t bg-[#ECEDE3] flex gap-3">
                <button
                  onClick={closeDeleteAccountModal}
                  disabled={isDeletingAccount}
                  className="flex-1 px-4 py-2.5 border-2 border-[#B7C3CF] rounded-lg text-gray-700 font-semibold hover:bg-[#F7F7F0] transition disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteDepartmentAccount}
                  disabled={isDeletingAccount}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#A46060] to-[#7A4B4B] text-white rounded-lg font-semibold hover:shadow-xl transition disabled:opacity-60"
                >
                  {isDeletingAccount ? (
                    <span className="inline-flex items-center gap-2">
                      <FaSpinner className="animate-spin" />
                      Deleting...
                    </span>
                  ) : (
                    "Yes, Delete"
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  function renderContent() {
    switch (activeView) {
      case "dashboard":
        return renderDashboard();
      case "complaints":
        return renderComplaints();
      case "unassigned":
        return renderUnassignedComplaints();
      case "departmentAccounts":
        return renderDepartmentAccounts();
      case "reports":
        return <ReportsPanel stats={dashboardStats} />;
      case "profile":
        return renderProfile();
      default:
        return renderDashboard();
    }
  }

  function renderDashboard() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Cover */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          whileHover={{ scale: 1.01 }}
          className="rounded-2xl overflow-hidden mb-8 shadow-lg relative group cursor-pointer"
        >
          {/* Animated gradient background */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] animate-gradient-x" />
          
          {/* Animated overlay patterns */}
          <motion.div
            animate={{
              backgroundPosition: ['0% 0%', '100% 100%'],
            }}
            transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse' }}
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
              backgroundSize: '100% 100%',
            }}
          />
          
          {/* Floating particles */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-white/20 rounded-full"
              style={{
                left: `${15 + i * 15}%`,
                top: `${20 + (i % 3) * 20}%`,
              }}
              animate={{
                y: [-10, 10, -10],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{
                duration: 3 + i,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
          
          <div className="relative z-10 p-6 md:p-10 text-white">
            <motion.h1
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-3xl md:text-4xl font-extrabold drop-shadow-lg group-hover:scale-105 transition-transform duration-300"
            >
              Welcome Back, Admin!
            </motion.h1>
            <motion.p
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-2 max-w-xl text-white/90 group-hover:text-white transition-colors duration-300 text-base md:text-lg"
            >
              Manage and resolve complaints quickly and efficiently with our
              intelligent system.
            </motion.p>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
          <StatCard
            icon={<FaClipboardCheck />}
            label="Assigned"
            value={dashboardStats.assigned}
            accent="from-[#4D6175] to-[#6D8196]"
            delay={0.1}
          />
          <StatCard
            icon={<FaSpinner />}
            label="In Progress"
            value={dashboardStats.inProgress}
            accent="from-[#5F7387] to-[#7B8FA4]"
            delay={0.2}
          />
          <StatCard
            icon={<FaCheckCircle />}
            label="Resolved"
            value={dashboardStats.resolved}
            accent="from-[#6D8196] to-[#8AA0B4]"
            delay={0.3}
          />
          <StatCard
            icon={<FaExclamationTriangle />}
            label="Overdue"
            value={dashboardStats.overdue}
            accent="from-[#8B6B4A] to-[#B08968]"
            delay={0.4}
          />
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md p-6"
        >
          <h2 className="text-xl font-semibold text-[#2E4256] mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <motion.button
              whileHover={{ scale: 1.05, y: -5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveView("complaints")}
              className="p-4 border-2 border-[#CFD6CC] rounded-xl hover:border-[#4D6175] hover:bg-[#E8ECE4] transition-all text-left group"
            >
              <FaClipboardCheck className="text-3xl text-[#4D6175] mb-3 group-hover:scale-110 transition-transform" />
              <div className="font-semibold">View All Complaints</div>
              <div className="text-sm text-gray-600">
                Manage pending complaints
              </div>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05, y: -5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveView("reports")}
              className="p-4 border-2 border-[#CFD6CC] rounded-xl hover:border-[#5F7387] hover:bg-[#EAF0F5] transition-all text-left group"
            >
              <FaExclamationTriangle className="text-3xl text-[#5F7387] mb-3 group-hover:scale-110 transition-transform" />
              <div className="font-semibold">View Analytics</div>
              <div className="text-sm text-gray-600">
                Check reports & insights
              </div>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05, y: -5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveView("profile")}
              className="p-4 border-2 border-[#CFD6CC] rounded-xl hover:border-[#6D8196] hover:bg-[#E8ECE4] transition-all text-left group"
            >
              <FaRocket className="text-3xl text-[#6D8196] mb-3 group-hover:scale-110 transition-transform" />
              <div className="font-semibold">Profile Settings</div>
              <div className="text-sm text-gray-600">Configure your account</div>
            </motion.button>
          </div>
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
        {/* Table */}
        <div className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <h2 className="text-xl md:text-2xl font-semibold">
                All Complaints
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
                  onClick={fetchComplaints}
                  className="p-2 rounded-lg border-2 border-[#B7C3CF] hover:border-[#4D6175] hover:bg-[#E8ECE4] transition-all"
                >
                  <FaSync className="text-lg text-gray-600 hover:text-[#4D6175]" />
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
                <h3 className="text-sm md:text-base font-semibold text-gray-700">Filter Complaints</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#3F5569] mb-1.5">
                    Department
                  </label>
                  <DashboardSelect
                    name="department"
                    value={tempFilters.department}
                    onChange={handleTempFilterChange}
                    options={["All Departments", ...departments]}
                    placeholder="All Departments"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#3F5569] mb-1.5">
                    Status
                  </label>
                  <DashboardSelect
                    name="status"
                    value={tempFilters.status}
                    onChange={handleTempFilterChange}
                    options={["All Status", "Assigned", "In Progress", "Resolved", "Rejected"]}
                    placeholder="All Status"
                  />
                </div>

                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#3F5569] mb-1.5">
                    Urgency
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
                  <label className="block text-xs md:text-sm font-semibold text-[#3F5569] mb-1.5">
                    Month
                  </label>
                  <MonthYearPicker
                    name="month"
                    value={tempFilters.month || ""}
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

          <div className="overflow-x-auto lg:overflow-x-visible -mx-4 md:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="min-w-full w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white">
                    <tr>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Complaint ID
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Category
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Department
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Role
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Priority
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Status
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Deadline
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-[#F7F7F0] divide-y divide-[#DDE3D8]">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center">
                      <FaSpinner className="animate-spin inline-block text-2xl text-[#4D6175]" />
                      <p className="mt-2 text-gray-600">Loading complaints...</p>
                    </td>
                  </tr>
                ) : filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                      No complaints found
                    </td>
                  </tr>
                ) : (
                  paginatedComplaints.map((c, idx) => (
                    <motion.tr
                      key={c._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="hover:bg-[#ECEDE3] transition"
                    >
                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap">{c.complaintNo}</td>

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                        <div className="font-semibold">{c.categoryName}</div>
                        <div className="text-xs text-gray-500 hidden md:block">
                          {(c.description || "").slice(0, 80)}...
                        </div>
                      </td>

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm whitespace-nowrap">{c.departmentName}</td>

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                        <div className="inline-flex flex-col items-center px-2 py-1 text-xs font-medium bg-[#E3EAF0] text-[#4D6175] rounded-full leading-tight">
                          {(() => {
                            const roleText = c.assignedRoleName || "";
                            const match = roleText.match(/^(.+?)\s*\((.+?)\)$/);
                            if (match) {
                              return (
                                <>
                                  <span className="whitespace-nowrap">{match[1]}</span>
                                  <span className="text-[10px] mt-0.5">({match[2]})</span>
                                </>
                              );
                            }
                            return <span>{roleText}</span>;
                          })()}
                        </div>
                      </td>

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(
                            c.urgency
                          )}`}
                        >
                          {c.urgency}
                        </span>
                      </td>

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                            c.status
                          )}`}
                        >
                          {c.status}
                        </span>
                      </td>

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                        <div className="flex flex-col gap-1">
                          {c.deadline && <CountdownTimer deadline={c.deadline} status={c.status} submittedAt={c.createdAt} />}
                          <div className="font-semibold text-red-600 text-xs">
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

                      <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleView(c._id)}
                          className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 border-2 border-[#B7C3CF] rounded-lg text-xs sm:text-sm hover:bg-[#ECEDE3] hover:border-[#8FA0B1] transition-all"
                        >
                          <FaEye />
                          <span className="hidden sm:inline">View</span>
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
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
      </div>

        {/* Reassign Modal */}
        {reassignComplaint && (
          <ReassignModal
            complaint={reassignComplaint}
            onClose={() => setReassignComplaint(null)}
            onReassign={handleReassign}
          />
        )}
      </motion.div>
    );
  }

  function renderUnassignedComplaints() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <h2 className="text-xl md:text-2xl font-semibold">
                UnAssigned Complaints
              </h2>
              <span className="inline-flex w-fit items-center rounded-full border border-[#C8A7A7] bg-gradient-to-r from-[#F7EDED] to-[#F2E2E2] px-3 py-1 text-xs sm:text-sm font-semibold text-[#7A4B4B] shadow-[0_10px_24px_rgba(122,75,75,0.24)]">
                Total {filteredUnassignedComplaints.length} Complaint{filteredUnassignedComplaints.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative group">
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 180 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={fetchUnassignedComplaints}
                  className="p-2 rounded-lg border-2 border-[#B7C3CF] hover:border-[#4D6175] hover:bg-[#E8ECE4] transition-all"
                >
                  <FaSync className="text-lg text-gray-600 hover:text-[#4D6175]" />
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

          {/* Filters for Unassigned */}
          <motion.div
            initial={false}
            animate={{ height: showFilters || window.innerWidth >= 768 ? "auto" : 0, opacity: showFilters || window.innerWidth >= 768 ? 1 : 0 }}
            className={`${showFilters || window.innerWidth >= 768 ? "mb-4" : ""}`}
          >
            <div className="p-3 md:p-4 bg-gradient-to-r from-[#F1F2E8] to-[#E8ECE4] rounded-xl border border-[#C7D0C2]">
              <div className="flex items-center gap-2 mb-3">
                <FaFilter className="text-[#4D6175] text-lg" />
                <h3 className="text-sm md:text-base font-semibold text-gray-700">Filter UnAssigned Complaints</h3>
              </div>
              
              <div className="max-w-xs">
                <div>
                  <label className="block text-xs md:text-sm font-semibold text-[#3F5569] mb-1.5">
                    Month
                  </label>
                  <MonthYearPicker
                    name="month"
                    value={tempUnassignedFilters.month || ""}
                    onChange={handleTempUnassignedFilterChange}
                    placeholder="All Months"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          <div className="overflow-x-auto lg:overflow-x-visible -mx-4 md:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="min-w-full w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white">
                    <tr>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Complaint ID
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Category
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Department
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Role
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Urgency
                      </th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-[#F7F7F0] divide-y divide-[#DDE3D8]">
                    {loading ? (
                      <tr>
                        <td colSpan="6" className="px-4 py-8 text-center">
                          <FaSpinner className="animate-spin inline-block text-2xl text-[#4D6175]" />
                          <p className="mt-2 text-gray-600">Loading unassigned complaints...</p>
                        </td>
                      </tr>
                    ) : filteredUnassignedComplaints.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="px-4 py-8 text-center text-gray-500">
                          No unassigned complaints found
                        </td>
                      </tr>
                    ) : (
                      paginatedUnassignedComplaints.map((c, idx) => (
                        <motion.tr
                          key={c._id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="hover:bg-[#ECEDE3] transition"
                        >
                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap">{c.complaintNo}</td>

                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                            <div className="font-semibold">{c.categoryName}</div>
                            <div className="text-xs text-gray-500 hidden md:block">
                              {(c.description || "").slice(0, 60)}...
                            </div>
                          </td>

                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold bg-red-100 text-red-800 rounded-full">
                              {c.departmentName}
                            </span>
                          </td>

                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                            <div className="inline-flex flex-col items-center px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full leading-tight">
                              {(() => {
                                const roleText = c.assignedRoleName || "";
                                const match = roleText.match(/^(.+?)\s*\((.+?)\)$/);
                                if (match) {
                                  return (
                                    <>
                                      <span className="whitespace-nowrap">{match[1]}</span>
                                      <span className="text-[9px] mt-0.5">({match[2]})</span>
                                    </>
                                  );
                                }
                                return <span>{roleText}</span>;
                              })()}
                            </div>
                          </td>

                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                c.urgency === "Unassigned" ? "bg-red-100 text-red-800" : getPriorityColor(c.urgency)
                              }`}
                            >
                              {c.urgency}
                            </span>
                          </td>

                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                            <div className="flex gap-1 md:gap-2">
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleView(c._id)}
                                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 border-2 border-[#B7C3CF] rounded-lg text-xs sm:text-sm hover:bg-[#ECEDE3] hover:border-[#8FA0B1] transition-all"
                              >
                                <FaEye />
                                <span className="hidden sm:inline">View</span>
                              </motion.button>

                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setReassignComplaint(c)}
                                className="inline-flex items-center gap-1 px-2 md:px-3 py-1 md:py-1.5 border-2 border-[#AAB8C6] bg-[#E8ECE4] rounded-lg text-xs md:text-sm hover:bg-[#DDE5EE] hover:border-[#8FA0B1] transition-all text-[#3F5569]"
                              >
                                <FaSync />
                                <span className="hidden md:inline">Reassign</span>
                              </motion.button>
                            </div>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => setUnassignedComplaintsPage((current) => Math.max(1, current - 1))}
              disabled={unassignedComplaintsPage === 1 || filteredUnassignedComplaints.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-sm font-semibold text-[#3F5569] hover:bg-[#ECEDE3] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{"<"}</span>
              <span>Previous</span>
            </button>

            <span className="text-sm font-semibold text-[#4D6175]">
              Page {filteredUnassignedComplaints.length === 0 ? 0 : unassignedComplaintsPage} of {filteredUnassignedComplaints.length === 0 ? 0 : unassignedComplaintsTotalPages}
            </span>

            <button
              onClick={() =>
                setUnassignedComplaintsPage((current) =>
                  Math.min(unassignedComplaintsTotalPages, current + 1),
                )
              }
              disabled={
                unassignedComplaintsPage >= unassignedComplaintsTotalPages ||
                filteredUnassignedComplaints.length === 0
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-sm font-semibold text-[#3F5569] hover:bg-[#ECEDE3] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <span>{">"}</span>
            </button>
          </div>
        </div>

        {/* Reassign Modal */}
        {reassignComplaint && (
          <ReassignModal
            complaint={reassignComplaint}
            onClose={() => setReassignComplaint(null)}
            onReassign={handleReassign}
          />
        )}
      </motion.div>
    );
  }

  function renderDepartmentAccounts() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <h2 className="text-xl md:text-2xl font-semibold">Department Accounts</h2>
              <span className="inline-flex w-fit items-center rounded-full border border-[#A9B7C5] bg-gradient-to-r from-[#E8EEF5] to-[#DDE7F1] px-3 py-1 text-xs sm:text-sm font-semibold text-[#2E4256] shadow-[0_10px_24px_rgba(46,66,86,0.22)]">
                Total {departmentAccounts.length} Account{departmentAccounts.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="relative group">
              <motion.button
                whileHover={{ scale: 1.1, rotate: 180 }}
                whileTap={{ scale: 0.95 }}
                onClick={fetchDepartmentAccounts}
                className="p-2 rounded-lg border-2 border-[#B7C3CF] hover:border-[#4D6175] hover:bg-[#E8ECE4] transition-all"
              >
                <FaSync className="text-lg text-gray-600 hover:text-[#4D6175]" />
              </motion.button>
              <span className="absolute -bottom-8 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:block">
                Reload accounts
              </span>
            </div>
          </div>

          <div className="overflow-x-auto lg:overflow-x-visible -mx-4 md:mx-0">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden">
                <table className="min-w-full w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white">
                    <tr>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">Full Name</th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">Role</th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">Department</th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">Email</th>
                      <th className="px-2 sm:px-3 lg:px-4 py-3 text-left text-xs sm:text-sm font-medium whitespace-nowrap">Password</th>
                    </tr>
                  </thead>
                  <tbody className="bg-[#F7F7F0] divide-y divide-[#DDE3D8]">
                    {accountsLoading ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-8 text-center">
                          <FaSpinner className="animate-spin inline-block text-2xl text-[#4D6175]" />
                          <p className="mt-2 text-gray-600">Loading department accounts...</p>
                        </td>
                      </tr>
                    ) : departmentAccounts.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                          No department accounts found
                        </td>
                      </tr>
                    ) : (
                      paginatedDepartmentAccounts.map((account, idx) => (
                        <motion.tr
                          key={account._id || account.email}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="hover:bg-[#ECEDE3] transition"
                        >
                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap">{account.name || "N/A"}</td>
                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm whitespace-nowrap">{account.role || "N/A"}</td>
                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm whitespace-nowrap">{account.department || "N/A"}</td>
                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm break-all">{account.email || "N/A"}</td>
                          <td className="px-2 sm:px-3 lg:px-4 py-3 text-xs sm:text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500 tracking-wider">••••••••</span>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => openPasswordUpdateModal(account)}
                                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 border-2 border-[#AAB8C6] bg-[#E8ECE4] rounded-lg text-xs sm:text-sm hover:bg-[#DDE5EE] hover:border-[#8FA0B1] transition-all text-[#3F5569]"
                              >
                                Update
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => openDeleteAccountModal(account)}
                                className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 border-2 border-[#D9A5A5] bg-[#F7E9E9] rounded-lg text-xs sm:text-sm hover:bg-[#F0DCDC] hover:border-[#C98484] transition-all text-[#8B3F3F]"
                              >
                                Delete Account
                              </motion.button>
                            </div>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => setDepartmentAccountsPage((current) => Math.max(1, current - 1))}
              disabled={departmentAccountsPage === 1 || departmentAccounts.length === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-sm font-semibold text-[#3F5569] hover:bg-[#ECEDE3] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{"<"}</span>
              <span>Previous</span>
            </button>

            <span className="text-sm font-semibold text-[#4D6175]">
              Page {departmentAccounts.length === 0 ? 0 : departmentAccountsPage} of {departmentAccounts.length === 0 ? 0 : departmentAccountsTotalPages}
            </span>

            <button
              onClick={() =>
                setDepartmentAccountsPage((current) =>
                  Math.min(departmentAccountsTotalPages, current + 1),
                )
              }
              disabled={
                departmentAccountsPage >= departmentAccountsTotalPages ||
                departmentAccounts.length === 0
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 border-2 border-[#B7C3CF] rounded-lg text-sm font-semibold text-[#3F5569] hover:bg-[#ECEDE3] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>Next</span>
              <span>{">"}</span>
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  function renderProfile() {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto"
      >
        <div className="bg-gradient-to-br from-[#F1F2E8] via-[#ECEDE3] to-[#E3E8DD] rounded-2xl shadow-2xl p-12 text-center relative overflow-hidden border border-[#D3DACE]">
          {/* Animated Background Elements */}
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 180, 360],
            }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#6D8196]/25 to-[#8AA0B4]/20 rounded-full blur-3xl"
          />
          <motion.div
            animate={{
              scale: [1.2, 1, 1.2],
              rotate: [360, 180, 0],
            }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-br from-[#5F7387]/20 to-[#6D8196]/20 rounded-full blur-3xl"
          />

          <div className="relative z-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="inline-flex p-6 bg-gradient-to-br from-[#4D6175] to-[#6D8196] rounded-full shadow-2xl mb-6"
            >
              <FaRocket className="text-6xl text-white" />
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-4xl font-extrabold bg-gradient-to-r from-[#4D6175] to-[#2E4256] bg-clip-text text-transparent mb-4"
            >
              Coming Soon!
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-gray-700 text-lg mb-8"
            >
              We're working hard to bring you an amazing profile management
              experience. Stay tuned!
            </motion.p>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex items-center justify-center gap-4"
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-3 h-3 bg-[#4D6175] rounded-full"
              />
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.2,
                }}
                className="w-3 h-3 bg-[#6D8196] rounded-full"
              />
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.4,
                }}
                className="w-3 h-3 bg-[#8AA0B4] rounded-full"
              />
            </motion.div>
          </div>
        </div>
      </motion.div>
    );
  }
}

/* --- Components --- */
function StatCard({ icon, label, value, accent, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 300 }}
      whileHover={{ scale: 1.05, y: -5 }}
      className="rounded-xl shadow-md p-4 bg-[#F7F7F0] border border-[#D3DACE] flex items-center gap-4 hover:shadow-2xl transition-shadow cursor-pointer group"
    >
      <motion.div
        whileHover={{ rotate: 360 }}
        transition={{ duration: 0.6 }}
        className={`p-3 rounded-xl bg-gradient-to-br ${accent} text-white shadow-lg flex items-center justify-center group-hover:shadow-xl`}
        style={{ minWidth: 52, minHeight: 52 }}
      >
        <span className="text-xl">{icon}</span>
      </motion.div>

      <div>
        <div className="text-sm text-[#5A6E82] font-medium">{label}</div>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: delay + 0.2, type: "spring" }}
          className="text-3xl font-bold text-[#2E4256]"
        >
          {value}
        </motion.div>
      </div>
    </motion.div>
  );
}

/* Helpers */
function getStatusColor(status) {
  const s = (status || "").toLowerCase();
  if (s === "submitted") return "bg-yellow-100 text-yellow-800";
  if (s === "in progress" || s === "in-progress") return "bg-blue-100 text-blue-800";
  if (s === "assigned") return "bg-[#E3EAF0] text-[#4D6175]";
  if (s === "resolved") return "bg-green-100 text-green-800";
  if (s === "rejected") return "bg-red-100 text-red-800";
  return "bg-gray-100 text-gray-800";
}

function getPriorityColor(priority) {
  const p = (priority || "").toLowerCase();
  if (p === "high") return "bg-red-100 text-red-800";
  if (p === "medium") return "bg-yellow-100 text-yellow-800";
  if (p === "low") return "bg-green-100 text-green-800";
  return "bg-gray-100 text-gray-800";
}
