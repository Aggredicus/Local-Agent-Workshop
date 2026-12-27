$ErrorActionPreference='Stop'
& node.exe (Join-Path $PSScriptRoot 'launch.mjs')
exit $LASTEXITCODE
