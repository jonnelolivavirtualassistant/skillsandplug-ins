@echo off
rem Double-click to install the video skills and Claude plugins for every AI app on this PC.
rem Extra options work too, for example:  install.cmd --dry-run
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org , then run this again.
  pause
  exit /b 1
)
node install.mjs %*
echo.
pause
