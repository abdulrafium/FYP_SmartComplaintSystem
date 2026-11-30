"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { trackComplaint } from "../services/api"
import ChatBot from "../components/ChatBot"

const TrackComplaint = () => {
  const { trackingId: urlTrackingId } = useParams()
  const navigate = useNavigate()
  const [trackingId, setTrackingId] = useState(urlTrackingId || "")
  const [complaint, setComplaint] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // No dummy data needed - using real API

  useEffect(() => {
    if (urlTrackingId) {
      handleTrack(urlTrackingId)
    }
  }, [urlTrackingId])

  // Auto-close error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);


  const handleTrack = async (id = trackingId) => {
    if (!id.trim()) {
      setError("Please enter a tracking ID")
      return
    }

    setLoading(true)
    setError("")
    setComplaint(null)

    try {
      // Call the real API
      const response = await trackComplaint(id.trim());
      setComplaint(response)

      if (!urlTrackingId) {
        navigate(`/track/${id.trim()}`)
      }
    } catch (err) {
      // Show user-friendly error message
      const errorMsg = err.response?.data?.message || "Tracking ID not found";
      if (errorMsg.toLowerCase().includes("not found") || errorMsg.toLowerCase().includes("invalid")) {
        setError("The tracking ID you entered does not match any complaint. Please verify and try again.")
      } else {
        setError(errorMsg)
      }
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "assigned":
        return "bg-[#EAF0F5] text-[#3F5569] border-[#6D8196]/35"
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "in_progress":
      case "in progress":
        return "bg-[#EDF3F8] text-[#4D6175] border-[#6D8196]/35"
      case "resolved":
        return "bg-green-100 text-green-800 border-green-200"
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200"
      case "closed":
        return "bg-gray-100 text-gray-800 border-gray-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getUrgencyColor = (urgency) => {
    switch (urgency?.toLowerCase()) {
      case "high":
        return "bg-red-100 text-red-800 border-red-300"
      case "medium":
        return "bg-orange-100 text-orange-800 border-orange-300"
      case "low":
        return "bg-green-100 text-green-800 border-green-300"
      default:
        return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  const LoadingSpinner = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center py-8 sm:py-12 min-h-[200px]"
    >
      <div className="relative w-20 h-20 sm:w-24 sm:h-24">
        {/* Outer rotating ring */}
        <motion.div
          className="absolute inset-0 border-4 border-[#CBD6E1] rounded-full"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        />
        
        {/* Inner rotating ring */}
        <motion.div
          className="absolute inset-2 border-4 border-[#6D8196] rounded-full border-t-transparent"
          animate={{ rotate: -360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
        />
        
        {/* Center dot */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <div className="w-4 h-4 bg-gradient-to-r from-[#4D6175] to-[#6D8196] rounded-full" />
        </motion.div>
      </div>
      
      <motion.p
        className="mt-4 sm:mt-6 text-base sm:text-lg font-medium bg-gradient-to-r from-[#4D6175] to-[#6D8196] bg-clip-text text-transparent"
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      >
        Fetching complaint details...
      </motion.p>
    </motion.div>
  )

  return (
    <div className="min-h-screen bg-[#ECEDE3] font-[Inter] flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-10 w-72 h-72 bg-[#F1F2E8]/70 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#F7F7F0]/70 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#E8E9DE]/65 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="py-6 sm:py-10 flex-1 relative z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="text-center mb-6 sm:mb-8">
              <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent mb-4 sm:mb-6"
              >
                Track Your Complaint
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="text-base sm:text-lg md:text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed px-2"
              >
                Enter your tracking ID to check the real-time status and progress of your complaint submission.
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="bg-[#EEF3F8] rounded-2xl p-4 sm:p-8 border border-[#6D8196]/25 mb-6"
            >
              <label htmlFor="trackingId" className="block text-sm font-semibold text-gray-700 mb-3">
                Tracking ID
              </label>
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    id="trackingId"
                    value={trackingId}
                    onChange={(e) => setTrackingId(e.target.value)}
                    placeholder="Enter tracking ID"
                    className="w-full px-4 sm:px-6 py-3 sm:py-4 border-2 rounded-xl text-sm sm:text-lg transition-all duration-300 border-gray-200 bg-[#EEF3F8] text-[#1F2937] placeholder:text-[#6B7280] hover:border-[#6D8196]/60 focus:outline-none focus:border-[#6D8196] focus:ring-2 focus:ring-[#6D8196]/20"
                    onKeyPress={(e) => e.key === "Enter" && handleTrack()}
                  />
                </div>
                <div className="flex items-center">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleTrack()}
                    disabled={loading}
                    className="w-full sm:w-auto whitespace-nowrap px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white rounded-xl hover:from-[#3F5569] hover:to-[#5F7387] focus:ring-4 focus:ring-[#6D8196]/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold text-base sm:text-lg shadow-lg"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center space-x-2">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Tracking...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center space-x-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <span>Track Complaint</span>
                      </div>
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Error Message */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-200 rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 shadow-lg"
                >
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center shadow-md">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 mb-1">Oops! Tracking ID Not Found</h3>
                      <p className="text-base text-gray-700 leading-relaxed">{error}</p>
                      <div className="mt-3 flex items-center space-x-2 text-sm text-gray-600">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <span>Double-check your tracking ID or contact support if you need assistance</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setError("")}
                      className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors duration-200 p-1 hover:bg-white rounded-lg"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Loading State */}
            <AnimatePresence mode="wait">
              {loading && <LoadingSpinner />}
            
              {/* Complaint Details */}
              {complaint && !loading && (
                <motion.div
                  key="complaint-details"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="space-y-6"
                >
                {/* Tracking ID Banner */}
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 }}
                  className="relative bg-gradient-to-br from-[#4D6175] via-[#6D8196] to-[#2E4256] rounded-3xl p-5 sm:p-7 text-white shadow-2xl overflow-hidden"
                >
                  {/* Animated background effect */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-30"></div>
                  <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-3xl"></div>
                  <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-[#6D8196]/25 rounded-full blur-2xl"></div>
                  
                  <div className="relative z-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
                    {/* Complaint Number */}
                    <div className="flex items-center space-x-4 sm:space-x-5 bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 hover:bg-white/20 transition-all duration-300">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/30 rounded-xl flex items-center justify-center backdrop-blur-sm flex-shrink-0 shadow-lg">
                        <svg className="w-7 h-7 sm:w-8 sm:h-8" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                          <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm sm:text-base text-white/80 font-semibold mb-1">Complaint No.</p>
                        <p className="text-2xl sm:text-3xl font-bold tracking-wide">{complaint.complaintNo || "N/A"}</p>
                      </div>
                    </div>
                    
                    {/* Tracking ID */}
                    <div className="flex items-center space-x-4 sm:space-x-5 bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-5 hover:bg-white/20 transition-all duration-300">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/30 rounded-xl flex items-center justify-center backdrop-blur-sm flex-shrink-0 shadow-lg">
                        <svg className="w-7 h-7 sm:w-8 sm:h-8" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm sm:text-base text-white/80 font-semibold mb-1">Tracking ID</p>
                        <p className="text-base sm:text-lg md:text-xl font-bold font-mono break-all leading-tight">{complaint.trackingId}</p>
                      </div>
                    </div>
                  </div>
                  </div>
                </motion.div>

                {/* Date & Status Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl border border-white/30 overflow-hidden"
                  >
                    <div className="bg-gradient-to-r from-[#EEF3F7] to-[#E4EBF2] px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                      <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-[#5A6E82] to-[#6D8196] rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-800">Date of Submission</h3>
                      </div>
                    </div>
                    <div className="p-4 sm:p-6">
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        <div className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-[#E9EFF5] to-[#DCE5EE] rounded-xl flex flex-col items-center justify-center">
                          <span className="text-2xl sm:text-3xl font-bold text-[#4D6175]">
                            {new Date(complaint.submittedAt).getDate()}
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#5F7387]">
                            {new Date(complaint.submittedAt).toLocaleString('en-US', { month: 'short' })}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 break-words">
                            {new Date(complaint.submittedAt).toLocaleString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                          <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2 flex items-center font-medium flex-wrap">
                            <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                            </svg>
                            <span className="break-all">
                              {new Date(complaint.submittedAt).toLocaleString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                                hour12: true
                              })}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl border border-white/30 overflow-hidden"
                  >
                    <div className="bg-gradient-to-r from-[#EDF3F8] to-[#E3EAF0] px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                      <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-[#5A6E82] to-[#6D8196] rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-800">Status</h3>
                      </div>
                    </div>
                    <div className="p-4 sm:p-6">
                      <div className="flex items-center justify-center">
                        <div className={`px-6 sm:px-8 md:px-10 py-3 sm:py-4 md:py-5 rounded-2xl text-base sm:text-lg md:text-xl font-bold border-2 ${getStatusColor(complaint.status)} shadow-md`}>
                          <div className="flex items-center space-x-2 sm:space-x-3">
                            {(complaint.status?.toLowerCase() === 'pending' || complaint.status?.toLowerCase() === 'assigned') && (
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 animate-spin flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                              </svg>
                            )}
                            {(complaint.status?.toLowerCase() === 'in_progress' || complaint.status?.toLowerCase() === 'in progress') && (
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 animate-spin flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                              </svg>
                            )}
                            {complaint.status?.toLowerCase() === 'resolved' && (
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 flex-shrink-0 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            )}
                            {(complaint.status?.toLowerCase() === 'rejected' || complaint.status?.toLowerCase() === 'closed') && (
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                              </svg>
                            )}
                            <span className="break-words">{complaint.status?.replace("_", " ").toUpperCase()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Remarks Section - Yellow card when remarks exist */}
                {complaint.remarks && complaint.remarks !== "not yet" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    className="bg-white/90 backdrop-blur-lg rounded-2xl shadow-xl border border-white/30 overflow-hidden"
                  >
                    <div className="bg-gradient-to-r from-amber-50 to-yellow-50 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
                      <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-amber-500 to-yellow-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                            <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-800">Department Remarks</h3>
                      </div>
                    </div>
                    <div className="p-4 sm:p-6">
                      <div className="bg-amber-50 rounded-xl p-4 sm:p-5 border border-amber-200">
                        <p className="text-base sm:text-lg text-gray-800 leading-relaxed break-words whitespace-pre-wrap">
                          {complaint.remarks}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ) : null}

                {/* Complainer Info Section */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-[#DDE5EC] overflow-hidden hover:shadow-[#6D8196]/25 hover:shadow-2xl transition-all duration-500 group"
                >
                  <div className="bg-gradient-to-r from-[#EEF3F7] via-[#E8EEF4] to-[#E1E9F1] px-5 sm:px-7 py-4 sm:py-5 border-b border-[#C9D6E1]/60 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                    <div className="flex items-center space-x-3 sm:space-x-4 relative z-10">
                      <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#4D6175] via-[#6D8196] to-[#5A6E82] rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">Complainer Information</h3>
                    </div>
                  </div>
                  <div className="p-5 sm:p-7">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
                      {/* Name - Always show */}
                      <div className="flex items-start space-x-3 sm:space-x-4 p-4 rounded-2xl hover:bg-[#EEF3F8]/70 transition-all duration-300 group/item">
                        <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#E3EAF0] to-[#D6E1EB] rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover/item:shadow-lg group-hover/item:scale-110 transition-all duration-300">
                          <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#4D6175]" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-semibold text-gray-500">Name</p>
                          <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 mt-1 break-words">{complaint.name || "N/A"}</p>
                        </div>
                      </div>

                      {/* Student-specific fields - 3 additional fields (CMS ID, Semester, Year) */}
                      {complaint.cmsId && complaint.cmsId !== 'N/A' && (
                        <>
                          <div className="flex items-start space-x-3 sm:space-x-4 p-4 rounded-2xl hover:bg-[#F0F4F8]/70 transition-all duration-300 group/item">
                            <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#E6ECF2] to-[#D9E3EC] rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover/item:shadow-lg group-hover/item:scale-110 transition-all duration-300">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#5A6E82]" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z" />
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-gray-500">CMS ID</p>
                            <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 mt-1 break-words">{complaint.cmsId || "N/A"}</p>
                            </div>
                          </div>
                          <div className="flex items-start space-x-3 sm:space-x-4 p-4 rounded-2xl hover:bg-[#EDF3F8]/70 transition-all duration-300 group/item">
                            <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#EAF0F5] to-[#DCE6EF] rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover/item:shadow-lg group-hover/item:scale-110 transition-all duration-300">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#5F7387]" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-gray-500">Semester</p>
                            <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 mt-1 break-words">{complaint.semester ? `Semester ${complaint.semester}` : "N/A"}</p>
                            </div>
                          </div>
                          <div className="flex items-start space-x-3 sm:space-x-4 p-4 rounded-2xl hover:bg-[#EEF3F8]/70 transition-all duration-300 group/item">
                            <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#EDF3F8] to-[#DFE8F0] rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover/item:shadow-lg group-hover/item:scale-110 transition-all duration-300">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D8196]" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-gray-500">Year</p>
                              <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 mt-1 break-words">{complaint.year ? `Year ${complaint.year}` : "N/A"}</p>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Staff/Faculty-specific fields - 2 additional fields (Department, Designation) */}
                      {complaint.designation && complaint.designation !== 'N/A' && (
                        <>
                          <div className="flex items-start space-x-3 sm:space-x-4 p-4 rounded-2xl hover:bg-[#EEF3F8]/70 transition-all duration-300 group/item">
                            <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#E4ECF3] to-[#D7E2EC] rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover/item:shadow-lg group-hover/item:scale-110 transition-all duration-300">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#4D6175]" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm3 1h6v4H7V5zm8 8v2h1v-2h-1z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-gray-500">Department</p>
                              <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 mt-1 break-words">{complaint.staffDepartment || "N/A"}</p>
                            </div>
                          </div>
                          <div className="flex items-start space-x-3 sm:space-x-4 p-4 rounded-2xl hover:bg-[#EEF3F8]/70 transition-all duration-300 group/item">
                            <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#E9EFF4] to-[#DCE5ED] rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover/item:shadow-lg group-hover/item:scale-110 transition-all duration-300">
                              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#5A6E82]" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M6 6V5a3 3 0 013-3h2a3 3 0 013 3v1h2a2 2 0 012 2v3.57A22.952 22.952 0 0110 13a22.95 22.95 0 01-8-1.43V8a2 2 0 012-2h2zm2-1a1 1 0 011-1h2a1 1 0 011 1v1H8V5zm1 5a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
                                <path d="M2 13.692V16a2 2 0 002 2h12a2 2 0 002-2v-2.308A24.974 24.974 0 0110 15c-2.796 0-5.487-.46-8-1.308z" />
                              </svg>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-base font-semibold text-gray-500">Designation</p>
                              <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 mt-1 break-words">{complaint.designation || "N/A"}</p>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>

                {/* Complaint Details Section */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-[#DDE5EC] overflow-hidden hover:shadow-[#6D8196]/25 hover:shadow-2xl transition-all duration-500 group"
                >
                  <div className="bg-gradient-to-r from-[#EEF3F7] via-[#E6EDF4] to-[#E0E8F0] px-5 sm:px-7 py-4 sm:py-5 border-b border-[#C9D6E1]/60 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                    <div className="flex items-center space-x-3 sm:space-x-4 relative z-10">
                      <div className="w-11 h-11 sm:w-13 sm:h-13 bg-gradient-to-br from-[#4D6175] via-[#6D8196] to-[#5A6E82] rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">Complaint Details</h3>
                    </div>
                  </div>
                  <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                    {/* Description */}
                    <div className="bg-gray-50 rounded-xl p-4 sm:p-5 border border-gray-200">
                      <div className="flex items-start space-x-2 sm:space-x-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 13V5a2 2 0 00-2-2H4a2 2 0 00-2 2v8a2 2 0 002 2h3l3 3 3-3h3a2 2 0 002-2zM5 7a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1zm1 3a1 1 0 100 2h3a1 1 0 100-2H6z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm sm:text-base font-semibold text-gray-500 mb-2 sm:mb-3">Complaint Description</p>
                          <p className="text-base sm:text-lg text-gray-800 leading-relaxed break-words">{complaint.description}</p>
                        </div>
                      </div>
                    </div>

                    {/* AI Predictions Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="bg-gradient-to-br from-[#EEF3F8] to-[#E4EBF2] rounded-2xl p-5 border-2 border-[#C9D6E1]/60 hover:border-[#6D8196]/40 hover:shadow-lg hover:shadow-[#6D8196]/15 transition-all duration-300 group/card">
                        <div className="flex items-center space-x-4">
                          <div className="w-14 h-14 bg-gradient-to-br from-[#5A6E82] to-[#6D8196] rounded-xl flex items-center justify-center shadow-lg group-hover/card:scale-110 transition-transform duration-300">
                            <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm3 1h6v4H7V5zm8 8v2h1v-2h-1z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="flex-1">
                            <p className="text-xs sm:text-sm font-bold text-[#4D6175] uppercase tracking-wide">Department</p>
                            <p className="text-base sm:text-lg font-bold text-[#2E4256] mt-1">{complaint.department || "N/A"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-[#F1F5F8] to-[#E8EEF4] rounded-2xl p-5 border-2 border-[#CFDAE4]/60 hover:border-[#6D8196]/40 hover:shadow-lg hover:shadow-[#6D8196]/15 transition-all duration-300 group/card">
                        <div className="flex items-center space-x-4">
                          <div className="w-14 h-14 bg-gradient-to-br from-[#61768A] to-[#7E93A7] rounded-xl flex items-center justify-center shadow-lg group-hover/card:scale-110 transition-transform duration-300">
                            <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                            </svg>
                          </div>
                          <div className="flex-1">
                            <p className="text-xs sm:text-sm font-bold text-[#556B7F] uppercase tracking-wide">Complaint Type</p>
                            <p className="text-base sm:text-lg font-bold text-[#34485C] mt-1">{complaint.category || "N/A"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-gradient-to-br from-[#F2F6F9] to-[#E9EFF4] rounded-2xl p-5 border-2 border-[#D4DEE7]/60 hover:border-[#6D8196]/40 hover:shadow-lg hover:shadow-[#6D8196]/15 transition-all duration-300 group/card">
                        <div className="flex items-center space-x-4">
                          <div className="w-14 h-14 bg-gradient-to-br from-[#6D8196] to-[#8AA0B4] rounded-xl flex items-center justify-center shadow-lg group-hover/card:scale-110 transition-transform duration-300">
                            <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="flex-1">
                            <p className="text-xs sm:text-sm font-bold text-[#5A6E82] uppercase tracking-wide">Assigned To</p>
                            <p className="text-base sm:text-lg font-bold text-[#34485C] mt-1">{complaint.assignedRole || "N/A"}</p>
                          </div>
                        </div>
                      </div>

                      <div className={`rounded-2xl p-5 border-2 ${getUrgencyColor(complaint.urgency)} hover:shadow-lg transition-all duration-300 group/card bg-gradient-to-br ${complaint.urgency?.toLowerCase() === 'high' || complaint.urgency?.toLowerCase() === 'critical' ? 'from-red-50 to-red-100/50 hover:shadow-red-100 hover:border-red-300' : complaint.urgency?.toLowerCase() === 'medium' ? 'from-orange-50 to-orange-100/50 hover:shadow-orange-100 hover:border-orange-300' : 'from-green-50 to-green-100/50 hover:shadow-green-100 hover:border-green-300'}`}>
                        <div className="flex items-center space-x-4">
                          <div className={`w-14 h-14 rounded-xl flex items-center justify-center shadow-lg group-hover/card:scale-110 transition-transform duration-300 ${complaint.urgency?.toLowerCase() === 'high' || complaint.urgency?.toLowerCase() === 'critical' ? 'bg-gradient-to-br from-red-400 to-red-600' : complaint.urgency?.toLowerCase() === 'medium' ? 'bg-gradient-to-br from-orange-400 to-orange-600' : 'bg-gradient-to-br from-green-400 to-green-600'}`}>
                            <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="flex-1">
                            <p className={`text-xs sm:text-sm font-bold uppercase tracking-wide ${complaint.urgency?.toLowerCase() === 'high' || complaint.urgency?.toLowerCase() === 'critical' ? 'text-red-700' : complaint.urgency?.toLowerCase() === 'medium' ? 'text-orange-700' : 'text-green-700'}`}>Urgency</p>
                            <p className={`text-base sm:text-lg font-bold mt-1 ${complaint.urgency?.toLowerCase() === 'high' || complaint.urgency?.toLowerCase() === 'critical' ? 'text-red-900' : complaint.urgency?.toLowerCase() === 'medium' ? 'text-orange-900' : 'text-green-900'}`}>{complaint.urgency?.toUpperCase() || "N/A"}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
              )}

              {!complaint && !loading && !error && (
                <motion.div
                  key="help-card"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4 }}
                  className="bg-[#EEF3F8] rounded-2xl p-4 sm:p-8 border border-[#6D8196]/25"
                >
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <div className="w-8 h-8 bg-gradient-to-r from-[#4D6175] to-[#6D8196] rounded-lg flex items-center justify-center mr-3 flex-shrink-0">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    Need Help?
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-gray-600 text-sm sm:text-base">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-[#E6EDF3] rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <span className="text-[#4D6175] text-sm font-bold">1</span>
                      </div>
                      <p>Your tracking ID was sent to your email when you submitted the complaint</p>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-[#DDE7F0] rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <span className="text-[#5A6E82] text-sm font-bold">2</span>
                      </div>
                      <p>Tracking IDs follow the format: SSCS-YYYYMMDD-HHMMSS (e.g., SSCS-20250915-222240)</p>
                    </div>
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-[#D4E1EC] rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <span className="text-[#6D8196] text-sm font-bold">3</span>
                      </div>
                      <p>If you can't find your tracking ID, please contact support</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      <ChatBot />
    </div>
  )
}

export default TrackComplaint