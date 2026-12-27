@echo off
setlocal
cd /d "%~dp0"
if not exist studio.js (
 echo Run npm ci and npm run build before launching Workshop.
 pause
 exit /b 1
)
powershell.exe -NoProfile -File "%~dp0launch.ps1"
if errorlevel 1 pause
