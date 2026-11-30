"use client"
import { motion } from "framer-motion"
import { Copy, ExternalLink, RotateCcw } from "lucide-react"
import toast from "react-hot-toast"
import RoleBadges from "./RoleBadges"

const SuccessPage = ({ result, onStartNew }) => {
  const copyTrackingId = () => {
    navigator.clipboard.writeText(result.trackingId)
    toast.success("Tracking ID copied to clipboard!")
  }

  const openTrackingPage = () => {
    window.open(`/track/${result.trackingId}`, "_blank")
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="max-w-2xl mx-auto"
    >
      {/* Success Icon */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        className="text-center mb-8"
      >
          <div className="w-20 h-20 bg-gradient-to-br from-[#EAF0F5] to-[#DCE6EF] rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg border border-[#C9D6E1]">
            <motion.svg viewBox="0 0 52 52" className="w-12 h-12" fill="none" aria-hidden="true">
              <circle
                cx="26"
                cy="26"
                r="18"
                stroke="#5A6E82"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="104 10"
                transform="rotate(-20 26 26)"
              />
              <motion.path
                d="M14 27 L23 36 L38 18"
                stroke="#4D6175"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                animate={{
                  pathLength: [0, 1, 1, 0],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{
                  duration: 1.2,
                  times: [0, 0.5, 0.82, 1],
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
            </motion.svg>
          </div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent mb-2">
          Complaint Submitted Successfully!
        </h1>
        <p className="text-lg text-[#5B6B7B]">Your complaint has been received and processed by our AI system</p>
      </motion.div>

      {/* Tracking Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/92 backdrop-blur-sm rounded-2xl shadow-xl border border-[#D5DEE7] p-8 mb-6"
      >
        <div className="text-center mb-6">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-2">Your Tracking ID</h2>
          <div className="bg-gradient-to-r from-[#F8FBFE] to-[#EEF3F8] rounded-lg p-4 border-2 border-dashed border-[#C4D0DC]">
            <div className="flex items-center justify-center space-x-3">
              <span className="text-2xl font-mono font-bold text-[#2E4256]">{result.trackingId}</span>
              <button
                onClick={copyTrackingId}
                className="p-2 text-[#7A8998] hover:text-[#4D6175] hover:bg-[#EAF0F5] rounded-md transition-all"
                title="Copy tracking ID"
              >
                <Copy className="w-5 h-5" />
              </button>
            </div>
          </div>
          <p className="text-sm text-[#6F7E8D] mt-2">Save this ID to track your complaint status</p>
        </div>

        {/* Classification Results */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-[#EEF3F8] to-[#E6EDF4] rounded-lg p-4 border border-[#C9D6E1]">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#5A6E82] mb-2">Assigned Department</h3>
              <p className="text-lg sm:text-xl font-bold text-[#2E4256] leading-snug">{result.classification.department}</p>
            </div>

            <div className="bg-gradient-to-r from-[#EDF4F8] to-[#E7EFF4] rounded-lg p-4 border border-[#CFD9E3]">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#5A6E82] mb-2">Assigned Role</h3>
              <p className="text-lg sm:text-xl font-bold text-[#2E4256] leading-snug">{result.classification.role}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-[#F8F3EB] to-[#F3ECE2] rounded-lg p-4 border border-[#E2D4C3]">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#8B6B4A] mb-2">Priority Level</h3>
              <RoleBadges urgency={result.classification.urgency} />
            </div>

            <div className="bg-gradient-to-r from-[#F1F5F8] to-[#E8EEF4] rounded-lg p-4 border border-[#D0DBE5]">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#5A6E82] mb-2">AI Confidence</h3>
              <div className="flex items-center space-x-2">
                <div className="flex-1 bg-[#D4DEE7] rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-[#4D6175] to-[#6D8196] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${result.classification.confidence * 100}%` }}
                  />
                </div>
                <span className="text-[#2E4256] font-bold text-base">
                  {Math.round(result.classification.confidence * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Next Steps */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white/92 backdrop-blur-sm rounded-2xl shadow-xl border border-[#D5DEE7] p-8 mb-6"
      >
        <h2 className="text-xl font-semibold text-[#1E293B] mb-4">What Happens Next?</h2>

        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-[#EAF0F5] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#C9D6E1]">
              <span className="text-[#4D6175] font-semibold text-sm">1</span>
            </div>
            <div>
              <h3 className="font-medium text-[#1E293B]">Email Confirmation</h3>
              <p className="text-[#5B6B7B] text-sm">
                You'll receive a detailed confirmation email with your complaint details and tracking information.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-[#EDF4F8] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#CFD9E3]">
              <span className="text-[#5A6E82] font-semibold text-sm">2</span>
            </div>
            <div>
              <h3 className="font-medium text-[#1E293B]">Department Review</h3>
              <p className="text-[#5B6B7B] text-sm">
                The assigned department will review your complaint within 24-48 hours.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-[#F1F5F8] rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#D0DBE5]">
              <span className="text-[#6D8196] font-semibold text-sm">3</span>
            </div>
            <div>
              <h3 className="font-medium text-[#1E293B]">Status Updates</h3>
              <p className="text-[#5B6B7B] text-sm">
                You'll receive email notifications as your complaint progresses through resolution.
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="flex flex-col sm:flex-row gap-4"
      >
        <button
          onClick={openTrackingPage}
          className="flex-1 py-3 px-5 rounded-xl bg-[#1E2D3A] text-[#FFFFE3] border border-[#243A4D] shadow-lg hover:bg-[#162433] hover:shadow-xl transition-all duration-300 flex items-center justify-center space-x-2"
        >
          <ExternalLink className="w-5 h-5" />
          <span>Track This Complaint</span>
        </button>

        <button
          onClick={onStartNew}
          className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white border border-[#5A6E82] shadow-lg hover:from-[#3F5569] hover:to-[#5F7387] hover:shadow-xl transition-all duration-300 flex items-center justify-center space-x-2"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Submit Another Complaint</span>
        </button>
      </motion.div>

      {/* Important Note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-6 p-4 bg-gradient-to-r from-[#F9F4EA] to-[#F3ECE0] border border-[#D9C7AC] rounded-lg"
      >
        <div className="flex items-start space-x-2">
          <div className="w-5 h-5 text-[#8B6B4A] flex-shrink-0 mt-0.5">⚠️</div>
          <div>
            <h3 className="font-medium text-[#7A5E40]">Important</h3>
            <p className="text-[#8B6B4A] text-sm">
              Please save your tracking ID. You can use it to check your complaint status at any time. If you need
              immediate assistance, contact our support team directly.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default SuccessPage
