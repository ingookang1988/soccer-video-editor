import React, { useState } from 'react'
import './NewMatchForm.css'

export default function NewMatchForm({ onSubmit }) {
  const [formData, setFormData] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    team_home: '',
    team_away: '',
    raw_video_path: ''
  })
  const [loading, setLoading] = useState(false)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSelectVideo = async () => {
    try {
      const videoPath = await window.electronAPI.selectVideoFile()
      if (videoPath) {
        setFormData(prev => ({
          ...prev,
          raw_video_path: videoPath
        }))
      }
    } catch (error) {
      alert(`Error selecting file: ${error.message}`)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validation
    if (!formData.title.trim()) {
      alert('Please enter a project title')
      return
    }
    if (!formData.team_home.trim() || !formData.team_away.trim()) {
      alert('Please enter both team names')
      return
    }
    if (!formData.raw_video_path) {
      alert('Please select a video file')
      return
    }

    setLoading(true)
    try {
      await onSubmit(formData)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="new-match-form">
      <div className="form-container">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Project Title *</label>
            <input
              id="title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="e.g., 2025-03-01 FC A vs FC B"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="date">Match Date *</label>
              <input
                id="date"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="team_home">Home Team *</label>
              <input
                id="team_home"
                type="text"
                name="team_home"
                value={formData.team_home}
                onChange={handleInputChange}
                placeholder="e.g., FC A"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="team_away">Away Team *</label>
              <input
                id="team_away"
                type="text"
                name="team_away"
                value={formData.team_away}
                onChange={handleInputChange}
                placeholder="e.g., FC B"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Video File *</label>
            <div className="file-selector">
              <button
                type="button"
                className="btn-select-file"
                onClick={handleSelectVideo}
              >
                📁 Select Video File
              </button>
              {formData.raw_video_path && (
                <div className="file-selected">
                  <span className="file-icon">✓</span>
                  <span className="file-path">
                    {formData.raw_video_path.split(/[\\/]/).pop()}
                  </span>
                </div>
              )}
            </div>
            <p className="form-hint">
              Supported formats: MP4, AVI, MOV, MKV, FLV, WMV
            </p>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
