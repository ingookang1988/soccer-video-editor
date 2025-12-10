import React from 'react'
import './MatchList.css'

export default function MatchList({ matches, onSelectMatch }) {
  if (matches.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📹</div>
        <h3>No projects yet</h3>
        <p>Create a new project to get started with video editing</p>
      </div>
    )
  }

  const getStatusColor = (status) => {
    const colors = {
      'NEW': '#94a3b8',
      'INGESTING': '#f59e0b',
      'READY': '#3b82f6',
      'EDITING': '#8b5cf6',
      'RENDERED': '#10b981',
      'UPLOADED': '#06b6d4'
    }
    return colors[status] || '#6b7280'
  }

  return (
    <div className="match-list">
      <div className="match-grid">
        {matches.map((match) => (
          <div 
            key={match.id}
            className="match-card"
            onClick={() => onSelectMatch(match)}
          >
            <div className="match-card-header">
              <h3>{match.title}</h3>
              <span 
                className="status-badge"
                style={{ backgroundColor: getStatusColor(match.status) }}
              >
                {match.status}
              </span>
            </div>
            
            <div className="match-card-body">
              <div className="match-info">
                <div className="info-row">
                  <span className="label">Date:</span>
                  <span className="value">{match.date}</span>
                </div>
                <div className="info-row">
                  <span className="label">Teams:</span>
                  <span className="value">{match.team_home} vs {match.team_away}</span>
                </div>
                <div className="info-row">
                  <span className="label">Created:</span>
                  <span className="value">
                    {new Date(match.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="match-card-footer">
              <button className="btn-edit">Edit Project →</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
