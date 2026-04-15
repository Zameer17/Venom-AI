const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage, globalShortcut, shell } = require('electron')
const path  = require('path')
const { exec, spawn } = require('child_process')
const os    = require('os')
const fs    = require('fs')
const http  = require('http')

let tray       = null
let popup      = null
let pyVoice    = null
let ollamaProc = null
const isDev    = process.env.NODE_ENV === 'development' || !app.isPackaged

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) { app.quit() }

app.commandLine.appendSwitch('disk-cache-dir', path.join(os.tmpdir(), 'venom-cache'))
app.commandLine.appendSwitch('use-fake-ui-for-media-stream')

if (!isDev) {
  app.setLoginItemSettings({ openAtLogin: true, path: process.execPath })
}

// ── Shell helper ──────────────────────────────────────────────────────────
function run(cmd) {
  return new Promise((resolve) => {
    exec(cmd, { shell: true }, (err) => {
      if (err) resolve({ ok: false, msg: err.message })
      else resolve({ ok: true, msg: 'Done.' })
    })
  })
}

// ── Auto-start Ollama ─────────────────────────────────────────────────────
function startOllama() {
  exec('curl -s http://localhost:11434', (err, stdout) => {
    if (stdout && stdout.includes('Ollama')) { console.log('✅ Ollama running'); return }
    const env = { ...process.env, OLLAMA_MODELS: 'D:\\Downloads\\ollama' }
    ollamaProc = spawn('ollama', ['serve'], { detached: true, shell: true, env, stdio: 'ignore' })
    ollamaProc.unref()
    console.log('✅ Ollama started')
  })
}

// ── Auto-start Python voice engine ───────────────────────────────────────
function startVoiceEngine() {
  const voicePath = path.join(__dirname, '../python/voice_engine.py')
  if (!fs.existsSync(voicePath)) { console.warn('voice_engine.py not found'); return }
  try {
    pyVoice = spawn('python', [voicePath], { detached: false, shell: true })
    pyVoice.stdout?.on('data', d => console.log('Voice:', d.toString().trim()))
    pyVoice.stderr?.on('data', d => console.warn('VoiceErr:', d.toString().trim()))
    console.log('✅ Voice engine started')
  } catch (e) { console.warn('Voice engine failed:', e.message) }
}

// ── Callback server — receives messages from Python ───────────────────────
function startCallbackServer() {
  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return }

    if (req.method === 'POST' && req.url === '/message') {
      let body = ''
      req.on('data', chunk => body += chunk)
      req.on('end', () => {
        try {
          const data = JSON.parse(body)
          if (popup && !popup.isDestroyed()) {
            popup.webContents.send('python-message', data)
          }
        } catch(e) {}
        res.writeHead(200); res.end(JSON.stringify({ ok: true }))
      })
    } else { res.writeHead(404); res.end() }
  })
  server.listen(5052, '127.0.0.1', () => console.log('✅ Callback server on 5052'))
}

// ── Tray ──────────────────────────────────────────────────────────────────
function createTray() {
  let icon
  const iconPath = path.join(__dirname, '../src/assets/icons/venom.ico')
  try {
    icon = nativeImage.createFromPath(iconPath)
    if (icon.isEmpty()) throw new Error('empty')
  } catch {
    icon = nativeImage.createFromDataURL(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAdgAAAHYBTnsmCAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAABSSURBVDiNY/z//z8DMoBJT09PnpaWxkhLS8tISkpixGMfIyMjIyMuAxiJtJ+RgYGBgZGBkZGBkZGBkZGBkZGBkZGBkZGBkZGBkZGBkZGB4T8ABgAI8A8Z3LqDUAAAAABJRU5ErkJggg=='
    )
  }
  tray = new Tray(icon)
  tray.setToolTip('Venom AI')
  tray.on('click',        () => showPopup())
  tray.on('double-click', () => showPopup())
  const menu = Menu.buildFromTemplate([
    { label: '🖤 Venom AI', enabled: false },
    { type: 'separator' },
    { label: 'Open',    click: () => showPopup() },
    { label: 'Restart', click: () => { app.relaunch(); app.exit(0) } },
    { type: 'separator' },
    { label: 'Quit',    click: () => app.quit() },
  ])
  tray.on('right-click', () => tray.popUpContextMenu(menu))
}

// ── Popup ─────────────────────────────────────────────────────────────────
function createPopup() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  popup = new BrowserWindow({
    width: 420, height: 640,
    x: width - 434, y: height - 654,
    frame: false, transparent: true,
    resizable: false, skipTaskbar: true,
    alwaysOnTop: true, show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  popup.webContents.session.setPermissionRequestHandler((wc, p, cb) => cb(true))
  popup.webContents.session.setPermissionCheckHandler(() => true)

  if (isDev) { popup.loadURL('http://localhost:5173') }
  else { popup.loadFile(path.join(__dirname, '../dist/index.html')) }

  // Blur with delay — prevents hotkey hiding popup instantly
  let blurTimer = null
  popup.on('blur', () => {
    blurTimer = setTimeout(() => {
      if (popup && !popup.isDestroyed() && !popup.isFocused()) popup.hide()
    }, 200)
  })
  popup.on('focus', () => { if (blurTimer) { clearTimeout(blurTimer); blurTimer = null } })
  popup.on('closed', () => { popup = null })
  console.log('Popup created')
}

function showPopup() {
  console.log('showPopup')
  if (!popup || popup.isDestroyed()) {
    createPopup()
    popup.webContents.once('did-finish-load', () => {
      setTimeout(() => {
        if (popup && !popup.isDestroyed()) {
          const { width, height } = screen.getPrimaryDisplay().workAreaSize
          popup.setPosition(width - 434, height - 654)
          popup.show(); popup.focus()
        }
      }, 150)
    })
    return
  }
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  popup.setPosition(width - 434, height - 654)
  popup.show(); popup.focus()
}

function hidePopup() {
  if (popup && !popup.isDestroyed()) popup.hide()
}

function togglePopup() {
  if (!popup || popup.isDestroyed()) { showPopup(); return }
  if (popup.isVisible()) { hidePopup() } else { showPopup() }
}

// ── IPC ───────────────────────────────────────────────────────────────────
ipcMain.on('close-popup', () => hidePopup())
ipcMain.on('quit-app',    () => app.quit())
ipcMain.on('show-popup',  () => showPopup())

ipcMain.handle('run-command', async (event, { type, payload }) => {
  switch (type) {
    case 'open-app': {
      const apps = {
        chrome: 'start "" "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"',
        firefox:'start "" "C:\\Program Files\\Mozilla Firefox\\firefox.exe"',
        vscode: 'code', notepad: 'notepad', explorer: 'explorer',
        discord:`start "" "${os.homedir()}\\AppData\\Local\\Discord\\Update.exe" --processStart Discord.exe`,
        spotify:`start "" "${os.homedir()}\\AppData\\Roaming\\Spotify\\Spotify.exe"`,
        steam:  'start "" "C:\\Program Files (x86)\\Steam\\Steam.exe"',
        terminal:'start cmd', calculator:'calc', paint:'mspaint', task:'taskmgr',
      }
      return run(apps[payload?.toLowerCase()] || `start "" "${payload}"`)
    }
    case 'open-url':
      shell.openExternal(payload?.startsWith('http') ? payload : `https://${payload}`)
      return { ok: true, msg: `Opening ${payload}` }
    case 'volume-up':   return run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]175)"')
    case 'volume-down': return run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]174)"')
    case 'volume-mute': return run('powershell -c "(New-Object -ComObject WScript.Shell).SendKeys([char]173)"')
    case 'lock':        return run('rundll32.exe user32.dll,LockWorkStation')
    case 'sleep':       return run('rundll32.exe powrprof.dll,SetSuspendState 0,1,0')
    case 'shutdown':    return run('shutdown /s /t 10')
    case 'cancel-shutdown': return run('shutdown /a')
    case 'restart':     return run('shutdown /r /t 10')
    case 'open-folder': {
      const f = {
        downloads: `${os.homedir()}\\Downloads`, desktop: `${os.homedir()}\\Desktop`,
        documents: `${os.homedir()}\\Documents`, pictures: `${os.homedir()}\\Pictures`,
      }
      return run(`explorer "${f[payload?.toLowerCase()] || payload}"`)
    }
    case 'quit':
      setTimeout(() => app.quit(), 2000)
      return { ok: true, msg: 'Goodbye.' }
    default: return { ok: false, msg: `Unknown: ${type}` }
  }
})

// ── App ready ─────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  app.setAppUserModelId('Venom AI')
  startOllama()
  startCallbackServer()
  startVoiceEngine()
  createTray()
  createPopup()

  // Hotkeys — try all, use first available
  const hotkeys = ['CommandOrControl+Alt+V', 'Alt+V', 'CommandOrControl+Shift+V', 'F9']
  for (const key of hotkeys) {
    try {
      const ok = globalShortcut.register(key, () => {
        console.log('Hotkey:', key)
        togglePopup()
      })
      if (ok) { console.log(`✅ Hotkey: ${key}`); break }
      else console.warn(`Hotkey taken: ${key}`)
    } catch (e) { console.warn('Hotkey error:', key) }
  }
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  try { if (pyVoice) pyVoice.kill() } catch(e) {}
})
app.on('window-all-closed', (e) => e.preventDefault())