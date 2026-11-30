"use client"
import { motion, AnimatePresence } from "framer-motion"
import { Loader2, CheckCircle, Database, Brain, FileCheck } from "lucide-react"

const SubmissionProgress = ({ currentStep }) => {
  const steps = [
    {
      id: 1,
      label: "Submitting to Database",
      description: "Saving your complaint...",
      icon: Database,
      color: "primary"
    },
    {
      id: 2,
      label: "AI Analysis",
      description: "Processing with AI...",
      icon: Brain,
      color: "secondary"
    },
    {
      id: 3,
      label: "Complaint Submitted",
      description: "Finalizing submission...",
      icon: FileCheck,
      color: "tertiary"
    }
  ]

  const getStepStatus = (stepId) => {
    if (stepId < currentStep) return "complete"
    if (stepId === currentStep) return "active"
    return "pending"
  }

  const getColorClasses = (color, status) => {
    const colors = {
      primary: {
        bg: "bg-gradient-to-br from-[#4D6175] to-[#6D8196]",
        light: "bg-gradient-to-r from-[#EEF3F8] to-[#E6EDF4]",
        text: "text-[#3F5569]",
        border: "border-[#C9D6E1]"
      },
      secondary: {
        bg: "bg-gradient-to-br from-[#5A6E82] to-[#8AA0B4]",
        light: "bg-gradient-to-r from-[#F1F5F8] to-[#E8EEF4]",
        text: "text-[#4D6175]",
        border: "border-[#D0DBE5]"
      },
      tertiary: {
        bg: "bg-gradient-to-br from-[#6D8196] to-[#7B8FA4]",
        light: "bg-gradient-to-r from-[#F3F7FA] to-[#EBF1F6]",
        text: "text-[#536A7E]",
        border: "border-[#D6E0E8]"
      }
    }

    if (status === "complete") {
      return {
        bg: "bg-gradient-to-br from-[#4D6175] to-[#6D8196]",
        icon: "text-white",
        card: `${colors[color].light} border-2 ${colors[color].border} shadow-[0_8px_24px_rgba(77,97,117,0.15)]`,
        text: colors[color].text
      }
    }

    if (status === "active") {
      return {
        bg: colors[color].bg,
        icon: "text-white",
        card: `${colors[color].light} border-2 ${colors[color].border} shadow-lg`,
        text: colors[color].text
      }
    }

    return {
      bg: "bg-[#D7E0E8]",
      icon: "text-[#8EA1B3]",
      card: "bg-[#F7FAFC] border-2 border-[#D9E2EA]",
      text: "text-[#8EA1B3]"
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="max-w-2xl mx-auto px-4 sm:px-6"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-center mb-6 sm:mb-8"
      >
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-[#4D6175] via-[#6D8196] to-[#8AA0B4] rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 animate-pulse">
          <Loader2 className="w-8 h-8 sm:w-10 sm:h-10 text-white animate-spin" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent mb-2">
          Processing Your Complaint
        </h2>
        <p className="text-sm sm:text-base text-[#5B6B7B] px-4">Please wait while we process your submission...</p>
      </motion.div>

      {/* Progress Steps */}
      <div className="space-y-3 sm:space-y-4">
        {steps.map((step, index) => {
          const status = getStepStatus(step.id)
          const colors = getColorClasses(step.color, status)
          const Icon = step.icon

          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + index * 0.1 }}
              className={`relative ${colors.card} rounded-xl sm:rounded-2xl p-4 sm:p-6 transition-all duration-500`}
            >
              <div className="flex items-center space-x-3 sm:space-x-4">
                {/* Icon/Status Circle */}
                <div className={`relative w-12 h-12 sm:w-16 sm:h-16 ${colors.bg} rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg`}>
                  <AnimatePresence mode="wait">
                    {status === "complete" ? (
                      <motion.div
                        key="check"
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0, rotate: 180 }}
                        transition={{ type: "spring", stiffness: 200, damping: 15 }}
                      >
                        <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                      </motion.div>
                    ) : status === "active" ? (
                      <motion.div
                        key="spinner"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                        <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-spin" />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="icon"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                        <Icon className={`w-6 h-6 sm:w-8 sm:h-8 ${colors.icon}`} />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Pulse animation for active step */}
                  {status === "active" && (
                    <>
                      <motion.div
                        className={`absolute inset-0 ${colors.bg} rounded-lg sm:rounded-xl`}
                        animate={{
                          scale: [1, 1.2, 1],
                          opacity: [0.5, 0, 0.5]
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      />
                      <motion.div
                        className={`absolute inset-0 ${colors.bg} rounded-lg sm:rounded-xl`}
                        animate={{
                          scale: [1, 1.4, 1],
                          opacity: [0.3, 0, 0.3]
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "easeInOut",
                          delay: 0.5
                        }}
                      />
                    </>
                  )}
                </div>

                {/* Text Content */}
                <div className="flex-1 min-w-0">
                  <h3 className={`text-base sm:text-xl font-bold ${colors.text} mb-0.5 sm:mb-1 truncate`}>
                    {step.label}
                  </h3>
                  <p className="text-[#5B6B7B] text-xs sm:text-sm truncate">
                    {status === "complete" ? "✓ Completed successfully" : status === "active" ? step.description : "Waiting..."}
                  </p>
                </div>

                {/* Step Number Badge */}
                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full ${status === "complete" ? "bg-gradient-to-r from-[#4D6175] to-[#6D8196]" : status === "active" ? colors.bg : "bg-[#D1DBE4]"} flex items-center justify-center shadow-md flex-shrink-0`}>
                  <span className="text-white font-bold text-sm sm:text-base">{step.id}</span>
                </div>
              </div>

              {/* Progress Bar */}
              {status === "active" && (
                <motion.div
                  className="mt-3 sm:mt-4 h-1.5 sm:h-2 bg-[#D9E2EA] rounded-full overflow-hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <motion.div
                    className={`h-full ${colors.bg}`}
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{
                      duration: 3,
                      ease: "easeInOut",
                      repeat: Infinity
                    }}
                  />
                </motion.div>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-4 sm:mt-6 text-center text-xs sm:text-sm text-[#667788] px-4"
      >
        <p>This may take a few seconds. Please don't close this window.</p>
      </motion.div>
    </motion.div>
  )
}

export default SubmissionProgress
