"use client";

import { motion } from "framer-motion";
import { FaExclamationCircle } from "react-icons/fa";

export default function UnassignedComplaintsButton({ onClick, active = false, count = 0 }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.02, x: 5 }}
      whileTap={{ scale: 0.98 }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
        active
          ? "bg-[#ECEDE3] text-[#2E4256] shadow-lg"
          : "hover:bg-white/10 text-white"
      }`}
    >
      <FaExclamationCircle className="text-xl" />
      <span className="whitespace-nowrap">Unassigned</span>
      
      {/* Count Badge */}
      <motion.div
        key={count}
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300 }}
        className="ml-auto flex items-center justify-center min-w-[24px] h-6 px-2 bg-red-500 text-white text-xs font-bold rounded-full shadow-lg"
      >
        {count}
      </motion.div>
    </motion.button>
  );
}
