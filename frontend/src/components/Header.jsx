"use client"
import { Link, useLocation } from "react-router-dom"
import { motion } from "framer-motion"
import { Search, Users, Home, Building2, X } from "lucide-react"
import { useState } from "react"

const Header = () => {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const navLinks = [
    { to: "/", label: "Home", icon: Home },
    { to: "/track", label: "Track Complaint", icon: Search },
    { to: "/admin-login", label: "Admin Login", icon: Users },
    { to: "/department-login", label: "Department Login", icon: Building2 },
  ]

  const isActive = (path) => {
    const currentPath = location.pathname.replace(/\/+$/, "") || "/"
    const targetPath = path.replace(/\/+$/, "") || "/"

    if (targetPath === "/") return currentPath === "/"
    if (targetPath === "/track") return currentPath === "/track" || currentPath.startsWith("/track/")
    if (targetPath === "/admin-login") return currentPath === "/admin-login" || currentPath.startsWith("/admin")
    if (targetPath === "/department-login") return currentPath === "/department-login" || currentPath.startsWith("/dashboard")

    return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`)
  }

  return (
    <header className="bg-white/95 backdrop-blur-lg shadow-sm border-b border-[#6D8196]/25 sticky top-0 z-50 font-sukkur transition-all duration-300 hover:bg-white hover:border-[#6D8196]/45 hover:shadow-[0_12px_32px_rgba(109,129,150,0.35)] relative">
      {/* Subtle animated background */}
      <div className="absolute inset-0 opacity-5 pointer-events-none overflow-hidden">
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-[#6D8196] rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex justify-between items-center h-14 sm:h-16 md:h-18 lg:h-20">
          {/* Logo with Enhanced Animation */}
          <Link to="/" className="flex items-center space-x-1.5 sm:space-x-2 md:space-x-1.5 lg:space-x-1 group">
            <motion.div 
              whileHover={{ scale: 1.05, rotate: [0, -5, 5, 0] }} 
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              className="flex items-center space-x-1.5 sm:space-x-2 md:space-x-1.5 lg:space-x-1"
            >
              <div className="flex items-center justify-center self-center shrink-0">
                <div className="w-11 h-11 xs:w-12 xs:h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-[4.5rem] lg:h-[4.5rem] rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                  <img src="/logo2.png" alt="Logo" className="w-full h-full object-contain group-hover:animate-pulse" style={{ mixBlendMode: 'multiply' }} />
                </div>
              </div>
              <div className="flex flex-col justify-center">
                <h1 className="text-sm xs:text-base sm:text-lg md:text-xl lg:text-2xl font-extrabold text-gray-900 leading-none group-hover:text-[#4D6175] transition-colors duration-300">
                  Sukkur IBA University
                </h1>
                <p className="text-xs xs:text-sm sm:text-sm md:text-base lg:text-lg font-bold bg-gradient-to-r from-[#4D6175] to-[#6D8196] bg-clip-text text-transparent leading-none mt-0.5 sm:mt-0.5 md:-mt-0.5 lg:-mt-1">
                  Smart Complaint System
                </p>
              </div>
            </motion.div>
          </Link>

          {/* Desktop Navigation (now hidden until lg breakpoint) */}
          <nav className="hidden lg:flex items-center space-x-4 xl:space-x-6">
            {navLinks.map(({ to, label, icon: Icon }) => (
              <motion.div key={to} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                <Link
                  to={to}
                  className={`flex items-center space-x-2 px-3 xl:px-4 py-2 xl:py-3 rounded-lg text-sm xl:text-base font-bold transition-all duration-300 group ${
                    isActive(to)
                      ? "bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-[#FFF] shadow-md"
                      : "text-[#3F5569] hover:text-[#2E4256] hover:bg-gradient-to-r hover:from-[#6D8196]/8 hover:to-[#6D8196]/14 hover:shadow-sm"
                  }`}
                >
                  <Icon className={`w-5 h-5 xl:w-6 xl:h-6 transition-transform duration-300 ${
                    isActive(to) ? "" : "group-hover:scale-110 group-hover:rotate-12"
                  }`} />
                  <span>{label}</span>
                </Link>
              </motion.div>
            ))}
          </nav>

          {/* Hamburger Toggle */}
          <button
            className="lg:hidden p-2 text-[#3F5569] hover:text-[#2E4256] hover:bg-[#6D8196]/12 rounded-lg z-50"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden absolute left-0 top-full w-full bg-white border-t border-[#6D8196]/25 rounded-b-lg shadow-xl z-40"
          >
            <nav className="flex flex-col p-4 space-y-3">
              {navLinks.map(({ to, label, icon: Icon }) => (
                <motion.div
                  key={to}
                  whileHover={{ x: 5 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link
                    to={to}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-lg font-bold transition-all duration-300 group ${
                      isActive(to)
                        ? "bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-[#FFF]"
                        : "text-[#3F5569] hover:text-[#2E4256] hover:bg-gradient-to-r hover:from-[#6D8196]/8 hover:to-[#6D8196]/14"
                    }`}
                  >
                    <Icon className={`w-5 h-5 transition-transform duration-300 ${
                      isActive(to) ? "" : "group-hover:scale-110 group-hover:rotate-12"
                    }`} />
                    <span>{label}</span>
                  </Link>
                </motion.div>
              ))}
            </nav>
          </motion.div>
        )}
      </div>
    </header>
  )
}

export default Header
