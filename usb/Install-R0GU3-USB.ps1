# R0GU3 OS 5.0 portable USB installer for Windows PowerShell / PowerShell 7+
param(
    [string]$Destination,
    [string]$Username,
    [string]$PasswordEnv,
    [switch]$Yes
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Payload = Join-Path $Root 'payload/R0GU3-OS'
$Launchers = Join-Path $Root 'launchers'
$Iterations = 310000

function Read-Password([string]$Prompt) {
    $Secure = Read-Host $Prompt -AsSecureString
    $Pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($Pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Pointer) }
}

try {
    Write-Host "`nR0GU3 OS 5.0 — USB INSTALLER" -ForegroundColor Cyan
    Write-Host 'No system files are changed. No administrator access is required.'
    if (-not (Test-Path (Join-Path $Payload 'index.html'))) { throw 'The payload is missing. Extract the complete installer ZIP first.' }
    if (-not $Destination) {
        $Removable = Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=2' -ErrorAction SilentlyContinue
        if ($Removable) { Write-Host "`nDetected USB drives:"; $Removable | ForEach-Object { Write-Host "  $($_.DeviceID)  $($_.VolumeName)" } }
        $Destination = Read-Host "`nUSB drive or destination folder (for example E:\)"
    }
    $Destination = [IO.Path]::GetFullPath(($Destination.Trim().Trim('"')))
    if ($Destination -eq [IO.Path]::GetPathRoot($Destination)) { throw 'Choose a folder on the USB drive, not a disk root.' }
    if (-not $Username) { $Username = Read-Host 'Display username' }
    $Username = $Username.Trim()
    if ($Username.Length -lt 1 -or $Username.Length -gt 32) { throw 'Use a username between 1 and 32 characters.' }
    if ($PasswordEnv) {
        $Password = [Environment]::GetEnvironmentVariable($PasswordEnv)
        if (-not $Password) { throw "Environment variable $PasswordEnv is not set." }
    } else {
        while ($true) {
            $Password = Read-Password 'USB password (hidden, minimum 8 characters)'
            if ($Password.Length -lt 8) { Write-Host 'Use at least 8 characters.'; continue }
            $Confirmation = Read-Password 'Confirm USB password (hidden)'
            if ($Password -cne $Confirmation) { Write-Host 'Passwords do not match.'; continue }
            break
        }
    }
    if ($Password.Length -lt 8 -or $Password.Length -gt 256) { throw 'Use a password between 8 and 256 characters.' }
    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    $Target = Join-Path $Destination 'R0GU3-OS'
    if ((Test-Path $Target) -and -not $Yes) {
        $Answer = Read-Host "$Target already exists. Update it and replace its login profile? [y/N]"
        if ($Answer -notin @('y','yes')) { Write-Host 'Cancelled; no files changed.'; exit 0 }
    }
    Write-Host "`nCopying the offline desktop…"
    New-Item -ItemType Directory -Path $Target -Force | Out-Null
    Copy-Item -Path (Join-Path $Payload '*') -Destination $Target -Recurse -Force
    Get-ChildItem $Launchers -File | Copy-Item -Destination $Destination -Force

    Write-Host 'Creating your salted PBKDF2-SHA-256 login profile…'
    $Salt = New-Object byte[] 16
    $Rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $Rng.GetBytes($Salt) } finally { $Rng.Dispose() }
    $Kdf = [Security.Cryptography.Rfc2898DeriveBytes]::new($Password, $Salt, $Iterations, [Security.Cryptography.HashAlgorithmName]::SHA256)
    try { $Hash = $Kdf.GetBytes(32) } finally { $Kdf.Dispose() }
    $Config = [ordered]@{
        requireAuth = $true
        username = $Username
        passwordHash = (($Hash | ForEach-Object { $_.ToString('x2') }) -join '')
        salt = [Convert]::ToBase64String($Salt)
        iterations = $Iterations
        installedAt = [DateTimeOffset]::UtcNow.ToString('o')
    } | ConvertTo-Json -Compress
    [IO.File]::WriteAllText((Join-Path $Target 'r0gu3-config.js'), "// Generated locally. No plaintext password is stored.`nwindow.R0GU3_CONFIG = $Config;`n", [Text.UTF8Encoding]::new($false))
    $Readme = @"
R0GU3 OS 5.0 — $Username's USB desktop

Open OPEN-R0GU3-OS.html to start. Windows may also use Open-R0GU3-OS-Windows.bat.
Your password is not stored. Only its salted PBKDF2-SHA-256 hash is stored.

Modern operating systems normally block automatic USB execution. Use the launcher.
This login is a browser interface lock, not full-disk encryption.
Use Settings > Storage & data to export or import browser-local data when moving computers.
"@
    [IO.File]::WriteAllText((Join-Path $Destination 'READ-ME-R0GU3.txt'), $Readme, [Text.UTF8Encoding]::new($false))
    $Password = $null; $Confirmation = $null; $Hash = $null
    Write-Host "`nInstalled successfully to $Target" -ForegroundColor Green
    Write-Host "Open $(Join-Path $Destination 'OPEN-R0GU3-OS.html') to start."
} catch {
    Write-Host "`nInstallation failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
