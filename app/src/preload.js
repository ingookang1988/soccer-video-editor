import { contextBridge, ipcRenderer } from 'electron'

// Expose IPC methods to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Backend health check
  checkBackendHealth: () => ipcRenderer.invoke('backend:health'),
  
  // File operations
  selectVideoFile: () => ipcRenderer.invoke('file:select-video'),
  
  // Match operations
  createMatch: (matchData) => ipcRenderer.invoke('backend:create-match', matchData),
  listMatches: () => ipcRenderer.invoke('backend:list-matches'),
  getMatch: (matchId) => ipcRenderer.invoke('backend:get-match', matchId),
  
  // Segment operations
  getSegments: (matchId) => ipcRenderer.invoke('backend:get-segments', matchId),
  updateSegments: (matchId, segments) => ipcRenderer.invoke('backend:update-segments', matchId, segments),
  
  // Job operations
  createEditJob: (editRequest) => ipcRenderer.invoke('backend:create-edit-job', editRequest),
  getJobStatus: (jobId) => ipcRenderer.invoke('backend:get-job-status', jobId)
})
