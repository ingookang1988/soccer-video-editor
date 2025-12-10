def process_edit_job(job_id: str, match_id: str, segments: List[Dict], output_path: Optional[str]):
    """Process video editing job in background"""
    # Import MoviePy at the beginning to avoid import errors
    from moviepy import VideoFileClip, concatenate_videoclips, TextClip, CompositeVideoClip
    
    try:
        job = jobs_db[job_id]
        match = matches_db[match_id]
        
        # Update job status
        job["status"] = JobStatus.RUNNING.value
        job["message"] = "Starting video processing..."
        job["updated_at"] = datetime.now().isoformat()
        
        logger.info(f"Processing edit job: {job_id}")
        
        # Load video
        video_path = match["raw_video_path"]
        job["progress"] = 10
        job["message"] = "Loading video file..."
        job["updated_at"] = datetime.now().isoformat()
        
        video = VideoFileClip(video_path)
        logger.info(f"Video loaded: {video.duration}s, {video.size}")
        
        # Extract segments
        job["progress"] = 30
        job["message"] = "Extracting video segments..."
        job["updated_at"] = datetime.now().isoformat()
        
        clips = []
        for i, segment in enumerate(segments):
            start = segment["start_sec"]
            end = segment["end_sec"]
            
            # Ensure we don't exceed video duration
            end = min(end, video.duration)
            
            if start < end:
                clip = video.subclip(start, end)
                
                # Add title overlay if present
                if "title" in segment and segment["title"] and segment["title"].get("text"):
                    title_info = segment["title"]
                    title_text = title_info.get("text", "")
                    font_size = title_info.get("font_size", 70)
                    color = title_info.get("color", "white")
                    duration = title_info.get("duration_sec", 3.0)
                    
                    try:
                        # Create text clip
                        txt_clip = TextClip(
                            title_text,
                            fontsize=font_size,
                            color=color,
                            font="DejaVu-Sans-Bold"
                        )
                        
                        # Set position and duration
                        txt_clip = txt_clip.set_position("center").set_duration(min(duration, clip.duration))
                        
                        # Composite video with text
                        clip = CompositeVideoClip([clip, txt_clip])
                        logger.info(f"Added title overlay to segment {i+1}: {title_text}")
                    except Exception as e:
                        logger.warning(f"Failed to add title overlay to segment {i+1}: {e}")
                
                clips.append(clip)
                logger.info(f"Extracted segment {i+1}: {start}s - {end}s")
        
        if not clips:
            raise Exception("No valid segments to process")
        
        # Concatenate clips
        job["progress"] = 50
        job["message"] = "Concatenating video segments..."
        job["updated_at"] = datetime.now().isoformat()
        
        final_video = concatenate_videoclips(clips)
        
        # Determine output path
        if output_path is None:
            output_dir = os.path.join(os.path.dirname(match["raw_video_path"]), "output")
            os.makedirs(output_dir, exist_ok=True)
            output_path = os.path.join(output_dir, f"{match_id}_edited.mp4")
        
        # Write video file
        job["progress"] = 60
        job["message"] = "Rendering final video (this may take a while)..."
        job["updated_at"] = datetime.now().isoformat()
        
        logger.info(f"Writing output to: {output_path}")
        final_video.write_videofile(
            output_path,
            codec="libx264",
            audio_codec="aac",
            preset="medium",
            threads=4,
            verbose=False,
            logger=None
        )
        
        # Close video files
        video.close()
        final_video.close()
        
        # Update job and match
        job["progress"] = 100
        job["status"] = JobStatus.DONE.value
        job["message"] = f"Video successfully rendered: {output_path}"
        job["payload"]["output_path"] = output_path
        job["updated_at"] = datetime.now().isoformat()
        
        match["status"] = MatchStatus.RENDERED.value
        match["updated_at"] = datetime.now().isoformat()
        
        logger.info(f"Edit job completed: {job_id}")
        
    except Exception as e:
        logger.error(f"Error processing edit job {job_id}: {e}")
        logger.error(traceback.format_exc())
        
        job = jobs_db[job_id]
        job["status"] = JobStatus.FAILED.value
        job["message"] = f"Error: {str(e)}"
        job["updated_at"] = datetime.now().isoformat()
