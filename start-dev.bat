@echo off
setlocal DisableDelayedExpansion
if defined WEBDAV_DEV_ROOT (cd /d "%WEBDAV_DEV_ROOT%") else (cd /d "%~dp0")
if not exist package.json (
  echo [ERROR] package.json was not found. Keep this BAT in the webdav-md folder.
  exit /b 1
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Install Node.js LTS and restart the launcher.
  exit /b 1
)
if not exist node_modules\vite\bin\vite.js (
  echo [ERROR] Dependencies missing. Run npm install in this folder first.
  exit /b 1
)
echo WebDAV: http://127.0.0.1:5173/
call npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
exit /b %errorlevel%
