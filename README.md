# KernelWatch — OS Resource Leak Detective

A local operating-system monitoring dashboard built with Flask, psutil, React, Vite, Recharts and SQLite.

## Requirements
- Python 3.10+
- Node.js 18+

## Run on Windows

### 1. Start the backend
Open PowerShell or Command Prompt:

```powershell
cd KernelWatch\backend
py -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Backend runs at http://127.0.0.1:5000.

### 2. Start the frontend (open a second terminal)

```powershell
cd KernelWatch\frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Features
- Live CPU, RAM, swap and disk utilization
- Process list sorted by resident memory usage
- Recent resource history stored in SQLite
- Heuristic warning for processes with sustained RSS growth

## Note about leak detection
KernelWatch flags a *potential* memory leak when a process's resident memory increases consistently across five observations and grows by at least 50 MiB. This is a demonstration heuristic, not proof of a memory leak. Operating-system process permissions may limit some process details.
