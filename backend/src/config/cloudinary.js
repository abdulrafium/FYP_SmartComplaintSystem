const fs = require("fs")
const path = require("path")
const multer = require("multer")
const cloudinary = require("cloudinary").v2
const { CloudinaryStorage } = require("multer-storage-cloudinary")

const cloudName = process.env.CLOUDINARY_CLOUD_NAME
const apiKey = process.env.CLOUDINARY_API_KEY
const apiSecret = process.env.CLOUDINARY_API_SECRET

const hasCloudinaryCredentials = Boolean(cloudName && apiKey && apiSecret)

if (hasCloudinaryCredentials) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  })
}

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.has(file.mimetype)) {
    cb(null, true)
    return
  }

  cb(new Error("Invalid file type. Allowed types: JPG, PNG, WEBP, PDF"), false)
}

let storage

if (hasCloudinaryCredentials) {
  storage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
      const params = {
        folder: process.env.CLOUDINARY_FOLDER || "smart-complaints",
        resource_type: "auto",
        public_id: `complaint-${Date.now()}-${Math.round(Math.random() * 1e9)}`,
      }

      if (file.mimetype === "application/pdf") {
        params.format = "pdf"
      }

      return params
    },
  })
} else {
  const localUploadDir = path.resolve(__dirname, "../../uploads/complaints")

  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      fs.mkdirSync(localUploadDir, { recursive: true })
      cb(null, localUploadDir)
    },
    filename: (req, file, cb) => {
      const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_")
      cb(null, `${Date.now()}-${sanitizedName}`)
    },
  })
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE_BYTES) || 10 * 1024 * 1024,
  },
})

module.exports = {
  cloudinary,
  upload,
  hasCloudinaryCredentials,
}