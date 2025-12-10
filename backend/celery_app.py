"""
Celery 애플리케이션 설정 및 작업 정의
"""
from celery import Celery
import os

# Celery 앱 초기화
app = Celery(
    'soccer_video_editor',
    broker='redis://127.0.0.1:6379/0',
    backend='redis://127.0.0.1:6379/1'
)

# Celery 설정
app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30분 제한
    task_soft_time_limit=25 * 60,  # 25분 소프트 제한
)

@app.task(bind=True)
def process_video_rendering(self, job_id, match_id, segments, output_path=None):
    """
    비디오 렌더링 작업을 처리하는 Celery 작업
    
    Args:
        job_id: 작업 ID
        match_id: 경기 ID
        segments: 세그먼트 리스트
        output_path: 출력 경로 (선택사항)
    """
    from moviepy import VideoFileClip, concatenate_videoclips, TextClip, CompositeVideoClip
    import logging
    from datetime import datetime
    
    logger = logging.getLogger(__name__)
    
    try:
        # 작업 상태 업데이트 (Redis에 저장)
        self.update_state(
            state='PROGRESS',
            meta={
                'current': 10,
                'total': 100,
                'status': 'Loading video file...'
            }
        )
        
        logger.info(f"[{job_id}] 비디오 렌더링 시작: match_id={match_id}")
        
        # 경기 정보 로드 (실제 구현에서는 데이터베이스에서 조회)
        # 여기서는 간단히 segments 정보를 사용
        
        # 비디오 파일 로드
        video_path = None
        for segment in segments:
            if 'video_path' in segment:
                video_path = segment['video_path']
                break
        
        if not video_path:
            raise ValueError("비디오 경로를 찾을 수 없습니다")
        
        video = VideoFileClip(video_path)
        logger.info(f"[{job_id}] 비디오 로드 완료: {video.duration}s, {video.size}")
        
        self.update_state(
            state='PROGRESS',
            meta={
                'current': 30,
                'total': 100,
                'status': 'Extracting segments...'
            }
        )
        
        # 세그먼트 추출
        clips = []
        for i, segment in enumerate(segments):
            start = segment.get('start_sec', 0)
            end = segment.get('end_sec', video.duration)
            
            end = min(end, video.duration)
            
            if start < end:
                clip = video.subclip(start, end)
                
                # 타이틀 오버레이 추가
                if 'title' in segment and segment['title']:
                    title_info = segment['title']
                    title_text = title_info.get('text', '')
                    font_size = title_info.get('font_size', 70)
                    color = title_info.get('color', 'white')
                    duration = title_info.get('duration_sec', 3.0)
                    
                    try:
                        txt_clip = TextClip(
                            title_text,
                            fontsize=font_size,
                            color=color,
                            font="DejaVu-Sans-Bold"
                        )
                        
                        txt_clip = txt_clip.set_position("center").set_duration(min(duration, clip.duration))
                        clip = CompositeVideoClip([clip, txt_clip])
                        logger.info(f"[{job_id}] 타이틀 오버레이 추가: {title_text}")
                    except Exception as e:
                        logger.warning(f"[{job_id}] 타이틀 오버레이 추가 실패: {e}")
                
                clips.append(clip)
                logger.info(f"[{job_id}] 세그먼트 {i+1} 추출: {start}s - {end}s")
        
        if not clips:
            raise ValueError("처리할 세그먼트가 없습니다")
        
        self.update_state(
            state='PROGRESS',
            meta={
                'current': 50,
                'total': 100,
                'status': 'Concatenating segments...'
            }
        )
        
        # 세그먼트 연결
        final_video = concatenate_videoclips(clips)
        
        # 출력 경로 결정
        if output_path is None:
            output_dir = os.path.join(os.path.dirname(video_path), "output")
            os.makedirs(output_dir, exist_ok=True)
            output_path = os.path.join(output_dir, f"{match_id}_edited.mp4")
        
        self.update_state(
            state='PROGRESS',
            meta={
                'current': 70,
                'total': 100,
                'status': 'Writing output video...'
            }
        )
        
        # 비디오 파일 저장
        final_video.write_videofile(output_path, verbose=False, logger=None)
        
        logger.info(f"[{job_id}] 렌더링 완료: {output_path}")
        
        return {
            'status': 'COMPLETED',
            'output_path': output_path,
            'message': f'Rendering completed: {output_path}'
        }
        
    except Exception as e:
        logger.error(f"[{job_id}] 렌더링 실패: {e}")
        raise

if __name__ == '__main__':
    app.start()
