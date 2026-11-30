// Aligned with deterministic typing rules in ai-service/complaintPredict.py

const CAMPUS_WIDE_KEYWORDS = [
  "whole campus",
  "entire campus",
  "campus wifi",
  "campus internet",
  "university wide",
]

const PHYSICAL_ISSUE_KEYWORDS = [
  "ac",
  "air conditioning",
  "projector",
  "screen",
  "computer",
  "pc",
  "system",
  "printer",
  "wifi",
  "internet",
  "network",
  "fan",
  "light",
  "electric",
  "leak",
  "water",
  "chair",
  "table",
  "furniture",
  "classroom",
  "lab",
  "door",
  "window",
]

const LOCATION_REQUIRED_COMPLAINT_TYPES = new Set([
  "Wi-Fi Complaints",
  "Computers, Projectors, Wi-Fi, Student Issues",
  "AC / Electrical / Furniture / Classroom",
])

const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()

const includesAny = (text, keywords) => keywords.some((keyword) => text.includes(keyword))

const inferAiComplaintTypeFromText = (value) => {
  const text = normalizeText(value)
  if (!text) return null

  // Keep ordering consistent with ai-service/complaintPredict.py
  if (text.includes("lms")) {
    return "LMS Access"
  }

  if (text.includes("cms") && !text.includes("lms")) {
    if (text.includes("portal") || text.includes("slow")) {
      return "Portal corrections"
    }
    if (includesAny(text, ["result", "grade", "marks"])) {
      return "CMS Result Issues"
    }
  }

  if (
    includesAny(text, ["transcript", "degree", "convocation"]) &&
    !includesAny(text, ["cms portal", "lms portal", "portal slow", "portal issue"])
  ) {
    return "Degree / Transcript Issues"
  }

  if (includesAny(text, ["wifi", "internet", "network"])) {
    if (includesAny(text, CAMPUS_WIDE_KEYWORDS)) {
      return "Internet / LAN / WAN"
    }
    return "Wi-Fi Complaints"
  }

  if (includesAny(text, ["projector", "screen"])) {
    return "Computers, Projectors, Wi-Fi, Student Issues"
  }

  if (includesAny(text, ["computer", "pc", "system", "printer"])) {
    return "Computers, Projectors, Wi-Fi, Student Issues"
  }

  if (includesAny(text, ["ac", "fan", "light", "electric", "leak", "water", "chair", "table", "furniture", "classroom", "lab"])) {
    return "AC / Electrical / Furniture / Classroom"
  }

  if (text.includes("library") && includesAny(text, ["space", "crowd", "seat", "full", "capacity"])) {
    return "Capacity Issues"
  }

  if (includesAny(text, ["transport", "van", "bus", "route", "pick", "drop", "lost"])) {
    return "Lost Items / Route clashes / Pick-drop issues"
  }

  if (text.includes("id") && text.includes("card")) {
    return "ID card issues"
  }

  if (includesAny(text, ["exam schedule", "exam schedules", "course conflict", "schedule conflict", "timetable conflict"])) {
    return "Exam Schedules / Course Conflicts"
  }

  if (includesAny(text, ["course creation", "create course"])) {
    return "Course Creation"
  }

  if (includesAny(text, ["enroll", "enrollment", "enrolment"])) {
    return "Student Enrollment in Courses"
  }

  if (includesAny(text, ["internship", "industrial visit", "student activities", "sisc"])) {
    return "Internships / Industrial visits / Student activities / SISC matters"
  }

  if (includesAny(text, ["id card verification", "guard behavior", "visitor entry", "harassment", "security"])) {
    return "ID card verification / Guard behavior / Visitor entry / Harassment"
  }

  return null
}

const hasKnownLocation = (text) => {
  const hasLibrary = text.includes("library")
  const hasABBlock = /\b(?:ab|academic\s*block|it)[-\s]?(?:1|2|3|4|5|i|ii|iii|iv|v)\b/i.test(text)
  const hasRoom = /\b(room|lab|class|rm|classroom)\s*\d{2,4}\b/i.test(text) ||
    /\b\d{2,4}\s*(room|lab|class|rm|classroom)\b/i.test(text)
  const hasGeneralLocation = /\b(building|block|hostel|cafeteria|canteen|auditorium|parking|gate|office)\b/i.test(text)

  return {
    hasABBlock,
    hasRoom,
    hasAnyLocation: hasLibrary || hasABBlock || hasRoom || hasGeneralLocation,
  }
}

const getComplaintLocationValidation = (value) => {
  const text = normalizeText(value)
  const complaintType = inferAiComplaintTypeFromText(text)
  const { hasABBlock, hasRoom, hasAnyLocation } = hasKnownLocation(text)

  const fallbackPhysicalIssue = includesAny(text, PHYSICAL_ISSUE_KEYWORDS)
  const isLocationRequired = complaintType
    ? LOCATION_REQUIRED_COMPLAINT_TYPES.has(complaintType)
    : fallbackPhysicalIssue

  if (isLocationRequired && !hasAnyLocation) {
    return {
      complaintType,
      locationPolicy: "required",
      message: "Location is required for this complaint type. Example: AB-II Room 303 or Library.",
    }
  }

  if (isLocationRequired && hasABBlock && !hasRoom) {
    return {
      complaintType,
      locationPolicy: "required",
      message: "For AB/IT block complaints, include room number (example: AB-II Room 303).",
    }
  }

  return {
    complaintType,
    locationPolicy: isLocationRequired ? "required" : "optional",
    message: "",
  }
}

module.exports = {
  inferAiComplaintTypeFromText,
  getComplaintLocationValidation,
}
