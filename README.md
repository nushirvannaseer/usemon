# UseMon - Power Consumption Monitor

UseMon is a premium, glassmorphic Electron application that monitors and logs your PC's power consumption in real-time. It provides detailed historical charts and calculates weekly kWh usage to help you estimate your electricity costs.

## Features
- **Real-time Monitoring**: Instantaneous wattage display using hardware sensors (RAPL on Linux, Load-estimation on Windows).
- **Historical Logging**: Stores power data in a local SQLite database for long-term analysis.
- **Weekly Summary**: Automatically calculates total energy consumed (kWh) and average power draw.
- **Cost Estimation**: Enter your electricity rate to see real-time cost projections.
- **Modern UI**: A stunning dashboard built with React, Recharts, and Framer Motion, featuring a dark mode aesthetic with vibrant accents.

## Supported Platforms
- **Windows**: Estimation based on CPU/GPU load and battery metrics.
- **Linux**: High-accuracy monitoring using Intel/AMD RAPL (requires access to `/sys/class/powercap`).

## Development
```bash
pnpm install
pnpm dev
```
