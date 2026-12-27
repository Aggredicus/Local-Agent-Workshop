$ErrorActionPreference='Stop'
$chrome=@("$env:ProgramFiles\Google\Chrome\Application\chrome.exe","${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe","$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1
if(!$chrome){throw 'Google Chrome is required.'}
$node=(Get-Command node.exe).Source
$url='http://127.0.0.1:17461'
function Test-Workshop {
 try {return (Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2).Content.Contains('<title>Local Agent Workshop')}catch{return $false}
}
if(!(Test-Workshop)){
 Start-Process -WindowStyle Hidden -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $PSScriptRoot
 Start-Sleep -Seconds 2
}
if(!(Test-Workshop)){throw 'Check Node.js and port 17461.'}
Start-Process -FilePath $chrome -ArgumentList ('--app='+$url)
