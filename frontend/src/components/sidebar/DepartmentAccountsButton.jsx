import React from "react";
import { FaBuilding } from "react-icons/fa";
import { motion } from "framer-motion";

export default function DepartmentAccountsButton({ onClick, active }) {
  return (
    <motion.button
      onClick={onClick}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ scale: 1.02, x: 5 }}
      whileTap={{ scale: 0.98 }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
        active
          ? "bg-[#ECEDE3] text-[#2E4256] shadow-lg"
          : "hover:bg-white/10 text-white"
      }`}
    >
      <FaBuilding className="text-xl" />
      <span>Department Accounts</span>
    </motion.button>
  );
}
