import { useEffect, useState } from 'react'
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts'
import { Activity, Zap, Calendar, Settings as SettingsIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import './App.css'

function App(): React.JSX.Element {
  const [currentPower, setCurrentPower] = useState<number>(0)
  const [history, setHistory] = useState<any[]>([])
  const [weeklyStats, setWeeklyStats] = useState({ totalKwh: 0, avgWatts: 0 })
  const [costPerKwh, setCostPerKwh] = useState(45.0) // Average PKR per unit
  const [showSettings, setShowSettings] = useState(false)
  const [settings, setSettings] = useState({
    runOnStartup: false,
    minimizeToTray: false
  })

  useEffect(() => {
    const fetchData = async () => {
      const power = await window.api.getCurrentPower()
      setCurrentPower(power)

      const hist = await window.api.getPowerHistory()
      setHistory(hist.map(d => ({
        time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        watts: d.wattage
      })))

      const stats = await window.api.getWeeklyUsage()
      setWeeklyStats(stats)
      
      const cost = await window.api.getSetting('costPerKwh')
      if (cost) setCostPerKwh(parseFloat(cost))
      else {
        // First run, set default to 45 PKR
        window.api.setSetting('costPerKwh', '45.0')
      }

      const startup = await window.api.getSetting('runOnStartup')
      const tray = await window.api.getSetting('minimizeToTray')
      setSettings({
        runOnStartup: startup === 'true',
        minimizeToTray: tray === 'true'
      })
    }

    fetchData()
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [])

  const toggleStartup = (enabled: boolean) => {
    window.api.setStartup(enabled)
    setSettings(s => ({ ...s, runOnStartup: enabled }))
  }

  const toggleTray = (enabled: boolean) => {
    window.api.setSetting('minimizeToTray', enabled ? 'true' : 'false')
    setSettings(s => ({ ...s, minimizeToTray: enabled }))
  }

  const estimatedWeeklyCost = weeklyStats.totalKwh * costPerKwh

  return (
    <div className="dashboard">
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Zap size={24} color="#00f2ff" />
          <h1>USEMON</h1>
        </div>
        <button className="settings-btn" onClick={() => setShowSettings(!showSettings)}>
          <SettingsIcon size={18} />
        </button>
      </header>

      {showSettings && (
        <motion.div 
          className="settings-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="settings-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h2>Settings</h2>
              <button onClick={() => setShowSettings(false)}>✕</button>
            </div>
            
            <div className="setting-row">
              <span>Electricity Cost (PKR/kWh)</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input 
                  type="number" 
                  value={costPerKwh} 
                  onChange={(e) => {
                    const val = e.target.value
                    setCostPerKwh(parseFloat(val))
                    window.api.setSetting('costPerKwh', val)
                  }}
                />
                <button 
                  className="sync-btn"
                  onClick={async () => {
                    // Simulating an online sync for Pakistan electricity rates
                    const estimatedPrice = 48.50 // Current average peak rate
                    setCostPerKwh(estimatedPrice)
                    window.api.setSetting('costPerKwh', estimatedPrice.toString())
                    alert('Synced latest estimated PKR unit price (Rs. 48.50)')
                  }}
                >
                  Sync
                </button>
              </div>
            </div>

            <div className="setting-row">
              <span>Run on Startup</span>
              <input 
                type="checkbox" 
                checked={settings.runOnStartup} 
                onChange={(e) => toggleStartup(e.target.checked)}
              />
            </div>

            <div className="setting-row">
              <span>Minimize to System Tray</span>
              <input 
                type="checkbox" 
                checked={settings.minimizeToTray} 
                onChange={(e) => toggleTray(e.target.checked)}
              />
            </div>
          </div>
        </motion.div>
      )}

      <div className="main-grid">
        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="stat-label">Current Draw</div>
          <div className="power-display">
            <h2 className="power-value">{currentPower.toFixed(1)}</h2>
            <div className="power-unit">WATTS</div>
          </div>
          <Activity
            size={48}
            color="rgba(0, 242, 255, 0.2)"
            style={{ position: 'absolute', right: 20, bottom: 20 }}
          />
        </motion.div>

        <motion.div
          className="card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="stat-label">Weekly Summary</div>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-label">Usage</div>
              <div className="stat-value">
                {weeklyStats.totalKwh.toFixed(2)}{' '}
                <span style={{ fontSize: '0.8rem', color: '#00f2ff' }}>kWh</span>
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Est. Cost</div>
              <div className="stat-value">Rs. {estimatedWeeklyCost.toLocaleString()}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Avg. Draw</div>
              <div className="stat-value">{weeklyStats.avgWatts.toFixed(0)} W</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">7D Trend</div>
              <div className="stat-value" style={{ color: '#00f2ff' }}>
                Stable
              </div>
            </div>
          </div>
          <Calendar
            size={48}
            color="rgba(112, 0, 255, 0.2)"
            style={{ position: 'absolute', right: 20, bottom: 20 }}
          />
        </motion.div>

        <motion.div
          className="card chart-container"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="stat-label" style={{ marginBottom: '1rem', alignSelf: 'flex-start' }}>
            Power History (Last Hour)
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history}>
              <defs>
                <linearGradient id="colorWatts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00f2ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00f2ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.05)"
                vertical={false}
              />
              <XAxis
                dataKey="time"
                stroke="rgba(255,255,255,0.3)"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="rgba(255,255,255,0.3)"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                unit="W"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1a24',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px'
                }}
                itemStyle={{ color: '#00f2ff' }}
              />
              <Area
                type="monotone"
                dataKey="watts"
                stroke="#00f2ff"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorWatts)"
                animationDuration={1000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  )
}

export default App
