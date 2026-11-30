import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaSignOutAlt, FaSpinner } from "react-icons/fa";

export default function LogoutButton({ onLogout }) {
  const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const progressIntervalRef = useRef(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutProgress, setLogoutProgress] = useState(0);

  const clearProgressInterval = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearProgressInterval();
    };
  }, []);

  const getConnection = () => {
    if (typeof navigator === "undefined") return null;
    return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  };

  const getServerBaseUrl = () => {
    return API_BASE_URL.replace(/\/api\/?$/, "");
  };

  const getAdaptiveBaseDuration = () => {
    if (typeof navigator === "undefined") return 1800;

    const connection = getConnection();
    let duration = 1800;

    if (!navigator.onLine) duration += 1800;

    switch (connection?.effectiveType) {
      case "slow-2g":
        duration += 2800;
        break;
      case "2g":
        duration += 1800;
        break;
      case "3g":
        duration += 900;
        break;
      case "4g":
        duration -= 300;
        break;
      default:
        break;
    }

    if (typeof connection?.rtt === "number") {
      if (connection.rtt > 600) duration += 1600;
      else if (connection.rtt > 300) duration += 900;
      else if (connection.rtt < 90) duration -= 200;
    }

    if (connection?.saveData) duration += 600;

    return Math.min(7000, Math.max(1200, duration));
  };

  const measureServerHealthLatency = async () => {
    const start = performance.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      await fetch(`${getServerBaseUrl()}/health`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      return performance.now() - start;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  };

  const animateLogoutProgress = (from, to, duration) => {
    clearProgressInterval();

    return new Promise((resolve) => {
      const start = performance.now();
      const safeDuration = Math.max(200, duration);

      progressIntervalRef.current = setInterval(() => {
        const elapsed = performance.now() - start;
        const ratio = Math.min(1, elapsed / safeDuration);
        const next = Math.round(from + (to - from) * ratio);
        setLogoutProgress(next);

        if (ratio >= 1) {
          clearProgressInterval();
          resolve();
        }
      }, 40);
    });
  };

  const handleLogoutClick = () => {
    setShowConfirm(true);
  };

  const confirmLogout = async () => {
    setIsLoggingOut(true);
    setLogoutProgress(0);

    const baseDuration = getAdaptiveBaseDuration();
    const healthPromise = measureServerHealthLatency();

    // Phase 1: connection-dependent progress
    await animateLogoutProgress(0, 90, baseDuration);

    // Phase 2: server-response-dependent completion
    const latency = await healthPromise;
    const finalizeDuration = latency === null
      ? 1700
      : Math.min(2600, Math.max(500, latency + 500));

    await animateLogoutProgress(90, 100, finalizeDuration);

    clearProgressInterval();
    setShowConfirm(false);
    setIsLoggingOut(false);
    setLogoutProgress(0);
    onLogout();
  };

  return (
    <>
      <motion.button
        onClick={handleLogoutClick}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-br from-[#6B7F93] via-[#53697D] to-[#3F5569] border border-white/20 ring-1 ring-white/10 shadow-[0_14px_30px_-14px_rgba(6,18,30,0.95)] hover:shadow-[0_20px_38px_-14px_rgba(6,18,30,1)] transition-all text-[#F7F9F4] font-semibold"
      >
        <FaSignOutAlt size={18} />
        <span>Logout</span>
      </motion.button>

      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => !isLoggingOut && setShowConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, rotateX: -15 }}
              animate={{ scale: 1, opacity: 1, rotateX: 0 }}
              exit={{ scale: 0.8, opacity: 0, rotateX: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#F7F7F0] border border-[#D3DACE] rounded-2xl shadow-2xl p-8 max-w-md w-full overflow-hidden relative"
            >
              {!isLoggingOut ? (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring" }}
                    className="flex justify-center mb-6"
                  >
                    <div className="p-4 bg-gradient-to-br from-[#4D6175] to-[#6D8196] rounded-full">
                      <FaSignOutAlt className="text-4xl text-white" />
                    </div>
                  </motion.div>

                  <motion.h3
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-2xl font-bold text-gray-900 mb-3 text-center"
                  >
                    Confirm Logout
                  </motion.h3>

                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-gray-600 mb-8 text-center"
                  >
                    Are you sure you want to logout from your admin account?
                  </motion.p>

                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex gap-3"
                  >
                    <button
                      onClick={() => setShowConfirm(false)}
                      className="flex-1 px-6 py-3 border-2 border-[#B7C3CF] rounded-xl text-gray-700 font-semibold hover:bg-[#ECEDE3] hover:border-[#8FA0B1] transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmLogout}
                        className="flex-1 px-6 py-3 bg-gradient-to-r from-[#4D6175] to-[#6D8196] text-white rounded-xl font-semibold hover:from-[#42566A] hover:to-[#5C7084] hover:scale-105 transition-all duration-300"
                    >
                      Logout
                    </button>
                  </motion.div>
                </>
              ) : (
                <div className="text-center py-8">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="inline-block mb-4"
                  >
                    <FaSpinner className="text-5xl text-[#6D8196]" />
                  </motion.div>

                  <motion.h3
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xl font-bold text-gray-900 mb-2"
                  >
                    Logging Out...
                  </motion.h3>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-gray-600"
                  >
                    Please wait while we securely sign you out
                  </motion.p>

                  {/* Progress bar */}
                  <div className="mt-6 w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ width: `${logoutProgress}%` }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="h-full bg-gradient-to-r from-[#4D6175] to-[#6D8196]"
                    />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-[#4D6175]">
                    {logoutProgress}%
                  </p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
