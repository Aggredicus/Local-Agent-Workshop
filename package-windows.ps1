param([string]$Destination = (Join-Path $PSScriptRoot 'dist'))
$ErrorActionPreference='Stop'
$version=(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'package.json') -Raw | ConvertFrom-Json).version
$name="Local-Agent-Workshop-$version-windows"
$files=@(
 'arm.mjs','LAW Overnight.cmd','operator.mjs','scope.mjs','delivery.mjs','regressions.json','update.mjs','continuity.mjs','project.mjs','awake.ps1','Local Agent Workshop.cmd','launch.mjs','package.json','server.mjs','router.mjs','repository.mjs',
 'app.js','icons.js','index.html','workshop.css','mark.svg','studio.html','studio.js','Three-LICENSE.txt',
 'Legacy-review.md','LAW-HANDOFF.md','README.md','START-HERE.txt','Development-checklist.md','Sample-table.glb','Resume model downloads.cmd','download-models.mjs'
)
$paths=foreach($f in $files){(Get-Item -LiteralPath (Join-Path $PSScriptRoot $f)).FullName}
[void](New-Item -ItemType Directory -Force -Path $Destination)
$zip=Join-Path $Destination "$name.zip"
if(Test-Path -LiteralPath $zip){throw 'Output already exists. Choose a new destination.'}
Compress-Archive -LiteralPath $paths -DestinationPath $zip -CompressionLevel Optimal
$sum=(Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash.ToLowerInvariant()
"$sum  $name.zip" | Set-Content -LiteralPath "$zip.sha256" -Encoding ascii
Write-Output "Built $zip"
Write-Output $sum
