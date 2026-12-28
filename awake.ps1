$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public static class WorkshopPower {
 [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags);
}
"@
if([WorkshopPower]::SetThreadExecutionState(2147483649) -eq 0){throw 'Cannot prevent sleep.'}
try {
 [Console]::WriteLine('ready')
 [void][Console]::ReadLine()
} finally {
 [void][WorkshopPower]::SetThreadExecutionState(2147483648)
}
