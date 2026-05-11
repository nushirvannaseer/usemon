import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getCurrentPower: () => Promise<number>
      getPowerHistory: () => Promise<any[]>
      getWeeklyUsage: () => Promise<{ totalKwh: number; avgWatts: number }>
      getMonthlyUsage: () => Promise<{ totalKwh: number; avgWatts: number }>
      getSetting: (key: string) => Promise<string | null>
      setSetting: (key: string, value: string) => Promise<void>
      setStartup: (enabled: boolean) => Promise<void>
    }
  }
}
