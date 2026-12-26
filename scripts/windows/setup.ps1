<#
.SYNOPSIS
  Runs the site on this PC from startup and makes it reachable from your own
  devices through Tailscale. Run it again to update the site.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File setup.ps1 -SongsPath "D:\Music\songs"

.NOTES
  Needs PowerShell opened as administrator. The songs folder is only read.
  Keep this file plain ASCII: Windows PowerShell 5.1 misreads anything else.
#>
param(
  [string]$SongsPath,
  [string]$InstallDir = (Join-Path $env:LOCALAPPDATA 'radiohead-site'),
  [int]$Port = 3100,
  [string]$Branch = 'main',
  [switch]$Uninstall,
  # Do everything but the heavy step, for a PC that is busy. Finish later in the install
  # folder, without administrator rights: npm ci, then npm run build
  [switch]$BuildLater,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$TaskName = 'Radiohead site'
$RepoUrl = 'https://github.com/double-u9/radiohead.git'

function Step([string]$Text) { Write-Host "`n== $Text" -ForegroundColor Cyan }

# Native programs do not throw on failure, so check the exit code each time
function Invoke-Checked([string]$Program, [string[]]$Arguments) {
  & $Program @Arguments
  if ($LASTEXITCODE -ne 0) { throw "$Program $($Arguments -join ' ') failed with exit code $LASTEXITCODE" }
}

function Update-SessionPath {
  $env:Path = @(
    [Environment]::GetEnvironmentVariable('Path', 'Machine')
    [Environment]::GetEnvironmentVariable('Path', 'User')
    (Join-Path $env:ProgramFiles 'Tailscale')
  ) -join ';'
}

function Install-IfMissing([string]$Command, [string]$PackageId) {
  if (Get-Command $Command -ErrorAction SilentlyContinue) { return }
  Step "Installing $PackageId"
  Invoke-Checked 'winget' @('install', '--id', $PackageId, '--exact', '--source', 'winget',
    '--accept-source-agreements', '--accept-package-agreements')
  Update-SessionPath
  if (-not (Get-Command $Command -ErrorAction SilentlyContinue)) {
    throw "$PackageId was installed but '$Command' was not found. Open a new PowerShell window and run this again."
  }
}

# Double quotes cannot appear in a Windows path, and forward slashes need no escaping.
# The site's .env reader expands $, so that is escaped.
function Get-EnvFileText([string]$Path) {
  $value = $Path.Replace('\', '/').Replace('$', '\$')
  return "SONGS_PATH=`"$value`"`n"
}

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  throw 'Open PowerShell with "Run as administrator" and run this again.'
}
Update-SessionPath

if ($Uninstall) {
  Step 'Turning the site off'
  Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
  if (Get-Command tailscale -ErrorAction SilentlyContinue) { & tailscale serve --http=80 off }
  Write-Host "Done. The site's files are still in $InstallDir, and your music was not touched."
  return
}

# --- Checks before anything is changed ---

if (-not $SongsPath) { throw 'Pass the folder that holds your music: -SongsPath "D:\Music\songs"' }
$SongsPath = (Resolve-Path -LiteralPath $SongsPath).ProviderPath
if (-not (Test-Path -LiteralPath (Join-Path $SongsPath 'TOWERING ABOVE THE REST') -PathType Container)) {
  throw "'$SongsPath' has no 'TOWERING ABOVE THE REST' folder. Pass the 'songs' folder that contains it."
}
if ([IO.Path]::GetPathRoot($InstallDir) -eq [IO.Path]::GetPathRoot($SongsPath)) {
  throw "The site would be installed on the same drive as the music. Pass -InstallDir with a folder on another drive."
}
if (-not $Force -and -not $BuildLater -and (Get-Command nvidia-smi -ErrorAction SilentlyContinue)) {
  $load = & nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits |
    ForEach-Object { [int]$_ } | Measure-Object -Maximum
  if ($load.Maximum -ge 30) {
    throw "The graphics card is $($load.Maximum)% busy, so something heavy may be running, such as model training. Run this when it has finished, or add -BuildLater to do only the light steps now."
  }
}

Install-IfMissing 'node' 'OpenJS.NodeJS.LTS'
Install-IfMissing 'git' 'Git.Git'
Install-IfMissing 'tailscale' 'Tailscale.Tailscale'
$node = (Get-Command node).Source
if ([version](& $node -p 'process.versions.node') -lt [version]'20.9.0') {
  throw 'Node.js 20.9 or newer is needed. Update Node.js and run this again.'
}

# --- The site ---

# A running site keeps its files locked
if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $TaskName
}

if (Test-Path -LiteralPath (Join-Path $InstallDir '.git')) {
  Step 'Updating the site'
  Invoke-Checked 'git' @('-C', $InstallDir, 'fetch', 'origin', $Branch)
  Invoke-Checked 'git' @('-C', $InstallDir, 'checkout', $Branch)
  Invoke-Checked 'git' @('-C', $InstallDir, 'merge', '--ff-only', "origin/$Branch")
} else {
  Step "Downloading the site to $InstallDir, without the audio files"
  Invoke-Checked 'git' @('clone', '--filter=blob:none', '--no-checkout', '--branch', $Branch, $RepoUrl, $InstallDir)
  # Written as a file because wildcards passed as arguments can be expanded on the way to git
  Invoke-Checked 'git' @('-C', $InstallDir, 'config', 'core.sparseCheckout', 'true')
  Invoke-Checked 'git' @('-C', $InstallDir, 'config', 'core.sparseCheckoutCone', 'false')
  New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir '.git\info') | Out-Null
  [IO.File]::WriteAllText((Join-Path $InstallDir '.git\info\sparse-checkout'), "/*`n!/songs/`n")
  Invoke-Checked 'git' @('-C', $InstallDir, 'checkout', $Branch)
}

# Written without a byte order mark, which Windows PowerShell's own cmdlets would add
[IO.File]::WriteAllText((Join-Path $InstallDir '.env.local'), (Get-EnvFileText $SongsPath), (New-Object Text.UTF8Encoding($false)))

if (-not $BuildLater) {
  Step 'Building the site'
  Push-Location $InstallDir
  try {
    Invoke-Checked 'npm.cmd' @('ci', '--no-audit', '--no-fund')
    Invoke-Checked 'npm.cmd' @('run', 'build')
  } finally {
    Pop-Location
  }
}

# --- Start with Windows ---

Step 'Making the site start with Windows'
# 127.0.0.1 keeps it off the local network: only Tailscale, on this PC, passes requests to it
$action = New-ScheduledTaskAction -Execute $node -WorkingDirectory $InstallDir `
  -Argument "node_modules\next\dist\bin\next start -H 127.0.0.1 -p $Port"
# A shutdown with Fast Startup does not count as a startup, so the task also checks every
# 5 minutes. IgnoreNew makes the check do nothing while the site is running.
$triggers = @(
  (New-ScheduledTaskTrigger -AtStartup)
  (New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5))
)
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)
# S4U runs it before anyone signs in, without storing a password and without administrator rights
$runAs = New-ScheduledTaskPrincipal -UserId $identity.Name -LogonType S4U -RunLevel Limited
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $triggers -Settings $settings `
  -Principal $runAs -Description 'Serves the Radiohead site to this PC and to Tailscale.' -Force | Out-Null
if ($BuildLater) {
  Write-Host 'The site is not built yet. The task starts it within 5 minutes of the build finishing.'
} else {
  Start-ScheduledTask -TaskName $TaskName

  $discs = $null
  foreach ($attempt in 1..30) {
    Start-Sleep -Seconds 1
    try {
      $discs = @(Invoke-RestMethod -Uri "http://127.0.0.1:$Port/api/towering" -UseBasicParsing | ForEach-Object { $_ })
      break
    } catch { }
  }
  if ($null -eq $discs) {
    throw "The site did not start. To see why, run this in ${InstallDir}: node node_modules\next\dist\bin\next start -H 127.0.0.1 -p $Port"
  }
  Write-Host "The site is running and found $($discs.Count) Towering Above the Rest discs."
}

# --- Private access from your own devices ---

Step 'Connecting Tailscale'
$status = & tailscale status --json | Out-String | ConvertFrom-Json
if ($status.BackendState -ne 'Running') {
  Write-Host 'Sign in to Tailscale in the page that opens, or at the address shown below.'
  Invoke-Checked 'tailscale' @('up')
}
# Without this, Tailscale on Windows disconnects until someone signs in to the PC
Invoke-Checked 'tailscale' @('set', '--unattended=true')
# Plain HTTP inside Tailscale's own encryption. HTTPS would publish this PC's name in public certificate logs.
Invoke-Checked 'tailscale' @('serve', '--bg', '--http=80', "$Port")

$status = & tailscale status --json | Out-String | ConvertFrom-Json
Step 'Ready'
Write-Host "On your phone, with Tailscale on and signed in to the same account, open:"
Write-Host "  http://$($status.Self.DNSName.TrimEnd('.'))" -ForegroundColor Green
