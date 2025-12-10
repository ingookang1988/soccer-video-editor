import { useState, useRef, useEffect } from 'react'
import SubtitleEditor from './SubtitleEditor'
import ScoreboardEditor from './ScoreboardEditor'
import './VideoEditor.css'

export default function VideoEditor({ match, onBack }) {
  const [segments, setSegments] = useState([])
  const [jobId, setJobId] = useState(null)
  const [jobStatus, setJobStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [rendering, setRendering] = useState(false)
  const [showSubtitleEditor, setShowSubtitleEditor] = useState(false)
  const [showScoreboardEditor, setShowScoreboardEditor] = useState(false)
  const videoRef = useRef(null)
  const pollIntervalRef = useRef(null)

  // Load segments on mount
  useEffect(() => {
    loadSegments()
  }, [match.id])

  // Poll job status
  useEffect(() => {
    if (!jobId) return

    const pollStatus = async () => {
      try {
        const result = await window.electronAPI.getJobStatus(jobId)
        if (result.error) {
          console.error('Error polling job status:', result.error)
        } else {
          setJobStatus(result.job)
          
          if (result.job.status === 'DONE' || result.job.status === 'FAILED') {
            setRendering(false)
            clearInterval(pollIntervalRef.current)
            
            if (result.job.status === 'DONE') {
              alert(`Video rendered successfully!\nOutput: ${result.job.message}`)
            } else {
              alert(`Rendering failed: ${result.job.message}`)
            }
          }
        }
      } catch (error) {
        console.error('Error polling job status:', error)
      }
    }

    pollIntervalRef.current = setInterval(pollStatus, 1000)
    return () => clearInterval(pollIntervalRef.current)
  }, [jobId])

  const loadSegments = async () => {
    try {
      setLoading(true)
      const result = await window.electronAPI.getSegments(match.id)
      if (result.error) {
        console.error('Error loading segments:', result.error)
      } else {
        setSegments(result.segments || [])
      }
    } catch (error) {
      console.error('Error loading segments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSegmentChange = (index, field, value) => {
    const updated = [...segments]
    updated[index] = {
      ...updated[index],
      [field]: field === 'label' ? value : parseFloat(value)
    }
    setSegments(updated)
  }

  const handleTitleChange = (index, field, value) => {
    const updated = [...segments]
    if (!updated[index].title) {
      updated[index].title = {
        text: '',
        font_size: 70,
        color: 'white',
        duration_sec: 3.0
      }
    }
    updated[index].title[field] = value
    setSegments(updated)
  }

  const handleSaveSegments = async () => {
    try {
      const result = await window.electronAPI.updateSegments(match.id, segments)
      if (result.error) {
        alert(`Error saving segments: ${result.error}`)
      } else {
        alert('Segments saved successfully!')
      }
    } catch (error) {
      alert(`Error: ${error.message}`)
    }
  }

  const handleStartRender = async () => {
    if (rendering) return

    try {
      setRendering(true)
      const editRequest = {
        match_id: match.id,
        segments: segments
      }
      
      const result = await window.electronAPI.createEditJob(editRequest)
      if (result.error) {
        alert(`Error starting render: ${result.error}`)
        setRendering(false)
      } else {
        setJobId(result.job.id)
        setJobStatus(result.job)
      }
    } catch (error) {
      alert(`Error: ${error.message}`)
      setRendering(false)
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="video-editor">
      <div className="editor-header">
        <div>
          <h2>{match.title}</h2>
          <p className="match-meta">
            {match.team_home} vs {match.team_away} • {match.date}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={onBack}>
          ← Back to Projects
        </button>
      </div>

      <div className="editor-layout">
        {/* Left Panel - Video Player */}
        <div className="editor-left">
          <div className="video-player">
            <video
              ref={videoRef}
              controls
              src={`file://${match.raw_video_path}`}
              style={{ width: '100%', height: '100%', backgroundColor: '#000' }}
            />
          </div>
        </div>

        {/* Right Panel - Controls */}
        <div className="editor-right">
          <div className="control-section">
            <h3>Segments (Quarters)</h3>
            
            {loading ? (
              <div className="loading">Loading segments...</div>
            ) : (
              <div className="segments-list">
                {segments.map((segment, idx) => (
                  <div key={idx} className="segment-item">
                    <div className="segment-label">
                      <label>Label:</label>
                      <input
                        type="text"
                        value={segment.label}
                        onChange={(e) => handleSegmentChange(idx, 'label', e.target.value)}
                        placeholder="e.g., Q1"
                      />
                    </div>
                    
                    <div className="segment-time">
                      <div className="time-input">
                        <label>Start:</label>
                        <input
                          type="number"
                          step="0.1"
                          value={segment.start_sec}
                          onChange={(e) => handleSegmentChange(idx, 'start_sec', e.target.value)}
                        />
                        <span className="time-display">{formatTime(segment.start_sec)}</span>
                      </div>
                      
                      <div className="time-input">
                        <label>End:</label>
                        <input
                          type="number"
                          step="0.1"
                          value={segment.end_sec}
                          onChange={(e) => handleSegmentChange(idx, 'end_sec', e.target.value)}
                        />
                        <span className="time-display">{formatTime(segment.end_sec)}</span>
                      </div>
                    </div>

                    <div className="segment-title">
                      <label>Title Text:</label>
                      <input
                        type="text"
                        value={segment.title?.text || ''}
                        onChange={(e) => handleTitleChange(idx, 'text', e.target.value)}
                        placeholder="e.g., 1Q"
                      />
                    </div>

                    <div className="segment-title-settings">
                      <div className="title-setting">
                        <label>Font Size:</label>
                        <input
                          type="number"
                          min="20"
                          max="200"
                          value={segment.title?.font_size || 70}
                          onChange={(e) => handleTitleChange(idx, 'font_size', e.target.value)}
                        />
                      </div>

                      <div className="title-setting">
                        <label>Duration (sec):</label>
                        <input
                          type="number"
                          min="0.5"
                          max="10"
                          step="0.5"
                          value={segment.title?.duration_sec || 3.0}
                          onChange={(e) => handleTitleChange(idx, 'duration_sec', e.target.value)}
                        />
                      </div>

                      <div className="title-setting">
                        <label>Color:</label>
                        <input
                          type="color"
                          value={segment.title?.color || '#ffffff'}
                          onChange={(e) => handleTitleChange(idx, 'color', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button 
              className="btn btn-primary"
              onClick={handleSaveSegments}
              disabled={loading}
            >
              Save Segments
            </button>
          </div>

          <div className="control-section">
            <h3>Rendering</h3>
            <button 
              className="btn btn-success"
              onClick={handleStartRender}
              disabled={rendering || segments.length === 0}
            >
              {rendering ? 'Rendering...' : 'Start Rendering'}
            </button>

            {jobStatus && (
              <div className="job-status">
                <p><strong>Status:</strong> {jobStatus.status}</p>
                <p><strong>Progress:</strong> {jobStatus.progress}%</p>
                <p><strong>Message:</strong> {jobStatus.message}</p>
              </div>
            )}
          </div>

          <div className="control-section">
            <button 
              className="btn btn-info"
              onClick={() => setShowSubtitleEditor(!showSubtitleEditor)}
            >
              {showSubtitleEditor ? 'Hide' : 'Show'} Subtitle Editor
            </button>
          </div>

          <div className="control-section">
            <button 
              className="btn btn-warning"
              onClick={() => setShowScoreboardEditor(!showScoreboardEditor)}
            >
              {showScoreboardEditor ? 'Hide' : 'Show'} Scoreboard
            </button>
          </div>
        </div>
      </div>

      {showSubtitleEditor && (
        <SubtitleEditor match={match} onClose={() => setShowSubtitleEditor(false)} />
      )}

      {showScoreboardEditor && (
        <ScoreboardEditor match={match} onClose={() => setShowScoreboardEditor(false)} />
      )}
    </div>
  )
}
