import { useState, useEffect } from 'react'
import './ScoreboardEditor.css'

export default function ScoreboardEditor({ match, onClose }) {
  const [scoreboard, setScoreboard] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadScoreboard()
  }, [match.id])

  const loadScoreboard = async () => {
    try {
      setLoading(true)
      const result = await window.electronAPI.getMatch(match.id)
      if (result.error) {
        console.error('Error loading scoreboard:', result.error)
      } else {
        setScoreboard(result.match.scoreboard || {})
      }
    } catch (error) {
      console.error('Error loading scoreboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleScoreboardChange = (field, value) => {
    setScoreboard({
      ...scoreboard,
      [field]: field === 'enabled' ? !scoreboard[field] : value
    })
  }

  const handleSaveScoreboard = async () => {
    try {
      const result = await window.electronAPI.updateScoreboard(match.id, scoreboard)
      if (result.error) {
        alert(`Error saving scoreboard: ${result.error}`)
      } else {
        alert('Scoreboard saved successfully!')
        onClose()
      }
    } catch (error) {
      alert(`Error: ${error.message}`)
    }
  }

  if (loading) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="loading">Loading scoreboard...</div>
        </div>
      </div>
    )
  }

  if (!scoreboard) {
    return null
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Scoreboard Settings</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <div className="scoreboard-section">
            <div className="section-title">Enable Scoreboard</div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={scoreboard.enabled || false}
                onChange={() => handleScoreboardChange('enabled', !scoreboard.enabled)}
              />
              <span>Show scoreboard in video</span>
            </label>
          </div>

          {scoreboard.enabled && (
            <>
              <div className="scoreboard-section">
                <div className="section-title">Team Information</div>
                
                <div className="form-group">
                  <label>Away Team Name:</label>
                  <input
                    type="text"
                    value={scoreboard.team_away || ''}
                    onChange={(e) => handleScoreboardChange('team_away', e.target.value)}
                    placeholder="e.g., Team A"
                  />
                </div>

                <div className="form-group">
                  <label>Home Team Name:</label>
                  <input
                    type="text"
                    value={scoreboard.team_home || ''}
                    onChange={(e) => handleScoreboardChange('team_home', e.target.value)}
                    placeholder="e.g., Team B"
                  />
                </div>
              </div>

              <div className="scoreboard-section">
                <div className="section-title">Score</div>
                
                <div className="score-inputs">
                  <div className="form-group">
                    <label>Away Team Score:</label>
                    <input
                      type="number"
                      min="0"
                      max="999"
                      value={scoreboard.score_away || 0}
                      onChange={(e) => handleScoreboardChange('score_away', parseInt(e.target.value) || 0)}
                    />
                  </div>

                  <div className="score-separator">:</div>

                  <div className="form-group">
                    <label>Home Team Score:</label>
                    <input
                      type="number"
                      min="0"
                      max="999"
                      value={scoreboard.score_home || 0}
                      onChange={(e) => handleScoreboardChange('score_home', parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </div>

              <div className="scoreboard-section">
                <div className="section-title">Game Status</div>
                
                <div className="form-group">
                  <label>Current Quarter:</label>
                  <select
                    value={scoreboard.current_quarter || '1Q'}
                    onChange={(e) => handleScoreboardChange('current_quarter', e.target.value)}
                  >
                    <option value="1Q">1Q</option>
                    <option value="2Q">2Q</option>
                    <option value="3Q">3Q</option>
                    <option value="4Q">4Q</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Current Time (seconds):</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={scoreboard.current_time_sec || 0}
                    onChange={(e) => handleScoreboardChange('current_time_sec', parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="scoreboard-section">
                <div className="section-title">Appearance</div>
                
                <div className="form-group">
                  <label>Position:</label>
                  <select
                    value={scoreboard.position || 'top-right'}
                    onChange={(e) => handleScoreboardChange('position', e.target.value)}
                  >
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Font Size:</label>
                  <input
                    type="number"
                    min="12"
                    max="72"
                    value={scoreboard.font_size || 24}
                    onChange={(e) => handleScoreboardChange('font_size', parseInt(e.target.value) || 24)}
                  />
                </div>

                <div className="form-group">
                  <label>Text Color:</label>
                  <input
                    type="color"
                    value={scoreboard.color || '#ffffff'}
                    onChange={(e) => handleScoreboardChange('color', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Background Color:</label>
                  <input
                    type="color"
                    value={scoreboard.background_color?.substring(0, 7) || '#000000'}
                    onChange={(e) => handleScoreboardChange('background_color', e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Padding:</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={scoreboard.padding || 10}
                    onChange={(e) => handleScoreboardChange('padding', parseInt(e.target.value) || 10)}
                  />
                </div>

                <div className="form-group">
                  <label>Border Radius:</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={scoreboard.border_radius || 5}
                    onChange={(e) => handleScoreboardChange('border_radius', parseInt(e.target.value) || 5)}
                  />
                </div>
              </div>

              <div className="scoreboard-preview">
                <div className="preview-title">Preview</div>
                <div className="preview-box" style={{
                  position: 'relative',
                  width: '100%',
                  height: '200px',
                  backgroundColor: '#f0f0f0',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'flex-end',
                  padding: '10px',
                  boxSizing: 'border-box'
                }}>
                  <div style={{
                    backgroundColor: scoreboard.background_color || 'rgba(0, 0, 0, 0.7)',
                    color: scoreboard.color || 'white',
                    fontSize: `${scoreboard.font_size || 24}px`,
                    padding: `${scoreboard.padding || 10}px`,
                    borderRadius: `${scoreboard.border_radius || 5}px`,
                    fontWeight: 'bold',
                    textAlign: 'center',
                    minWidth: '200px'
                  }}>
                    <div>{scoreboard.team_away || 'Away'} {scoreboard.score_away || 0}</div>
                    <div style={{ fontSize: '12px', marginTop: '4px' }}>
                      {scoreboard.current_quarter || '1Q'} • {Math.floor((scoreboard.current_time_sec || 0) / 60)}:{String((scoreboard.current_time_sec || 0) % 60).padStart(2, '0')}
                    </div>
                    <div>{scoreboard.score_home || 0} {scoreboard.team_home || 'Home'}</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSaveScoreboard}>Save Scoreboard</button>
        </div>
      </div>
    </div>
  )
}
