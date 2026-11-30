import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FaDownload,
  FaChartBar,
  FaClock,
  FaBrain,
  FaExclamationCircle,
  FaCheckCircle,
  FaSpinner,
} from "react-icons/fa";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function ReportsPanel({ stats }) {
  const [animatedTotalComplaints, setAnimatedTotalComplaints] = useState(0);
  const [animatedAvgTime, setAnimatedAvgTime] = useState(0);
  const [animatedResolutionRate, setAnimatedResolutionRate] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  // Animate counters
  useEffect(() => {
    if (!stats) return;
    
    // Animate total complaints
    const totalDuration = 1500;
    const steps = 60;
    const increment = stats.totalComplaints / steps;
    let current = 0;
    
    const totalInterval = setInterval(() => {
      current += increment;
      if (current >= stats.totalComplaints) {
        setAnimatedTotalComplaints(stats.totalComplaints);
        clearInterval(totalInterval);
      } else {
        setAnimatedTotalComplaints(Math.floor(current));
      }
    }, totalDuration / steps);

    // Animate avg resolution time
    let currentTime = 0;
    const timeIncrement = stats.avgResolutionTime / steps;
    const timeInterval = setInterval(() => {
      currentTime += timeIncrement;
      if (currentTime >= stats.avgResolutionTime) {
        setAnimatedAvgTime(stats.avgResolutionTime);
        clearInterval(timeInterval);
      } else {
        setAnimatedAvgTime(currentTime);
      }
    }, totalDuration / steps);

    // Animate resolution rate
    let currentRate = 0;
    const rateIncrement = stats.resolutionRate / steps;
    const rateInterval = setInterval(() => {
      currentRate += rateIncrement;
      if (currentRate >= stats.resolutionRate) {
        setAnimatedResolutionRate(stats.resolutionRate);
        clearInterval(rateInterval);
      } else {
        setAnimatedResolutionRate(currentRate);
      }
    }, totalDuration / steps);

    return () => {
      clearInterval(totalInterval);
      clearInterval(timeInterval);
      clearInterval(rateInterval);
    };
  }, [stats]);

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-96">
        <FaSpinner className="animate-spin text-4xl text-[#4D6175]" />
      </div>
    );
  }

  // Convert department counts object to array with colors
  const departmentData = Object.entries(stats.departmentCounts || {}).map(([name, count], idx) => ({
    name,
    count,
    color: [
      "#4D6175", "#5F7387", "#6D8196", "#8B6B4A", "#7B8FA4",
      "#8AA0B4", "#6A7E63", "#809272", "#9AA881", "#A58B6D",
      "#B08968", "#637D8F", "#8B9AA8", "#4F667A", "#73889D"
    ][idx % 15]
  })).sort((a, b) => b.count - a.count);

  const maxCount = Math.max(...departmentData.map((d) => d.count), 1);

  const handleDownloadReport = () => {
    setIsDownloading(true);
    
    // Small delay to allow UI to update
    setTimeout(() => {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;

    // Helper function to add header
    const addHeader = () => {
      // Add themed background for header
      doc.setFillColor(66, 86, 106);
      doc.rect(0, 0, pageWidth, 50, "F");
      
      // Soft slate overlay
      doc.setFillColor(109, 129, 150);
      doc.setGState(doc.GState({opacity: 0.3}));
      doc.rect(0, 0, pageWidth, 50, "F");
      doc.setGState(doc.GState({opacity: 1}));
      
      // Header text - all centered
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(28);
      doc.setFont("helvetica", "bold");
      doc.text("Smart Complaint System", pageWidth / 2, 15, { align: "center" });
      
      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.text("AI Enabled Automation", pageWidth / 2, 22, { align: "center" });
      
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("Sukkur IBA University", pageWidth / 2, 30, { align: "center" });
      
      // Divider line
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.5);
      doc.line(margin, 35, pageWidth - margin, 35);
      
      // Report title centered at bottom
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text("Admin Performance Report", pageWidth / 2, 44, { align: "center" });
    };

    // Helper function to add footer
    const addFooter = (pageNumber) => {
      // Footer background
      doc.setFillColor(46, 66, 86);
      doc.rect(0, pageHeight - 25, pageWidth, 25, "F");
      
      doc.setTextColor(255, 255, 255);
      
      // Left side
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Smart Complaint System", margin, pageHeight - 15);
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text("Sukkur IBA University", margin, pageHeight - 10);
      
      // Right side
      const reportDate = new Date().toLocaleString("en-US", { 
        year: 'numeric',
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      doc.setFontSize(9);
      doc.text(`Generated on: ${reportDate}`, pageWidth - margin, pageHeight - 15, { align: "right" });
      
      doc.setFontSize(8);
      doc.text("Powered by AI Enabled Automation", pageWidth - margin, pageHeight - 10, { align: "right" });
      
      // Page number centered
      doc.setFontSize(9);
      doc.text(`Page ${pageNumber}`, pageWidth / 2, pageHeight - 8, { align: "center" });
    };

    // Add header to first page
    addHeader();

    // Reset text color for content
    doc.setTextColor(0, 0, 0);
    
    let yPos = 60;

    // Summary Statistics Cards (4 large cards)
    const summaryCards = [
      { 
        label: "Total Complaints", 
        value: stats.totalComplaints, 
        color: [77, 97, 117],
        subtext: "Received"
      },
      { 
        label: "Resolved", 
        value: stats.resolved, 
        color: [95, 115, 135],
        subtext: `${stats.resolutionRate}% Success`
      },
      { 
        label: "Pending", 
        value: stats.assigned + stats.inProgress, 
        color: [109, 129, 150],
        subtext: "In Progress"
      },
      { 
        label: "Overdue", 
        value: stats.overdue, 
        color: [139, 107, 74],
        subtext: "Need Attention"
      }
    ];

    const cardWidth = (pageWidth - 2 * margin - 15) / 4;
    const cardHeight = 32;
    
    summaryCards.forEach((card, idx) => {
      const xPos = margin + idx * (cardWidth + 5);
      
      // Card background with color
      doc.setFillColor(...card.color);
      doc.roundedRect(xPos, yPos, cardWidth, cardHeight, 4, 4, "F");
      
      // White text
      doc.setTextColor(255, 255, 255);
      
      // Label
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(card.label, xPos + cardWidth / 2, yPos + 8, { align: "center" });
      
      // Value (large)
      doc.setFontSize(22);
      doc.setFont("helvetica", "bold");
      doc.text(String(card.value), xPos + cardWidth / 2, yPos + 18, { align: "center" });
      
      // Subtext - larger and more visible
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text(card.subtext, xPos + cardWidth / 2, yPos + 26, { align: "center" });
    });

    yPos += cardHeight + 15;

    // Performance Metrics Section
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(46, 66, 86);
    doc.text("Performance Metrics", margin, yPos);
    
    // Underline
    doc.setDrawColor(77, 97, 117);
    doc.setLineWidth(1);
    doc.line(margin, yPos + 2, margin + 60, yPos + 2);
    
    yPos += 10;

    // Two column metrics
    const metricsLeft = [
      { label: "Resolution Rate", value: `${stats.resolutionRate}%` },
      { label: "Average Resolution Time", value: `${stats.avgResolutionTime.toFixed(1)} hours` },
      { label: "Active Departments", value: departmentData.length }
    ];

    const metricsRight = [
      { label: "Assigned", value: stats.assigned },
      { label: "In Progress", value: stats.inProgress },
      { label: "Total Processed", value: stats.totalComplaints }
    ];

    const col1X = margin;
    const col2X = pageWidth / 2 + 5;
    const boxWidth = (pageWidth / 2) - margin - 10;
    const boxHeight = 10;

    metricsLeft.forEach((metric, idx) => {
      const yBoxPos = yPos + (idx * (boxHeight + 3));
      
      // Background box
      doc.setFillColor(247, 247, 240);
      doc.roundedRect(col1X, yBoxPos, boxWidth, boxHeight, 2, 2, "F");
      
      // Border
      doc.setDrawColor(183, 195, 207);
      doc.setLineWidth(0.3);
      doc.roundedRect(col1X, yBoxPos, boxWidth, boxHeight, 2, 2, "S");
      
      // Label
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(90, 105, 120);
      doc.text(metric.label, col1X + 3, yBoxPos + 4);
      
      // Value
      doc.setFont("helvetica", "bold");
      doc.setTextColor(46, 66, 86);
      doc.text(String(metric.value), col1X + boxWidth - 3, yBoxPos + 7, { align: "right" });
    });

    metricsRight.forEach((metric, idx) => {
      const yBoxPos = yPos + (idx * (boxHeight + 3));
      
      // Background box
      doc.setFillColor(247, 247, 240);
      doc.roundedRect(col2X, yBoxPos, boxWidth, boxHeight, 2, 2, "F");
      
      // Border
      doc.setDrawColor(183, 195, 207);
      doc.setLineWidth(0.3);
      doc.roundedRect(col2X, yBoxPos, boxWidth, boxHeight, 2, 2, "S");
      
      // Label
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(90, 105, 120);
      doc.text(metric.label, col2X + 3, yBoxPos + 4);
      
      // Value
      doc.setFont("helvetica", "bold");
      doc.setTextColor(46, 66, 86);
      doc.text(String(metric.value), col2X + boxWidth - 3, yBoxPos + 7, { align: "right" });
    });

    yPos += (boxHeight + 3) * 3 + 12;

    // Department Distribution Section
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(46, 66, 86);
    doc.text("Department Distribution", margin, yPos);
    doc.setDrawColor(77, 97, 117);
    doc.setLineWidth(1);
    doc.line(margin, yPos + 2, margin + 70, yPos + 2);
    yPos += 8;

    // Department table
    const tableData = departmentData.map((dept, idx) => {
      const percentage = ((dept.count / stats.totalComplaints) * 100).toFixed(1);
      return [
        idx + 1,
        dept.name,
        dept.count,
        `${percentage}%`
      ];
    });

    autoTable(doc, {
      startY: yPos,
      head: [["#", "Department Name", "Complaints", "Percentage"]],
      body: tableData,
      theme: "grid",
      headStyles: {
        fillColor: [77, 97, 117],
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: "bold",
        halign: "center",
        valign: "middle"
      },
      bodyStyles: {
        fontSize: 9,
        textColor: [46, 66, 86]
      },
      alternateRowStyles: {
        fillColor: [247, 247, 240]
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 12 },
        1: { halign: "left", cellWidth: 95 },
        2: { halign: "center", cellWidth: 25 },
        3: { halign: "center", cellWidth: 25 }
      },
      margin: { left: margin, right: margin }
    });

    // Summary section at bottom
    yPos = doc.lastAutoTable.finalY + 12;
    
    // Check if we need a new page
    if (yPos > pageHeight - 60) {
      doc.addPage();
      addHeader();
      yPos = 60;
    }

    // Key Insights Box
    doc.setFillColor(241, 242, 232);
    const insightBoxHeight = 35;
    doc.roundedRect(margin, yPos, pageWidth - 2 * margin, insightBoxHeight, 3, 3, "F");
    doc.setDrawColor(211, 218, 206);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, yPos, pageWidth - 2 * margin, insightBoxHeight, 3, 3, "S");
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(46, 66, 86);
    doc.text("Key Insights", margin + 5, yPos + 7);
    
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(62, 74, 88);
    
    const insights = [];
    
    if (stats.resolutionRate >= 90) {
      insights.push(`Excellent ${stats.resolutionRate}% resolution rate - exceeding performance targets`);
    } else if (stats.resolutionRate >= 70) {
      insights.push(`Good ${stats.resolutionRate}% resolution rate with room for improvement`);
    } else {
      insights.push(`${stats.resolutionRate}% resolution rate needs attention`);
    }
    
    if (stats.overdue > 0) {
      insights.push(`${stats.overdue} overdue complaint(s) require immediate action`);
    } else {
      insights.push(`No overdue complaints - excellent deadline management`);
    }
    
    insights.push(`Average resolution time: ${stats.avgResolutionTime.toFixed(1)} hours`);
    
    // Only mention top department if it actually has more complaints than others
    const topDept = departmentData[0];
    const secondDept = departmentData[1];
    if (topDept && secondDept && topDept.count > secondDept.count) {
      insights.push(`${topDept.name} handles most complaints (${topDept.count} cases)`);
    } else if (topDept && departmentData.length === 1) {
      insights.push(`${topDept.name} handles all complaints (${topDept.count} cases)`);
    } else {
      insights.push(`Complaints are evenly distributed across ${departmentData.length} departments`);
    }
    
    insights.push(`${departmentData.length} departments actively managing complaints`);
    
    insights.forEach((insight, idx) => {
      doc.text(`${idx + 1}. ${insight}`, margin + 5, yPos + 13 + (idx * 5));
    });

    // Add footer to all pages
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      addFooter(i);
    }

    // Save the PDF
    const fileName = `Admin_Report_${new Date().toISOString().split("T")[0]}.pdf`;
    doc.save(fileName);
    
    // Reset downloading state after a short delay
    setTimeout(() => {
      setIsDownloading(false);
    }, 500);
    }, 100);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header with Download Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-[#2E4256]">
            Analytics & Reports
          </h2>
          <p className="text-[#5A6E82] text-sm mt-1">
            Comprehensive insights and complaint statistics
          </p>
        </div>
        <button
          onClick={handleDownloadReport}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#4D6175] to-[#2E4256] text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isDownloading ? (
            <FaSpinner className="animate-spin" />
          ) : (
            <FaDownload />
          )}
          <span>{isDownloading ? 'Generating...' : 'Download Report'}</span>
        </button>
      </div>

      {/* Key Metrics at Top with Animations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-gradient-to-br from-[#EAF0F5] to-[#DDE5EE] rounded-xl p-6 border-2 border-[#B7C3CF] shadow-lg hover:shadow-xl transition-shadow"
        >
          <div className="flex items-center justify-between mb-2">
            <FaChartBar className="text-3xl text-[#4D6175]" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <FaSpinner className="text-[#8FA0B1] text-xl" />
            </motion.div>
          </div>
          <motion.div
            className="text-4xl md:text-5xl font-bold text-[#2E4256]"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, delay: 0.2 }}
          >
            {animatedTotalComplaints}
          </motion.div>
          <div className="text-sm md:text-base text-[#4D6175] mt-1 font-medium">Total Complaints</div>
          <div className="text-xs text-[#6A7D90] mt-2">All time statistics</div>
        </motion.div>

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-gradient-to-br from-[#EEF2EC] to-[#E3E8DD] rounded-xl p-6 border-2 border-[#C7D0C2] shadow-lg hover:shadow-xl transition-shadow"
        >
          <div className="flex items-center justify-between mb-2">
            <FaClock className="text-3xl text-[#5F7387]" />
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <FaClock className="text-[#8AA0B4] text-xl" />
            </motion.div>
          </div>
          <motion.div
            className="text-4xl md:text-5xl font-bold text-[#2E4256]"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, delay: 0.3 }}
          >
            {animatedAvgTime.toFixed(1)}h
          </motion.div>
          <div className="text-sm md:text-base text-[#5F7387] mt-1 font-medium">Avg Resolution Time</div>
          <div className="text-xs text-[#6A7D90] mt-2">Time to resolve complaints</div>
        </motion.div>

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-gradient-to-br from-[#F1F2E8] to-[#E8ECE4] rounded-xl p-6 border-2 border-[#D3DACE] shadow-lg hover:shadow-xl transition-shadow"
        >
          <div className="flex items-center justify-between mb-2">
            <FaCheckCircle className="text-3xl text-[#6D8196]" />
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            >
              <FaCheckCircle className="text-[#8AA0B4] text-xl" />
            </motion.div>
          </div>
          <motion.div
            className="text-4xl md:text-5xl font-bold text-[#2E4256]"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, delay: 0.4 }}
          >
            {animatedResolutionRate.toFixed(1)}%
          </motion.div>
          <div className="text-sm md:text-base text-[#6D8196] mt-1 font-medium">Resolution Rate</div>
          <div className="text-xs text-[#6A7D90] mt-2">Successfully resolved</div>
        </motion.div>
      </div>

      {/* Department Complaints Chart */}
      <div className="bg-[#F7F7F0] border border-[#D3DACE] rounded-xl shadow-md p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <FaChartBar className="text-[#4D6175] text-xl" />
          <h3 className="text-lg md:text-xl font-semibold text-[#2E4256]">
            Complaints by Department
          </h3>
        </div>
        {departmentData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No department data available
          </div>
        ) : (
          <div className="space-y-3 md:space-y-4">
            {departmentData.map((dept, idx) => (
              <motion.div
                key={dept.name}
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: idx * 0.05, duration: 0.5 }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs md:text-sm font-medium text-[#3F5569] truncate max-w-[70%]">
                    {dept.name}
                  </span>
                  <span className="text-xs md:text-sm font-bold text-[#2E4256]">
                    {dept.count}
                  </span>
                </div>
                <div className="w-full bg-[#E3E8DD] rounded-full h-3 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(dept.count / maxCount) * 100}%` }}
                    transition={{ duration: 1, delay: idx * 0.05, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: dept.color }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
