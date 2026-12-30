# Original Freefall F02 pilot: read only, and only the disposable fixture we launch.
# No desktop enumeration, screenshot capture, input, explicit focus calls or external app targeting.
[CmdletBinding()]
param([switch]$Fixture, [string]$Nonce)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
function Write-Phase([string]$Phase) {
    [Console]::Error.WriteLine('Freefall fixture phase: ' + $Phase)
    [Console]::Error.Flush()
}

if ($Fixture) {
    Write-Phase 'child-start'
    if ($Nonce -cnotmatch '^[a-f0-9]{32}$') { throw 'Invalid fixture nonce.' }
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    Write-Phase 'child-assemblies-ready'
    $form = New-Object System.Windows.Forms.Form
    $form.Text = 'LAW Freefall fixture ' + $Nonce
    $form.AccessibleName = $form.Text
    $form.ClientSize = New-Object System.Drawing.Size(340, 150)
    $form.StartPosition = 'CenterScreen'
    $form.MaximizeBox = $false
    $title = New-Object System.Windows.Forms.TextBox
    $title.AccessibleName = 'Fixture title'
    $title.Location = New-Object System.Drawing.Point(16, 16)
    $title.Width = 300
    $title.ReadOnly = $true
    $button = New-Object System.Windows.Forms.Button
    $button.Text = 'Fixture preview'
    $button.AccessibleName = 'Fixture preview'
    $button.Location = New-Object System.Drawing.Point(16, 52)
    $button.Width = 150
    $button.Enabled = $false
    $status = New-Object System.Windows.Forms.Label
    $status.Text = 'Fixture status'
    $status.AccessibleName = 'Fixture status'
    $status.Location = New-Object System.Drawing.Point(16, 100)
    $status.AutoSize = $true
    $form.Controls.AddRange(@($title,$button,$status))
    # Independent maximum lifetime even if the observer fails or is terminated.
    $timer = New-Object System.Windows.Forms.Timer
    $timer.Interval = 20000
    $timer.Add_Tick({ $timer.Stop(); $form.Close() })
    # The owned child reports its own window handle over the parent's private stdout pipe.
    $form.Add_Shown({ Write-Phase 'child-window-shown'; [Console]::WriteLine($form.Handle.ToInt64().ToString()); [Console]::Out.Flush() })
    $timer.Start()
    try { [System.Windows.Forms.Application]::Run($form) }
    finally { $timer.Dispose(); $form.Dispose() }
    exit 0
}

if ($Nonce) { throw 'The observer does not accept an externally supplied target.' }
Write-Phase 'observer-start'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Write-Phase 'observer-assemblies-ready'

function Get-FixtureRoot([IntPtr]$Handle, [int]$ExpectedPid, [string]$ExpectedNonce) {
    if ($Handle -eq [IntPtr]::Zero -or $ExpectedNonce -cnotmatch '^[a-f0-9]{32}$') { throw 'Fixture identity mismatch.' }
    $root = [System.Windows.Automation.AutomationElement]::FromHandle($Handle)
    if ($null -eq $root) { throw 'Fixture identity mismatch.' }
    $props = $root.Current
    if ($props.ProcessId -ne $ExpectedPid -or [long]$props.NativeWindowHandle -ne $Handle.ToInt64() -or
        $props.Name -cne ('LAW Freefall fixture ' + $ExpectedNonce)) { throw 'Fixture identity mismatch.' }
    return $root
}

function Get-FixtureControls($Root, [int]$ExpectedPid) {
    $known = @{
        'Fixture title' = @{id='title'; role='edit'; type='ControlType.Edit'}
        'Fixture preview' = @{id='preview'; role='button'; type='ControlType.Button'}
        'Fixture status' = @{id='status'; role='text'; type='ControlType.Text'}
    }
    # The search root is the verified owned fixture, not RootElement or the desktop.
    $elements = $Root.FindAll([System.Windows.Automation.TreeScope]::Descendants, [System.Windows.Automation.Condition]::TrueCondition)
    if ($elements.Count -gt 64) { throw 'Fixture observation exceeded its control limit.' }
    $seen = @{}
    foreach ($element in $elements) {
        $p = $element.Current
        if ($p.ProcessId -ne $ExpectedPid) { throw 'Fixture control process mismatch.' }
        if ([string]::IsNullOrEmpty($p.Name) -or -not $known.ContainsKey($p.Name)) { continue }
        $spec = $known[$p.Name]
        # Do not read arbitrary text or values. Only the three known synthetic controls.
        Write-Phase ('known-control-' + $spec.id + '-' + $p.ControlType.ProgrammaticName)
        # Some providers expose auxiliary descendants with the same accessible name. Only the exact expected name + role qualifies.
        if ($p.ControlType.ProgrammaticName -cne $spec.type) { continue }
        if ($seen.ContainsKey($spec.id)) { throw 'Duplicate exact fixture control identity.' }
        $seen[$spec.id] = [ordered]@{
            id=$spec.id; role=$spec.role; enabled=[bool]$p.IsEnabled
            focused=[bool]$p.HasKeyboardFocus; visible=(-not [bool]$p.IsOffscreen)
        }
    }
    if ($seen.Count -ne 3) { throw 'Fixture accessibility data incomplete. No fallback or input is allowed.' }
    return @($seen['title'], $seen['preview'], $seen['status'])
}

function Assert-FixtureRejected([IntPtr]$Handle, [int]$ExpectedPid, [string]$ExpectedNonce) {
    try { $null = Get-FixtureRoot $Handle $ExpectedPid $ExpectedNonce }
    catch {
        if ($_.Exception.Message -ne 'Fixture identity mismatch.') { throw }
        return $true
    }
    throw 'Wrong fixture identity was accepted.'
}

$nonceValue = [guid]::NewGuid().ToString('N')
$exe = Join-Path $PSHOME 'powershell.exe'
$quotedScript = '"' + $PSCommandPath + '"'
$start = New-Object System.Diagnostics.ProcessStartInfo
$start.FileName = $exe
$start.Arguments = '-NoProfile -NonInteractive -STA -File ' + $quotedScript + ' -Fixture -Nonce ' + $nonceValue
$start.UseShellExecute = $false
$start.CreateNoWindow = $true
$start.RedirectStandardOutput = $true
$child = [System.Diagnostics.Process]::Start($start)
Write-Phase 'child-launched'
$result = $null
try {
    $readHandle = $child.StandardOutput.ReadLineAsync()
    if (-not $readHandle.Wait(45000)) { throw 'Owned fixture did not report its window within 45 seconds; inspect phase diagnostics and interactive session availability.' }
    [long]$handleValue = 0
    if (-not [long]::TryParse($readHandle.Result, [ref]$handleValue) -or $handleValue -le 0 -or $child.HasExited) { throw 'Owned fixture did not report a valid window handle.' }
    Write-Phase 'handle-received'
    $handle = [IntPtr]::new($handleValue)
    $clock = [System.Diagnostics.Stopwatch]::StartNew()
    $root = $null
    Write-Phase 'root-validation-start'
    while ($clock.ElapsedMilliseconds -lt 5000 -and -not $child.HasExited) {
        try { $root = Get-FixtureRoot $handle $child.Id $nonceValue; break }
        catch { Start-Sleep -Milliseconds 100 }
    }
    if ($null -eq $root) { throw 'Owned fixture window unavailable. An interactive Windows session is required.' }
    Write-Phase 'root-verified'
    $controls = @(Get-FixtureControls $root $child.Id)
    Write-Phase 'controls-read'
    $wrongPidRejected = Assert-FixtureRejected $handle ($child.Id + 1) $nonceValue
    $otherPrefix = if($nonceValue.StartsWith('0')) { '1' } else { '0' }
    $wrongNonceRejected = Assert-FixtureRejected $handle $child.Id ($otherPrefix + $nonceValue.Substring(1))
    $zeroHandleRejected = Assert-FixtureRejected ([IntPtr]::Zero) $child.Id $nonceValue
    $null = Get-FixtureRoot $handle $child.Id $nonceValue
    Write-Phase 'identity-rechecked'
    if ($child.HasExited) { throw 'Fixture exited during observation.' }
    $result = [ordered]@{
        schema='law-freefall-native-observation/v1'; mode='read-only'; target='owned-fixture'
        identity=[ordered]@{pid=$child.Id; handle=$handle.ToInt64().ToString(); nonce=$nonceValue}
        controls=$controls
        guards=[ordered]@{wrongPidRejected=$wrongPidRejected;wrongNonceRejected=$wrongNonceRejected;zeroHandleRejected=$zeroHandleRejected;identityRechecked=$true}
        fixtureClosed=$false
    }
} finally {
    Write-Phase 'cleanup-start'
    # The process object belongs only to the fixture we started. Never kill an arbitrary PID.
    if (-not $child.HasExited) { $child.Kill(); if (-not $child.WaitForExit(3000)) { throw 'Fixture did not terminate.' } }
    $child.Dispose()
    Write-Phase 'cleanup-complete'
}
$result.fixtureClosed = $true
$result | ConvertTo-Json -Depth 6 -Compress
