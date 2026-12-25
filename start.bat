@echo off
REM Pool & Waterfall platform - start script (Windows)
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  if not exist node_modules (
    echo First run: installing dependencies - needs internet once...
    call npm install || goto :err
  )
  echo Starting on http://localhost:5173 ...
  call npm run dev -- --open
  goto :eof
)
where python >nul 2>nul
if %errorlevel%==0 if exist dist\index.html (
  echo Node.js not found - serving the pre-built app with Python on http://localhost:8080
  start "" http://localhost:8080
  python -m http.server 8080 --directory dist
  goto :eof
)
echo Please install Node.js 18+ from https://nodejs.org (or Python 3) and run this file again.
:err
pause
