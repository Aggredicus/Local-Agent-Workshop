@echo off
setlocal
set "dest=%LOCALAPPDATA%\FreefallDesktop"
echo Freefall Desktop experimental preview
echo This installs for your Windows account only. No elevation, service, startup entry, or downloads.
echo The native app can request actions in a window you explicitly select.
echo Close any running Freefall bar before installation.
node "%~dp0freefall-prepare.mjs" --check
if errorlevel 1 (
 pause
 exit /b 1
)

if exist "%dest%" (
 echo Installation folder already exists: "%dest%"
 echo To preserve your existing copy, this installer will not overwrite it.
 echo Use the portable launcher in this extracted folder, or rename the old installation manually.
 pause
 exit /b 1
)
choice /c YN /n /m "Install into your Local AppData directory? [Y/N] "
if errorlevel 2 exit /b 0
mkdir "%dest%" || exit /b 1
for %%F in ("Freefall Desktop.cmd" "Freefall Test Window.cmd" "Prepare Freefall.cmd" "freefall-prepare.mjs" "freefall-desktop-fixture.ps1" "freefall-desktop.ps1" "freefall-desktop-native.ps1" "freefall-desktop-plan.mjs" "router.mjs" "FREEFALL-DESKTOP.md") do (
 copy /y "%~dp0%%~F" "%dest%\%%~F" >nul || goto failed
)
echo Installed. Start Freefall Desktop.cmd in "%dest%".
start "" "%dest%"
pause
exit /b 0
:failed
echo Could not complete installation. No changes were made outside "%dest%".
echo Inspect the partial folder before retrying.
pause
exit /b 1
