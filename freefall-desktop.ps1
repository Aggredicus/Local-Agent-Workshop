# Freefall original native command bar. No HTTP listener, remote control, background service or auto-start.
[CmdletBinding()]
param([switch]$NotifyReady)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
[Console]::InputEncoding=[Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$node=(Get-Command node.exe -CommandType Application -ErrorAction Stop).Source
$native=Join-Path $PSScriptRoot 'freefall-desktop-native.ps1'
$planner=Join-Path $PSScriptRoot 'freefall-desktop-plan.mjs'
$shell=Join-Path $PSHOME 'powershell.exe'
$script:windows=@();$script:task='';$script:previous=@();$script:pending=$null;$script:work=$null
$form=New-Object Windows.Forms.Form
$form.Text='Freefall / Local desktop'
$form.FormBorderStyle='SizableToolWindow'
$form.TopMost=$true
$form.StartPosition='Manual'
$form.MinimumSize=[Drawing.Size]::new(500,126)
$form.Size=[Drawing.Size]::new(780,138)
$screen=[Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$form.Location=[Drawing.Point]::new([int]($screen.Left+[Math]::Max(0,($screen.Width-$form.Width)/2)),[int]($screen.Top+12))
$form.BackColor=[Drawing.Color]::FromArgb(29,34,41)
$form.ForeColor=[Drawing.Color]::White
$form.Font=[Drawing.Font]::new('Segoe UI',10)
$panel=New-Object Windows.Forms.TableLayoutPanel
$panel.Dock='Fill';$panel.Padding=[Windows.Forms.Padding]::new(8)
$panel.ColumnCount=3;$panel.RowCount=2
$null=$panel.ColumnStyles.Add(([Windows.Forms.ColumnStyle]::new([Windows.Forms.SizeType]::Percent,100)))
foreach($w in @(82,72)){$null=$panel.ColumnStyles.Add(([Windows.Forms.ColumnStyle]::new([Windows.Forms.SizeType]::Absolute,$w)))}
$null=$panel.RowStyles.Add(([Windows.Forms.RowStyle]::new([Windows.Forms.SizeType]::Absolute,38)))
$null=$panel.RowStyles.Add(([Windows.Forms.RowStyle]::new([Windows.Forms.SizeType]::Percent,100)))
$prompt=New-Object Windows.Forms.TextBox
$prompt.Dock='Fill';$prompt.AccessibleName='Describe your task across open apps'
$prompt.Margin=[Windows.Forms.Padding]::new(3,6,5,3)
$go=New-Object Windows.Forms.Button;$go.Text='Plan';$go.Dock='Fill';$go.AccessibleName='Plan the next action'
$stop=New-Object Windows.Forms.Button;$stop.Text='Stop';$stop.Dock='Fill';$stop.AccessibleName='Stop and clear pending requests'
foreach($b in @($go,$stop)){$b.FlatStyle='Flat';$b.BackColor=[Drawing.Color]::FromArgb(48,58,70);$b.ForeColor=[Drawing.Color]::White}
$status=New-Object Windows.Forms.Label;$status.Dock='Fill';$status.AutoEllipsis=$true;$status.TextAlign='MiddleLeft';$status.ForeColor=[Drawing.Color]::FromArgb(199,211,224)
$status.Text='Describe a task across open apps. Include an app name to narrow the search.'
$panel.Controls.Add($prompt,0,0);$panel.Controls.Add($go,1,0);$panel.Controls.Add($stop,2,0)
$panel.Controls.Add($status,0,1);$panel.SetColumnSpan($status,3);$form.Controls.Add($panel)
function SetBusy([bool]$busy){
 $go.Enabled=-not $busy
 $prompt.ReadOnly=$busy
}
function StartWork([string]$kind,$request){
 if($null -ne $script:work){throw 'Freefall already has an active request.'}
 $s=New-Object Diagnostics.ProcessStartInfo
 $s.UseShellExecute=$false;$s.CreateNoWindow=$true;$s.RedirectStandardInput=$true;$s.RedirectStandardOutput=$true;$s.RedirectStandardError=$true
 $s.WorkingDirectory=$PSScriptRoot
 $s.StandardOutputEncoding=[Text.UTF8Encoding]::new($false);$s.StandardErrorEncoding=[Text.UTF8Encoding]::new($false)
 if($kind -eq 'route'){$s.FileName=$node;$s.Arguments='"'+$planner+'" --route';$seconds=10}
 elseif($kind -eq 'plan'){$s.FileName=$node;$s.Arguments='"'+$planner+'"';$seconds=95}
 else{$s.FileName=$shell;$s.Arguments='-NoProfile -NonInteractive -MTA -File "'+$native+'" -Mode '+$kind;$seconds=20}
 # Only local subprocesses, no model-provided arguments or shell command strings.
 $p=[Diagnostics.Process]::Start($s)
 try {
  $out=$p.StandardOutput.ReadToEndAsync();$err=$p.StandardError.ReadToEndAsync()
  $bytes=[Text.UTF8Encoding]::new($false).GetBytes(($request|ConvertTo-Json -Depth 12 -Compress))
  $p.StandardInput.BaseStream.Write($bytes,0,$bytes.Length);$p.StandardInput.Close()
  $script:work=[pscustomobject]@{kind=$kind;process=$p;out=$out;err=$err;deadline=[DateTime]::UtcNow.AddSeconds($seconds)}
  SetBusy $true
 }catch{if(-not $p.HasExited){$p.Kill()};$p.Dispose();throw}
}
function StopWork {

 if($null -ne $script:work){
  $w=$script:work;$script:work=$null
  try{if(-not $w.process.HasExited){$w.process.Kill()}}finally{$w.process.Dispose()}
 }
 $script:windows=@();$script:pending=$null;$script:previous=@();$script:task=''
 SetBusy $false
 $status.Text='Stopped. Window context cleared. Any action already sent may have taken effect.'
}
function RejectWork([string]$message){
 $script:windows=@();$script:pending=$null
 SetBusy $false
 $status.Text=$message
}
function BeginPlan {
 if($script:work){return}
 $text=$prompt.Text.Trim()
 if(-not $text -or $text.Length -gt 1800){$status.Text='Enter a narrative request (up to 1800 characters).';return}
 if($text -cne $script:task){$script:task=$text;$script:previous=@()}
 if($script:previous.Count -ge 6){$status.Text='Six-step limit reached. Send a new message or press Stop.';return}
 try {
  $status.Text='Finding the app for this step...'
  StartWork 'windows' @{owner=$PID}
 }catch{RejectWork 'Could not start native observation.'}
}
function ReceiveWork($kind,$result) {
 switch($kind){
  'windows'{
   $script:windows=@($result.windows)
   $titles=@($script:windows|ForEach-Object{@{app=$_.identity.app;title=$_.title}})
   StartWork 'route' @{prompt=$script:task;windows=$titles}
  }
  'route'{
   $i=[int]$result.index
   if($i -lt 0 -or $i -ge $script:windows.Count){$script:windows=@();RejectWork $result.reason;return}
   $candidate=$script:windows[$i]
   $script:windows=@()
   $status.Text='Reading controls in '+$candidate.title+'...'
   StartWork 'observe' @{owner=$PID;identity=$candidate.identity;title=$candidate.title}
  }
  'observe'{
   $script:pending=$result
   $controls=@($result.controls|ForEach-Object{@{id=$_.id;name=$_.name;role=$_.role;operations=@($_.operations)}})
   $status.Text='Planning locally for '+$result.title+'...'
   StartWork 'plan' @{prompt=$script:task;controls=$controls;previous=@($script:previous)}
  }
  'plan'{
   if($result.operation -eq 'stop'){
    RejectWork ('No action proposed: '+$result.reason);return
   }
   $matches=@($script:pending.controls|Where-Object {$_.id -ceq $result.control})
   if($matches.Count -ne 1 -or $result.operation -cnotin $matches[0].operations){RejectWork 'Plan no longer matches the selected controls.';return}
   $c=$matches[0]
   $detail=$result.operation+' / '+$c.name+' ('+$c.role+')'
   $message='Application: '+$script:pending.identity.app+' / '+$script:pending.title+ "`r`n" +'Action: '+$detail
   if($result.operation -eq 'setValue'){$message+="`r`nReplace the control value with exactly:`r`n"+$result.text}
   $message+="`r`n`r`nApply this single action? Only approve an action you intended."
   $approval=[Windows.Forms.MessageBox]::Show($form,$message,'Freefall / Review action','YesNo','Question','Button2')
   if($approval -ne [Windows.Forms.DialogResult]::Yes){RejectWork 'Declined. No action sent.';return}
   # Consume the observation once. A fresh observation is required for the next proposal.
   $ticket=$script:pending;$script:pending=$null
   $status.Text='Applying one approved action...'
   StartWork 'apply' @{owner=$PID;identity=$ticket.identity;title=$ticket.title;issued=$ticket.issued;control=$c;operation=$result.operation;text=$result.text}
  }
  'apply'{
   SetBusy $false
   $script:previous+=@(($result.operation+': '+$result.outcome))
   $go.Text='Next'
   $status.Text=if($result.verified){'Action verified. Inspect the application or select Next.'}else{'Action sent; outcome unverified. Inspect the application before Next.'}
  }
 }
}
$timer=New-Object Windows.Forms.Timer;$timer.Interval=150
$timer.Add_Tick({
 try {
  if($null -eq $script:work){return}
  $w=$script:work
  if([DateTime]::UtcNow -ge $w.deadline){
   StopWork; $status.Text='Request timed out. Inspect the app before trying again.';return
  }
  if(-not $w.process.HasExited -or -not $w.out.IsCompleted -or -not $w.err.IsCompleted){return}
  $script:work=$null
  try{
   $raw=$w.out.Result
   if($w.process.ExitCode -ne 0 -or $raw.Length -gt 60000){
    if($w.kind -eq 'apply'){StopWork;$status.Text='Action outcome uncertain. Inspect the application; select again before another action.';return}
    RejectWork $(if($w.kind -eq 'plan'){'Local model unavailable or no valid plan. Check Ollama and memory.'}else{'Native request failed or outcome uncertain. Inspect the app before retrying.'});return
   }
   $result=ConvertFrom-Json $raw
  }finally{$w.process.Dispose()}
  ReceiveWork $w.kind $result
 }catch{
  StopWork;$status.Text='Request stopped. Check your target and local model.'
 }
})
$prompt.Add_TextChanged({if(-not $script:work){$go.Text='Plan'}})
if($NotifyReady){
 $form.Add_Shown({
  $self=[Diagnostics.Process]::GetCurrentProcess()
  $self.Refresh()
  if($self.MainWindowHandle -eq [IntPtr]::Zero){$form.Close();return}
  [Console]::Out.WriteLine('WORKSHOP_READY')
  [Console]::Out.Flush()
 })
}
$go.Add_Click({BeginPlan})
$stop.Add_Click({StopWork})
$prompt.Add_KeyDown({param($sender,$e) if($e.KeyCode -eq 'Enter' -and $go.Enabled){$e.SuppressKeyPress=$true;BeginPlan}})
$form.Add_FormClosing({$timer.Stop();StopWork})
SetBusy $false
$timer.Start()
try{[Windows.Forms.Application]::Run($form)}finally{$timer.Dispose();$form.Dispose()}
