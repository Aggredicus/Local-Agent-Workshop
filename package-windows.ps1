param([string]$Destination = (Join-Path $PSScriptRoot 'dist'))
$ErrorActionPreference='Stop'
$version=(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'package.json') -Raw | ConvertFrom-Json).version
$name="Local-Agent-Workshop-$version-windows"
$files=@(
 'arm.mjs','LAW Overnight.cmd','operator.mjs','evidence.mjs','trials.mjs','phone.mjs','phone.html','phone.css','phone.js','maintenance.mjs','scope.mjs','delivery.mjs','regressions.json','update.mjs','continuity.mjs','project.mjs','awake.ps1','Local Agent Workshop.cmd','launch.mjs','package.json','server.mjs','router.mjs','repository.mjs',
 'Browser.Dockerfile','Browser.Dockerfile.dockerignore','package-lock.json','test-behavior.mjs','ENGINEERING-PLAN.md',
 'modes.html','modes.css','modes.js','tokens.css','orbit.svg','bloom.svg',
 'Freefall Desktop.cmd','Freefall Test Window.cmd','freefall-prepare.mjs','freefall-desktop.ps1','freefall-desktop-native.ps1','freefall-desktop-fixture.ps1','freefall-desktop-plan.mjs','FREEFALL-DESKTOP.md',
 'app.js','icons.js','index.html','workshop.css','mark.svg','studio.html','studio.js','Three-LICENSE.txt',
 'Legacy-review.md','LAW-HANDOFF.md','README.md','START-HERE.txt','Development-checklist.md','Sample-table.glb','Resume model downloads.cmd','download-models.mjs'
)
$paths=foreach($f in $files){(Get-Item -LiteralPath (Join-Path $PSScriptRoot $f)).FullName}
[void](New-Item -ItemType Directory -Force -Path $Destination)
$zip=Join-Path $Destination "$name.zip"
if(Test-Path -LiteralPath $zip){throw 'Output already exists. Choose a new destination.'}
Compress-Archive -LiteralPath $paths -DestinationPath $zip -CompressionLevel Optimal
$probe=Join-Path ([IO.Path]::GetTempPath()) ("law-extract-"+[guid]::NewGuid())
try {
 Expand-Archive -LiteralPath $zip -DestinationPath $probe
 node (Join-Path $PSScriptRoot 'test-package.mjs') $probe
 if($LASTEXITCODE -ne 0){throw 'The extracted desktop failed verification. Do not distribute.'}
} finally {
 $resolved=[IO.Path]::GetFullPath($probe)
 if([IO.Path]::GetDirectoryName($resolved) -eq [IO.Path]::GetTempPath().TrimEnd('\','/') -and [IO.Path]::GetFileName($resolved) -match '^law-extract-[a-f0-9-]+$' -and (Test-Path -LiteralPath $resolved)){
  Remove-Item -LiteralPath $resolved -Recurse -Force
 }
}
$sum=(Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash.ToLowerInvariant()
"$sum  $name.zip" | Set-Content -LiteralPath "$zip.sha256" -Encoding ascii
Write-Output "Built $zip"
Write-Output $sum
