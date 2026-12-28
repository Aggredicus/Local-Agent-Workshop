@echo off
setlocal
cd /d "%~dp0"
node.exe launch.mjs --check && node.exe arm.mjs
pause
