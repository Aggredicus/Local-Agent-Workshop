@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22.13 or newer, then reopen Workshop.
 pause
 exit /b 1
)
node.exe launch.mjs
if errorlevel 1 (
 pause
 exit /b 1
)
