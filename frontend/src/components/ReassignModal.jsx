import React, { useState } from "react";
import { FaSync, FaTimes } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import toast from "react-hot-toast";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function ReassignModal({ complaint, onClose, onReassign }) {
  const [formData, setFormData] = useState({
    complaintType: complaint?.categoryName || complaint?.category || "",
    department: complaint?.departmentName || complaint?.department || "",
    urgency: complaint?.urgency || complaint?.priority || "",
    role: complaint?.assignedRoleName || "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const response = await axios.post(
        `${API_BASE_URL}/admin/complaints/${complaint._id}/reassign`,
        formData
      );
      
      if (response.data.success) {
        toast.success("Complaint reassigned successfully!", {
          duration: 3000,
          style: {
            background: '#10B981',
            color: '#fff',
            fontWeight: '600',
            fontSize: '14px',
            padding: '16px 24px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)',
          },
          iconTheme: {
            primary: '#fff',
            secondary: '#10B981',
          },
        });
        onReassign(complaint._id, formData);
        onClose();
      }
    } catch (error) {
      console.error("Reassignment error:", error);
      toast.error(error.response?.data?.error || "Failed to reassign complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (!complaint) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0, rotateX: -15 }}
          animate={{ scale: 1, opacity: 1, rotateX: 0 }}
          exit={{ scale: 0.8, opacity: 0, rotateX: 15 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-2xl shadow-2xl p-4 md:p-6 max-w-lg w-full mx-4 my-8 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="p-2 md:p-3 bg-gradient-to-br from-[#F59E0B] to-[#EF4444] rounded-xl flex-shrink-0"
              >
                <FaSync className="text-white text-base md:text-xl" />
              </motion.div>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg md:text-2xl font-bold text-gray-900 truncate">
                  Reassign Complaint
                </h3>
                <p className="text-xs md:text-sm text-gray-600 truncate">
                  Manually route to correct department
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg transition flex-shrink-0 ml-2"
            >
              <FaTimes className="text-lg md:text-xl" />
            </button>
          </div>

          {/* Complaint Info */}
          <div className="mb-4 md:mb-6 p-3 md:p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-200">
            <div className="text-xs md:text-sm font-semibold text-gray-700 mb-1">
              Complaint ID: <span className="text-[#4C1D95]">{complaint.complaintNo || complaint.trackingId || complaint.id}</span>
            </div>
            <div className="text-xs text-gray-600 line-clamp-2">
              {complaint.description}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                Complaint Type <span className="text-red-500">*</span>
              </label>
              <select
                name="complaintType"
                value={formData.complaintType}
                onChange={handleChange}
                required
                className="dashboard-select w-full border-2 border-gray-200 rounded-lg px-3 md:px-4 py-2 md:py-2.5 text-sm md:text-base text-gray-900 bg-white focus:outline-none focus:border-[#4C1D95] focus:ring-4 focus:ring-[#4C1D95]/10 transition-all"
              >
                <option value="">Select Type</option>
                <option value="Wi-Fi Issues">Wi-Fi Issues</option>
                <option value="Computer/Lab Issues">Computer/Lab Issues</option>
                <option value="Projector Issues">Projector Issues</option>
                <option value="AC Issues">AC Issues</option>
                <option value="Network Issues">Network Issues</option>
                <option value="CMS Issues">CMS Issues</option>
                <option value="LMS Issues">LMS Issues</option>
                <option value="ID Card Issues">ID Card Issues</option>
                <option value="Transportation Issues">Transportation Issues</option>
                <option value="Security Issues">Security Issues</option>
                <option value="Maintenance Issues">Maintenance Issues</option>
                <option value="Examination Issues">Examination Issues</option>
                <option value="Library Issues">Library Issues</option>
                <option value="Other">Other</option>
              </select>
            </motion.div>

            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.15 }}
            >
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                Department <span className="text-red-500">*</span>
              </label>
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
                className="dashboard-select w-full border-2 border-gray-200 rounded-lg px-3 md:px-4 py-2 md:py-2.5 text-sm md:text-base text-gray-900 bg-white focus:outline-none focus:border-[#4C1D95] focus:ring-4 focus:ring-[#4C1D95]/10 transition-all"
              >
                <option value="">Select Department</option>
                <option value="Library">Library</option>
                <option value="IT – AB I">IT – AB I</option>
                <option value="IT – AB II">IT – AB II</option>
                <option value="IT – AB III">IT – AB III</option>
                <option value="IT – AB IV">IT – AB IV</option>
                <option value="IT – AB V">IT – AB V</option>
                <option value="IT – Admin Block">IT – Admin Block</option>
                <option value="ICT Software (CMS Section)">ICT Software (CMS Section)</option>
                <option value="ICT Software (LMS Section)">ICT Software (LMS Section)</option>
                <option value="Admission">Admission</option>
                <option value="ICT Networking">ICT Networking</option>
                <option value="Transportation">Transportation</option>
                <option value="Security">Security</option>
                <option value="Maintenance">Maintenance</option>
                <option value="CDC (Students' Affairs)">CDC (Students' Affairs)</option>
                <option value="Examination">Examination</option>
              </select>
            </motion.div>

            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                Urgency Level <span className="text-red-500">*</span>
              </label>
              <select
                name="urgency"
                value={formData.urgency}
                onChange={handleChange}
                required
                className="dashboard-select w-full border-2 border-gray-200 rounded-lg px-3 md:px-4 py-2 md:py-2.5 text-sm md:text-base text-gray-900 bg-white focus:outline-none focus:border-[#4C1D95] focus:ring-4 focus:ring-[#4C1D95]/10 transition-all"
              >
                <option value="">Select Urgency</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </motion.div>

            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
            >
              <label className="block text-xs md:text-sm font-semibold text-gray-700 mb-2">
                Assign to Role <span className="text-red-500">*</span>
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
                className="dashboard-select w-full border-2 border-gray-200 rounded-lg px-3 md:px-4 py-2 md:py-2.5 text-sm md:text-base text-gray-900 bg-white focus:outline-none focus:border-[#4C1D95] focus:ring-4 focus:ring-[#4C1D95]/10 transition-all"
              >
                <option value="">Select Role</option>
                <option value="IT Assistant">IT Assistant</option>
                <option value="Deputy Chief Librarian">Deputy Chief Librarian</option>
                <option value="CMS Team">CMS Team</option>
                <option value="LMS Administration">LMS Administration</option>
                <option value="Administration">Administration</option>
                <option value="Network Admin">Network Admin</option>
                <option value="Head of Transport">Head of Transport</option>
                <option value="Security Officer">Security Officer</option>
                <option value="Program Officer">Program Officer</option>
                <option value="Assistant Manager">Assistant Manager</option>
                <option value="Assistant Controller">Assistant Controller</option>
                <option value="Additional Controller">Additional Controller</option>
              </select>
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-2 md:gap-3 pt-4"
            >
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-3 md:px-4 py-2 md:py-2.5 border-2 border-gray-300 rounded-lg text-sm md:text-base text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-400 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 px-3 md:px-4 py-2 md:py-2.5 bg-gradient-to-r from-[#F59E0B] to-[#EF4444] text-white rounded-lg text-sm md:text-base font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <FaSync className="animate-spin" />
                    <span>Reassigning...</span>
                  </>
                ) : (
                  <>
                    <FaSync />
                    <span>Reassign</span>
                  </>
                )}
              </button>
            </motion.div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
