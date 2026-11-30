"use client"

import { useState, useEffect, useRef } from "react"
import { Controller, useForm } from "react-hook-form"
import { motion } from "framer-motion"
import {
  AlertCircle,
  CheckCircle,
  Loader,
  User,
  Building2,
  Mail,
  GraduationCap,
  Calendar,
  FileText,
  ChevronDown,
} from "lucide-react"
import toast from "react-hot-toast"
import { submitComplaint } from "../services/api"
import axios from "axios"
import SubmissionProgress from "./SubmissionProgress"
import { getComplaintLocationValidation } from "../lib/aiComplaintLocationPolicy"

const ABSTRACT_REPUTATION_API_KEY =
  import.meta.env.VITE_ABSTRACT_EMAIL_REPUTATION_API_KEY || "cc5225fab1ec4bfb99990fdd54613eb3"
const ABSTRACT_REPUTATION_API_URL = "https://emailreputation.abstractapi.com/v1/"
const EMAIL_NOT_VERIFIED_MESSAGE = "Email is not verified (Use University Email)"
const EMAIL_DOMAIN_MESSAGE = "Email is not verified (Use University Email @iba-suk.edu.pk)"

const FormSelect = ({ value, onChange, options, placeholder, hasError = false, leftIcon: LeftIcon }) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleOutsideClick)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [])

  const selectedOption = options.find((option) => String(option.value) === String(value))

  return (
    <div ref={containerRef} className="relative select-none">
      {LeftIcon && (
        <LeftIcon className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-gray-400 pointer-events-none" />
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full border-2 rounded-xl text-sm sm:text-lg transition-all duration-300 flex items-center justify-between select-none ${
          LeftIcon ? "pl-10 sm:pl-12 pr-4 sm:pr-6 py-3 sm:py-4" : "px-4 sm:px-6 py-3 sm:py-4"
        } ${
          hasError
            ? "border-red-300 bg-[#FFF6F6] focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
            : "border-gray-200 bg-[#F8FAFC] text-[#1F2937] hover:border-[#6D8196]/60 focus:border-[#6D8196] focus:ring-2 focus:ring-[#6D8196]/20"
        }`}
      >
        <span className={selectedOption ? "text-[#1F2937]" : "text-[#6B7280]"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`w-4 sm:w-5 h-4 sm:h-5 transition-transform text-[#1F2937] ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-2 w-full max-h-44 overflow-y-auto overflow-x-hidden rounded-xl border border-gray-300 bg-white shadow-xl">
          {options.map((option) => {
            const isSelected = String(option.value) === String(value)

            return (
              <button
                key={String(option.value)}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value)
                  setIsOpen(false)
                }}
                className={`w-full px-4 sm:px-6 py-2.5 sm:py-3 text-left text-sm sm:text-lg transition-colors duration-150 select-none ${
                  isSelected
                    ? "bg-[#EEECCF] text-[#3F5569] font-semibold"
                    : "text-[#1E293B] hover:bg-gray-100"
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const sanitizeFullName = (value) => {
  return value
    .replace(/[^A-Za-z\s]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s+/, "")
}

const formatCmsId = (value, isDeleting = false) => {
  const digits = value.replace(/\D/g, "").slice(0, 9)

  if (digits.length <= 3) {
    if (!isDeleting && digits.length === 3) {
      return `${digits}-`
    }
    return digits
  }

  if (digits.length <= 5) {
    if (!isDeleting && digits.length === 5) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-`
    }
    return `${digits.slice(0, 3)}-${digits.slice(3)}`
  }

  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`
}

const ComplaintForm = ({ onSuccess }) => {
  const [emailVerified, setEmailVerified] = useState(false)
  const [emailVerifying, setEmailVerifying] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionStep, setSubmissionStep] = useState(0) // 0: not started, 1: submitting, 2: AI analysis, 3: complete
  const [emailError, setEmailError] = useState("")
  const [dailyLimitReached, setDailyLimitReached] = useState(false)
  const [checkingLimit, setCheckingLimit] = useState(false)
  const emailValidationTimeoutRef = useRef(null)

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
    trigger,
  } = useForm({
    mode: "onChange",
    reValidateMode: "onChange",
  })

  const watchedEmail = watch("email")
  const watchedDescription = watch("description") || ""
  const role = watch("role")
  const locationValidation = getComplaintLocationValidation(watchedDescription)
  const liveLocationHint = locationValidation.message
  const isLocationErrorVisible = errors.description?.type === "hasLocation"

  useEffect(() => {
    return () => {
      if (emailValidationTimeoutRef.current) {
        clearTimeout(emailValidationTimeoutRef.current)
      }
    }
  }, [])

  const showEmailVerifiedOrganizationPopup = () => {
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
                  <Building2 className="w-5 h-5" />
                </div>
              </div>

              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold tracking-wide text-[#24384A]">Email Verified Successfully</p>
                <p className="text-sm text-[#3F5569] font-bold mt-0.5">Organization: Sukkur IBA University</p>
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
        id: "email-organization-popup",
        duration: 5000,
        position: "top-right",
      }
    )
  }

  const showComplaintSubmittedPopup = () => {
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
                <p className="text-sm sm:text-base font-extrabold tracking-wide text-[#24384A]">Complaint Submit Successfully</p>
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
        id: "complaint-submitted-popup",
        duration: 5000,
        position: "top-right",
      }
    )
  }

  const handleEmailVerification = async (email) => {
    if (!email) {
      setEmailVerified(false)
      setEmailError("")
      return
    }

    // Domain restriction: only official IBA email addresses are accepted.
    const domain = email.split("@")[1]
    if (!domain || domain.toLowerCase() !== "iba-suk.edu.pk") {
      setEmailVerified(false)
      setEmailError(EMAIL_DOMAIN_MESSAGE)
      return
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@iba-suk\.edu\.pk$/i
    if (!emailRegex.test(email)) {
      setEmailVerified(false)
      setEmailError(EMAIL_NOT_VERIFIED_MESSAGE)
      return
    }

    setEmailVerifying(true)
    setEmailError("")

    try {
      const url = `${ABSTRACT_REPUTATION_API_URL}?api_key=${ABSTRACT_REPUTATION_API_KEY}&email=${encodeURIComponent(email)}`
      const response = await fetch(url)

      if (!response.ok) {
        throw new Error(`Abstract API request failed with status ${response.status}`)
      }

      const data = await response.json()
      const deliverability = data?.email_deliverability

      const isDeliverable =
        deliverability?.status === "deliverable" &&
        deliverability?.is_format_valid === true &&
        deliverability?.is_smtp_valid === true &&
        deliverability?.is_mx_valid === true

      if (isDeliverable) {
        setEmailVerified(true)
        setEmailError("")
        showEmailVerifiedOrganizationPopup()
      } else {
        setEmailVerified(false)
        setEmailError(EMAIL_NOT_VERIFIED_MESSAGE)
      }
    } catch (error) {
      console.error("Email validation error:", error)
      setEmailVerified(false)
      setEmailError(EMAIL_NOT_VERIFIED_MESSAGE)
    } finally {
      setEmailVerifying(false)
    }
  }

  const handleEmailChange = (e) => {
    const email = e.target.value
    const normalizedEmail = email.trim().toLowerCase()
    setValue("email", email)
    setEmailVerified(false)
    setEmailError("")
    toast.dismiss("email-organization-popup")

    // Clear any existing debounce timer before scheduling a new verification call.
    if (emailValidationTimeoutRef.current) {
      clearTimeout(emailValidationTimeoutRef.current)
    }

    if (normalizedEmail.includes("@")) {
      const domainPart = normalizedEmail.split("@")[1] || ""
      const expectedDomain = "iba-suk.edu.pk"

      if (domainPart && !expectedDomain.startsWith(domainPart)) {
        setEmailError(EMAIL_DOMAIN_MESSAGE)
        return
      }
    }

    // Validate only after user pauses typing and enters full university domain.
    if (email && normalizedEmail.endsWith("@iba-suk.edu.pk")) {
      emailValidationTimeoutRef.current = setTimeout(() => {
        handleEmailVerification(email)
      }, 900)
    }
  }

  const onSubmit = async (data) => {
    if (!emailVerified) {
      toast.error("Please verify your email address first")
      return
    }

    // Check daily complaint limit
    setCheckingLimit(true)
    try {
      const response = await axios.get(`http://localhost:5000/api/complaints/check-limit`, {
        params: {
          email: data.email,
          cmsId: data.cmsId || null
        }
      })
      
      if (response.data.limitReached) {
        setDailyLimitReached(true)
        setCheckingLimit(false)
        return
      }
    } catch (error) {
      console.error("Error checking daily limit:", error)
      // Continue with submission if check fails (don't block user)
    }
    setCheckingLimit(false)

    setIsSubmitting(true)
    setSubmissionStep(1) // Step 1: Submitting to database

    try {
      console.log("📤 Submitting complaint to backend...")
      
      // Show AI Analysis step after a brief moment
      setTimeout(() => {
        setSubmissionStep(2) // Step 2: AI Analysis
      }, 500)
      
      const result = await submitComplaint(data)
      console.log("✅ Backend response received:", result)
      
      // Step 3: Complaint submitted
      setSubmissionStep(3)
      
      // Wait briefly to show the final checkmark
      await new Promise(resolve => setTimeout(resolve, 500))
      
      showComplaintSubmittedPopup(result)
      setIsSubmitting(false)
      setSubmissionStep(0)
      onSuccess(result)
    } catch (error) {
      console.error("❌ Submission error:", error)
      console.error("Error Message:", error.message)
      console.error("Error Status:", error.response?.status)
      console.error("Error Data:", error.response?.data)
      console.error("Error Stack:", error.stack)
      
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || "Failed to submit complaint"
      console.error("Final Error Message:", errorMessage)
      
      setIsSubmitting(false)
      setSubmissionStep(0)
      toast.error(errorMessage)
    }
  }

  // Show progress animation during submission
  if (isSubmitting && submissionStep > 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative bg-gradient-to-br from-[#FFFFE3] via-[#F8FAED] to-[#EEF3F8] rounded-3xl shadow-2xl border-2 border-[#6D8196]/25 p-5 sm:p-8 md:p-10 overflow-hidden"
      >
        <div className="absolute -top-16 -left-10 w-48 h-48 bg-[#6D8196]/15 rounded-full blur-3xl" />
        <div className="absolute -bottom-16 -right-10 w-56 h-56 bg-[#8AA0B4]/18 rounded-full blur-3xl" />
        <div className="relative z-10">
          <SubmissionProgress currentStep={submissionStep} />
        </div>
      </motion.div>
    )
  }

  // Show daily limit reached message
  if (dailyLimitReached) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="bg-gradient-to-br from-[#FFFFE3] via-[#F8FAED] to-[#FFFFE3] rounded-3xl shadow-2xl border-2 border-[#6D8196]/25 p-8 sm:p-12 max-w-2xl mx-auto"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ 
            type: "spring",
            stiffness: 260,
            damping: 20,
            delay: 0.2 
          }}
          className="text-center"
        >
          {/* Icon Animation */}
          <motion.div
            animate={{ 
              rotate: [0, 10, -10, 10, 0],
              scale: [1, 1.1, 1.1, 1.1, 1]
            }}
            transition={{ 
              duration: 0.6,
              repeat: Infinity,
              repeatDelay: 2
            }}
            className="w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-[#5F7387] to-[#6D8196] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
          >
            <motion.div
              animate={{ scale: [1, 0.9, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <CheckCircle className="w-12 h-12 sm:w-16 sm:h-16 text-white" />
            </motion.div>
          </motion.div>

          {/* Main Message */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent mb-4"
          >
            Daily Limit Reached! 🎯
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-lg sm:text-xl text-gray-700 mb-6 leading-relaxed"
          >
            You've successfully submitted <span className="font-bold text-[#4D6175]">2 complaints</span> today.
          </motion.p>

          {/* Info Box */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-[#6D8196]/25"
          >
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-gradient-to-br from-[#5F7387] to-[#6D8196] rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <div className="text-left">
                <h3 className="font-bold text-gray-800 text-lg mb-2">Why this limit?</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  To ensure optimal service quality and efficient complaint resolution, we limit submissions to <span className="font-semibold text-[#4D6175]">2 complaints per day</span>. This helps our team focus on resolving each issue with care and attention.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Thank You Message */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-gradient-to-r from-[#EDF3F8] to-[#E4ECF3] rounded-2xl p-6 mb-6"
          >
            <h3 className="font-bold text-[#3F5569] text-xl mb-2">✨ Thank You!</h3>
            <p className="text-gray-700 text-base">
              We appreciate your trust in our <span className="font-semibold bg-gradient-to-r from-[#4D6175] to-[#6D8196] bg-clip-text text-transparent">Intelligent AI Complaint System</span>. Your complaints are being processed with priority.
            </p>
          </motion.div>

          {/* Come Back Tomorrow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 }}
            className="bg-gradient-to-r from-[#F4F8FB] to-[#EAF0F5] rounded-2xl p-6 border-2 border-[#6D8196]/25"
          >
            <div className="flex items-center justify-center space-x-3 mb-2">
              <Calendar className="w-6 h-6 text-[#4D6175]" />
              <h3 className="font-bold text-[#3F5569] text-lg">Come Back Tomorrow! 🌅</h3>
            </div>
            <p className="text-gray-600 text-sm">
              Your daily limit will reset at <span className="font-bold text-[#4D6175]">midnight</span>. 
              You can submit new complaints starting tomorrow.
            </p>
          </motion.div>

          {/* Back Button */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => window.location.href = '/'}
            className="mt-8 px-8 py-4 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
          >
            Back to Home
          </motion.button>
        </motion.div>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/30 p-6 sm:p-10 max-w-4xl mx-auto"
    >
      <div className="text-center mb-8 sm:mb-10">
        <motion.div
          whileHover={{ scale: 1.04, y: -1 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-r from-[#4D6175] to-[#6D8196] rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6"
        >
          <FileText className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
        </motion.div>
        <h2 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent mb-2 sm:mb-4">
          Submit Your Complaint
        </h2>
        <p className="text-sm sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Fill out the form below with detailed information about your complaint. Our AI system will automatically
          categorize and route it to the appropriate department.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 sm:space-y-10">
        {/* Role Selection */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-gradient-to-r from-[#F8FBFE] to-[#EEF3F8] rounded-2xl p-4 sm:p-8 border border-[#6D8196]/25"
        >
          <div className="flex items-center mb-4 sm:mb-6">
            <motion.div
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-[#5A6E82] to-[#6D8196] rounded-xl flex items-center justify-center mr-3 sm:mr-4"
            >
              <User className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </motion.div>
            <h3 className="text-lg sm:text-2xl font-bold text-gray-900">Select Role</h3>
          </div>

          <div>
            <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-2 sm:mb-3">
              Role *
            </label>
            <Controller
              name="role"
              control={control}
              rules={{ required: "Role is required" }}
              render={({ field }) => (
                <FormSelect
                  value={field.value || ""}
                  onChange={field.onChange}
                  placeholder="Select Role"
                  hasError={!!errors.role}
                  options={[
                    { value: "student", label: "Student" },
                    { value: "staff", label: "Staff / Faculty" },
                  ]}
                />
              )}
            />
            {errors.role && (
              <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                {errors.role.message}
              </p>
            )}
          </div>
        </motion.div>

        {/* Personal Information Section */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-gradient-to-r from-[#F8FBFE] to-[#EEF3F8] rounded-2xl p-4 sm:p-8 border border-[#6D8196]/25"
        >
          <div className="flex items-center mb-4 sm:mb-6">
            <motion.div
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-[#5A6E82] to-[#6D8196] rounded-xl flex items-center justify-center mr-3 sm:mr-4"
            >
              <User className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </motion.div>
            <h3 className="text-lg sm:text-2xl font-bold text-gray-900">Personal Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {/* Full Name */}
            <div>
              <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
                Full Name *
              </label>
              <input
                type="text"
                {...register("fullName", {
                  required: "Full name is required",
                  minLength: { value: 3, message: "Name must be at least 3 characters" },
                  pattern: {
                    value: /^[A-Za-z]+(?:\s[A-Za-z]+)*$/,
                    message: "Full name must contain only letters (A-Z)",
                  },
                  onChange: (e) => {
                    const sanitized = sanitizeFullName(e.target.value)
                    e.target.value = sanitized
                    setValue("fullName", sanitized, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  },
                })}
                className={`w-full px-4 sm:px-6 py-3 sm:py-4 border-2 rounded-xl text-sm sm:text-lg ${errors.fullName
                    ? "border-red-300 focus:border-red-500"
                    : "border-gray-200 focus:border-[#6D8196]"
                  }`}
                placeholder="Enter your full name"
              />
              {errors.fullName && (
                <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                  <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* Student Fields */}
            {role === "student" && (
              <>
                {/* CMS ID */}
                <div>
                  <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
                    CMS ID *
                  </label>
                  <input
                    type="text"
                    {...register("cmsId", {
                      required: "CMS ID is required",
                      pattern: {
                        value: /^\d{3}-\d{2}-\d{4}$/,
                        message: "CMS ID must be in format 000-00-0000",
                      },
                      onChange: (e) => {
                        const inputType = e.nativeEvent?.inputType || ""
                        const isDeleting = inputType.startsWith("delete")
                        const formatted = formatCmsId(e.target.value, isDeleting)
                        e.target.value = formatted
                        setValue("cmsId", formatted, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      },
                    })}
                    inputMode="numeric"
                    maxLength={11}
                    className={`w-full px-4 sm:px-6 py-3 sm:py-4 border-2 rounded-xl text-sm sm:text-lg ${errors.cmsId
                        ? "border-red-300 focus:border-red-500"
                        : "border-gray-200 focus:border-[#6D8196]"
                      }`}
                    placeholder="e.g., 023-22-0252"
                  />
                  {errors.cmsId && (
                    <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.cmsId.message}
                    </p>
                  )}
                </div>

                {/* Semester */}
                <div>
                  <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
                    Semester *
                  </label>
                  <Controller
                    name="semester"
                    control={control}
                    rules={{ required: "Semester is required" }}
                    render={({ field }) => (
                      <FormSelect
                        value={field.value || ""}
                        onChange={field.onChange}
                        placeholder="Select Semester"
                        hasError={!!errors.semester}
                        leftIcon={GraduationCap}
                        options={[...Array(8).keys()].map((num) => ({
                          value: String(num + 1),
                          label: `${num + 1} Semester`,
                        }))}
                      />
                    )}
                  />
                  {errors.semester && (
                    <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.semester.message}
                    </p>
                  )}
                </div>

                {/* Year */}
                <div>
                  <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
                    Year *
                  </label>
                  <Controller
                    name="year"
                    control={control}
                    rules={{ required: "Year is required" }}
                    render={({ field }) => (
                      <FormSelect
                        value={field.value || ""}
                        onChange={field.onChange}
                        placeholder="Select Year"
                        hasError={!!errors.year}
                        leftIcon={Calendar}
                        options={[2020, 2021, 2022, 2023, 2024, 2025].map((yr) => ({
                          value: String(yr),
                          label: String(yr),
                        }))}
                      />
                    )}
                  />
                  {errors.year && (
                    <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.year.message}
                    </p>
                  )}
                </div>
              </>
            )}

            {/* Staff/Faculty Fields */}
            {role === "staff" && (
              <>
                {/* Department */}
                <div>
                  <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
                    Department *
                  </label>
                  <Controller
                    name="department"
                    control={control}
                    rules={{ required: "Department is required" }}
                    render={({ field }) => (
                      <FormSelect
                        value={field.value || ""}
                        onChange={field.onChange}
                        placeholder="Select Department"
                        hasError={!!errors.department}
                        options={[
                          { value: "Computer Science", label: "Computer Science" },
                          { value: "Software Engineering", label: "Software Engineering" },
                          { value: "Computer System Engineering", label: "Computer System Engineering" },
                          { value: "Media and Communications", label: "Media and Communications" },
                          { value: "Physical Education", label: "Physical Education" },
                          { value: "Electrical Engineering", label: "Electrical Engineering" },
                          { value: "Business Administration", label: "Business Administration" },
                          { value: "Education", label: "Education" },
                          { value: "Mathematics", label: "Mathematics" },
                          { value: "Other", label: "Other" },
                        ]}
                      />
                    )}
                  />
                  {errors.department && (
                    <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.department.message}
                    </p>
                  )}
                </div>

                {/* Designation */}
                <div>
                  <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
                    Designation *
                  </label>
                  <input
                    type="text"
                    {...register("designation", { required: "Designation is required" })}
                    className={`w-full px-4 sm:px-6 py-3 sm:py-4 border-2 rounded-xl text-sm sm:text-lg ${errors.designation
                        ? "border-red-300 focus:border-red-500"
                        : "border-gray-200 focus:border-[#6D8196]"
                      }`}
                    placeholder="e.g., Professor, Lecturer, etc."
                  />
                  {errors.designation && (
                    <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                      <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {errors.designation.message}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Email */}
          <div className="mt-4 sm:mt-6">
            <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
              University Email *
            </label>
            <div className="relative">
              <Mail className={`absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 ${
                emailVerified ? 'text-[#6D8196]' : 'text-gray-400'
              }`} />
              <input
                type="email"
                className={`w-full pl-10 sm:pl-12 pr-12 sm:pr-16 py-3 sm:py-4 border-2 rounded-xl text-sm sm:text-lg transition-all duration-300 ${
                  emailVerified
                    ? "border-[#6D8196]/55 bg-[#EEF3F8] focus:border-[#6D8196] focus:ring-2 focus:ring-[#6D8196]/20"
                    : emailError
                    ? "border-red-300 focus:border-red-500"
                    : "border-gray-200 focus:border-[#6D8196]"
                }`}
                placeholder="your.name@iba-suk.edu.pk"
                value={watchedEmail || ''}
                onChange={handleEmailChange}
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 sm:pr-4">
                {emailVerifying && (
                  <Loader className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D8196] animate-spin" />
                )}
                {!emailVerifying && emailVerified && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500 }}
                  >
                    <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-[#6D8196]" />
                  </motion.div>
                )}
                {!emailVerifying && !emailVerified && emailError && (
                  <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
                )}
              </div>
            </div>
            {emailVerified && (
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[#4D6175] text-xs sm:text-sm mt-1 sm:mt-2 flex items-center font-semibold"
              >
                <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                Email Verified - Ready to submit
              </motion.p>
            )}
            {!emailVerified && emailError && (
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center"
              >
                <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                {emailError}
              </motion.p>
            )}
          </div>

        </motion.div>

        {/* Complaint Details Section */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-gradient-to-r from-[#F8FBFE] to-[#EEF3F8] rounded-2xl p-4 sm:p-8 border border-[#6D8196]/25"
        >
          <div className="flex items-center mb-4 sm:mb-6">
            <motion.div
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-[#5A6E82] to-[#6D8196] rounded-xl flex items-center justify-center mr-3 sm:mr-4"
            >
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </motion.div>
            <h3 className="text-lg sm:text-2xl font-bold text-gray-900">Complaint Details</h3>
          </div>

          <div>
            <label className="block text-sm sm:text-base font-semibold text-gray-700 mb-1 sm:mb-2">
              Describe your complaint *
            </label>
            <textarea
              {...register("description", {
                required: "Complaint description is required",
                minLength: { value: 20, message: "Please provide more details (at least 20 characters)" },
                maxLength: { value: 80, message: "Description too long (max 80 characters)" },
                onChange: () => {
                  void trigger("description")
                },
                validate: {
                  hasLocation: (value) => {
                    const locationMessage = getComplaintLocationValidation(value).message
                    return locationMessage || true
                  }
                }
              })}
              rows={6}
              maxLength={80}
              className={`w-full px-4 sm:px-6 py-3 sm:py-4 border-2 rounded-xl text-sm sm:text-lg resize-none transition-all duration-300 ${errors.description
                  ? "border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/20"
                  : "border-gray-200 focus:border-[#6D8196] focus:ring-2 focus:ring-[#6D8196]/20"
                }`}
              placeholder="Example: 'AC is not working in AB-II Room 303' or 'CMS is not working from 2 days'"
            />
            {errors.description && (
              <p className="text-red-600 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                {errors.description.message}
              </p>
            )}
            {liveLocationHint && !isLocationErrorVisible && (
              <p className="text-amber-700 text-xs sm:text-sm mt-1 sm:mt-2 flex items-center">
                <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                {liveLocationHint}
              </p>
            )}
            <div className="flex justify-between text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">
              <span>AI rule: location required for physical complaints (AC, computers, projector, local Wi-Fi). CMS/LMS/Transport/Transcript complaints can be submitted without location.</span>
              <span className="font-mono">{watchedDescription.length}/80</span>
            </div>
          </div>
        </motion.div>

        {/* Submit Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="pt-4 sm:pt-8 border-t-2 border-gray-100"
        >
          {!emailVerified && watchedEmail && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mb-4 p-4 bg-[#FFFFE3] border border-[#6D8196]/35 rounded-xl"
            >
              <p className="text-[#3F5569] text-sm flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                Please verify your university email to enable submission
              </p>
            </motion.div>
          )}
          <motion.button
            type="submit"
            disabled={isSubmitting || !emailVerified}
            whileHover={{ scale: isSubmitting || !emailVerified ? 1 : 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`w-full py-4 sm:py-6 rounded-2xl text-sm sm:text-xl font-bold shadow-2xl transition-all ${
              emailVerified && !isSubmitting
                ? 'bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white hover:from-[#3F5569] hover:to-[#5F7387]'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" />
                Submitting...
              </span>
            ) : !emailVerified ? (
              <span className="flex items-center justify-center gap-2">
                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                Email Not Verified
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                Submit Complaint
              </span>
            )}
          </motion.button>
        </motion.div>
      </form>
    </motion.div>
  )
}

export default ComplaintForm

