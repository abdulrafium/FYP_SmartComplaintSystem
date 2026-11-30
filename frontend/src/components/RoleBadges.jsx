import { AlertTriangle, Clock, Zap, AlertCircle } from "lucide-react"

const RoleBadges = ({ urgency, className = "" }) => {
  const getUrgencyConfig = (level) => {
    switch (level?.toLowerCase()) {
      case "critical":
        return {
          icon: AlertTriangle,
          badgeClass: "bg-[#FBECEC] text-[#9A3A3A] border-[#E7B3B3]",
          text: "Critical",
        }
      case "high":
        return {
          icon: Zap,
          badgeClass: "bg-[#FBF3E8] text-[#8B6B4A] border-[#E5D0B7]",
          text: "High",
        }
      case "medium":
        return {
          icon: Clock,
          badgeClass: "bg-[#EEF3F8] text-[#4D6175] border-[#C9D6E1]",
          text: "Medium",
        }
      case "low":
        return {
          icon: AlertCircle,
          badgeClass: "bg-[#ECF6F2] text-[#2F7A5A] border-[#B7DDCF]",
          text: "Low",
        }
      default:
        return {
          icon: Clock,
          badgeClass: "bg-[#EEF3F8] text-[#4D6175] border-[#C9D6E1]",
          text: "Medium",
        }
    }
  }

  const config = getUrgencyConfig(urgency)
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border ${config.badgeClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 mr-1.5" />
      {config.text}
    </span>
  )
}

export default RoleBadges
