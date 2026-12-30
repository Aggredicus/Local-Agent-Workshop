# Local-only, one-request UI Automation adapter. It never sends global keyboard or mouse input.
# Invoked by the native operator bar in a separate MTA process via private stdin/stdout.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][ValidateSet('windows','observe','apply')][string]$Mode)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class FreefallWin {
 private delegate bool Visitor(IntPtr h,IntPtr arg);
 [DllImport("user32.dll")] private static extern bool EnumWindows(Visitor visit,IntPtr arg);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] private static extern int GetWindowText(IntPtr handle,System.Text.StringBuilder title,int length);
 [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr handle);
 [DllImport("dwmapi.dll")] private static extern int DwmGetWindowAttribute(IntPtr hwnd,int key,out int value,int size);
 public static IntPtr[] Windows(){
  var results=new System.Collections.Generic.List<IntPtr>();
  EnumWindows(delegate(IntPtr h,IntPtr ignored){
   int cloaked;
   if(IsWindowVisible(h) && !IsIconic(h) && DwmGetWindowAttribute(h,14,out cloaked,4)==0 && cloaked==0)results.Add(h);
   return true;
  },IntPtr.Zero);
  return results.ToArray();
 }
 public static string Title(IntPtr h){
  var name=new System.Text.StringBuilder(202);
  GetWindowText(h,name,name.Capacity);
  return name.ToString();
 }
 [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hwnd);
 [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hwnd);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
}
'@
function Reject { throw 'Target or action no longer available; describe the app again.' }
function Sensitive([string]$name) { return $name -match '(?i)password|passcode|credential|security code|authentication|sign.in|log.in|payment|credit card|delete|erase|uninstall|publish|send money|purchase|checkout|transfer funds' }
function WindowIdentity([IntPtr]$handle,[int]$owner) {
 if($handle -eq [IntPtr]::Zero -or -not [FreefallWin]::IsWindow($handle) -or -not [FreefallWin]::IsWindowVisible($handle)){ Reject }
 [uint32]$targetPid=0
 $null=[FreefallWin]::GetWindowThreadProcessId($handle,[ref]$targetPid)
 if($targetPid -eq 0 -or $targetPid -eq $PID -or $targetPid -eq $owner){ Reject }
 $proc=Get-Process -Id $targetPid
 if($proc.SessionId -ne (Get-Process -Id $PID).SessionId -or $proc.SessionId -eq 0 -or
    $proc.ProcessName -match '^(?i:lsass|winlogon|logonui|consent|credentialuibroker|taskmgr|explorer|searchhost|shellexperiencehost|powershell|pwsh|cmd|windowsterminal|regedit|mmc|systemsettings|securityhealthsystray|keepass|keepassxc|1password|bitwarden|lastpass|dashlane|sechealthui|codex)$'){ Reject }
 return [ordered]@{handle=$handle.ToInt64().ToString();pid=[int]$targetPid;start=$proc.StartTime.ToUniversalTime().Ticks.ToString();app=$proc.ProcessName}
}
function RootFor($identity,[int]$owner) {
 $handle=[IntPtr]::new([long]$identity.handle)
 $now=WindowIdentity $handle $owner
 if($now.handle -cne $identity.handle -or $now.pid -ne $identity.pid -or $now.start -cne $identity.start -or $now.app -cne $identity.app){ Reject }
 $root=[System.Windows.Automation.AutomationElement]::FromHandle($handle)
 if($null -eq $root){ Reject }
 $p=$root.Current
 if($p.ProcessId -ne $now.pid -or [long]$p.NativeWindowHandle -ne $handle.ToInt64() -or -not $p.IsEnabled -or $p.IsOffscreen -or (Sensitive $p.Name)){ Reject }
 return $root
}
function Operations($element) {
 $p=$element.Current
 if($p.IsPassword -or -not $p.IsEnabled -or $p.IsOffscreen -or [string]::IsNullOrWhiteSpace($p.Name) -or $p.Name.Length -gt 160 -or $p.Name -match '[\x00-\x1f\x7f]' -or (Sensitive $p.Name)){ return }
 $pattern=$null
 if($element.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern,[ref]$pattern) -and -not $pattern.Current.IsReadOnly -and $p.ControlType -eq [System.Windows.Automation.ControlType]::Edit){ 'setValue' }
 if($element.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern,[ref]$pattern)){ 'invoke' }
 if($element.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern,[ref]$pattern)){ 'select' }
 if($element.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern,[ref]$pattern)){ 'toggle' }
}
function Inventory($root,[int]$targetPid) {
 # Walk the control view, not the global desktop. A bounded process timeout covers unresponsive providers.
 $walker=[System.Windows.Automation.TreeWalker]::ControlViewWalker
 $queue=New-Object 'System.Collections.Generic.Queue[System.Windows.Automation.AutomationElement]'
 $queue.Enqueue($root)
 $items=New-Object 'System.Collections.Generic.List[object]'
 $visited=0
 $truncated=$false
 while($queue.Count -gt 0 -and $visited -lt 500 -and $items.Count -lt 60) {
  $e=$queue.Dequeue()
  $visited++
  $p=$e.Current
  if($p.ProcessId -ne $targetPid -or $p.IsPassword){continue}
  if($e -ne $root){
   $ops=@(Operations $e)
   if($ops.Count -gt 0){
    $runtime=($e.GetRuntimeId() -join ',')
    if($runtime -and $runtime.Length -le 160){
     $items.Add([ordered]@{id=('c'+($items.Count+1));name=$p.Name;role=$p.ControlType.ProgrammaticName;operations=$ops;runtime=$runtime})
    }
   }
  }
  $child=$walker.GetFirstChild($e)
  while($null -ne $child -and ($queue.Count+$visited) -lt 500) {
   $queue.Enqueue($child)
   $child=$walker.GetNextSibling($child)
  }
  if($null -ne $child){$truncated=$true}
 }
 return [ordered]@{controls=@($items.ToArray());truncated=($truncated -or $queue.Count -gt 0)}
}
function ResolveControl($root,$expected,[int]$targetPid) {
 # Reuse the bounded inventory walk, then require a unique runtime ID, name, role and operation.
 $snapshot=Inventory $root $targetPid
 $matching=@($snapshot.controls | Where-Object {$_.runtime -ceq $expected.runtime -and $_.name -ceq $expected.name -and $_.role -ceq $expected.role})
 if($matching.Count -ne 1){ Reject }
 return $matching[0]
}
try {
 $raw=[Console]::In.ReadToEnd()
 if($raw.Length -gt 48000){Reject}
 $q=ConvertFrom-Json $raw
 [int]$owner=0
 if(-not [int]::TryParse([string]$q.owner,[ref]$owner) -or $owner -le 0){Reject}
 $q.owner=$owner
 if($Mode -eq 'windows'){
  # One on-demand pass over top-level titles. Do not walk unrelated control trees.
  $windows=@(foreach($h in [FreefallWin]::Windows()){
   try{
    $name=[FreefallWin]::Title($h)
    if([string]::IsNullOrWhiteSpace($name) -or $name.Length -gt 200 -or $name -match '[\x00-\x1f\x7f]' -or (Sensitive $name)){continue}
    $id=WindowIdentity $h $owner
    [ordered]@{identity=$id;title=$name}
   }catch{continue}
  })
  [ordered]@{windows=$windows} | ConvertTo-Json -Depth 6 -Compress
  exit 0
 }
 $identity=$q.identity
 $root=RootFor $identity $q.owner
 $title=$root.Current.Name
 if([string]::IsNullOrWhiteSpace($title) -or $title.Length -gt 200 -or $title -match '[\x00-\x1f\x7f]'){Reject}
 if($q.title -cne $title){Reject}
 if($Mode -ne 'apply'){
  $snapshot=Inventory $root $identity.pid
  $null=RootFor $identity $q.owner
  [ordered]@{identity=$identity; title=$title; issued=[DateTime]::UtcNow.Ticks.ToString();controls=$snapshot.controls;truncated=$snapshot.truncated} | ConvertTo-Json -Depth 8 -Compress
  exit 0
 }
 # Single approved action from the bar. Fresh ticket, exact title, exact runtime ID, no broad input.
 $age=[DateTime]::UtcNow.Ticks-[long]$q.issued
 if($age -lt 0 -or $age -ge [TimeSpan]::FromMinutes(2).Ticks -or $title -cne $q.title){Reject}
 if($q.operation -cnotin @('setValue','invoke','select','toggle') -or $q.text -isnot [string] -or $q.text.Length -gt 500 -or $q.text -match '[\x00-\x1f\x7f]' -or ($q.operation -ne 'setValue' -and $q.text)){Reject}
 $expected=ResolveControl $root $q.control $identity.pid
 if($q.operation -cnotin $expected.operations){Reject}
 # Resolve the actual AutomationElement, still bounded and rooted in the exact window.
 $walker=[System.Windows.Automation.TreeWalker]::ControlViewWalker
 $queue=New-Object 'System.Collections.Generic.Queue[System.Windows.Automation.AutomationElement]'
 $queue.Enqueue($root);$seen=0;$target=$null
 while($queue.Count -gt 0 -and $seen -lt 500){
  $e=$queue.Dequeue();$seen++;$p=$e.Current
  if($p.ProcessId -ne $identity.pid -or $p.IsPassword){continue}
  if(($e.GetRuntimeId() -join ',') -ceq $expected.runtime){
   if($null -ne $target){Reject}
   $target=$e
  }
  $child=$walker.GetFirstChild($e)
  while($null -ne $child -and ($queue.Count+$seen) -lt 500){$queue.Enqueue($child);$child=$walker.GetNextSibling($child)}
 }
 if($null -eq $target -or $target.Current.Name -cne $expected.name -or $target.Current.ControlType.ProgrammaticName -cne $expected.role -or $q.operation -cnotin @(Operations $target)){Reject}
 $null=RootFor $identity $q.owner
 if($root.Current.Name -cne $title){Reject}
 $verified=$false
 switch($q.operation){
  'setValue' {
   $p=$target.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern)
   $p.SetValue($q.text)
   $verified=($p.Current.Value -ceq $q.text)
  }
  'invoke' { $target.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke() }
  'select' {
   $p=$target.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern)
   $p.Select();$verified=$p.Current.IsSelected
  }
  'toggle' {
   $p=$target.GetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern)
   $before=$p.Current.ToggleState
   $p.Toggle();$verified=($p.Current.ToggleState -ne $before)
  }
 }
 [ordered]@{executed=$true; verified=[bool]$verified; operation=$q.operation; outcome=$(if($verified){'verified'}else{'invoked; outcome requires inspection'})} | ConvertTo-Json -Compress
}catch{
 # Provider errors may contain private window content; return a fixed diagnostic only.
 [Console]::Error.WriteLine('Freefall native request stopped or could not be verified. Inspect the target before retrying.')
 exit 1
}
