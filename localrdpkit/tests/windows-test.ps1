# Installs LocalRDPKit on a throwaway Windows machine, checks the result, uninstalls
# it and checks that the original settings are back. NEVER run this on your own PC:
# it creates a test account and changes Remote Desktop settings.
param([Parameter(Mandatory)][string]$Setup, [ValidateSet('wizard', 'windows')][string]$UninstallWith = 'wizard')
$ErrorActionPreference = 'Stop'
if (-not $env:CI) { throw 'This test only runs on a CI machine.' }

Add-Type @'
using System; using System.Collections.Generic; using System.Diagnostics; using System.Runtime.InteropServices; using System.Text;
public static class Ui {
  delegate bool Cb(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Cb c, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr p, Cb c, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, StringBuilder l, uint f, uint t, out IntPtr r);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, string l);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public class W { public IntPtr H; public string Class, Text; public bool Enabled; public uint Pid; public int Top; }
  struct Rect { public int L, T, R, B; }
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Rect r);
  static W Get(IntPtr h) {
    Rect q; GetWindowRect(h, out q);
    var c = new StringBuilder(200); GetClassName(h, c, 200);
    var t = new StringBuilder(4000); IntPtr r; SendMessageTimeout(h, 0x0D, (IntPtr)4000, t, 2, 1000, out r);
    uint p; GetWindowThreadProcessId(h, out p);
    return new W { H = h, Class = c.ToString(), Text = t.ToString(), Enabled = IsWindowEnabled(h), Pid = p, Top = q.T };
  }
  // every visible window and control that belongs to a process with one of these names
  public static List<W> All(string[] names) {
    var pids = new HashSet<uint>(); foreach (var p in Process.GetProcesses()) foreach (var n in names) if (p.ProcessName.StartsWith(n, StringComparison.OrdinalIgnoreCase)) pids.Add((uint)p.Id);
    var res = new List<W>();
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p);
      if (pids.Contains(p) && IsWindowVisible(h)) { res.Add(Get(h)); EnumChildWindows(h, (c, m) => { if (IsWindowVisible(c)) res.Add(Get(c)); return true; }, IntPtr.Zero); } return true; }, IntPtr.Zero);
    return res;
  }
  public static void Click(IntPtr h) { PostMessage(h, 0xF5, IntPtr.Zero, IntPtr.Zero); }
  // ticks the confirmation box of a standard Windows task dialog
  public static void TickTaskDialog(IntPtr h) { PostMessage(h, 0x471, (IntPtr)1, IntPtr.Zero); }
  public static void SetText(IntPtr h, string s) { SendMessage(h, 0x0C, IntPtr.Zero, s); }
}
'@

$fails = 0; $report = New-Object System.Collections.Generic.List[string]
function Say($t) { Write-Host $t; $report.Add([string]$t) }
function Check($name, $ok, $detail = '') { if ($ok) { Say "PASS  $name" } else { $script:fails++; Say "FAIL  $name  $detail" } }
function Flush($title, [switch]$Always) {
  $text = ($report -join "`n").Replace('%', '%25').Replace("`r", '').Replace("`n", '%0A')
  Write-Host "::notice title=$title::$text"; $report.Clear()
}
$app = 'LocalRDPKit-Setup'
$log = { Get-ChildItem "$env:ProgramData\LocalRDPKit\Logs\*.log" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 }
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
# names of everything on the Remote Desktop windows, also what plain window calls cannot see
function DumpUia {
  foreach ($p in Get-Process mstsc -ErrorAction SilentlyContinue) {
    $c = New-Object Windows.Automation.PropertyCondition ([Windows.Automation.AutomationElement]::ProcessIdProperty), $p.Id
    $items = [Windows.Automation.AutomationElement]::RootElement.FindAll('Children', $c) | ForEach-Object { $_.FindAll('Descendants', [Windows.Automation.Condition]::TrueCondition) }
    Say ('screen: ' + (($items | Where-Object { $_.Current.Name } | ForEach-Object { "$($_.Current.ControlType.ProgrammaticName -replace 'ControlType.')[$($_.Current.IsEnabled)] $($_.Current.Name)" }) -join ' | '))
  }
}
function Find($class, $text) { [Ui]::All(@($app)) | Where-Object { $_.Class -like $class -and $_.Text.Replace('&', '') -like $text } | Select-Object -First 1 }
function Press($text, $class = '*Button', $seconds = 40) {
  $end = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $end) { $w = Find $class $text; if ($w -and $w.Enabled) { [Ui]::Click($w.H); Start-Sleep -Milliseconds 700; return }; Start-Sleep -Milliseconds 250 }
  $seen = ([Ui]::All(@($app)) | Where-Object Text | ForEach-Object { "$($_.Class)='$($_.Text)'" }) -join ' | '
  throw "Button '$text' not found. On screen: $seen"
}
# Waits for the last page and closes message boxes on the way, reporting their text.
# Stops early when the screen and the log have not changed for a while.
function OnScreen { ([Ui]::All(@($app)) | Where-Object Text | ForEach-Object { "$($_.Class)='$($_.Text)'" }) -join ' | ' }
function WaitFinish($stall = 100) {
  $last = ''; $since = Get-Date; $start = Get-Date
  while ($true) {
    $f = Find '*Button' 'Finish'; if ($f -and $f.Enabled) { return }
    $b = Find '*Button' 'OK'; if (-not $b) { $b = Find '*Button' 'No' }
    if ($b) { Say ('dialog: ' + (([Ui]::All(@($app)) | Where-Object { $_.Text.Length -gt 40 } | ForEach-Object Text) -join ' / ')); [Ui]::Click($b.H); Start-Sleep -Seconds 1 }
    $l = & $log; $now = (OnScreen) + $(if ($l) { (Get-Content $l.FullName | Where-Object { $_ -notmatch 'still waiting' }).Count })
    if ($now -ne $last) { $last = $now; $since = Get-Date }
    if (((Get-Date) - $since).TotalSeconds -gt $stall -or ((Get-Date) - $start).TotalSeconds -gt 300) { throw "Setup did not finish. On screen: $(OnScreen)" }
    Start-Sleep -Milliseconds 700
  }
}

# ---- settings that must be the same before and after ------------------------
$ts = 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server'
function Raw($key, $name) {
  $k = Get-Item -LiteralPath $key -ErrorAction SilentlyContinue
  if (-not $k -or $k.GetValueNames() -notcontains $name) { return 'absent' }
  $v = $k.GetValue($name, $null, 'DoNotExpandEnvironmentNames'); if ($v -is [byte[]]) { $v = [BitConverter]::ToString($v) }
  "$($k.GetValueKind($name)):$v"
}
function Snapshot {
  $s = [ordered]@{}
  foreach ($n in 'fDenyTSConnections', 'fSingleSessionPerUser') { $s[$n] = Raw $ts $n }
  foreach ($n in 'UserAuthentication', 'SecurityLayer', 'MinEncryptionLevel', 'PortNumber', 'Security') { $s["RDP-Tcp $n"] = Raw "$ts\WinStations\RDP-Tcp" $n }
  $s['TermService dll'] = Raw 'HKLM:\SYSTEM\CurrentControlSet\Services\TermService\Parameters' 'ServiceDll'
  $s['TermService start'] = Raw 'HKLM:\SYSTEM\CurrentControlSet\Services\TermService' 'Start'
  $s['UmRdpService start'] = Raw 'HKLM:\SYSTEM\CurrentControlSet\Services\UmRdpService' 'Start'
  foreach ($r in 'HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services') {
    $s['policies'] = (@(Get-Item $r -ErrorAction SilentlyContinue) + @(Get-ChildItem $r -Recurse -ErrorAction SilentlyContinue) | Where-Object { $_ } | ForEach-Object { $k = $_; $k.GetValueNames() | ForEach-Object { "$($k.PSChildName)\$_=$($k.GetValue($_))" } }) -join ';'
  }
  $s['firewall rules'] = (& netsh advfirewall firewall show rule name=all | Select-String 'LocalRDPKit').Count
  $s
}
function Trust {
  $c = @(); $c += foreach ($l in 'LocalMachine', 'CurrentUser') { foreach ($n in 'Root', 'TrustedPublisher', 'My', 'CA') { Get-ChildItem "Cert:\$l\$n" -ErrorAction SilentlyContinue | ForEach-Object { "$l $n $($_.Thumbprint)" } } }
  $c += foreach ($r in 'HKLM:', 'HKCU:') { "$r trusted publishers " + (Raw "$r\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" 'TrustedCertThumbprints'); "$r consent " + (Raw "$r\Software\Microsoft\Terminal Server Client" 'RdpLaunchConsentAccepted') }
  $k = Get-Item 'HKCU:\Software\Microsoft\Terminal Server Client\LocalDevices' -ErrorAction SilentlyContinue
  $c += 'local devices ' + $(if ($k) { $k.ValueCount } else { 0 })
  $c
}
function Members($sid) { ([ADSI]("WinNT://./" + (New-Object Security.Principal.SecurityIdentifier $sid).Translate([Security.Principal.NTAccount]).Value.Split('\')[-1] + ',group')).Invoke('Members') | ForEach-Object { $_.GetType().InvokeMember('Name', 'GetProperty', $null, $_, $null) } }

$user = 'macro1'; $pw = 'Test-' + [Guid]::NewGuid().ToString('N').Substring(0, 14) + '-A1'
try {
  Say ((Get-CimInstance Win32_OperatingSystem).Caption + ' | termsrv.dll ' + (Get-Item "$env:SystemRoot\System32\termsrv.dll").VersionInfo.ProductVersion)
  $before = Snapshot; $trustBefore = Trust

  # ---- install --------------------------------------------------------------
  Start-Process $Setup
  Press 'Next'
  $edits = { @([Ui]::All(@($app)) | Where-Object { $_.Class -like '*Edit' }) }
  $end = (Get-Date).AddSeconds(20); while ((& $edits).Count -lt 2 -and (Get-Date) -lt $end) { Start-Sleep -Milliseconds 300 }
  $nameBox, $passwordBox = & $edits | Sort-Object Top
  [Ui]::SetText($nameBox.H, $user); [Ui]::SetText($passwordBox.H, $pw)
  Press 'Next'; Press 'Next'
  WaitFinish
  Press 'Finish'
  Flush 'Install'

  # ---- what must be true now ------------------------------------------------
  Check 'TermWrap is configured' ((Raw 'HKLM:\SYSTEM\CurrentControlSet\Services\TermService\Parameters' 'ServiceDll') -like '*\LocalRDPKit\TermWrap.dll')
  Check 'Remote Desktop service is running' ((Get-Service TermService).Status -eq 'Running')
  Check 'TermWrap is loaded by the service' ((& tasklist /m TermWrap.dll) -match 'svchost')
  Check 'password is required first (NLA)' ((Raw "$ts\WinStations\RDP-Tcp" 'UserAuthentication') -eq 'DWord:1')
  Check 'TLS is required' ((Raw "$ts\WinStations\RDP-Tcp" 'SecurityLayer') -eq 'DWord:2')
  $rule = (& netsh advfirewall firewall show rule name="LocalRDPKit - block Remote Desktop from the network" verbose) -join "`n"
  Check 'two firewall block rules exist' (([regex]::Matches($rule, 'Action:\s+Block')).Count -eq 2) $rule
  Check 'firewall rules leave this PC alone' ($rule -notmatch '(?m)^\S*\s*(RemoteIP:)?\s*127\.')
  $tcp = New-Object Net.Sockets.TcpClient; try { $tcp.Connect('127.0.0.2', 3389) } catch {}; Check 'this PC can connect to 127.0.0.2:3389' $tcp.Connected; $tcp.Close()
  Check 'account exists' ([bool](Get-LocalUser $user -ErrorAction SilentlyContinue))
  Check 'account is NOT an administrator' ((Members 'S-1-5-32-544') -notcontains $user)
  Check 'account is a normal user' ((Members 'S-1-5-32-545') -contains $user)
  Check 'account may use Remote Desktop' ((Members 'S-1-5-32-555') -contains $user)
  $diff = Compare-Object $trustBefore (Trust); Check 'certificate stores and trust settings unchanged' (-not $diff) ($diff | Out-String)
  $rdp = Get-ChildItem "$env:PUBLIC\Desktop", "$env:USERPROFILE\Desktop" -Filter "$user*.rdp" -ErrorAction SilentlyContinue | Select-Object -First 1
  Check 'desktop shortcut exists' ([bool]$rdp)
  if ($rdp) {
    $t = Get-Content $rdp.FullName -Raw
    Check 'shortcut keeps the Windows warning on' ($t -match 'authentication level:i:2')
    Check 'shortcut is not signed' ($t -notmatch '(?m)^sign(ature|scope):')
    Say ('password saved in shortcut: ' + ($t -match 'password 51:b:'))
  }
  $l = & $log; Check 'password is not in the log' (-not (Select-String -Path $l.FullName -SimpleMatch $pw -Quiet))
  Check 'no password file left behind' (-not (Get-ChildItem $env:TEMP -Recurse -Filter 'pw_*.tmp' -ErrorAction SilentlyContinue))
  $bad = @(Select-String -Path $l.FullName -Pattern '\] \[(WARN|ERROR)\]' | ForEach-Object { $_.Line -replace '^.*?\[(WARN|ERROR)\] \[Thread:\S+\] \[PID:\S+\]', '$1' } | Select-Object -Unique -First 25); Say ("log warnings: `n" + ($bad -join "`n"))
  Flush 'After install'

  # ---- a real Remote Desktop logon ------------------------------------------
  if ($rdp) {
    & cmdkey /generic:TERMSRV/127.0.0.2 /user:"$env:COMPUTERNAME\$user" /pass:"$pw" | Out-Null
    Start-Process mstsc.exe -ArgumentList ('"' + $rdp.FullName + '"')
    $seenText = New-Object System.Collections.Generic.HashSet[string]; $session = ''
    foreach ($i in 1..75) {
      Start-Sleep -Seconds 1
      $ui = [Ui]::All(@('mstsc', 'CredentialUIBroker')); $ui | Where-Object Text | ForEach-Object { [void]$seenText.Add($_.Text) }
      # what a person does here: read the warning, tick the box, then OK / Connect / Yes
      $ui | Where-Object { $_.Class -eq '#32770' } | ForEach-Object { [Ui]::TickTaskDialog($_.H) }
      Start-Sleep -Milliseconds 400; $ui = [Ui]::All(@('mstsc', 'CredentialUIBroker'))
      if ($i -in 2, 40) { DumpUia }
      $b = $ui | Where-Object { $_.Class -eq 'Button' -and $_.Enabled -and $_.Text.Replace('&', '') -in 'OK', 'Connect', 'Yes' } | Select-Object -First 1
      if ($b) { Say "clicked '$($b.Text)' on: $((($ui | Where-Object Text | ForEach-Object Text) -join ' | '))"; [Ui]::Click($b.H) }
      $session = (& query session 2>$null | Select-String "\b$user\b") -join ' '; if ($session -match 'Active') { break }
    }
    Check 'standard account can log on through Remote Desktop' ($session -match 'Active') ('dialogs seen: ' + (@($seenText) -join ' | '))
    Say ((& query session 2>&1 | Out-String))
    if ($session -notmatch 'Active') {
      foreach ($n in 'RemoteConnectionManager', 'LocalSessionManager') { Get-WinEvent "Microsoft-Windows-TerminalServices-$n/Operational" -MaxEvents 6 -ErrorAction SilentlyContinue | ForEach-Object { Say "$n $($_.Id) $(($_.Message -replace '\s+', ' '))" } }
      Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4625 } -MaxEvents 2 -ErrorAction SilentlyContinue | ForEach-Object { Say ('failed logon: ' + (($_.Message -replace '\s+', ' ') -replace '^(.{900}).*', '$1')) }
    }
    Get-Process mstsc -ErrorAction SilentlyContinue | Stop-Process -Force
    & cmdkey /delete:TERMSRV/127.0.0.2 | Out-Null
    Flush 'Remote Desktop logon'
  }

  # ---- the Windows Home path: permission on the listener instead of a group -----
  try {
    $q = Get-WmiObject -Namespace 'root\cimv2\TerminalServices' -Class Win32_TSPermissionsSetting -Filter "TerminalName='RDP-Tcp'" -Authentication PacketPrivacy
    $sec = (Get-Item "$ts\WinStations\RDP-Tcp").GetValue('Security')
    Check 'Windows Home method (WMI AddAccount) is accepted' ($q.AddAccount("$env:COMPUTERNAME\$user", 1).ReturnValue -eq 0)
    if ($sec) { Set-ItemProperty "$ts\WinStations\RDP-Tcp" Security ([byte[]]$sec) } else { Remove-ItemProperty "$ts\WinStations\RDP-Tcp" Security -ErrorAction SilentlyContinue }
  } catch { Check 'Windows Home method (WMI AddAccount) is accepted' $false $_ }

  # ---- uninstall --------------------------------------------------------------
  if ($UninstallWith -eq 'windows') {
    $u = (Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\LocalRDPKit_is1').UninstallString.Trim('"')
    Start-Process $u '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' -Wait; Start-Sleep -Seconds 5
  } else {
    Start-Process $Setup; Press 'Uninstall*' '*RadioButton'
    Press 'Next'; Start-Sleep -Seconds 1; $n = Find '*Button' 'Next'; if (-not $n) { $n = Find '*Button' 'Uninstall' }; if (-not $n) { $n = Find '*Button' 'Install' }; if ($n -and $n.Enabled) { [Ui]::Click($n.H) }
    WaitFinish; Press 'Finish'; Start-Sleep -Seconds 3
  }
  $after = Snapshot
  foreach ($k in $before.Keys) { Check "restored: $k" ($before[$k] -eq $after[$k]) "before=$($before[$k]) after=$($after[$k])" }
  Check 'program folder is gone' (-not (Test-Path "$env:ProgramFiles\LocalRDPKit")) ((Get-ChildItem "$env:ProgramFiles\LocalRDPKit" -Recurse -ErrorAction SilentlyContinue).Name -join ',')
  Check 'removed from the list of installed apps' (-not (Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\LocalRDPKit_is1'))
  Check 'own registry key is gone' (-not (Test-Path 'HKLM:\SOFTWARE\LocalRDPKit'))
  Start-Service TermService -ErrorAction SilentlyContinue; Check 'original Remote Desktop service still starts' ((Get-Service TermService).Status -eq 'Running')
  Check 'service uses the original Windows file' (-not ((& tasklist /m TermWrap.dll) -match 'svchost'))
} catch {
  $fails++; Say ('FAIL  test stopped: ' + $_ + ' at ' + $_.InvocationInfo.ScriptLineNumber)
  try { Say ((Get-Content (& $log).FullName -Tail 8) -join "`n") } catch {}
}
Flush "Uninstall ($UninstallWith) - $fails failed"
exit [int]($fails -gt 0)
