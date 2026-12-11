@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    echo [Setup] Creating virtual environment...
    py -3.10 -m venv .venv 2>nul || python -m venv .venv
    echo [Setup] Installing dependencies...
    ".venv\Scripts\python.exe" -m pip install --upgrade pip
    ".venv\Scripts\python.exe" -m pip install -r requirements.txt
)
if not exist "backend\.env" (
    echo.
    echo [!] backend\.env is missing.
    echo     Copy .env.example to backend\.env, then add your GOOGLE_API_KEY.
    echo.
    pause
    exit /b 1
)
if not exist "backend\app.db" (
    echo [Setup] Seeding demo database...
    ".venv\Scripts\python.exe" backend\seed_data.py
)
echo.
echo Starting Carelytics AI at http://127.0.0.1:8080 ...
echo Press Ctrl+C in this window to stop the server.
echo.
start "" http://127.0.0.1:8080
".venv\Scripts\python.exe" backend\run_server.py
pause
