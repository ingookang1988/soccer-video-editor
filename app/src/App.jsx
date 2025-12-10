import React, { useState, useEffect } from 'react'
import './App.css'
import MatchList from './components/MatchList'
import VideoEditor from './components/VideoEditor'
import NewMatchForm from './components/NewMatchForm'

export default function App() {
  const [currentView, setCurrentView] = useState('list') // 'list', 'new', 'edit'
  const [matches, setMatches] = useState([])
  const [selectedMatch, setSelectedMatch] = useState(null)
  const [backendStatus, setBackendStatus] = useState(null)
  const [loading, setLoading] = useState(true)

  // Check backend health on mount
  useEffect(() => {
    checkBackendHealth()
    loadMatches()
  }, [])

  const checkBackendHealth = async () => {
    try {
      const health = await window.electronAPI.checkBackendHealth()
      setBackendStatus(health)
      console.log('Backend status:', health)
    } catch (error) {
      console.error('Failed to check backend health:', error)
      setBackendStatus({ error: error.message })
    }
  }

  const loadMatches = async () => {
    try {
      setLoading(true)
      const result = await window.electronAPI.listMatches()
      if (result.error) {
        console.error('Error loading matches:', result.error)
        setMatches([])
      } else {
        setMatches(result.items || [])
      }
    } catch (error) {
      console.error('Error loading matches:', error)
      setMatches([])
    } finally {
      setLoading(false)
    }
  }

  const handleCreateMatch = async (matchData) => {
    try {
      const result = await window.electronAPI.createMatch(matchData)
      if (result.error) {
        alert(`Error creating match: ${result.error}`)
      } else {
        alert('Match created successfully!')
        await loadMatches()
        setCurrentView('list')
      }
    } catch (error) {
      alert(`Error: ${error.message}`)
    }
  }

  const handleSelectMatch = (match) => {
    setSelectedMatch(match)
    setCurrentView('edit')
  }

  const handleBackToList = () => {
    setSelectedMatch(null)
    setCurrentView('list')
    loadMatches()
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>⚽ Soccer Video Editor</h1>
        <div className="header-status">
          {backendStatus?.status === 'ok' ? (
            <span className="status-ok">✓ Backend Ready</span>
          ) : (
            <span className="status-error">✗ Backend Error</span>
          )}
        </div>
      </header>

      <main className="app-main">
        {currentView === 'list' && (
          <div className="view-container">
            <div className="view-header">
              <h2>My Projects</h2>
              <button 
                className="btn btn-primary"
                onClick={() => setCurrentView('new')}
              >
                + New Project
              </button>
            </div>
            {loading ? (
              <div className="loading">Loading projects...</div>
            ) : (
              <MatchList 
                matches={matches}
                onSelectMatch={handleSelectMatch}
              />
            )}
          </div>
        )}

        {currentView === 'new' && (
          <div className="view-container">
            <div className="view-header">
              <h2>Create New Project</h2>
              <button 
                className="btn btn-secondary"
                onClick={() => setCurrentView('list')}
              >
                ← Back
              </button>
            </div>
            <NewMatchForm onSubmit={handleCreateMatch} />
          </div>
        )}

        {currentView === 'edit' && selectedMatch && (
          <VideoEditor 
            match={selectedMatch}
            onBack={handleBackToList}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>Soccer Video Editor v0.1.0 - Milestone 1 MVP</p>
      </footer>
    </div>
  )
}
