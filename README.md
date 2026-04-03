# VideoVault — Video Upload, Sensitivity Processing & Streaming

A full-stack application for uploading videos, analysing them for content sensitivity, and streaming them with real-time progress tracking.

---

## Architecture Overview

```
videovault/
├── backend/                  # Node.js + Express + MongoDB + Socket.io
│   ├── src/
│   │   ├── config/db.js      # MongoDB connection
│   │   ├── controllers/      # Route handlers (auth, video, admin)
│   │   ├── middleware/        # JWT auth, Multer upload, error handler
│   │   ├── models/           # Mongoose schemas (User, Video)
│   │   ├── routes/           # Express routers
│   │   ├── services/         # Video processor + sensitivity analyser
│   │   └── server.js         # App entry point + Socket.io setup
│   ├── uploads/              # Stored video files + thumbnails
│   └── tests/                # Jest + Supertest API tests
└── frontend/                 # React + Vite + Tailwind CSS
    └── src/
        ├── context/          # AuthContext (JWT) + SocketContext (Socket.io)
        ├── hooks/            # useVideoProgress (live Socket.io updates)
        ├── pages/            # Login, Register, Dashboard, Upload, Watch, Admin
        ├── components/       # Navbar, VideoCard, Badge, ProgressBar, Spinner
        └── services/api.js   # Axios instance with JWT interceptor
```

---

## Setup & Installation

### Prerequisites
- Node.js v20+ (LTS)
- MongoDB Atlas account (or local MongoDB)
- ffmpeg installed on your system (optional — for thumbnails and metadata)

### 1. Clone the repository
```bash
git remote add origin https://github.com/shivavadtyavath/videovault.git
cd videovault
```

### 2. Backend setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run dev
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`

---

## Environment Variables (backend/.env)

| Variable | Description | Default |
|---|---|---|
| PORT | Server port | 5000 |
| MONGO_URI | MongoDB connection string | required |
| JWT_SECRET | Secret for signing JWTs | required |
| JWT_EXPIRES_IN | Token expiry | 7d |
| MAX_FILE_SIZE | Max upload size in bytes | 524288000 (500MB) |
| UPLOAD_PATH | Directory for uploaded files | ./uploads |
| CLIENT_URL | Frontend URL for CORS | http://localhost:5173 |

---

## API Documentation

### Auth
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | /api/auth/register | Register new user | No |
| POST | /api/auth/login | Login and get JWT | No |
| GET | /api/auth/me | Get current user | Yes |

### Videos
| Method | Endpoint | Description | Auth | Roles |
|---|---|---|---|---|
| POST | /api/videos/upload | Upload a video | Yes | editor, admin |
| GET | /api/videos | List videos (with filters) | Yes | all |
| GET | /api/videos/:id | Get video details | Yes | all |
| GET | /api/videos/:id/stream | Stream video (range requests) | Yes | all |
| GET | /api/videos/:id/thumbnail | Get video thumbnail | Yes | all |
| PATCH | /api/videos/:id | Update video metadata | Yes | editor, admin |
| DELETE | /api/videos/:id | Delete video | Yes | editor, admin |

### Admin
| Method | Endpoint | Description | Auth | Roles |
|---|---|---|---|---|
| GET | /api/admin/stats | Dashboard statistics | Yes | admin |
| GET | /api/admin/users | List all users | Yes | admin |
| PATCH | /api/admin/users/:id/role | Change user role | Yes | admin |
| PATCH | /api/admin/users/:id/deactivate | Deactivate user | Yes | admin |

### Query Parameters for GET /api/videos
- `search` — filter by title (case-insensitive)
- `status` — filter by processing status
- `category` — filter by category
- `sortBy` — field to sort by (default: createdAt)
- `order` — asc or desc (default: desc)
- `page` — page number (default: 1)
- `limit` — results per page (default: 12)

---

## Socket.io Events

### Client → Server
| Event | Payload | Description |
|---|---|---|
| join | userId | Join user's private room for targeted updates |

### Server → Client
| Event | Payload | Description |
|---|---|---|
| video:progress | { videoId, progress, stage, status } | Live processing progress (0-100) |
| video:completed | { videoId, status, sensitivityResult } | Processing finished |
| video:failed | { videoId, status, error } | Processing failed |

---

## Video Processing Pipeline

1. **Upload** — Multer validates file type (video/mp4, webm, ogg, mov, avi) and size (≤500MB), stores with UUID filename
2. **Metadata extraction** — ffprobe extracts duration, resolution, codec
3. **Thumbnail generation** — ffmpeg captures frame at 2s mark
4. **Sensitivity analysis** — Heuristic classifier scans filename/title for sensitive keywords, simulates AI content analysis with incremental progress updates via Socket.io
5. **Result persistence** — Classification (safe/flagged), confidence score, and flags stored in MongoDB

> To integrate a real AI service (e.g. Google Video Intelligence API), replace the `analyseContent()` function in `backend/src/services/sensitivityService.js`.

---

## Role-Based Access Control

| Permission | Viewer | Editor | Admin |
|---|---|---|---|
| View own videos | ✅ | ✅ | ✅ |
| Upload videos | ❌ | ✅ | ✅ |
| Edit/delete own videos | ❌ | ✅ | ✅ |
| View all org videos | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| View admin stats | ❌ | ❌ | ✅ |

---

## Multi-Tenant Architecture

Each user belongs to an `organisation`. Videos are scoped to the organisation — admins see all videos within their org, editors/viewers only see their own uploads or videos explicitly shared with them. This ensures complete data isolation between tenants.

---

## User Manual

### Getting Started
1. Open the app URL in your browser
2. Click **Register** to create a new account — provide your name, email, password, and optionally an organisation name
3. You will be automatically logged in and taken to the Video Library

### Uploading a Video
1. Click **Upload Video** in the navbar or the "+ Upload Video" button
2. Drag and drop a video file onto the upload zone, or click to browse
3. Supported formats: MP4, WebM, MOV, AVI, OGG — maximum 500MB
4. Fill in a title, optional description, and category
5. Click **Upload & Analyse** — you will be redirected to the library

### Monitoring Processing
- Your video card will show a live progress bar with stage labels
- Stages: Validating → Extracting metadata → Scanning audio → Analysing frames → Running classifier → Complete
- The badge updates in real-time from "uploading" → "processing" → "analysing" → "completed"

### Content Review
- Once complete, a **safe** (green) or **flagged** (red) badge appears on the video card
- Click the video card or **Watch** to see the full sensitivity report including confidence score and flag reasons

### Streaming a Video
- Click **Watch** on any completed video
- The built-in player supports play/pause, seek, and volume control
- Seeking works via HTTP range requests — no need to wait for full download

### Managing Your Library
- Use the search bar to find videos by title
- Filter by status (uploading/processing/completed/failed) or category
- Sort by newest, oldest, largest, or title A-Z
- Click **Delete** to permanently remove a video and its file

### Admin Panel (Admin role only)
- Click **Admin** in the navbar
- **Stats tab**: see total users, videos, safe/flagged counts, and currently processing
- **Users tab**: change any user's role (viewer/editor/admin) or deactivate accounts

### Roles
| Role | What they can do |
|---|---|
| Viewer | Browse and watch videos shared with them |
| Editor | Upload, edit, delete their own videos |
| Admin | Everything + manage all users and see all org videos |

---



```bash
cd backend
npm test
```

Tests cover: user registration, login, invalid credentials, and protected route access.

---

## Deployment

### Backend (Render / Railway / Heroku)
1. Set all environment variables from `.env.example`
2. Set `NODE_ENV=production`
3. Deploy the `backend/` directory
4. Ensure `uploads/` directory is persistent (or use cloud storage like AWS S3)

### Frontend (Vercel / Netlify)
1. Set `VITE_API_URL` if not using the Vite proxy
2. Deploy the `frontend/` directory
3. Set build command: `npm run build`, output: `dist`

### Database
Use MongoDB Atlas — create a free cluster and paste the connection string into `MONGO_URI`.

---

## Assumptions & Design Decisions

- **Sensitivity analysis** is simulated with a heuristic engine. The architecture is designed so a real ML API (Google Video Intelligence, AWS Rekognition) can be dropped in by replacing one function.
- **File storage** uses local disk. For production, swap `multer.diskStorage` for `multer-s3` to store on AWS S3.
- **JWT** is stored in `localStorage` for simplicity. For higher security, use `httpOnly` cookies.
- **ffmpeg** is optional — the app degrades gracefully if not installed (no thumbnails, duration defaults to 0).
- **Multi-tenancy** is implemented at the application layer via the `organisation` field. For stricter isolation, separate databases per tenant could be used.
- **Rate limiting** is set to 100 requests per 15 minutes per IP to prevent abuse.
