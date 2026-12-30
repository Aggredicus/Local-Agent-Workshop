@echo off
setlocal DisableDelayedExpansion
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22 or newer first.
 pause
 exit /b 1
)
node "%~dp0freefall-prepare.mjs"
set "result=%errorlevel%"
pause
exit /b %result%
