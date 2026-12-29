@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node.exe preview.mjs %*
if errorlevel 1 (
 echo Preview command failed.
 exit /b 1
)
