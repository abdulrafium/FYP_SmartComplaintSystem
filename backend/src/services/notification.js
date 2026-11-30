const nodemailer = require("nodemailer")
const AIAnalysis = require("../models/AIAnalysis")

class NotificationService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })

    // Verify transporter configuration
    this.transporter.verify((error, success) => {
      if (error) {
        console.error("❌ Email transporter configuration error:", error)
      } else {
        console.log("✅ Email server is ready to send messages")
        console.log(`📧 Sender email: ${process.env.SMTP_USER}`)
      }
    })
  }

  getFrontendBaseUrl() {
    return (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "")
  }

  escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;")
  }

  formatDateTime(value) {
    const date = value ? new Date(value) : new Date()
    return date.toLocaleString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  formatRole(role) {
    const normalized = String(role || "").trim().toLowerCase()
    if (!normalized) return "N/A"
    if (normalized === "staff") return "Staff / Faculty"
    return normalized.charAt(0).toUpperCase() + normalized.slice(1)
  }

  formatUrgency(urgency) {
    const normalized = String(urgency || "medium").trim().toUpperCase()
    return normalized || "MEDIUM"
  }

  formatConfidence(confidence) {
    if (typeof confidence !== "number" || Number.isNaN(confidence)) {
      return "N/A"
    }
    const ratio = confidence > 1 ? confidence / 100 : confidence
    return `${Math.round(ratio * 100)}%`
  }

  normalizeStatus(status) {
    const input = String(status || "").trim().toLowerCase()
    if (!input) return "Updated"
    if (input === "in_progress" || input === "in progress") return "In Progress"
    return input.charAt(0).toUpperCase() + input.slice(1)
  }

  sanitizeRemarks(remarks) {
    const cleaned = String(remarks || "")
      .replace(/\n\n---\nThank you for using our AI-based intelligent Smart Complaint System\./g, "")
      .trim()
    return cleaned
  }

  formatMultilineText(value) {
    return this.escapeHtml(value).replace(/\n/g, "<br />")
  }

  buildInfoItem(label, value) {
    return `
      <div class="info-item">
        <div class="info-label">${this.escapeHtml(label)}</div>
        <div class="info-value">${this.escapeHtml(value)}</div>
      </div>`
  }

  buildComplainantDetails(complaint) {
    const baseRows = [
      this.buildInfoItem("Name", complaint.complainant?.fullName || "N/A"),
      this.buildInfoItem("Email", complaint.complainant?.email || "N/A"),
      this.buildInfoItem("Role", this.formatRole(complaint.complainant?.role)),
    ]

    if (complaint.complainant?.role === "student") {
      baseRows.push(this.buildInfoItem("CMS ID", complaint.complainant?.cmsId || "N/A"))
      baseRows.push(this.buildInfoItem("Semester", complaint.complainant?.semester || "N/A"))
      baseRows.push(this.buildInfoItem("Year", complaint.complainant?.year || "N/A"))
    }

    if (complaint.complainant?.role === "staff") {
      baseRows.push(this.buildInfoItem("Department", complaint.complainant?.department || "N/A"))
      baseRows.push(this.buildInfoItem("Designation", complaint.complainant?.designation || "N/A"))
    }

    return baseRows.join("\n")
  }

  buildEmailShell({ preheader, title, subtitle, badgeHtml, bodyHtml }) {
    const supportEmail = this.escapeHtml(process.env.SMTP_FROM || process.env.SMTP_USER || "support@iba-suk.edu.pk")
    const universityWebsite = "https://www.iba-suk.edu.pk/"
    const universityAddress = "Airport Road, Sukkur, Sindh, Pakistan"
    const currentYear = new Date().getFullYear()

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${this.escapeHtml(title)}</title>
        <style>
          body {
            margin: 0;
            padding: 0;
            font-family: Segoe UI, Tahoma, Arial, sans-serif;
            background: linear-gradient(135deg, #eef3f8 0%, #f6f9fc 100%);
            color: #334155;
          }
          .preheader {
            display: none !important;
            visibility: hidden;
            opacity: 0;
            height: 0;
            width: 0;
            overflow: hidden;
          }
          .container {
            width: 100%;
            padding: 10px 10px 18px;
            box-sizing: border-box;
          }
          .card {
            max-width: 700px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #d9e2ec;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 20px 44px rgba(46, 66, 86, 0.14);
          }
          .header {
            background-color: #2e4256;
            background-image: linear-gradient(135deg, #2e4256 0%, #4d6175 55%, #6d8196 100%);
            color: #ffffff;
            padding: 22px 24px 18px;
          }
          .brand-block {
            margin-bottom: 10px;
            padding: 10px 12px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.12);
            border: 1px solid rgba(255, 255, 255, 0.18);
          }
          .brand-title {
            font-size: 18px;
            line-height: 1.35;
            font-weight: 800;
            letter-spacing: 0.01em;
          }
          .brand-subtitle {
            font-size: 12px;
            line-height: 1.55;
            margin-top: 2px;
            color: rgba(255, 255, 255, 0.92);
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
            line-height: 1.3;
          }
          .header p {
            margin: 8px 0 0;
            font-size: 14px;
            color: rgba(255, 255, 255, 0.9);
          }
          .badge {
            display: inline-block;
            margin-top: 14px;
            padding: 7px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            background: rgba(255, 255, 255, 0.18);
            border: 1px solid rgba(255, 255, 255, 0.24);
          }
          .content {
            padding: 22px 24px;
          }
          .intro {
            margin: 0 0 16px;
            font-size: 15px;
            line-height: 1.7;
          }
          .track-card {
            border: 1px solid #dbe5ef;
            border-radius: 16px;
            background: linear-gradient(180deg, #f8fbfe 0%, #edf3f8 100%);
            padding: 16px;
            margin: 0 0 18px;
          }
          .track-row {
            display: table;
            width: 100%;
          }
          .track-item {
            display: table-cell;
            width: 50%;
            padding: 2px 0;
          }
          .track-label {
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #64748b;
            margin-bottom: 6px;
          }
          .track-value {
            font-size: 15px;
            font-weight: 700;
            color: #2e4256;
            word-break: break-word;
          }
          .section-title {
            margin: 18px 0 10px;
            font-size: 14px;
            font-weight: 800;
            color: #4d6175;
            letter-spacing: 0.03em;
            text-transform: uppercase;
          }
          .info-grid {
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            overflow: hidden;
            background: #ffffff;
          }
          .info-item {
            padding: 10px 12px;
            border-top: 1px solid #edf2f7;
          }
          .info-item:first-child {
            border-top: none;
          }
          .info-label {
            font-size: 11px;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            margin-bottom: 4px;
          }
          .info-value {
            font-size: 14px;
            color: #334155;
            font-weight: 600;
            word-break: break-word;
          }
          .description-box {
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            background: #f8fafc;
            padding: 14px;
            font-size: 14px;
            line-height: 1.7;
            color: #1f2937;
            white-space: pre-wrap;
          }
          .remarks-box {
            border-radius: 14px;
            border: 1px solid #dbe6f1;
            background: #f8fafc;
            padding: 14px;
            font-size: 14px;
            line-height: 1.7;
            color: #1f2937;
            white-space: pre-wrap;
          }
          .button {
            display: inline-block;
            margin-top: 16px;
            text-decoration: none;
            color: #ffffff !important;
            background-color: #4d6175;
            background-image: linear-gradient(135deg, #4d6175 0%, #6d8196 100%);
            border-radius: 12px;
            padding: 11px 18px;
            font-weight: 700;
            font-size: 14px;
          }
          .footer {
            border-top: 1px solid #dbe5ef;
            background: linear-gradient(180deg, #f8fafc 0%, #eef3f8 100%);
            padding: 20px 24px;
            font-size: 12px;
            color: #5f7387;
            line-height: 1.7;
          }
          .footer-brand {
            font-size: 15px;
            font-weight: 800;
            color: #2e4256;
            margin-bottom: 4px;
          }
          .footer-subline {
            color: #4d6175;
            font-weight: 600;
            margin-bottom: 5px;
          }
          .footer-address {
            font-size: 12px;
            color: #5f7387;
            margin-bottom: 5px;
          }
          .footer-link {
            color: #4d6175 !important;
            text-decoration: none;
            font-weight: 700;
          }
          .footer-support {
            margin-top: 8px;
            padding-top: 8px;
            border-top: 1px solid #dbe5ef;
          }
          .urgency {
            display: inline-block;
            border-radius: 999px;
            padding: 4px 10px;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            border: 1px solid #cbd5e1;
            background: #eef3f8;
            color: #334155;
          }
          @media only screen and (max-width: 640px) {
            .header,
            .content,
            .footer {
              padding-left: 16px;
              padding-right: 16px;
            }
            .track-item {
              display: block;
              width: 100%;
              padding-bottom: 10px;
            }
          }
        </style>
      </head>
      <body style="margin: 0; padding: 0; font-family: Segoe UI, Tahoma, Arial, sans-serif; background-color: #eef3f8; color: #334155;">
        <span class="preheader">${this.escapeHtml(preheader)}</span>
        <div class="container" style="width: 100%; padding: 10px 10px 18px; box-sizing: border-box;">
          <div class="card" style="max-width: 700px; margin: 0 auto; background: #ffffff; border: 1px solid #d9e2ec; border-radius: 20px; overflow: hidden;">
            <div class="header" style="background-color: #2e4256; background-image: linear-gradient(135deg, #2e4256 0%, #4d6175 55%, #6d8196 100%); color: #ffffff; padding: 22px 24px 18px;">
              <div class="brand-block" style="margin-bottom: 10px; padding: 10px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.12); border: 1px solid rgba(255, 255, 255, 0.18);">
                <div class="brand-title" style="font-size: 18px; line-height: 1.35; font-weight: 800; letter-spacing: 0.01em;">Sukkur IBA University</div>
                <div class="brand-subtitle" style="font-size: 12px; line-height: 1.55; margin-top: 2px; color: rgba(255, 255, 255, 0.92);">Smart Complaint System With AI-Enabled Automation</div>
              </div>
              <h1 style="margin: 0; font-size: 24px; line-height: 1.3; color: #ffffff;">${this.escapeHtml(title)}</h1>
              <p style="margin: 8px 0 0; font-size: 14px; color: rgba(255, 255, 255, 0.92);">${this.escapeHtml(subtitle)}</p>
              ${badgeHtml || ""}
            </div>
            <div class="content" style="padding: 22px 24px;">
              ${bodyHtml}
            </div>
            <div class="footer" style="border-top: 1px solid #dbe5ef; background: #f7fafc; padding: 20px 24px; font-size: 12px; color: #5f7387; line-height: 1.7;">
              <div class="footer-brand">Sukkur IBA University</div>
              <div class="footer-subline">Smart Complaint System With AI-Enabled Automation</div>
              <div class="footer-address">${this.escapeHtml(universityAddress)}</div>
              <div><a class="footer-link" href="${universityWebsite}" target="_blank" rel="noopener noreferrer">${this.escapeHtml(universityWebsite)}</a></div>
              <div class="footer-support">Need support? Contact: ${supportEmail}</div>
              <div style="margin-top: 6px;">&copy; ${currentYear} Sukkur IBA University. All rights reserved.</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `
  }

  buildComplaintDetailsSection({ complaint, departmentName, assignedRoleName, urgency }) {
    const infoRows = [
      this.buildInfoItem("Submitted On", this.formatDateTime(complaint.createdAt)),
      this.buildInfoItem("Department", departmentName || "To be determined"),
      this.buildInfoItem("Assigned Role", assignedRoleName || "Manual review required"),
      this.buildInfoItem("Urgency", this.formatUrgency(urgency)),
    ]

    return `
      <div class="section-title">Complaint Details</div>
      <div class="info-grid">
        ${infoRows.join("\n")}
      </div>

      <div class="section-title">Complainant</div>
      <div class="info-grid">
        ${this.buildComplainantDetails(complaint)}
      </div>

      <div class="section-title">Description</div>
      <div class="description-box">${this.formatMultilineText(complaint.description || "No description provided")}</div>
    `
  }

  buildTrackingBlock(complaint) {
    const trackingId = complaint.trackingId || "N/A"
    const safeTrackingId = this.escapeHtml(trackingId)

    return `
      <div class="track-card">
        <div class="track-row">
          <div class="track-item">
            <div class="track-label">Tracking ID</div>
            <div class="track-value">${safeTrackingId}</div>
          </div>
          <div class="track-item">
            <div class="track-label">Complaint Number</div>
            <div class="track-value">${this.escapeHtml(complaint.complaintNo || "Pending")}</div>
          </div>
        </div>
      </div>
    `
  }

  buildConfirmationEmail({ complaint, departmentName, assignedRoleName }) {
    const detailsSection = this.buildComplaintDetailsSection({
      complaint,
      departmentName,
      assignedRoleName,
      urgency: complaint.classification?.urgency,
    })

    const bodyHtml = `
      <p class="intro">Dear ${this.escapeHtml(complaint.complainant?.fullName || "Complainant")},</p>
      <p class="intro">Your complaint has been received successfully. Our system has recorded your request and started routing it to the relevant department.</p>
      ${this.buildTrackingBlock(complaint)}
      ${detailsSection}
    `

    return this.buildEmailShell({
      preheader: `Complaint submitted successfully - ${complaint.trackingId}`,
      title: "Complaint Submitted Successfully",
      subtitle: "Thank you for reporting your concern. We will keep you updated by email.",
      badgeHtml: '<span class="badge">Complaint Received</span>',
      bodyHtml,
    })
  }

  buildStatusEmail({ complaint, statusLabel, remarks, departmentName, assignedRoleName, urgency, confidence }) {
    const normalized = this.normalizeStatus(statusLabel)
    const isResolved = normalized === "Resolved"
    const isRejected = normalized === "Rejected"

    const badge = isResolved
      ? '<span class="badge" style="background: rgba(15, 118, 110, 0.2); border-color: rgba(15, 118, 110, 0.35);">Status: Resolved</span>'
      : isRejected
      ? '<span class="badge" style="background: rgba(185, 28, 28, 0.2); border-color: rgba(185, 28, 28, 0.35);">Status: Rejected</span>'
      : `<span class="badge">Status: ${this.escapeHtml(normalized)}</span>`

    const statusHeadline = isResolved
      ? "Your complaint has been resolved"
      : isRejected
      ? "Your complaint has been reviewed and rejected"
      : `Your complaint status is now ${normalized}`

    const fallbackRemarks = isResolved
      ? "The department has completed the required action."
      : isRejected
      ? "The department could not process this complaint in its current form."
      : "The department updated your complaint status."

    const cleanRemarks = this.sanitizeRemarks(remarks) || fallbackRemarks

    const detailsSection = this.buildComplaintDetailsSection({
      complaint,
      departmentName,
      assignedRoleName,
      urgency,
    })

    const bodyHtml = `
      <p class="intro">Dear ${this.escapeHtml(complaint.complainant?.fullName || "Complainant")},</p>
      <p class="intro">${this.escapeHtml(statusHeadline)}</p>
      ${this.buildTrackingBlock(complaint)}

      <div class="section-title">Department Remarks</div>
      <div class="remarks-box">${this.formatMultilineText(cleanRemarks)}</div>

      ${detailsSection}
    `

    return this.buildEmailShell({
      preheader: `Complaint ${normalized} - ${complaint.trackingId}`,
      title: `Complaint ${normalized}`,
      subtitle: "An update has been posted by the responsible department.",
      badgeHtml: badge,
      bodyHtml,
    })
  }

  async sendComplaintConfirmation(complaint, department, role) {
    try {
      const htmlTemplate = this.buildConfirmationEmail({
        complaint,
        departmentName: department?.name || complaint.departmentName || "To be determined",
        assignedRoleName: role?.name || complaint.assignedRoleName || "Manual review required",
      })

      const mailOptions = {
        from: {
          name: "Smart Complaint System - Sukkur IBA University",
          address: process.env.SMTP_FROM || process.env.SMTP_USER,
        },
        to: complaint.complainant.email,
        subject: `Complaint Received - ${complaint.trackingId}`,
        html: htmlTemplate,
      }

      console.log(`📧 Attempting to send email to: ${complaint.complainant.email}`)
      console.log(`📤 From: ${mailOptions.from.address}`)

      const info = await this.transporter.sendMail(mailOptions)
      console.log(`✅ Confirmation email sent successfully!`)
      console.log(`📧 Message ID: ${info.messageId}`)
      console.log(`📬 Email sent to: ${complaint.complainant.email}`)
      return true
    } catch (error) {
      console.error("❌ Send confirmation email error:", error.message)
      console.error("Full error:", error)
      // Don't throw error - email failure shouldn't stop complaint submission
      return false
    }
  }

  async sendStatusUpdate(complaint, newStatus) {
    try {
      const normalizedStatus = this.normalizeStatus(newStatus)
      const aiAnalysis = await AIAnalysis.findOne({ complaintId: complaint._id })
      const html = this.buildStatusEmail({
        complaint,
        statusLabel: normalizedStatus,
        remarks: complaint.resolution?.description || "",
        departmentName: aiAnalysis?.department || complaint.departmentName || "N/A",
        assignedRoleName: aiAnalysis?.assignedRole || complaint.assignedRoleName || "N/A",
        urgency: aiAnalysis?.urgency || complaint.classification?.urgency,
        confidence: aiAnalysis?.confidence || complaint.classification?.confidence,
      })

      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: complaint.complainant.email,
        subject: `Complaint Status Updated - ${complaint.trackingId}`,
        html,
      }

      await this.transporter.sendMail(mailOptions)
      console.log(`Status update email sent to ${complaint.complainant.email}`)
    } catch (error) {
      console.error("Send status update email error:", error)
      throw error
    }
  }

  async sendStatusUpdateWithRemarks(complaint, newStatus, remarks) {
    try {
      const aiAnalysis = await AIAnalysis.findOne({ complaintId: complaint._id })
      const normalizedStatus = this.normalizeStatus(newStatus)
      const subject = `Complaint ${normalizedStatus} - ${complaint.trackingId}`
      const htmlTemplate = this.buildStatusEmail({
        complaint,
        statusLabel: normalizedStatus,
        remarks,
        departmentName: aiAnalysis?.department || complaint.departmentName || "N/A",
        assignedRoleName: aiAnalysis?.assignedRole || complaint.assignedRoleName || "N/A",
        urgency: aiAnalysis?.urgency || complaint.classification?.urgency,
        confidence: aiAnalysis?.confidence || complaint.classification?.confidence,
      })

      const mailOptions = {
        from: {
          name: "Smart Complaint System - Sukkur IBA University",
          address: process.env.SMTP_FROM || process.env.SMTP_USER,
        },
        to: complaint.complainant.email,
        subject,
        html: htmlTemplate,
      }

      console.log(`📧 Attempting to send ${newStatus} email to: ${complaint.complainant.email}`)
      
      const info = await this.transporter.sendMail(mailOptions)
      console.log(`✅ ${newStatus} email sent successfully!`)
      console.log(`📧 Message ID: ${info.messageId}`)
      return true
    } catch (error) {
      console.error(`❌ Send ${newStatus} email error:`, error.message)
      console.error("Full error:", error)
      return false
    }
  }

  async sendDepartmentPasswordUpdate({ name, email, role, department, password }) {
    try {
      const safeName = this.escapeHtml(name || "User")
      const safeRole = this.escapeHtml(role || "N/A")
      const safeDepartment = this.escapeHtml(department || "N/A")
      const safePassword = this.escapeHtml(password || "")

      const htmlTemplate = this.buildEmailShell({
        preheader: "Department account password updated",
        title: "Department Account Password Updated",
        subtitle: "Your account password has been reset by the admin.",
        badgeHtml: '<span class="badge">Credentials Updated</span>',
        bodyHtml: `
          <p class="intro">Dear ${safeName},</p>
          <p class="intro">Your department account password has been updated successfully.</p>

          <div class="section-title">Account Details</div>
          <div class="info-grid">
            ${this.buildInfoItem("Full Name", name || "N/A")}
            ${this.buildInfoItem("Role", role || "N/A")}
            ${this.buildInfoItem("Department", department || "N/A")}
            ${this.buildInfoItem("Email", email || "N/A")}
            ${this.buildInfoItem("New Password", password || "")}
          </div>

          <div class="section-title">Note</div>
          <div class="remarks-box">
            Please update your password from your dashboard after login for better security.
          </div>
        `,
      })

      const mailOptions = {
        from: {
          name: "Smart Complaint System - Sukkur IBA University",
          address: process.env.SMTP_FROM || process.env.SMTP_USER,
        },
        to: email,
        subject: "Department Account Password Updated",
        html: htmlTemplate,
      }

      console.log(`📧 Attempting to send password update email to: ${email}`)
      const info = await this.transporter.sendMail(mailOptions)
      console.log("✅ Password update email sent successfully")
      console.log(`📧 Message ID: ${info.messageId}`)
      return true
    } catch (error) {
      console.error("❌ Send department password update email error:", error.message)
      console.error("Full error:", error)
      return false
    }
  }

  async testConnection() {
    try {
      await this.transporter.verify()
      return true
    } catch (error) {
      console.error("Email service connection test failed:", error)
      return false
    }
  }
}

module.exports = new NotificationService()
