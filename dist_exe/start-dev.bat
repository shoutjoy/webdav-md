@echo off
setlocal DisableDelayedExpansion
if not defined WEBDAV_DEV_ROOT set "WEBDAV_DEV_ROOT=%~dp0.."
if not exist "%WEBDAV_DEV_ROOT%\start-dev.bat" (
  echo [ERROR] Keep dist_exe inside webdav-md, or use the EXE to select the project folder.
  pause
  exit /b 1
)
call "%WEBDAV_DEV_ROOT%\start-dev.bat"
if errorlevel 1 pause
