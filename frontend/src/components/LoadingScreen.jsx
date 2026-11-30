import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FaBrain, FaRobot, FaCog, FaCheckCircle } from "react-icons/fa";

export default function LoadingScreen({ message = "Preparing your dashboard experience..." }) {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState(0);
  const [connectionHint, setConnectionHint] = useState(
    "Optimizing loading based on your connection quality..."
  );

  const stages = [
    {
      icon: <FaCog />,
      text: "Securing Dashboard Session...",
      color: "from-[#6D8196] to-[#4D6175]",
    },
    {
      icon: <FaBrain />,
      text: "Connecting to AI Intelligence...",
      color: "from-[#7B8FA4] to-[#5F7387]",
    },
    {
      icon: <FaRobot />,
      text: "Syncing Complaint Insights...",
      color: "from-[#8AA0B4] to-[#6D8196]",
    },
    {
      icon: <FaCheckCircle />,
      text: "Finalizing Dashboard Setup...",
      color: "from-[#B08968] to-[#8B6B4A]",
    },
  ];

  const getConnection = () => {
    if (typeof navigator === "undefined") return null;
    return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  };

  const getConnectionHint = () => {
    if (typeof navigator === "undefined") {
      return "Establishing a secure session...";
    }

    const connection = getConnection();

    if (!navigator.onLine) {
      return "Waiting for internet connection...";
    }

    if (connection?.saveData) {
      return "Data saver mode detected. Optimizing transfers...";
    }

    switch (connection?.effectiveType) {
      case "slow-2g":
      case "2g":
        return "Slow network detected. Loading may take a bit longer...";
      case "3g":
        return "Stable network detected. Syncing dashboard data...";
      case "4g":
        return "Fast network detected. Finalizing quickly...";
      default:
        return "Optimizing loading based on your connection quality...";
    }
  };

  const getAdaptiveDurationMs = () => {
    if (typeof navigator === "undefined") return 9000;

    const connection = getConnection();
    let duration = 9000;

    if (!navigator.onLine) duration = 22000;

    switch (connection?.effectiveType) {
      case "slow-2g":
        duration += 11000;
        break;
      case "2g":
        duration += 7000;
        break;
      case "3g":
        duration += 3000;
        break;
      case "4g":
        duration -= 1200;
        break;
      default:
        break;
    }

    if (typeof connection?.rtt === "number") {
      if (connection.rtt > 600) duration += 5500;
      else if (connection.rtt > 300) duration += 3200;
      else if (connection.rtt > 150) duration += 1400;
      else if (connection.rtt < 80) duration -= 600;
    }

    if (typeof connection?.downlink === "number") {
      if (connection.downlink < 0.7) duration += 5000;
      else if (connection.downlink < 1.5) duration += 2400;
      else if (connection.downlink > 8) duration -= 900;
    }

    if (connection?.saveData) {
      duration += 2500;
    }

    return Math.min(28000, Math.max(5500, duration));
  };

  useEffect(() => {
    const handleConnectionChange = () => {
      setConnectionHint(getConnectionHint());
    };

    setConnectionHint(getConnectionHint());

    if (typeof window !== "undefined") {
      window.addEventListener("online", handleConnectionChange);
      window.addEventListener("offline", handleConnectionChange);
    }

    const connection = getConnection();
    if (connection?.addEventListener) {
      connection.addEventListener("change", handleConnectionChange);
    }

    let elapsedMs = 0;
    const tickMs = 120;

    const progressInterval = setInterval(() => {
      elapsedMs += tickMs;

      // Keep progress tied to real wait-time and connection quality.
      // It intentionally caps below 100 so completion still depends on actual data response.
      const adaptiveDuration = getAdaptiveDurationMs();
      const easedProgress = 97 * (1 - Math.exp(-elapsedMs / adaptiveDuration));
      const nextProgress = Math.min(97, Math.max(0, Math.round(easedProgress)));

      setProgress((prev) => (nextProgress > prev ? nextProgress : prev));

      if (nextProgress < 28) setStage(0);
      else if (nextProgress < 56) setStage(1);
      else if (nextProgress < 84) setStage(2);
      else setStage(3);
    }, tickMs);

    return () => {
      clearInterval(progressInterval);

      if (typeof window !== "undefined") {
        window.removeEventListener("online", handleConnectionChange);
        window.removeEventListener("offline", handleConnectionChange);
      }

      if (connection?.removeEventListener) {
        connection.removeEventListener("change", handleConnectionChange);
      }
    };
  }, [stages.length]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-gradient-to-br from-[#42566A] via-[#5C7084] to-[#7A8EA3] overflow-hidden"
    >
      {/* Hero-style ambient background layers */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-12 left-12 w-80 h-80 bg-[#FFFFE3]/16 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-[#6D8196]/30 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#FFFFE3]/22 to-transparent animate-scan-line" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-transparent" />
      </div>

      <div className="max-w-md w-full px-6">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 15 }}
          className="text-center relative z-10"
        >
          {/* Animated Icon */}
          <motion.div
            animate={{
              rotate: [0, 360],
              scale: [1, 1.2, 1],
            }}
            transition={{
              rotate: { duration: 2, repeat: Infinity, ease: "linear" },
              scale: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
            }}
            className={`inline-flex p-6 bg-gradient-to-br ${stages[stage].color} rounded-full shadow-2xl ring-1 ring-[#FFFFE3]/30 mb-6`}
          >
            <span className="text-5xl text-[#FFFFE3]">{stages[stage].icon}</span>
          </motion.div>

          {/* Stage Text */}
          <motion.h2
            key={stage}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-2xl font-bold text-[#FFFFE3] mb-2 drop-shadow-lg"
          >
            {stages[stage].text}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="text-[#F4F5DD]/90 text-sm mb-6"
          >
            {message}
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-[#FFFFE3]/80 text-xs mb-4"
          >
            {connectionHint}
          </motion.p>

          {/* Progress Bar */}
          <div className="relative w-full h-3 bg-[#FFFFE3]/22 rounded-full overflow-hidden backdrop-blur-sm border border-[#FFFFE3]/20">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-[#F4F5DD] via-[#FFFFE3] to-[#E8EBD4] rounded-full shadow-lg"
            />
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-[#F4F5DD]/95 mt-4 text-sm font-semibold"
          >
            {progress}%
          </motion.p>

          {/* Floating Particles */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ y: 0, opacity: 0 }}
              animate={{
                y: [-20, -60],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.3,
                ease: "easeOut",
              }}
              className="absolute w-2 h-2 bg-[#FFFFE3]/75 rounded-full"
              style={{
                left: `${20 + i * 15}%`,
                bottom: "30%",
              }}
            />
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
}
