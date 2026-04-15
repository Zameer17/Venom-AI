const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('venom', {
  closePopup:  () => ipcRenderer.send('close-popup'),
  showPopup:   () => ipcRenderer.send('show-popup'),
  quitApp:     () => ipcRenderer.send('quit-app'),
  runCommand:  (type, payload) => ipcRenderer.invoke('run-command', { type, payload }),
  onPythonMsg: (cb) => ipcRenderer.on('python-message', (event, data) => cb(data)),
  offPythonMsg:() => ipcRenderer.removeAllListeners('python-message'),
})