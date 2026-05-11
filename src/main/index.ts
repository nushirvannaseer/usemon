import { app, shell, BrowserWindow, ipcMain, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { logPower, getPowerHistory, getWeeklyUsage, getMonthlyUsage, getSetting, setSetting } from './db'
import { getCurrentPower } from './power'

let tray: Tray | null = null
let mainWindow: BrowserWindow | null = null
let isQuitting = false

function createTray(): void {
  const iconImg = nativeImage.createFromPath(join(__dirname, '../../resources/icon.png'))
  tray = new Tray(iconImg.resize({ width: 16, height: 16 }))
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'UseMon', enabled: false },
    { type: 'separator' },
    { label: 'Power: 0W', id: 'power-info' },
    { label: 'Month: 0 kWh', id: 'month-info' },
    { type: 'separator' },
    { label: 'Open Dashboard', click: () => mainWindow?.show() },
    { label: 'Quit', click: () => {
      isQuitting = true
      app.quit()
    }}
  ])

  tray.setToolTip('UseMon Power Monitor')
  tray.setContextMenu(contextMenu)
  
  tray.on('click', () => {
    if (mainWindow) mainWindow.show()
  })
}

function updateTray(power: number, monthlyKwh: number): void {
  if (!tray) return
  const contextMenu = Menu.buildFromTemplate([
    { label: 'UseMon', enabled: false },
    { type: 'separator' },
    { label: `Power: ${power.toFixed(1)}W`, id: 'power-info' },
    { label: `Month: ${monthlyKwh.toFixed(2)} kWh`, id: 'month-info' },
    { type: 'separator' },
    { label: 'Open Dashboard', click: () => mainWindow?.show() },
    { label: 'Quit', click: () => {
      isQuitting = true
      app.quit()
    }}
  ])
  tray.setContextMenu(contextMenu)
  tray.setToolTip(`UseMon: ${power.toFixed(1)}W`)
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 900,
    height: 720,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    if (mainWindow) mainWindow.show()
  })

  mainWindow.on('close', (event) => {
    const minimizeToTray = getSetting('minimizeToTray') === 'true'
    if (!isQuitting && minimizeToTray) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC handlers
  ipcMain.handle('get-current-power', async () => {
    return await getCurrentPower()
  })

  ipcMain.handle('get-power-history', async () => {
    return getPowerHistory(60) // Last 60 readings
  })

  ipcMain.handle('get-weekly-usage', async () => {
    return getWeeklyUsage()
  })

  ipcMain.handle('get-setting', (_, key: string) => {
    return getSetting(key)
  })

  ipcMain.handle('get-monthly-usage', async () => {
    return getMonthlyUsage()
  })

  ipcMain.handle('set-startup', (_, enabled: boolean) => {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      openAsHidden: true
    })
    setSetting('runOnStartup', enabled ? 'true' : 'false')
  })

  createWindow()
  createTray()

  // Background monitoring loop
  setInterval(async () => {
    try {
      const power = await getCurrentPower()
      logPower(power)
      
      const monthly = getMonthlyUsage()
      updateTray(power, monthly.totalKwh)
    } catch (e) {
      console.error('Failed to log power:', e)
    }
  }, 10000) // Every 10 seconds

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  const minimizeToTray = getSetting('minimizeToTray') === 'true'
  if (minimizeToTray) {
    // Window is hidden, not closed
  } else if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
