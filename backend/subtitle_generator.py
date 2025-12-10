"""
Subtitle Generation Module
Handles speech-to-text conversion and subtitle generation using OpenAI Whisper
"""

import os
import json
import logging
from pathlib import Path
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass, asdict
import whisper
from pydub import AudioSegment

logger = logging.getLogger(__name__)


@dataclass
class Subtitle:
    """Subtitle data structure"""
    index: int
    start_time: float  # in seconds
    end_time: float    # in seconds
    text: str
    confidence: float = 0.0  # 0-1 confidence score


class SubtitleGenerator:
    """Generate subtitles from video/audio using Whisper"""
    
    def __init__(self, model_name: str = "base"):
        """
        Initialize Whisper model
        
        Args:
            model_name: Whisper model size (tiny, base, small, medium, large)
        """
        self.model_name = model_name
        self.model = None
        self._load_model()
    
    def _load_model(self):
        """Load Whisper model"""
        try:
            logger.info(f"Loading Whisper model: {self.model_name}")
            self.model = whisper.load_model(self.model_name)
            logger.info("Whisper model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load Whisper model: {e}")
            raise
    
    def extract_audio(self, video_path: str, output_audio_path: str) -> bool:
        """
        Extract audio from video file
        
        Args:
            video_path: Path to video file
            output_audio_path: Path to save extracted audio
            
        Returns:
            True if successful, False otherwise
        """
        try:
            import subprocess
            
            # Use ffmpeg to extract audio
            cmd = [
                'ffmpeg',
                '-i', video_path,
                '-q:a', '9',
                '-n',  # Don't overwrite
                output_audio_path
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True)
            
            if result.returncode == 0:
                logger.info(f"Audio extracted to: {output_audio_path}")
                return True
            else:
                logger.error(f"FFmpeg error: {result.stderr}")
                return False
                
        except Exception as e:
            logger.error(f"Failed to extract audio: {e}")
            return False
    
    def transcribe(self, audio_path: str, language: str = "en") -> Optional[Dict]:
        """
        Transcribe audio to text using Whisper
        
        Args:
            audio_path: Path to audio file
            language: Language code (e.g., 'en', 'ko')
            
        Returns:
            Transcription result with segments
        """
        try:
            if not self.model:
                self._load_model()
            
            logger.info(f"Transcribing audio: {audio_path}")
            
            result = self.model.transcribe(
                audio_path,
                language=language,
                verbose=False
            )
            
            logger.info(f"Transcription completed. Found {len(result['segments'])} segments")
            return result
            
        except Exception as e:
            logger.error(f"Transcription failed: {e}")
            return None
    
    def generate_subtitles(
        self, 
        video_path: str,
        language: str = "en",
        temp_dir: str = "/tmp"
    ) -> List[Subtitle]:
        """
        Generate subtitles from video file
        
        Args:
            video_path: Path to video file
            language: Language code
            temp_dir: Temporary directory for audio extraction
            
        Returns:
            List of Subtitle objects
        """
        try:
            # Extract audio
            audio_path = os.path.join(temp_dir, "extracted_audio.mp3")
            
            if not self.extract_audio(video_path, audio_path):
                logger.error("Failed to extract audio from video")
                return []
            
            # Transcribe audio
            result = self.transcribe(audio_path, language)
            
            if not result:
                logger.error("Transcription failed")
                return []
            
            # Convert segments to Subtitle objects
            subtitles = []
            for idx, segment in enumerate(result.get('segments', []), 1):
                subtitle = Subtitle(
                    index=idx,
                    start_time=segment['start'],
                    end_time=segment['end'],
                    text=segment['text'].strip(),
                    confidence=segment.get('confidence', 0.0)
                )
                subtitles.append(subtitle)
            
            logger.info(f"Generated {len(subtitles)} subtitles")
            return subtitles
            
        except Exception as e:
            logger.error(f"Subtitle generation failed: {e}")
            return []
    
    def save_subtitles_srt(self, subtitles: List[Subtitle], output_path: str) -> bool:
        """
        Save subtitles in SRT format
        
        Args:
            subtitles: List of Subtitle objects
            output_path: Path to save SRT file
            
        Returns:
            True if successful
        """
        try:
            with open(output_path, 'w', encoding='utf-8') as f:
                for subtitle in subtitles:
                    # Format: index
                    f.write(f"{subtitle.index}\n")
                    
                    # Format: start --> end
                    start_time = self._seconds_to_srt_time(subtitle.start_time)
                    end_time = self._seconds_to_srt_time(subtitle.end_time)
                    f.write(f"{start_time} --> {end_time}\n")
                    
                    # Format: text
                    f.write(f"{subtitle.text}\n\n")
            
            logger.info(f"Subtitles saved to: {output_path}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to save subtitles: {e}")
            return False
    
    def save_subtitles_json(self, subtitles: List[Subtitle], output_path: str) -> bool:
        """
        Save subtitles in JSON format
        
        Args:
            subtitles: List of Subtitle objects
            output_path: Path to save JSON file
            
        Returns:
            True if successful
        """
        try:
            data = [asdict(s) for s in subtitles]
            
            with open(output_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            
            logger.info(f"Subtitles saved to: {output_path}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to save subtitles: {e}")
            return False
    
    @staticmethod
    def _seconds_to_srt_time(seconds: float) -> str:
        """Convert seconds to SRT time format (HH:MM:SS,mmm)"""
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        millis = int((seconds % 1) * 1000)
        
        return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"
    
    @staticmethod
    def load_subtitles_json(json_path: str) -> List[Subtitle]:
        """Load subtitles from JSON file"""
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            subtitles = [
                Subtitle(
                    index=item['index'],
                    start_time=item['start_time'],
                    end_time=item['end_time'],
                    text=item['text'],
                    confidence=item.get('confidence', 0.0)
                )
                for item in data
            ]
            
            return subtitles
            
        except Exception as e:
            logger.error(f"Failed to load subtitles: {e}")
            return []
