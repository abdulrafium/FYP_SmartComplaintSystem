import React, { useEffect, useRef, useState } from "react";
import { FaUserPlus, FaTimes, FaEye, FaEyeSlash } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import DashboardSelect from "../DashboardSelect";

const UNIVERSITY_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@iba-suk\.edu\.pk$/i;

export default function CreateRoleButton({ active }) {
  const autoCloseTimerRef = useRef(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    department: "",
    email: "",
    password: "",
  });

  const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const roleOptions = [
    "IT Assistant",
    "Deputy Chief Librarian",
    "CMS Team",
    "LMS Administration",
    "Administration",
    "Network Admin",
    "Head of Transport",
    "Security Officer",
    "Program Officer",
    "Assistant Manager",
    "Higher Manager",
    "Assistant Controller",
    "Additional Controller",
  ];

  const departmentOptions = [
    "Library",
    "IT – AB I",
    "IT – AB II",
    "IT – AB III",
    "IT – AB IV",
    "IT – AB V",
    "IT – Admin Block",
    "ICT Software (CMS Section)",
    "ICT Software (LMS Section)",
    "Admission",
    "ICT Networking",
    "Transportation",
    "Security",
    "Maintenance",
    "CDC (Students' Affairs)",
    "Examination",
    "Higher Management",
  ];

  const clearAutoCloseTimer = () => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  };

  const scheduleDomainErrorClear = () => {
    clearAutoCloseTimer();
    autoCloseTimerRef.current = setTimeout(() => {
      setError("");
      autoCloseTimerRef.current = null;
    }, 5000);
  };

  const shouldAutoClearError = (message) => {
    const normalized = (message || "").toLowerCase();
    return (
      normalized.includes("@iba-suk.edu.pk") ||
      normalized.includes("account already exists")
    );
  };

  const resetForm = () => {
    setFormData({ name: "", role: "", department: "", email: "", password: "" });
    setShowPassword(false);
    setError("");
    setLoading(false);
  };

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
        id: "create-role-success-popup",
        duration: 5000,
        position: "top-right",
      },
    );
  };

  const closeModal = () => {
    clearAutoCloseTimer();
    setShowModal(false);
    resetForm();
  };

  useEffect(() => {
    return () => {
      clearAutoCloseTimer();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearAutoCloseTimer();
    setLoading(true);
    setError("");

    const normalizedEmail = formData.email.trim().toLowerCase();
    if (!UNIVERSITY_EMAIL_REGEX.test(normalizedEmail)) {
      setError("Only @iba-suk.edu.pk email addresses are allowed.");
      setLoading(false);
      scheduleDomainErrorClear();
      return;
    }

    try {
      const adminAuth = JSON.parse(localStorage.getItem("adminAuth") || "{}");
      const token = adminAuth.token;

      if (!token) {
        setError("Authentication required. Please login again.");
        return;
      }

      const response = await axios.post(
        `${API_BASE_URL}/departments/users`,
        { ...formData, email: normalizedEmail },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.success) {
        showSuccessPopup("Account created successfully");
        closeModal();
      }
    } catch (err) {
      console.error("Create role account error:", err);
      const backendError =
        err.response?.data?.error || "Failed to create role account. Please try again.";
      setError(backendError);

      if (shouldAutoClearError(backendError)) {
        scheduleDomainErrorClear();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    clearAutoCloseTimer();
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(""); // Clear error when user types
  };

  return (
    <>
      <motion.button
        onClick={() => setShowModal(true)}
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        whileHover={{ scale: 1.02, x: 5 }}
        whileTap={{ scale: 0.98 }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
          active
            ? "bg-[#F7F7F0] text-[#3F5569] shadow-lg"
            : "hover:bg-white/10 text-white"
        }`}
      >
        <FaUserPlus className="text-xl" />
        <span>Create Role Account</span>
      </motion.button>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 50 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl p-6 max-w-md w-full"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gradient-to-br from-[#4D6175] to-[#6D8196] rounded-xl">
                    <FaUserPlus className="text-white text-xl" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-[#2E4256]">
                      Create Role Account
                    </h3>
                    <p className="text-sm text-[#5A6E82]">
                      Add a new team member
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 p-2 hover:bg-[#ECEDE3] rounded-lg transition"
                >
                  <FaTimes className="text-xl" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-50 border border-red-200 rounded-lg"
                  >
                    <p className="text-sm text-red-600 font-medium">{error}</p>
                  </motion.div>
                )}

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full border-2 border-[#B7C3CF] rounded-lg px-4 py-2.5 text-gray-900 bg-[#F7F7F0] focus:outline-none focus:border-[#4D6175] focus:ring-4 focus:ring-[#6D8196]/20 transition-all placeholder-gray-400"
                    placeholder="John Doe"
                  />
                </motion.div>

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <DashboardSelect
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    options={roleOptions}
                    placeholder="Select Role"
                    menuMaxHeightClass="max-h-40"
                  />
                </motion.div>

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <DashboardSelect
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    options={departmentOptions}
                    placeholder="Select Department"
                    menuMaxHeightClass="max-h-40"
                  />
                </motion.div>

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    pattern="^[a-zA-Z0-9._%+-]+@iba-suk\.edu\.pk$"
                    title="Email must be in @iba-suk.edu.pk domain"
                    className="w-full border-2 border-[#B7C3CF] rounded-lg px-4 py-2.5 text-gray-900 bg-[#F7F7F0] focus:outline-none focus:border-[#4D6175] focus:ring-4 focus:ring-[#6D8196]/20 transition-all placeholder-gray-400"
                    placeholder="john.doe@iba-suk.edu.pk"
                  />
                  <p className="mt-1 text-xs text-[#5A6E82]">
                    Only university domain emails are allowed (@iba-suk.edu.pk)
                  </p>
                </motion.div>

                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      minLength={8}
                      className="w-full border-2 border-[#B7C3CF] rounded-lg px-4 py-2.5 pr-12 text-gray-900 bg-[#F7F7F0] focus:outline-none focus:border-[#4D6175] focus:ring-4 focus:ring-[#6D8196]/20 transition-all placeholder-gray-400"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors p-1"
                    >
                      {showPassword ? <FaEyeSlash className="text-lg" /> : <FaEye className="text-lg" />}
                    </button>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.35 }}
                  className="flex gap-3 pt-4"
                >
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={loading}
                    className="flex-1 px-4 py-2.5 border-2 border-[#B7C3CF] rounded-lg text-gray-700 font-semibold hover:bg-[#ECEDE3] hover:border-[#8FA0B1] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white rounded-lg font-semibold hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {loading ? "Creating..." : "Create Account"}
                  </button>
                </motion.div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
