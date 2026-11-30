import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { MessageCircle, X, Send, Copy } from "lucide-react"
import axios from "axios"

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [awaitingComplaintSelection, setAwaitingComplaintSelection] = useState(false)
  const [complaintsData, setComplaintsData] = useState(null)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Initial greeting
      setMessages([
        {
          id: 1,
          type: "bot",
          text: "Hello! 👋",
          timestamp: new Date(),
        },
        {
          id: 2,
          type: "bot",
          text: "Welcome to Smart Complaint System with AI-Enabled Automation",
          timestamp: new Date(),
        },
        {
          id: 3,
          type: "bot",
          text: "I can help you retrieve your Tracking ID if you've forgotten it or deleted your email. Please type your CMS ID to get started.",
          timestamp: new Date(),
        },
      ])
    }
  }, [isOpen])

  const validateCMSFormat = (cmsId) => {
    // Format: 023-22-0252 (3 digits - 2 digits - 4 digits)
    const cmsRegex = /^\d{3}-\d{2}-\d{4}$/
    return cmsRegex.test(cmsId)
  }

  const fetchTrackingId = async (cmsId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/complaints/tracking-by-cms/${cmsId}`)
      return response.data
    } catch (error) {
      console.error("Error fetching tracking ID:", error)
      return null
    }
  }

  const handleSend = async () => {
    if (!input.trim()) return

    const userMessage = {
      id: Date.now(),
      type: "user",
      text: input.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    const userInput = input.trim()
    setInput("")
    setLoading(true)

    // Simulate typing delay
    setTimeout(async () => {
      let botResponse = []

      // Check if we're awaiting complaint selection
      if (awaitingComplaintSelection && complaintsData) {
        const selectedNumber = parseInt(userInput)
        
        if (isNaN(selectedNumber) || selectedNumber < 1 || selectedNumber > complaintsData.count) {
          botResponse = [
            {
              id: Date.now() + 1,
              type: "bot",
              text: `Please select a complaint by typing a number between 1 and ${complaintsData.count}.`,
              timestamp: new Date(),
            },
          ]
        } else {
          // User selected a valid complaint number
          const selectedComplaint = complaintsData.complaints.find(c => c.number === selectedNumber)
          
          botResponse = [
            {
              id: Date.now() + 1,
              type: "bot",
              text: `Great! Here's your Tracking ID for Complaint ${selectedNumber}:`,
              timestamp: new Date(),
            },
            {
              id: Date.now() + 2,
              type: "bot",
              text: selectedComplaint.trackingId,
              isTrackingId: true,
              timestamp: new Date(),
            },
            {
              id: Date.now() + 3,
              type: "bot",
              text: "Thank you for using our Intelligent System! 🎉",
              timestamp: new Date(),
            },
          ]
          
          // Reset selection state
          setAwaitingComplaintSelection(false)
          setComplaintsData(null)
        }
      }
      // Check if input matches CMS ID format
      else if (validateCMSFormat(userInput)) {
        // Fetch tracking ID from backend
        const result = await fetchTrackingId(userInput)

        if (result && result.complaints && result.complaints.length > 0) {
          if (result.count === 1) {
            // Single complaint - show tracking ID directly
            botResponse = [
              {
                id: Date.now() + 1,
                type: "bot",
                text: `Great! I found your complaint. Here's your Tracking ID:`,
                timestamp: new Date(),
              },
              {
                id: Date.now() + 2,
                type: "bot",
                text: result.complaints[0].trackingId,
                isTrackingId: true,
                timestamp: new Date(),
              },
              {
                id: Date.now() + 3,
                type: "bot",
                text: "Thank you for using our Intelligent System! 🎉",
                timestamp: new Date(),
              },
            ]
          } else {
            // Multiple complaints - show list and ask for selection
            botResponse = [
              {
                id: Date.now() + 1,
                type: "bot",
                text: `I found ${result.count} complaints associated with this CMS ID:`,
                timestamp: new Date(),
              },
            ]

            // Add each complaint details
            result.complaints.forEach((complaint, index) => {
              const date = new Date(complaint.submittedAt)
              const formattedDate = date.toLocaleString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })

              // Combine description and date in one message
              const complaintText = `${complaint.number}. ${complaint.description.substring(0, 100)}${complaint.description.length > 100 ? "..." : ""}\n\n📅 Submitted: ${formattedDate}`

              botResponse.push({
                id: Date.now() + 2 + index,
                type: "bot",
                text: complaintText,
                isComplaintCard: true,
                timestamp: new Date(),
              })
            })

            // Ask for selection
            botResponse.push({
              id: Date.now() + 100,
              type: "bot",
              text: "Which complaint's tracking ID would you like? Please type the number (1, 2, 3, etc.)",
              timestamp: new Date(),
            })

            // Set state to await complaint selection
            setAwaitingComplaintSelection(true)
            setComplaintsData(result)
          }
        } else {
          botResponse = [
            {
              id: Date.now() + 1,
              type: "bot",
              text: "Sorry, I couldn't find any complaint associated with this CMS ID. Please make sure you've submitted a complaint or check if the CMS ID is correct.",
              timestamp: new Date(),
            },
            {
              id: Date.now() + 2,
              type: "bot",
              text: "Would you like to try again? Please provide your CMS ID.",
              timestamp: new Date(),
            },
          ]
        }
      } else {
        // Check if input looks like an attempt at CMS ID but wrong format
        const hasNumbers = /\d/.test(userInput)
        const hasDashes = /-/.test(userInput)

        if (hasNumbers || hasDashes) {
          botResponse = [
            {
              id: Date.now() + 1,
              type: "bot",
              text: "Please use the proper CMS ID format: XXX-XX-XXXX",
              timestamp: new Date(),
            },
            {
              id: Date.now() + 2,
              type: "bot",
              text: "Example: 023-22-0252",
              timestamp: new Date(),
            },
          ]
        } else {
          botResponse = [
            {
              id: Date.now() + 1,
              type: "bot",
              text: "Thank you for your response. Please provide your CMS ID in the format: XXX-XX-XXXX",
              timestamp: new Date(),
            },
            {
              id: Date.now() + 2,
              type: "bot",
              text: "Example: 023-22-0252",
              timestamp: new Date(),
            },
          ]
        }
      }

      setMessages((prev) => [...prev, ...botResponse])
      setLoading(false)
    }, 800)
  }

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      // You could add a toast notification here if you have one
      console.log("Copied to clipboard:", text)
    })
  }

  return (
    <>
      {/* Chat Icon Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white shadow-lg hover:shadow-[#6D8196]/35 hover:shadow-xl transition-all flex items-center justify-center"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: 0 }}
              animate={{ rotate: 90 }}
              exit={{ rotate: 0 }}
            >
              <X className="w-6 h-6 text-[#F8FBFE]" />
            </motion.div>
          ) : (
            <motion.div
              key="open"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
            >
              <MessageCircle className="w-6 h-6 text-[#F8FBFE]" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-40 w-96 max-w-[calc(100vw-3rem)] h-[500px] bg-[#F8FBFE] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-[#C9D6E1]/70"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#4D6175] via-[#5A6E82] to-[#6D8196] text-white px-6 py-5 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-[#EAF0F5]/30 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md border border-white/30">
                  <MessageCircle className="w-6 h-6 text-[#F8FBFE]" />
                </div>
                <div>
                  <h3 className="font-bold text-lg tracking-tight">Smart Complaint System</h3>
                  <p className="text-xs text-white/95 font-medium">AI-Enabled Automation</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 bg-[#EEF3F8]/20 backdrop-blur-sm rounded-full px-3 py-1.5 w-fit">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-lg"></div>
                <span className="text-xs text-white/95 font-medium">All Systems Operational</span>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-[#F8FBFE] to-[#EEF3F8]">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl ${
                      message.type === "user"
                        ? "bg-gradient-to-br from-[#4D6175] via-[#5A6E82] to-[#6D8196] text-white shadow-lg px-4 py-3"
                        : message.isTrackingId
                        ? "bg-gradient-to-br from-[#5A6E82] via-[#6D8196] to-[#4D6175] text-white font-mono font-bold text-base px-6 py-4 flex items-center gap-3 shadow-xl border-2 border-[#C9D6E1]"
                        : message.isComplaintCard
                        ? "bg-gradient-to-br from-[#F5F8FB] to-[#EAF0F5] text-[#2F3F51] border-2 border-[#C9D6E1] px-5 py-4 shadow-md hover:shadow-lg transition-shadow"
                        : "bg-[#FDFEFE] text-[#2F3F51] border border-[#D5DEE7] shadow-sm px-4 py-3 hover:shadow-md transition-shadow"
                    }`}
                  >
                    <div className="flex-1">
                      <p className={`leading-relaxed whitespace-pre-line ${
                        message.isTrackingId ? "text-base" : "text-sm"
                      }`}>
                        {message.text}
                      </p>
                      {!message.isTrackingId && (
                        <span
                          className={`text-xs mt-2 block ${
                            message.type === "user" ? "text-white/80" : "text-[#7A8794]"
                          }`}
                        >
                          {message.timestamp.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    {message.isTrackingId && (
                      <button
                        onClick={() => copyToClipboard(message.text)}
                        className="ml-2 p-2 bg-white/30 hover:bg-white/40 rounded-lg transition-all transform hover:scale-105 active:scale-95 flex-shrink-0 shadow-md"
                        title="Copy tracking ID"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
              {loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-[#FDFEFE] text-[#2F3F51] border border-[#D5DEE7] rounded-2xl px-5 py-3 shadow-md">
                    <div className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 bg-gradient-to-r from-[#4D6175] to-[#6D8196] rounded-full animate-bounce"></span>
                      <span className="w-2.5 h-2.5 bg-gradient-to-r from-[#4D6175] to-[#6D8196] rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></span>
                      <span className="w-2.5 h-2.5 bg-gradient-to-r from-[#4D6175] to-[#6D8196] rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></span>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="border-t border-[#D5DEE7] p-4 bg-gradient-to-r from-[#F8FBFE] to-[#EEF3F8]">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={
                    awaitingComplaintSelection
                      ? "Type complaint number (1, 2, 3...)"
                      : "Type your CMS ID here..."
                  }
                  className="flex-1 px-5 py-3 border-2 border-[#C7D2DD] rounded-full focus:outline-none focus:ring-2 focus:ring-[#6D8196]/35 focus:border-[#6D8196] transition-all shadow-sm hover:shadow-md bg-[#F8FAFC] text-[#2F3F51] placeholder:text-[#7A8794]"
                  disabled={loading}
                />
                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                  className="w-12 h-12 bg-gradient-to-br from-[#4D6175] via-[#5A6E82] to-[#6D8196] text-white rounded-full flex items-center justify-center hover:shadow-[#6D8196]/35 hover:shadow-xl transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-lg"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#7A8794] mt-3 text-center font-medium">
                Powered by AI • Updated Dec 31, 14:46 UTC
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default ChatBot
