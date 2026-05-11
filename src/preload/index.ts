import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
const api = {
  getCurrentPower: () => ipcRenderer.invoke('get-current-power'),
  getPowerHistory: () => ipcRenderer.invoke('get-power-history'),
  getWeeklyUsage: () => ipcRenderer.invoke('get-weekly-usage'),
  getMonthlyUsage: () => ipcRenderer.invoke('get-monthly-usage'),
  getSetting: (key: string) => ipcRenderer.invoke('get-setting', key),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('set-setting', key, value),
  setStartup: (enabled: boolean) => ipcRenderer.invoke('set-startup', enabled)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
