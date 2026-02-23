const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApi', {
  getStatus: () => ipcRenderer.invoke('service:status'),
  startServer: (port) => ipcRenderer.invoke('service:start', port),
  stopServer: () => ipcRenderer.invoke('service:stop'),
  getData: (params) => ipcRenderer.invoke('service:get-data', params),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setBaseUrl: (url) => ipcRenderer.invoke('settings:set-base-url', url),
  copyTrackingSnippet: () => ipcRenderer.invoke('snippet:tracking'),
  copyFormSnippet: () => ipcRenderer.invoke('snippet:form'),
  openExternal: (url) => ipcRenderer.invoke('external:open', url)
});
