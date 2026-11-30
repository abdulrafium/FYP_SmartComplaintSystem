"use client"

import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useNavigate, Link } from "react-router-dom"
import { Building, Eye, EyeOff, Lock, Mail, CheckCircle, AlertCircle, ChevronDown } from "lucide-react"
import axios from "axios"

const DepartmentLogin = () => {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    department: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [showWelcome, setShowWelcome] = useState(false)
  const [typedText, setTypedText] = useState("")
  const [rightPanelText, setRightPanelText] = useState("")
  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false)
  const departmentDropdownRef = useRef(null)

  const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

  // Continuous typing animation for right panel
  const welcomeText = "WELCOME BACK!"
  
  useEffect(() => {
    let index = 0
    let isDeleting = false
    
    const typingInterval = setInterval(() => {
      if (!isDeleting && index <= welcomeText.length) {
        setRightPanelText(welcomeText.slice(0, index))
        index++
        if (index > welcomeText.length) {
          setTimeout(() => {
            isDeleting = true
          }, 2000)
        }
      } else if (isDeleting && index > 0) {
        index--
        setRightPanelText(welcomeText.slice(0, index))
        if (index === 0) {
          setTimeout(() => {
            isDeleting = false
            index = 0
          }, 500)
        }
      }
    }, isDeleting ? 50 : 150)
    
    return () => clearInterval(typingInterval)
  }, [])

  // Popup typing animation effect
  useEffect(() => {
    if (showWelcome && formData.department) {
      const fullText = `Welcome, ${formData.department}!`
      let index = 0
      let isDeleting = false
      
      const typingInterval = setInterval(() => {
        if (!isDeleting && index <= fullText.length) {
          setTypedText(fullText.slice(0, index))
          index++
          if (index > fullText.length) {
            // Pause before starting to delete
            setTimeout(() => {
              isDeleting = true
            }, 2000)
          }
        } else if (isDeleting && index > 0) {
          index--
          setTypedText(fullText.slice(0, index))
          if (index === 0) {
            // Pause before starting to type again
            setTimeout(() => {
              isDeleting = false
              index = 0
            }, 500)
          }
        }
      }, isDeleting ? 50 : 100) // Faster when deleting
      
      return () => clearInterval(typingInterval)
    }
  }, [showWelcome, formData.department])

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (departmentDropdownRef.current && !departmentDropdownRef.current.contains(event.target)) {
        setIsDeptDropdownOpen(false)
      }
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsDeptDropdownOpen(false)
      }
    }

    document.addEventListener("mousedown", handleOutsideClick)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [])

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
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")

    if (!formData.department) {
      setError("Please select your department.")
      return
    }

    setLoading(true)

    try {
      const response = await axios.post(
        `${API_BASE_URL}/auth/department/login`,
        formData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      )

      if (response.data.success) {
        // Store auth in localStorage
        localStorage.setItem("departmentAuth", JSON.stringify({
          isAuthenticated: true,
          token: response.data.token,
          name: response.data.department.name,
          email: response.data.department.email,
          department: response.data.department.department,
          role: response.data.department.role,
          timestamp: new Date().getTime()
        }))
        
        setLoading(false)
        setShowWelcome(true)
        
        // Navigate to department dashboard after showing welcome
        setTimeout(() => {
          navigate("/dashboard")
        }, 2500)
      }
    } catch (err) {
      console.error("Department login error:", err)
      setLoading(false)
      setError(
        err.response?.data?.error || "Login failed. Please check your credentials."
      )
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#42566A] via-[#5C7084] to-[#7A8EA3] p-6 overflow-hidden relative">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        {/* Department Network Nodes */}
        <div className="absolute inset-0 opacity-20">
          {[...Array(10)].map((_, i) => (
            <div
              key={`node-${i}`}
              className="absolute w-2 h-2 bg-[#FFFFE3] rounded-full shadow-lg shadow-[#FFFFE3]/45 animate-pulse-node"
              style={{
                left: `${8 + (i % 5) * 22}%`,
                top: `${10 + Math.floor(i / 5) * 45}%`,
                animationDelay: `${i * 0.3}s`,
              }}
            >
              <div className="absolute inset-0 bg-[#FFFFE3] rounded-full animate-ping"></div>
            </div>
          ))}
        </div>

        {/* Department Icons Floating */}
        <div className="absolute inset-0 opacity-15">
          {[
            { icon: '🏢', pos: { left: '12%', top: '18%' }, delay: 0 },
            { icon: '📋', pos: { left: '85%', top: '22%' }, delay: 1 },
            { icon: '✓', pos: { left: '15%', top: '72%' }, delay: 2 },
            { icon: '🔔', pos: { left: '82%', top: '68%' }, delay: 3 },
          ].map((item, i) => (
            <div
              key={`icon-${i}`}
              className="absolute text-3xl text-[#FFFFE3] animate-float-icons"
              style={{
                ...item.pos,
                animationDelay: `${item.delay}s`,
              }}
            >
              {item.icon}
            </div>
          ))}
        </div>

        {/* Glowing Orbs */}
        <div className="absolute top-10 left-10 w-96 h-96 bg-[#FFFFE3]/24 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#6D8196]/35 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

        {/* Scanning Lines */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#FFFFE3]/35 to-transparent animate-scan-line"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#6D8196]/45 to-transparent animate-scan-line" style={{ animationDelay: '2s' }}></div>
        </div>

        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/15 to-transparent"></div>
      </div>

      <div className="relative w-full max-w-6xl rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row border border-[#FFFFE3]/20 bg-[#1E2D3A]/28 backdrop-blur-sm">

        {/* Left Form Section */}
        <motion.div
          initial={{ opacity: 0, x: -80 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="w-full md:w-1/2 bg-[#1E2D3A]/86 backdrop-blur-md p-8 md:p-10 flex flex-col justify-center relative z-10 border-b md:border-b-0 md:border-r border-[#FFFFE3]/15"
        >
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex flex-col items-center mb-6 md:mb-8"
          >
            <div className="w-16 h-16 bg-gradient-to-r from-[#6D8196] to-[#42566A] rounded-xl flex items-center justify-center mb-4 md:mb-6 shadow-lg ring-1 ring-[#FFFFE3]/35">
              <Building className="w-8 h-8 text-[#FFFFE3]" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#FFFFE3] mb-1 md:mb-2 text-center">
              Department Portal
            </h2>
            <p className="text-[#E8EBD4] text-center text-sm sm:text-base">
              Access your department's <span className="font-semibold">Complaint Dashboard</span>
            </p>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Department Dropdown */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <label className="block text-sm font-semibold text-[#F4F5DD] mb-1 sm:mb-2">Department</label>
              <div ref={departmentDropdownRef} className="relative">
                <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#B9C4CF] z-10 pointer-events-none" />

                <button
                  type="button"
                  onClick={() => setIsDeptDropdownOpen((prev) => !prev)}
                  className="login-field w-full pl-12 pr-10 py-2 sm:py-3 rounded-lg bg-[#243543] border border-[#6D8196]/70 focus:border-[#FFFFE3]/80 focus:ring focus:ring-[#FFFFE3]/25 outline-none flex items-center justify-between"
                >
                  <span className={formData.department ? "text-[#CBD6E1]" : "text-[#A6B4C3]"}>
                    {formData.department || "Select your department"}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#B9C4CF] transition-transform duration-200 ${isDeptDropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isDeptDropdownOpen && (
                  <div className="absolute z-50 mt-2 w-full rounded-lg border border-[#6D8196]/70 bg-[#243543] shadow-2xl overflow-hidden">
                    <div className="max-h-[184px] overflow-y-auto py-1">
                      {departments.map((dept) => (
                        <button
                          key={dept}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, department: dept })
                            setIsDeptDropdownOpen(false)
                            setError("")
                          }}
                          className={`w-full text-left px-4 py-2.5 text-sm sm:text-base transition-colors ${
                            formData.department === dept
                              ? "bg-[#3B5064] text-[#FFFFE3]"
                              : "text-[#CBD6E1] hover:bg-[#32485B]"
                          }`}
                        >
                          {dept}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Email */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <label className="block text-sm font-semibold text-[#F4F5DD] mb-1 sm:mb-2">Department Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#B9C4CF]" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="login-field w-full pl-12 pr-4 py-2 sm:py-3 rounded-lg bg-[#243543]/80 text-[#CBD6E1] placeholder:text-[#A6B4C3] border border-[#6D8196]/70 focus:border-[#FFFFE3]/80 focus:ring focus:ring-[#FFFFE3]/25 outline-none"
                  placeholder="department@iba-suk.edu.pk"
                  required
                />
              </div>
            </motion.div>

            {/* Password */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
            >
              <label className="block text-sm font-semibold text-[#F4F5DD] mb-1 sm:mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#B9C4CF]" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="login-field w-full pl-12 pr-12 py-2 sm:py-3 rounded-lg bg-[#243543]/80 text-[#CBD6E1] placeholder:text-[#A6B4C3] border border-[#6D8196]/70 focus:border-[#FFFFE3]/80 focus:ring focus:ring-[#FFFFE3]/25 outline-none"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#B9C4CF] hover:text-[#FFFFE3]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </motion.div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-start space-x-2 bg-red-900/35 border border-red-300/40 rounded-lg p-3 text-red-100"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span className="text-sm">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: loading ? 1 : 1.03 }}
              whileTap={{ scale: loading ? 1 : 0.97 }}
              transition={{ type: "spring", stiffness: 300 }}
              type="submit"
              disabled={loading}
              className="w-full py-2 sm:py-3 flex items-center justify-center gap-2 rounded-lg font-semibold text-[#FFFFE3] bg-gradient-to-r from-[#6D8196] to-[#42566A] shadow-lg shadow-[#1B2A37]/40 hover:brightness-110 transition-all disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap text-sm sm:text-base border border-[#FFFFE3]/20"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-[#FFFFE3]/35 border-t-[#FFFFE3] rounded-full animate-spin"></div>
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <Building className="w-5 h-5 flex-shrink-0" />
                  Access Department Dashboard
                </>
              )}
            </motion.button>
          </form>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1 }}
            className="mt-6 sm:mt-8 text-center"
          >
            <Link to="/" className="text-[#D5DDC2] hover:text-[#FFFFE3] font-medium transition-colors">
              ← Back to Home
            </Link>
          </motion.div>
        </motion.div>

        {/* Right Section with Diagonal Cut (hidden on mobile) */}
        <motion.div
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.4 }}
          className="hidden md:block relative w-1/2 overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#2E3F50] via-[#3A4E61] to-[#4A6074] clip-diagonal flex items-center justify-center text-white p-10">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.6 }}
              className="text-center"
            >
              <motion.h2
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8, duration: 0.8, type: "spring", stiffness: 200 }}
                className="text-3xl md:text-4xl font-extrabold mb-6 text-[#FFFFE3] drop-shadow-2xl whitespace-nowrap min-h-[50px]"
              >
                <span className="inline-block">
                  {rightPanelText}
                  <span className="animate-pulse ml-1">|</span>
                </span>
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.6 }}
                className="text-lg md:text-xl max-w-sm mx-auto text-[#F5F6E8]/95 font-medium leading-relaxed drop-shadow-lg"
              >
                Manage your department's complaints efficiently and effectively.
              </motion.p>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Welcome Popup */}
      <AnimatePresence>
        {showWelcome && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0D1721]/65 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: 50 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-gradient-to-br from-[#42566A] via-[#5C7084] to-[#6D8196] rounded-3xl p-8 md:p-12 shadow-2xl max-w-md w-full text-center relative overflow-hidden border border-[#FFFFE3]/20"
            >
              {/* Animated background elements */}
              <div className="absolute inset-0 opacity-20">
                <div className="absolute top-0 left-0 w-40 h-40 bg-[#FFFFE3] rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-0 right-0 w-40 h-40 bg-[#FFFFE3] rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
              </div>

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: [0, 360] }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="relative z-10"
              >
                <div className="w-20 h-20 bg-[#FFFFE3] rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl">
                  <CheckCircle className="w-12 h-12 text-[#4D6276]" />
                </div>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-2xl md:text-3xl font-extrabold text-[#FFFFE3] mb-3 relative z-10 min-h-[40px]"
              >
                <span className="inline-block">
                  {typedText}
                  <span className="animate-pulse ml-1">|</span>
                </span>
              </motion.h2>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="text-[#F4F5E6] text-lg mb-2 relative z-10"
              >
                Login Successful
              </motion.p>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="text-[#E4E8D1]/80 text-sm relative z-10"
              >
                Redirecting to dashboard...
              </motion.p>

              {/* Progress bar */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ delay: 1, duration: 1.5 }}
                className="h-1 bg-[#FFFFE3]/35 rounded-full mt-6 overflow-hidden relative z-10"
              >
                <div className="h-full bg-[#FFFFE3] rounded-full"></div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>
        {`
          .clip-diagonal {
            clip-path: polygon(0 0, 100% 0, 100% 100%, 15% 100%);
          }

          .login-field {
            background-color: rgba(36, 53, 67, 0.82) !important;
            color: #cbd6e1 !important;
            -webkit-text-fill-color: #cbd6e1 !important;
            caret-color: #cbd6e1;
          }

          .login-field::placeholder {
            color: #a6b4c3 !important;
            opacity: 1;
          }

          .login-field:-webkit-autofill,
          .login-field:-webkit-autofill:hover,
          .login-field:-webkit-autofill:focus,
          .login-field:-webkit-autofill:active {
            -webkit-text-fill-color: #cbd6e1 !important;
            caret-color: #cbd6e1;
            box-shadow: 0 0 0 1000px #243543 inset !important;
            -webkit-box-shadow: 0 0 0 1000px #243543 inset !important;
            transition: background-color 5000s ease-in-out 0s;
          }
        `}
      </style>
    </div>
  )
}

export default DepartmentLogin
