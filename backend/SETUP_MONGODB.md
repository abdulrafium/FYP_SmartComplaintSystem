# MongoDB Atlas Setup Guide

## Step 1: Insert Dummy Data Manually

1. Go to MongoDB Atlas: https://cloud.mongodb.com/
2. Login with your credentials
3. Click on your cluster: **hospital-cluster**
4. Click **"Browse Collections"**
5. Select database: **onlinecomplaintsystem**
6. Select or create collection: **complaints**
7. Click **"INSERT DOCUMENT"**
8. Switch to **JSON view** (toggle at top)
9. Copy and paste the content from `MONGODB_DUMMY_DATA.json`
10. Click **"Insert"**

## Step 2: Backend Configuration

### ✅ Already Done:
- `.env` file updated with correct MongoDB URI including database name
- `Complaint.js` model updated with new fields: `complaintNo`, `departmentName`, `categoryName`, `assignedRoleName`
- `track.js` route updated to return data in frontend format
- `index.js` already has track route registered

### Backend Port Configuration:
The backend runs on port **5000** (as per `.env` PORT=5000)

## Step 3: Frontend Configuration

### ✅ Already Done:
- `api.js` updated to call `/track/track/:trackingId`

### Update Frontend API URL:
Create or update `FYP/frontend/.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

## Step 4: Start the Servers

### Terminal 1 - Backend:
```bash
cd D:\FYP_SmartComplaintSystem\FYP\backend
npm install
npm start
# or for development with auto-reload:
npm run dev
```

The backend should start on: **http://localhost:5000**

### Terminal 2 - Frontend:
```bash
cd D:\FYP_SmartComplaintSystem\FYP\frontend
npm install
npm run dev
```

The frontend should start on: **http://localhost:5173**

## Step 5: Test the Tracking Feature

1. Open browser: http://localhost:5173/track
2. Enter tracking ID: **SSCS-20250915-222240**
3. Click "Track Complaint"
4. You should see the complaint details fetched from MongoDB!

## API Endpoints

### Track Complaint:
```
GET http://localhost:5000/api/track/track/:trackingId
```

Example:
```
GET http://localhost:5000/api/track/track/SSCS-20250915-222240
```

Response format:
```json
{
  "complaintNo": "#12345",
  "trackingId": "SSCS-20250915-222240",
  "name": "Ahmad Ali",
  "cmsId": "CMS-123456",
  "semester": "Fall 2024",
  "year": "3rd Year",
  "description": "Internet is too slow in Library...",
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

## Troubleshooting

### If you get connection errors:
1. Check MongoDB Atlas IP whitelist (allow 0.0.0.0/0 for testing)
2. Verify credentials in `.env`
3. Check backend console for connection logs

### If tracking returns 404:
1. Verify the document exists in MongoDB
2. Check the `trackingId` field matches exactly: **SSCS-20250915-222240**
3. Check backend logs for errors

### If frontend can't connect to backend:
1. Verify backend is running on port 5000
2. Check `VITE_API_URL` in frontend `.env`
3. Check browser console for CORS errors
4. Verify `.env` has `FRONTEND_URL=http://localhost:5173`

## Database Structure

**Database:** `onlinecomplaintsystem`
**Collection:** `complaints`

The collection will use the schema defined in `backend/src/models/Complaint.js`
