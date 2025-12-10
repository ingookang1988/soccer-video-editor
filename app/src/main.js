import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import axios from 'axios'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

let mainWindow
let pythonProcess = null
const BACKEND_PORT = 8000
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`

// ============================================================================
// Python Backend Management
// ============================================================================

function startPythonBackend() {
  return new Promise(async (resolve, reject) => {
    // Check if backend is already running
    try {
      const response = await axios.get(`${BACKEND_URL}/health`, { timeout: 500 })
      if (response.data.status === 'ok') {
        console.log('Backend is already running.')
        return resolve()
      }
    } catch (error) {
      // Backend not running, proceed to start
    }

    console.log("Starting Python backend...")
    
    // Determine Python executable path
    const pythonExe = process.platform === 'win32' ? 'python' : 'python3'
    const backendPath = join(__dirname, '..', '..', 'backend', 'main.py')
    
    pythonProcess = spawn(pythonExe, [backendPath, '--port', BACKEND_PORT.toString()], {
      stdio: 'inherit',
      shell: process.platform === 'win32'
    })
    
    pythonProcess.on('error', (error) => {
      console.error('Failed to start Python backend:', error)
      reject(error)
    })
    
    // Wait for backend to be ready
    const checkBackend = setInterval(async () => {
      try {
        const response = await axios.get(`${BACKEND_URL}/health`, { timeout: 1000 })
        if (response.data.status === 'ok') {
          console.log('Backend is ready!')
          clearInterval(checkBackend)
          resolve()
        }
      } catch (error) {
        // Still waiting...
      }
    }, 500)
    
    // Timeout after 30 seconds
    setTimeout(() => {
      clearInterval(checkBackend)
      reject(new Error('Backend startup timeout'))
    }, 30000)
  })
}

function stopPythonBackend() {
  if (pythonProcess) {
    console.log('Stopping Python backend...')
    pythonProcess.kill()
    pythonProcess = null
  }
}

// ============================================================================
// Electron Window Management
// ============================================================================

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  })
  
  const isDev = process.env.NODE_ENV === 'development'
  
  if (isDev) {
    // In development, load from Vite dev server
    mainWindow.loadURL('http://127.0.0.1:5173')
    mainWindow.webContents.openDevTools()
  } else {
    // In production, load from built files
    mainWindow.loadFile(join(__dirname, '..', 'dist', 'index.html'))
  }
  
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ============================================================================
// IPC Handlers
// ============================================================================

ipcMain.handle('backend:health', async () => {
  try {
    const response = await axios.get(`${BACKEND_URL}/health`)
    return response.data
  } catch (error) {
    return { error: error.message }
  }
})

ipcMain.handle('file:select-video', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Video Files', extensions: ['mp4', 'avi', 'mov', 'mkv', 'flv', 'wmv'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  })
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0]
  }
  return null
})

ipcMain.handle('backend:create-match', async (event, matchData) => {
  try {
    const response = await axios.post(`${BACKEND_URL}/matches`, matchData)
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

ipcMain.handle('backend:list-matches', async () => {
  try {
    const response = await axios.get(`${BACKEND_URL}/matches`)
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

ipcMain.handle('backend:get-match', async (event, matchId) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/matches/${matchId}`)
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

ipcMain.handle('backend:get-segments', async (event, matchId) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/matches/${matchId}/segments`)
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

ipcMain.handle('backend:update-segments', async (event, matchId, segments) => {
  try {
    const response = await axios.put(`${BACKEND_URL}/matches/${matchId}/segments`, { segments })
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

ipcMain.handle('backend:create-edit-job', async (event, editRequest) => {
  try {
    const response = await axios.post(`${BACKEND_URL}/jobs/edit`, editRequest)
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

ipcMain.handle('backend:get-job-status', async (event, jobId) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/jobs/${jobId}`)
    return response.data
  } catch (error) {
    return { error: error.response?.data || error.message }
  }
})

// ============================================================================
// App Lifecycle
// ============================================================================

app.on('ready', async () => {
  try {
    // Start Python backend
    await startPythonBackend()
    
    // Create window
    createWindow()
  } catch (error) {
    console.error('Failed to start application:', error)
    dialog.showErrorBox('Startup Error', `Failed to start application: ${error.message}`)
    app.quit()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})

app.on('before-quit', () => {
  stopPythonBackend()
})
