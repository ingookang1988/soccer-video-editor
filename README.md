# Soccer Video Editor - Milestone 1 MVP

A React + Electron based desktop application for editing soccer match videos with Python FastAPI backend.

## Project Structure

```
soccer-video-editor/
├── app/                    # Electron + React Frontend
│   ├── src/
│   │   ├── main.js        # Electron main process
│   │   ├── preload.js     # IPC preload script
│   │   ├── main.jsx       # React entry point
│   │   ├── App.jsx        # Main App component
│   │   └── components/    # React components
│   ├── index.html         # HTML entry point
│   ├── package.json       # Frontend dependencies
│   └── vite.config.js     # Vite configuration
│
├── backend/               # Python FastAPI Backend
│   ├── main.py           # FastAPI application
│   └── requirements.txt   # Python dependencies
│
├── data/                  # Data directory (videos, outputs, etc.)
│
└── venv/                  # Python virtual environment
```

## Features (Milestone 1)

- ✅ Create and manage video editing projects
- ✅ Load local video files
- ✅ Define 4-quarter segments with customizable start/end times
- ✅ Render edited video with segment extraction and concatenation
- ✅ Real-time job progress tracking
- ✅ Cross-platform support (Windows, macOS, Linux)

## Prerequisites

- Node.js 18+ (for frontend)
- Python 3.11+ (for backend)
- FFmpeg (for video processing)

## Installation

### 1. Install Python Backend Dependencies

```bash
cd soccer-video-editor
python3.11 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r backend/requirements.txt
```

### 2. Install Frontend Dependencies

```bash
cd app
npm install
```

## Development

### Start Backend Server (Terminal 1)

```bash
cd soccer-video-editor
source venv/bin/activate
python backend/main.py --port 8000
```

The backend will start on `http://127.0.0.1:8000`

### Start Frontend Development (Terminal 2)

```bash
cd soccer-video-editor/app
npm run dev
```

The frontend will start on `http://127.0.0.1:5173`

### Run Electron App (Terminal 3)

```bash
cd soccer-video-editor/app
npm start
```

Or use combined command:

```bash
npm run electron-dev
```

## API Endpoints

### Health Check
- `GET /health` - Check backend status

### Match Management
- `POST /matches` - Create new match project
- `GET /matches` - List all matches
- `GET /matches/{match_id}` - Get specific match
- `PATCH /matches/{match_id}` - Update match
- `DELETE /matches/{match_id}` - Delete match

### Segment Management
- `GET /matches/{match_id}/segments` - Get segments
- `PUT /matches/{match_id}/segments` - Update segments

### Job Management
- `POST /jobs/edit` - Create edit job
- `GET /jobs/{job_id}` - Get job status

## Building for Production

### Build Frontend

```bash
cd app
npm run build
```

### Build Electron App

```bash
cd app
npm run electron-build
```

## Troubleshooting

### Backend won't start
- Check if port 8000 is already in use: `lsof -i :8000`
- Ensure FFmpeg is installed: `ffmpeg -version`
- Check Python version: `python3 --version`

### Frontend won't connect to backend
- Ensure backend is running on `http://127.0.0.1:8000`
- Check firewall settings
- Clear browser cache and restart

### Video rendering fails
- Ensure video file format is supported (MP4, AVI, MOV, MKV, FLV, WMV)
- Check disk space for output files
- Verify FFmpeg is properly installed

## Next Steps (Milestone 2+)

- [ ] Add speech recognition + subtitle generation
- [ ] Add quarter title overlays
- [ ] Add scoreboard display
- [ ] Add YouTube upload functionality
- [ ] Improve rendering performance with proxy videos
- [ ] Add template system for team branding

## License

MIT

## Support

For issues and questions, please refer to the project documentation.
