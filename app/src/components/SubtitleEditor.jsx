import React, { useState, useEffect } from 'react'
import axios from 'axios'
import './SubtitleEditor.css'

const BACKEND_URL = 'http://127.0.0.1:8000'

export default function SubtitleEditor({ matchId, onClose }) {
  const [subtitles, setSubtitles] = useState([])
  const [loading, setLoading] = useState(false)
  const [generatingSubtitles, setGeneratingSubtitles] = useState(false)
  const [jobId, setJobId] = useState(null)
  const [language, setLanguage] = useState('en')
  const [modelSize, setModelSize] = useState('base')
  const [editingIndex, setEditingIndex] = useState(null)
  const [editText, setEditText] = useState('')
  const [message, setMessage] = useState('')

  // Load existing subtitles
  useEffect(() => {
    loadSubtitles()
  }, [matchId])

  // Poll for subtitle generation progress
  useEffect(() => {
    if (!jobId) return

    const interval = setInterval(async () => {
      try {
        const response = await axios.get(`${BACKEND_URL}/jobs/${jobId}`)
        const job = response.data.job

        if (job.status === 'DONE') {
          setMessage(`✓ Subtitles generated: ${job.message}`)
          setJobId(null)
          setGeneratingSubtitles(false)
          loadSubtitles()
        } else if (job.status === 'FAILED') {
          setMessage(`✗ Error: ${job.message}`)
          setJobId(null)
          setGeneratingSubtitles(false)
        } else {
          setMessage(`Generating... ${job.progress}% - ${job.message}`)
        }
      } catch (error) {
        console.error('Error checking job status:', error)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [jobId])

  const loadSubtitles = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${BACKEND_URL}/subtitles/${matchId}`)
      setSubtitles(response.data.subtitles || [])
      setMessage('')
    } catch (error) {
      if (error.response?.status === 404) {
        setSubtitles([])
        setMessage('No subtitles generated yet')
      } else {
        setMessage(`Error loading subtitles: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const generateSubtitles = async () => {
    try {
      setGeneratingSubtitles(true)
      setMessage('Starting subtitle generation...')

      const response = await axios.post(`${BACKEND_URL}/subtitles/generate`, {
        match_id: matchId,
        language: language,
        model_size: modelSize
      })

      setJobId(response.data.job.id)
      setMessage('Subtitle generation job created. Processing...')
    } catch (error) {
      setMessage(`Error: ${error.response?.data?.detail || error.message}`)
      setGeneratingSubtitles(false)
    }
  }

  const updateSubtitles = async () => {
    try {
      setLoading(true)
      await axios.put(`${BACKEND_URL}/subtitles/${matchId}`, subtitles)
      setMessage('✓ Subtitles updated successfully')
      setEditingIndex(null)
    } catch (error) {
      setMessage(`Error updating subtitles: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleEditStart = (index, text) => {
    setEditingIndex(index)
    setEditText(text)
  }

  const handleEditSave = (index) => {
    const updated = [...subtitles]
    updated[index].text = editText
    setSubtitles(updated)
    setEditingIndex(null)
  }

  const handleDeleteSubtitle = (index) => {
    const updated = subtitles.filter((_, i) => i !== index)
    setSubtitles(updated)
  }

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 1000)

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
  }

  return (
    <div className="subtitle-editor">
      <div className="subtitle-editor-header">
        <h2>Subtitle Editor</h2>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="subtitle-editor-controls">
        <div className="control-group">
          <label>Language:</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={generatingSubtitles}
          >
            <option value="en">English</option>
            <option value="ko">Korean</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
            <option value="ja">Japanese</option>
          </select>
        </div>

        <div className="control-group">
          <label>Model Size:</label>
          <select
            value={modelSize}
            onChange={(e) => setModelSize(e.target.value)}
            disabled={generatingSubtitles}
          >
            <option value="tiny">Tiny (Fast)</option>
            <option value="base">Base (Default)</option>
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large (Accurate)</option>
          </select>
        </div>

        <button
          className="btn btn-primary"
          onClick={generateSubtitles}
          disabled={generatingSubtitles || loading}
        >
          {generatingSubtitles ? 'Generating...' : 'Generate Subtitles'}
        </button>
      </div>

      {message && (
        <div className={`message ${message.includes('Error') || message.includes('✗') ? 'error' : 'info'}`}>
          {message}
        </div>
      )}

      {loading && <div className="loading">Loading...</div>}

      {subtitles.length > 0 && (
        <>
          <div className="subtitle-list">
            {subtitles.map((subtitle, index) => (
              <div key={index} className="subtitle-item">
                <div className="subtitle-timing">
                  <span className="time">{formatTime(subtitle.start_time)}</span>
                  <span className="separator">→</span>
                  <span className="time">{formatTime(subtitle.end_time)}</span>
                </div>

                <div className="subtitle-text">
                  {editingIndex === index ? (
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="edit-textarea"
                    />
                  ) : (
                    <p>{subtitle.text}</p>
                  )}
                </div>

                <div className="subtitle-actions">
                  {editingIndex === index ? (
                    <>
                      <button
                        className="btn btn-sm btn-success"
                        onClick={() => handleEditSave(index)}
                      >
                        Save
                      </button>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => setEditingIndex(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => handleEditStart(index, subtitle.text)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteSubtitle(index)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>

                {subtitle.confidence > 0 && (
                  <div className="subtitle-confidence">
                    Confidence: {(subtitle.confidence * 100).toFixed(1)}%
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="subtitle-editor-footer">
            <button
              className="btn btn-primary"
              onClick={updateSubtitles}
              disabled={loading}
            >
              Save All Changes
            </button>
          </div>
        </>
      )}

      {!loading && subtitles.length === 0 && !message && (
        <div className="empty-state">
          <p>No subtitles available. Click "Generate Subtitles" to create them.</p>
        </div>
      )}
    </div>
  )
}
