const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('monitorSettings', {
  save: (input) => ipcRenderer.invoke('monitor-profile-save', input),
});
