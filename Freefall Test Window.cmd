@echo off
setlocal
node "%~dp0freefall-prepare.mjs" --check
if errorlevel 1 (
 pause
 exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -File "%~dp0freefall-desktop-fixture.ps1"
if errorlevel 1 pause
