@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo Optional online Discord bridge. Close this window to disconnect.
echo Only use a dedicated bot. Do not paste credentials into a chat or LAW.
powershell.exe -NoProfile -Command "$env:LAW_DISCORD_USER=Read-Host 'Your authorized Discord user ID'; $secret=Read-Host 'Bot token' -AsSecureString; $env:LAW_BOT_TOKEN=[Net.NetworkCredential]::new('', $secret).Password; try { node.exe discord.mjs } finally { $env:LAW_BOT_TOKEN=$null }"
pause
