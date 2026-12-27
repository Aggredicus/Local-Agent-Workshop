@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$f=Join-Path $env:LOCALAPPDATA 'ForgeDesk\downloads.json'; if(Test-Path $f){$d=Get-Content $f -Raw | ConvertFrom-Json; if(Get-Process -Id $d.pid -ErrorAction SilentlyContinue){Write-Host 'Download worker already active.';exit 1}}"
if errorlevel 1 exit /b
node download-models.mjs

