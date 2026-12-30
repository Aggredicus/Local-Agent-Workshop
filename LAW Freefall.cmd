@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "LAW_FREEFALL=1"
if /i "%~1"=="stop" (
 node preview.mjs stop
 exit /b
)
if /i "%~1"=="status" (
 node preview.mjs status
 exit /b
)
node preview.mjs status 2>nul || node preview.mjs start
if errorlevel 1 (
 echo Unable to start the isolated Freefall workspace.
 pause
 exit /b 1
)
for %%C in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe") do (
 if exist "%%~C" (
  start "" "%%~C" "http://127.0.0.1:17463/#repository"
  exit /b 0
 )
)
echo Open http://127.0.0.1:17463/#repository in Chrome.
pause
