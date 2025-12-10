import os
import logging
import json
from datetime import datetime
from typing import List, Optional, Dict
from fastapi import FastAPI, HTTPException, BackgroundTasks
from pydantic import BaseModel
import subprocess
import time
import threading
from celery_app import app as celery_app

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/tmp/backend.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="Soccer Video Editor API", version="0.1.0")

# In-memory databases (for demo purposes)
matches_db: Dict = {}
jobs_db: Dict = {}

# ============================================================================
# Enums and Models
# ============================================================================

class MatchStatus:
    NEW = "NEW"
    CREATED = "CREATED"
    READY = "READY"
    EDITING = "EDITING"
    RENDERED = "RENDERED"
    UPLOADED = "UPLOADED"

class JobStatus:
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class Scoreboard(BaseModel):
    enabled: bool = True
    team_away: str = ""
    team_home: str = ""
    score_away: int = 0
    score_home: int = 0
    current_time_sec: float = 0
    current_quarter: str = "1Q"
    position: str = "top-right"
    font_size: int = 24
    color: str = "white"
    background_color: str = "rgba(0, 0, 0, 0.7)"
    padding: int = 10
    border_radius: int = 5

class Match(BaseModel):
    id: Optional[str] = None
    title: str
    date: str
    team_home: str
    team_away: str
    raw_video_path: str
    proxy_video_path: Optional[str] = None
    duration_secs: Optional[float] = None
    status: str = MatchStatus.NEW
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    scoreboard: Optional[Scoreboard] = None

class TitleOverlay(BaseModel):
    text: str = ""
    font_size: int = 70
    color: str = "white"
    duration_sec: float = 3.0

class Segment(BaseModel):
    index: int
    label: str
    start_sec: float
    end_sec: float
    title: Optional[TitleOverlay] = None

class EditRequest(BaseModel):
    match_id: str
    segments: List[Segment]
    output_path: Optional[str] = None

class SubtitleRequest(BaseModel):
    match_id: str
    language: str = "en"
    model_size: str = "base"

# ============================================================================
# Utility Functions
# ============================================================================

def create_match_id():
    return f"match_{int(time.time() * 1000)}"

def create_job_id(job_type: str):
    return f"job_{job_type.lower()}_{int(time.time() * 1000)}"

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Check if FFmpeg is available
        ffmpeg_found = False
        ffmpeg_version = "unknown"
        try:
            result = subprocess.run(["ffmpeg", "-version"], capture_output=True, text=True, timeout=5)
            if result.returncode == 0:
                ffmpeg_found = True
                ffmpeg_version = result.stdout.split('\n')[0]
        except:
            pass

        # Check if MoviePy is available
        moviepy_version = "unknown"
        try:
            import moviepy
            moviepy_version = moviepy.__version__
        except:
            moviepy_version = "unknown"

        return {
            "status": "ok",
            "version": "0.1.0",
            "timestamp": datetime.now().isoformat(),
            "ffmpeg": {
                "found": ffmpeg_found,
                "version": ffmpeg_version
            },
            "moviepy": {
                "version": moviepy_version
            }
        }
    except Exception as e:
        logger.error(f"Error in health check: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# Match Management Endpoints
# ============================================================================

@app.post("/matches")
async def create_match(match: Match):
    """Create a new match project"""
    try:
        match_id = create_match_id()
        match_data = {
            "id": match_id,
            "title": match.title,
            "date": match.date,
            "team_home": match.team_home,
            "team_away": match.team_away,
            "raw_video_path": match.raw_video_path,
            "proxy_video_path": None,
            "duration_secs": None,
            "status": MatchStatus.NEW,
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat(),
            "scoreboard": {
                "enabled": True,
                "team_away": match.team_away,
                "team_home": match.team_home,
                "score_away": 0,
                "score_home": 0,
                "current_time_sec": 0,
                "current_quarter": "1Q",
                "position": "top-right",
                "font_size": 24,
                "color": "white",
                "background_color": "rgba(0, 0, 0, 0.7)",
                "padding": 10,
                "border_radius": 5
            }
        }
        
        # Verify video file exists
        if not os.path.exists(match.raw_video_path):
            raise HTTPException(
                status_code=400,
                detail=f"Video file not found: {match.raw_video_path}"
            )
        
        matches_db[match_id] = match_data
        logger.info(f"Created match: {match_id}")
        
        return {"match": match_data}
    except Exception as e:
        logger.error(f"Error creating match: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/matches")
async def list_matches(status: Optional[str] = None):
    """List all matches"""
    try:
        items = list(matches_db.values())
        
        if status:
            items = [m for m in items if m["status"] == status]
        
        return {
            "items": items,
            "total": len(items)
        }
    except Exception as e:
        logger.error(f"Error listing matches: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/matches/{match_id}")
async def get_match(match_id: str):
    """Get a specific match"""
    try:
        if match_id not in matches_db:
            raise HTTPException(status_code=404, detail="Match not found")
        
        return {"match": matches_db[match_id]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting match: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/matches/{match_id}/scoreboard")
async def update_scoreboard(match_id: str, scoreboard: Scoreboard):
    """Update scoreboard for a match"""
    try:
        if match_id not in matches_db:
            raise HTTPException(status_code=404, detail="Match not found")
        
        matches_db[match_id]["scoreboard"] = scoreboard.dict()
        matches_db[match_id]["updated_at"] = datetime.now().isoformat()
        
        logger.info(f"Updated scoreboard for match: {match_id}")
        return {"message": "Scoreboard updated successfully", "scoreboard": matches_db[match_id]["scoreboard"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating scoreboard: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/matches/{match_id}/segments")
async def get_segments(match_id: str):
    """Get segments for a match"""
    try:
        if match_id not in matches_db:
            raise HTTPException(status_code=404, detail="Match not found")
        
        segments = [
            {
                "index": 0,
                "label": "1Q",
                "start_sec": 0,
                "end_sec": 900,
                "title": {
                    "text": "1Q",
                    "font_size": 70,
                    "color": "white",
                    "duration_sec": 3.0
                }
            },
            {
                "index": 1,
                "label": "2Q",
                "start_sec": 900,
                "end_sec": 1800,
                "title": {
                    "text": "2Q",
                    "font_size": 70,
                    "color": "white",
                    "duration_sec": 3.0
                }
            },
            {
                "index": 2,
                "label": "3Q",
                "start_sec": 1800,
                "end_sec": 2700,
                "title": {
                    "text": "3Q",
                    "font_size": 70,
                    "color": "white",
                    "duration_sec": 3.0
                }
            },
            {
                "index": 3,
                "label": "4Q",
                "start_sec": 2700,
                "end_sec": 3600,
                "title": {
                    "text": "4Q",
                    "font_size": 70,
                    "color": "white",
                    "duration_sec": 3.0
                }
            }
        ]
        
        return {"segments": segments}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting segments: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/jobs/edit")
async def create_edit_job(edit_request: EditRequest):
    """Create an edit job using Celery"""
    try:
        if edit_request.match_id not in matches_db:
            raise HTTPException(status_code=404, detail="Match not found")
        
        match = matches_db[edit_request.match_id]
        job_id = create_job_id("EDIT")
        
        # Celery 작업 제출
        task = celery_app.send_task(
            'celery_app.process_video_rendering',
            args=[job_id, edit_request.match_id, [s.dict() for s in edit_request.segments], edit_request.output_path],
            task_id=job_id
        )
        
        job_data = {
            "id": job_id,
            "match_id": edit_request.match_id,
            "type": "EDIT",
            "status": "PENDING",
            "progress": 0,
            "message": "Job queued for processing",
            "celery_task_id": task.id,
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat()
        }
        
        jobs_db[job_id] = job_data
        
        logger.info(f"Created edit job: {job_id} (Celery task: {task.id})")
        return {"job": job_data}
    except Exception as e:
        logger.error(f"Error creating edit job: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/jobs/{job_id}")
async def get_job(job_id: str):
    """Get job status"""
    try:
        if job_id not in jobs_db:
            raise HTTPException(status_code=404, detail="Job not found")
        
        job = jobs_db[job_id]
        
        # Celery 작업 상태 확인
        if "celery_task_id" in job:
            task_id = job["celery_task_id"]
            task_result = celery_app.AsyncResult(task_id)
            
            if task_result.state == 'PENDING':
                job["status"] = "PENDING"
                job["progress"] = 0
                job["message"] = "Job pending"
            elif task_result.state == 'PROGRESS':
                meta = task_result.info
                job["status"] = "RUNNING"
                job["progress"] = meta.get('current', 0)
                job["message"] = meta.get('status', 'Processing...')
            elif task_result.state == 'SUCCESS':
                job["status"] = "COMPLETED"
                job["progress"] = 100
                job["message"] = task_result.result.get('message', 'Completed')
            elif task_result.state == 'FAILURE':
                job["status"] = "FAILED"
                job["progress"] = 0
                job["message"] = str(task_result.info)
            
            job["updated_at"] = datetime.now().isoformat()
        
        return {"job": job}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting job: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
