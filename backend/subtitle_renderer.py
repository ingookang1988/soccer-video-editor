"""
Subtitle Rendering Module
Handles rendering subtitles onto video files
"""

import os
import logging
from typing import List, Optional
from subtitle_generator import Subtitle

logger = logging.getLogger(__name__)


class SubtitleRenderer:
    """Render subtitles onto video using MoviePy"""
    
    @staticmethod
    def render_subtitles_on_video(
        video_path: str,
        subtitles: List[Subtitle],
        output_path: str,
        font_size: int = 24,
        font_color: str = 'white',
        bg_color: str = 'black',
        position: str = 'bottom'  # 'top', 'bottom', 'center'
    ) -> bool:
        """
        Render subtitles onto video
        
        Args:
            video_path: Path to input video
            subtitles: List of Subtitle objects
            output_path: Path to save output video
            font_size: Font size for subtitles
            font_color: Font color (e.g., 'white', '#FFFFFF')
            bg_color: Background color (e.g., 'black', '#000000')
            position: Position of subtitles on screen
            
        Returns:
            True if successful, False otherwise
        """
        try:
            from moviepy import VideoFileClip, TextClip, CompositeVideoClip
            
            logger.info(f"Loading video: {video_path}")
            video = VideoFileClip(video_path)
            
            # Create text clips for each subtitle
            text_clips = []
            
            for subtitle in subtitles:
                # Create text clip
                txt_clip = TextClip(
                    text=subtitle.text,
                    fontsize=font_size,
                    color=font_color,
                    method='caption',
                    size=(video.w - 40, None),  # Leave 20px margin on each side
                    font='Arial',
                    stroke_color=bg_color,
                    stroke_width=2
                )
                
                # Set duration
                duration = subtitle.end_time - subtitle.start_time
                txt_clip = txt_clip.set_duration(duration)
                txt_clip = txt_clip.set_start(subtitle.start_time)
                
                # Set position
                if position == 'bottom':
                    txt_clip = txt_clip.set_position(('center', video.h - font_size - 30))
                elif position == 'top':
                    txt_clip = txt_clip.set_position(('center', 30))
                else:  # center
                    txt_clip = txt_clip.set_position(('center', 'center'))
                
                text_clips.append(txt_clip)
            
            # Composite video with text
            logger.info(f"Compositing {len(text_clips)} subtitle clips")
            final_video = CompositeVideoClip([video] + text_clips)
            
            # Write output
            logger.info(f"Writing output to: {output_path}")
            final_video.write_videofile(
                output_path,
                codec='libx264',
                audio_codec='aac',
                preset='medium',
                threads=4,
                verbose=False,
                logger=None
            )
            
            # Clean up
            video.close()
            final_video.close()
            
            logger.info("Subtitle rendering completed successfully")
            return True
            
        except Exception as e:
            logger.error(f"Failed to render subtitles: {e}")
            return False
    
    @staticmethod
    def render_subtitles_srt(
        video_path: str,
        srt_path: str,
        output_path: str,
        font_size: int = 24,
        font_color: str = 'white',
        position: str = 'bottom'
    ) -> bool:
        """
        Render subtitles from SRT file onto video
        
        Args:
            video_path: Path to input video
            srt_path: Path to SRT subtitle file
            output_path: Path to save output video
            font_size: Font size for subtitles
            font_color: Font color
            position: Position of subtitles on screen
            
        Returns:
            True if successful, False otherwise
        """
        try:
            # Parse SRT file
            subtitles = SubtitleRenderer.parse_srt(srt_path)
            
            if not subtitles:
                logger.error("No subtitles found in SRT file")
                return False
            
            # Render subtitles
            return SubtitleRenderer.render_subtitles_on_video(
                video_path,
                subtitles,
                output_path,
                font_size,
                font_color,
                position=position
            )
            
        except Exception as e:
            logger.error(f"Failed to render SRT subtitles: {e}")
            return False
    
    @staticmethod
    def parse_srt(srt_path: str) -> List[Subtitle]:
        """
        Parse SRT subtitle file
        
        Args:
            srt_path: Path to SRT file
            
        Returns:
            List of Subtitle objects
        """
        try:
            subtitles = []
            
            with open(srt_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Split by double newline
            blocks = content.strip().split('\n\n')
            
            for idx, block in enumerate(blocks, 1):
                lines = block.strip().split('\n')
                
                if len(lines) < 3:
                    continue
                
                # Parse timing
                timing = lines[1]
                start_str, end_str = timing.split(' --> ')
                
                start_time = SubtitleRenderer._srt_time_to_seconds(start_str.strip())
                end_time = SubtitleRenderer._srt_time_to_seconds(end_str.strip())
                
                # Parse text
                text = ' '.join(lines[2:])
                
                subtitle = Subtitle(
                    index=idx,
                    start_time=start_time,
                    end_time=end_time,
                    text=text
                )
                
                subtitles.append(subtitle)
            
            logger.info(f"Parsed {len(subtitles)} subtitles from SRT file")
            return subtitles
            
        except Exception as e:
            logger.error(f"Failed to parse SRT file: {e}")
            return []
    
    @staticmethod
    def _srt_time_to_seconds(time_str: str) -> float:
        """Convert SRT time format (HH:MM:SS,mmm) to seconds"""
        parts = time_str.replace(',', '.').split(':')
        hours = int(parts[0])
        minutes = int(parts[1])
        seconds = float(parts[2])
        
        return hours * 3600 + minutes * 60 + seconds
