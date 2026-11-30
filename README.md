# Smart Complaint System with AI-Enabled Automation

An intelligent, full-stack complaint management and resolution platform featuring automated AI classification, priority & urgency detection, department routing, role-based dashboards, and real-time tracking for academic and institutional environments.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Project Architecture](#-project-architecture)
- [Technologies Used](#-technologies-used)
- [Core Features](#-core-features)
- [Prerequisites](#-prerequisites)
- [Project Setup Guide](#-project-setup-guide)
  - [1. AI Service Setup](#1-ai-service-setup)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
- [Running the Complete System](#-running-the-complete-system)
- [Environment Variables Configuration](#-environment-variables-configuration)
- [Default & Seed Credentials](#-default--seed-credentials)
- [Key API Endpoints](#-key-api-endpoints)
- [Troubleshooting](#-troubleshooting)

---

## 🌟 Overview

The **Smart Complaint System with AI-Enabled Automation** streamlines complaint registration, handling, and resolution. When a user submits an issue, the system uses natural language processing and semantic embeddings to classify the complaint into the appropriate department, predict urgency levels, assign it to designated authorities, and notify stakeholders with real-time tracking.

---

## 🏗 Project Architecture

```plaintext
FYP_SmartComplaintSystem/
├── ai-service/              # AI prediction, NLP, and automation microservice (Flask, PyTorch)
│   ├── Dataset/             # Complaint training datasets and historical records
│   ├── Models/              # Saved model checkpoints and embeddings
│   ├── complaintPredict.py  # AI inference server & classification pipeline
│   ├── requirements_flask.txt
│   └── start_ai_server.bat  # Quick launch script (Windows)
├── backend/                 # Node.js + Express REST API server
│   ├── src/                 # Application source code
│   │   ├── controllers/     # Route logic & request controllers
│   │   ├── middleware/      # Auth, RBAC, and security middlewares
│   │   ├── models/          # Mongoose data schemas (Complaint, User, Department, Role)
│   │   ├── routes/          # REST endpoints (auth, complaints, track, admin, etc.)
│   │   └── templates/       # HTML email notification templates
│   ├── seed/                # Database initialization scripts (roles, departments, sample data)
│   ├── create-admin.js      # Admin initialization utility script
│   └── package.json
├── frontend/                # React.js single-page application (Vite)
│   ├── src/
│   │   ├── components/      # Reusable UI components & layouts
│   │   ├── pages/           # Views (Landing, Submit Complaint, Tracking, Dashboards)
│   │   └── services/        # Axios API client integrations
│   ├── package.json
│   └── vite.config.js
└── .env                     # Central backend environment configuration
```

---

## 💻 Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Framer Motion, React Router DOM, React Hook Form, Axios, Lucide Icons, jsPDF |
| **Backend** | Node.js, Express.js, MongoDB (Mongoose), Socket.io, JWT Authentication, Helmet, Rate Limiter, Nodemailer |
| **AI / Machine Learning** | Python 3.10+, Flask, Flask-CORS, PyTorch, Sentence-Transformers, FAISS, Scikit-learn, Pandas, NumPy |
| **Dev & Security** | BCrypt.js, CORS, Dotenv, Cloudinary integration, Nodemailer SMTP |

---

## ✨ Core Features

- **AI-Based Complaint Classification:** Automatically categorizes complaints using semantic similarity models (Sentence-Transformers & FAISS).
- **Smart Urgency & Priority Detection:** Evaluates complaint sentiment and keywords to automatically assign priority (`Low`, `Medium`, `High`, `Urgent`).
- **Auto Department Assignment:** Routes tickets to corresponding departments (IT, Finance, Library, Transport, Maintenance, Academics, Security).
- **Complaint Tracking System:** Real-time tracking portal allowing users to check status and progress using a unique Tracking ID without needing an account.
- **Role-Based Access Control (RBAC):** Distinct interfaces and permission sets for Students/Staff, Department Handlers, and System Administrators.
- **Admin & Department Dashboards:** Filter complaints, reassign departments, update statuses (`Pending`, `In Progress`, `Resolved`, `Rejected`), and view performance metrics.
- **Automated Notifications:** Sends automated email alerts upon complaint submission and status updates.
- **Analytics & PDF Export:** Comprehensive visual metrics and downloadable status reports.
- **Responsive Modern UI:** Modern design with smooth animations and accessibility.

---

## 📋 Prerequisites

Ensure you have the following installed on your machine:

- **Node.js**: `v18.x` or `v20.x` ([Download Node.js](https://nodejs.org/))
- **npm**: `v9.x` or higher
- **Python**: `3.10.x` or `3.11.x` ([Download Python](https://www.python.org/))
- **MongoDB**: Active MongoDB Atlas connection URI or local MongoDB Community Server
- **Git**: ([Download Git](https://git-scm.com/))

---

## 🚀 Project Setup Guide

Follow the step-by-step instructions below to run each service. Open the project root folder in **Visual Studio Code**.

### 1. AI-Service Setup

The AI service handles complaint classification, urgency detection, and automated routing via Flask.

#### Step 1: Open a terminal and navigate to the `ai-service` directory
```bash
cd ai-service
```

#### Step 2: Create a Python virtual environment
```bash
python -m venv venv
```

#### Step 3: Activate the virtual environment
- **Windows (Command Prompt):**
  ```cmd
  venv\Scripts\activate.bat
  ```
- **Windows (PowerShell):**
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
  *(If script execution is disabled, run `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process` first)*
- **macOS / Linux:**
  ```bash
  source venv/bin/activate
  ```

#### Step 4: Install required dependencies
```bash
pip install -r requirements_flask.txt
```

#### Step 5: Start the AI Service
```bash
python complaintPredict.py --server
```
> The AI server will start and listen on **`http://localhost:8000`** (Health check endpoint: `http://localhost:8000/health`).  
> *Keep this terminal running.*

---

### 2. Backend Setup

The backend handles the REST API, MongoDB connection, authentication, role-based workflows, and notification services.

#### Step 1: Open a new terminal and navigate to the `backend` directory
```bash
cd backend
```

#### Step 2: Install dependencies
```bash
npm install
```

#### Step 3: Configure Environment Variables
Copy the template [.env.example](file:///d:/FYP_SmartComplaintSystem/.env.example) to `.env` in the root folder:
```bash
# Windows (cmd / powershell)
copy .env.example .env

# macOS / Linux
cp .env.example .env
```
Fill in your MongoDB connection string and relevant credentials. The `.env` file is excluded from Git to keep your credentials secure.

#### Step 4: (Optional) Seed the Database / Create Admin
To populate departments, roles, and default users:
```bash
npm run seed
```
To create a dedicated administrator account:
```bash
npm run create-admin
```

#### Step 5: Start the Backend Server
```bash
npm run dev
```
> The backend server will start with Nodemon on **`http://localhost:5000`**.  
> *Keep this terminal running.*

---

### 3. Frontend Setup

The frontend provides the client-facing complaint registration portal, public tracking page, and administrative dashboards.

#### Step 1: Open a new terminal and navigate to the `frontend` directory
```bash
cd frontend
```

#### Step 2: Install dependencies
```bash
npm install
```

#### Step 3: Configure Frontend Environment Variables
Check or create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

#### Step 4: Start the Frontend Development Server
```bash
npm run dev
```
> The React development server will start on **`http://localhost:5173`**.  
> Open this URL in your web browser to access the application.

---

## ⚡ Running the Complete System

To run the entire system concurrently, ensure all three terminals are active:

| Service | Directory | Port | Command | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **AI Service** | `ai-service/` | `8000` | `python complaintPredict.py --server` | Natural language processing, department prediction & urgency scoring |
| **Backend API** | `backend/` | `5000` | `npm run dev` | Business logic, authentication, MongoDB transactions, email alerts |
| **Frontend UI** | `frontend/` | `5173` | `npm run dev` | User interface, submission forms, dashboards, and tracking |

---

## ⚙️ Environment Variables Configuration

A template file [.env.example](file:///d:/FYP_SmartComplaintSystem/.env.example) is provided in the repository with placeholder values. Duplicate it as `.env` before running the backend:

```bash
copy .env.example .env
```

### Root `.env.example` Reference:

```env
# Database Configuration (MongoDB Atlas or Local MongoDB)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority

# Server Configuration
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# JWT Authentication
JWT_SECRET=your_jwt_super_secret_key_minimum_32_characters_long

# Email Service Configuration (Gmail SMTP or Custom SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@example.com
SMTP_PASS=your_16_character_app_password
SMTP_FROM=your_email@example.com

# AI Service Configuration (Flask Microservice)
AI_SERVICE_URL=http://localhost:8000

# Abstract API Key (Used for university email domain and MX validation)
ABSTRACTAPI_KEY=your_abstractapi_key_here

# Redis Configuration (Optional - Session store and caching)
REDIS_URL=redis://localhost:6379

# File & Attachment Upload Settings
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads

# Security & CORS Settings
BCRYPT_ROUNDS=12
SESSION_SECRET=your_session_secret_passphrase_here
CORS_ORIGIN=http://localhost:5173

# Logging & Debugging
LOG_LEVEL=debug
ENABLE_LOGGING=true

# Cloudinary Storage Configuration (Optional - Cloud image hosting for complaint attachments)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### Frontend `frontend/.env.example` Reference:

```env
# Backend API Base URL
VITE_API_URL=http://localhost:5000/api
```

---

## 🔑 Default & Seed Credentials

When using the seeded database or `create-admin` script, use the following credentials to test role-based dashboards:

### System Administrator
- **Login URL:** `/admin-login` or `/login`
- **Email:** `sscs.admin@iba-suk.edu.pk`
- **Password:** `admin123` (or `12345` for demo mode)
- **Role:** Administrator (Full system privileges)

### Department Officer (Example: Library)
- **Login URL:** `/department-login` or `/login`
- **Email:** `sscs.library@iba-suk.edu.pk`
- **Password:** `12345`
- **Department:** Library

---

## 🌐 Key API Endpoints

### Authentication
- `POST /api/auth/login` - User and department login
- `POST /api/auth/admin-login` - Admin login

### Complaints
- `POST /api/complaints` - Submit a new complaint (triggers AI classification)
- `GET /api/complaints` - List complaints (filtered by role/department)
- `GET /api/complaints/:id` - Fetch complaint details
- `PUT /api/complaints/:id/status` - Update status and resolution notes

### Public Tracking
- `GET /api/track/track/:trackingId` - Public lookup by unique Tracking ID

### Departments & Analytics
- `GET /api/departments` - List all active departments
- `GET /api/public-metrics` - Public dashboard metrics and resolution statistics

### AI Microservice
- `GET http://localhost:8000/health` - AI service health check
- `POST http://localhost:8000/predict` - Text classification & urgency estimation

---

## 🔧 Troubleshooting

### 1. Python Virtual Environment Execution Policy (PowerShell)
If PowerShell blocks virtual environment activation:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
.\venv\Scripts\Activate.ps1
```

### 2. MongoDB Connection Issues
- Confirm your IP address is whitelisted in MongoDB Atlas under **Network Access** (`0.0.0.0/0` for development).
- Ensure `MONGODB_URI` in `.env` contains valid database credentials and the correct database name (`onlinecomplaintsystem`).

### 3. AI Service Dependencies on Windows
If `faiss-cpu` or `torch` fails during installation:
- Ensure you are using Python 3.10 or 3.11 (64-bit).
- Upgrade pip before installation: `python -m pip install --upgrade pip`.

### 4. CORS Issues
- Verify that `FRONTEND_URL` in `.env` matches your Vite development server URL (`http://localhost:5173`).
- Verify that `VITE_API_URL` in `frontend/.env` points to `http://localhost:5000/api`.
