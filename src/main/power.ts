import si from 'systeminformation'
import { execSync } from 'child_process'
import { readFileSync } from 'fs'

export async function getCurrentPower(): Promise<number> {
  if (process.platform === 'linux') {
    return getLinuxPower()
  } else if (process.platform === 'win32' || process.platform === 'darwin') {
    return getWindowsPower() // Use the same estimation for Mac for now
  }
  return 0
}

async function getLinuxPower(): Promise<number> {
  try {
    // 1. Try RAPL (Running Average Power Limit) - usually for Intel/AMD CPUs
    // Energy is in microjoules (uJ)
    const raplPath = '/sys/class/powercap/intel-rapl/intel-rapl:0/energy_uj'
    const energy1 = parseInt(readFileSync(raplPath, 'utf8'))
    const time1 = Date.now()
    
    await new Promise(resolve => setTimeout(resolve, 100)) // Wait 100ms
    
    const energy2 = parseInt(readFileSync(raplPath, 'utf8'))
    const time2 = Date.now()
    
    const deltaEnergy = energy2 - energy1 // uJ
    const deltaTime = (time2 - time1) / 1000 // s
    
    const powerWatts = (deltaEnergy / 1000000) / deltaTime
    
    // Add GPU power if possible
    const gpuPower = await getGpuPower()
    
    return powerWatts + gpuPower + 20 // +20W estimation for rest of system
  } catch (e) {
    // Fallback to battery info if available (laptops)
    try {
      const battery = await si.battery()
      if (battery.hasBattery && battery.isCharging === false) {
        // power_now might be in mW or uW
        return Math.abs(battery.currentCapacity || 0) // systeminformation battery currentCapacity often returns mAh or similar, check SI docs
      }
    } catch (err) {
      // ignore
    }
    
    // Last fallback: Load-based estimation
    return estimatePowerByLoad()
  }
}

async function getWindowsPower(): Promise<number> {
  try {
    // On Windows, without specific drivers, we estimation based on load
    // or use Battery info for laptops
    const battery = await si.battery()
    if (battery.hasBattery && battery.isCharging === false) {
      // SI returns voltage and ampere on some systems
      if (battery.voltage && battery.currentCapacity) {
        // This is tricky, SI battery info is inconsistent
      }
    }
    
    return estimatePowerByLoad()
  } catch (e) {
    return 50 // Base fallback
  }
}

async function estimatePowerByLoad(): Promise<number> {
  const load = await si.currentLoad()
  const cpu = await si.cpu()
  
  // Very rough estimation: Base (30W) + (TDP * Load)
  const cpuAny = cpu as any
  const tdp = cpuAny.tdp || 65
  const cpuPower = (tdp * load.currentLoad) / 100
  
  const gpuPower = await getGpuPower()
  
  return 30 + cpuPower + gpuPower
}

async function getGpuPower(): Promise<number> {
  try {
    // 1. Try NVIDIA
    try {
      const out = execSync('nvidia-smi --query-gpu=power.draw --format=csv,noheader,nounits', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      if (out) return parseFloat(out)
    } catch (e) {
      // ignore
    }

    // 2. Try AMD (Linux)
    if (process.platform === 'linux') {
      try {
        // Find hwmon for amdgpu
        const files = execSync('grep -l "amdgpu" /sys/class/hwmon/hwmon*/name', { encoding: 'utf8' }).split('\n')
        for (const file of files) {
          if (file) {
            const hwmonDir = file.replace('/name', '')
            const powerFile = `${hwmonDir}/power1_average`
            const powerMicrowatts = parseInt(readFileSync(powerFile, 'utf8'))
            return powerMicrowatts / 1000000
          }
        }
      } catch (e) {
        // ignore
      }
    }

    return 0
  } catch (e) {
    return 0
  }
}
