"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Zap, CheckCircle, Clock, Sparkles } from "lucide-react"
import ComplaintForm from "../components/ComplaintForm"
import SuccessPage from "../components/SuccessPage"

const SubmitComplaint = () => {
  const [submissionResult, setSubmissionResult] = useState(null)
  const handleSubmissionSuccess = (result) => setSubmissionResult(result)
  const handleStartNew = () => setSubmissionResult(null)

  return (
    <div className="min-h-screen bg-[#ECEDE3] py-8 sm:py-10 md:py-16 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-10 w-72 h-72 bg-[#F1F2E8]/70 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#F7F7F0]/70 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#E8E9DE]/65 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {!submissionResult ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Header with Animation */}
            <div className="text-center mb-10 sm:mb-12">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6 }}
                className="inline-flex items-center space-x-2 bg-white/85 backdrop-blur-md px-4 py-2 rounded-full mb-6 shadow-lg border border-[#6D8196]/30"
              >
                <Sparkles className="w-4 h-4 text-[#5A6E82]" />
                <span className="text-sm font-semibold text-[#3F5569]">AI-Powered Complaint System</span>
              </motion.div>
              
              <motion.h1 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-4xl sm:text-5xl md:text-6xl font-extrabold bg-gradient-to-r from-[#4D6175] via-[#6D8196] to-[#2E4256] bg-clip-text text-transparent mb-4 tracking-tight"
              >
                Submit Your Complaint
              </motion.h1>
              
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-base sm:text-lg md:text-xl text-gray-700 max-w-3xl mx-auto px-2 font-medium"
              >
                Our AI system intelligently routes your complaint to the right department for faster resolution.
              </motion.p>
            </div>

            {/* Features with Enhanced Animation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10 sm:mb-12">
              {[
                {
                  icon: Zap,
                  title: "AI-Powered Routing",
                  desc: "Automatically assigns your complaint to the right department.",
                  color: "from-[#4D6175] to-[#6D8196]",
                  iconBg: "bg-[#E3EAF0]",
                  iconColor: "text-[#4D6175]",
                  delay: 0.1,
                },
                {
                  icon: CheckCircle,
                  title: "Real-time Tracking",
                  desc: "Get instant tracking ID and monitor progress via email.",
                  color: "from-[#5F7387] to-[#7B8FA4]",
                  iconBg: "bg-[#EAF0F5]",
                  iconColor: "text-[#5F7387]",
                  delay: 0.2,
                },
                {
                  icon: Clock,
                  title: "Quick Resolution",
                  desc: "Prioritized handling based on urgency and expertise.",
                  color: "from-[#6D8196] to-[#8AA0B4]",
                  iconBg: "bg-[#F1F5F8]",
                  iconColor: "text-[#6D8196]",
                  delay: 0.3,
                },
              ].map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: f.delay }}
                  whileHover={{ y: -8, transition: { duration: 0.3 } }}
                  className="group relative"
                >
                  <div className={`absolute -inset-0.5 bg-gradient-to-r ${f.color} rounded-2xl blur opacity-0 group-hover:opacity-30 transition-all duration-500`}></div>
                  <div className="relative bg-white/80 backdrop-blur-md rounded-2xl p-6 shadow-lg hover:shadow-xl border border-white/50 transition-all duration-300 text-center sm:text-left">
                    <div className={`w-14 h-14 ${f.iconBg} rounded-xl flex items-center justify-center mb-4 mx-auto sm:mx-0 group-hover:scale-110 transition-transform duration-300`}>
                      <f.icon className={`w-7 h-7 ${f.iconColor}`} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#4D6175] transition-colors duration-300">{f.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Complaint Form with Enhanced Container */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <ComplaintForm onSuccess={handleSubmissionSuccess} />
            </motion.div>
          </motion.div>
        ) : (
          <SuccessPage result={submissionResult} onStartNew={handleStartNew} />
        )}
      </div>
    </div>
  )
}

export default SubmitComplaint
