@echo off
setlocal
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Node.js 22 or newer is required. Install Node.js and Ollama before starting Freefall.
 pause
 exit /b 1
)
node "%~dp0freefall-prepare.mjs" --check
if errorlevel 1 (
 pause
 exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -File "%~dp0freefall-desktop.ps1"
if errorlevel 1 pause
