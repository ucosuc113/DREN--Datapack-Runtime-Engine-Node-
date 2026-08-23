const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  createProject: (options) => ipcRenderer.invoke('create-project', options),
  createFromWorld: (options) => ipcRenderer.invoke('create-from-world', options),
  openProject: () => ipcRenderer.invoke('open-project'),
  onMenuAction: (callback) => ipcRenderer.on('menu-action', (event, action) => callback(action))
});
