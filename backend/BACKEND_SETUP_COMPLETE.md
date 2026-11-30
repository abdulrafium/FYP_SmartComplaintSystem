# Backend Setup Complete! 🎉

## What Has Been Done:

### ✅ MongoDB Configuration
- **Database:** `onlinecomplaintsystem`
- **Collection:** `complaints`
- **Connection URI:** Updated in `.env` with database name

### ✅ Backend Files Updated:

1. **`backend/src/models/Complaint.js`**
   - Added `complaintNo` field
   - Added `departmentName`, `categoryName`, `assignedRoleName` fields for easier querying

2. **`backend/src/routes/track.js`**
   - Updated to return data in frontend format
   - Maps MongoDB fields to frontend structure

3. **`backend/src/index.js`**
   - Updated MongoDB connection string with database name
   - Removed deprecated mongoose options

4. **`.env`**
   - Updated MONGODB_URI to include database name: `/onlinecomplaintsystem`

### ✅ Frontend Files Updated:

1. **`frontend/src/services/api.js`**
   - Updated endpoint from `/complaints/track/` to `/track/track/`

2. **`frontend/src/pages/TrackComplaint.jsx`**
   - Removed dummy data check
   - Now uses real API for all tracking requests

3. **`frontend/.env`** (New file)
   - Created with `VITE_API_URL=http://localhost:5000/api`

### ✅ New Files Created:

1. **`backend/MONGODB_DUMMY_DATA.json`**
   - Contains the exact data structure to insert into MongoDB

2. **`backend/SETUP_MONGODB.md`**
   - Step-by-step setup instructions

3. **`backend/test-track-api.js`**
   - Test script to verify MongoDB connection and data

---

## Next Steps:

### 1. Insert Dummy Data to MongoDB Atlas

Go to: https://cloud.mongodb.com/

1. Select cluster: **hospital-cluster**
2. Click "Browse Collections"
3. Database: **onlinecomplaintsystem**
4. Collection: **complaints**
5. Click "INSERT DOCUMENT"
6. Switch to JSON view
7. Paste content from `backend/MONGODB_DUMMY_DATA.json`
8. Click Insert

### 2. Test Backend Connection (Optional)

```bash
cd D:\FYP_SmartComplaintSystem\FYP\backend
node test-track-api.js
```

This will verify:
- MongoDB connection works
- Dummy data exists
- Data can be queried

### 3. Start Backend Server

```bash
cd D:\FYP_SmartComplaintSystem\FYP\backend
npm install
npm start
```

Expected output:
```
Connecting to MongoDB Atlas...
✅ Connected to MongoDB Atlas successfully
🚀 Server running on port 5000
```

### 4. Start Frontend Server

Open a new terminal:

```bash
cd D:\FYP_SmartComplaintSystem\FYP\frontend
npm install
npm run dev
```

Expected output:
```
VITE v5.x.x ready in xxx ms
➜ Local: http://localhost:5173/
```

### 5. Test the Tracking Feature

1. Open browser: http://localhost:5173/track
2. Enter: **SSCS-20250915-222240**
3. Click "Track Complaint"
4. You should see the complaint fetched from MongoDB! 🎉

---

## API Endpoint Details:

### Track Complaint
```
GET http://localhost:5000/api/track/track/:trackingId
```

**Example Request:**
```bash
curl http://localhost:5000/api/track/track/SSCS-20250915-222240
```

**Example Response:**
```json
{
  "complaintNo": "#12345",
  "trackingId": "SSCS-20250915-222240",
  "name": "Ahmad Ali",
  "cmsId": "CMS-123456",
  "semester": "Fall 2024",
  "year": "3rd Year",
  "description": "Internet is too slow in Library. Please resolve as soon as possible",
  "department": "Library",
  "category": "Wi-Fi Complaints",
  "assignedRole": "IT Assistant – AB-IV (Mr. Jawad)",
  "urgency": "high",
  "status": "in_progress",
  "submittedDate": "2024-09-15T22:22:40.000Z",
  "remarks": "",
  "timeline": [...],
  "attachments": []
}
```

---

## Troubleshooting:

### Backend won't start:
```bash
# Check if port 5000 is in use
netstat -ano | findstr :5000

# Kill the process if needed (use PID from above)
taskkill /PID <PID> /F
```

### MongoDB connection fails:
1. Check MongoDB Atlas IP Whitelist
   - Add `0.0.0.0/0` for testing (allow all IPs)
2. Verify password in connection string (`admin@123` is encoded as `admin%40123`)
3. Check database name in URI: `/onlinecomplaintsystem`

### Frontend API errors:
1. Verify backend is running on port 5000
2. Check `frontend/.env` has `VITE_API_URL=http://localhost:5000/api`
3. Restart frontend dev server after changing `.env`
4. Check browser console for CORS errors

### Tracking ID not found:
1. Verify document exists in MongoDB Atlas
2. Check `trackingId` field is exactly: `SSCS-20250915-222240`
3. Check backend logs for query errors

---

## Environment Variables Summary:

### Backend `.env`:
```env
MONGODB_URI=mongodb+srv://admin:admin%40123@hospital-cluster.vg3n0mz.mongodb.net/onlinecomplaintsystem?retryWrites=true&w=majority&appName=hospital-cluster
PORT=5000
FRONTEND_URL=http://localhost:5173
JWT_SECRET=your-jwt-secret
```

### Frontend `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Success Indicators:

✅ Backend console shows: "Connected to MongoDB Atlas successfully"
✅ Frontend loads without errors
✅ Tracking page displays the search form
✅ Entering SSCS-20250915-222240 shows complaint details
✅ All sections display correct data from MongoDB

---

**You're all set! 🚀**

If you encounter any issues, check the troubleshooting section or review the logs in both backend and frontend terminals.
