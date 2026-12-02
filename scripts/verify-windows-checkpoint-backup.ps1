param([string]$RestoreDirectory)

$ErrorActionPreference = 'Stop'
$parent = [IO.Path]::GetTempPath()
$worker = Join-Path (Split-Path -Parent $PSScriptRoot) 'laboratory/windows-package/checkpoint-backup-worker.mjs'
$protection = [Security.Cryptography.DataProtectionScope]::CurrentUser

function Invoke-LabWorker($phase, $directory, [byte[]]$key) {
    try {
        [Convert]::ToBase64String($key) | node $worker $phase $directory
        if ($LASTEXITCODE -ne 0) { throw "Checkpoint worker failed during $phase." }
    } finally {
        [Array]::Clear($key, 0, $key.Length)
    }
}

if ($RestoreDirectory) {
    $directory = [IO.Path]::GetFullPath($RestoreDirectory)
    if ([IO.Path]::GetDirectoryName($directory) -ne $parent.TrimEnd('\') -or
        [IO.Path]::GetFileName($directory) -notmatch '^moodle-agent-dpapi-[a-f0-9-]{36}$') {
        throw 'Invalid laboratory restore directory.'
    }
    $wrapped = [IO.File]::ReadAllBytes((Join-Path $directory 'key.dpapi'))
    Invoke-LabWorker 'restore' $directory ([Security.Cryptography.ProtectedData]::Unprotect($wrapped, $null, $protection))
    return
}

$directory = Join-Path $parent ('moodle-agent-dpapi-' + (New-Guid).Guid)
New-Item -Path $directory -ItemType Directory | Out-Null
try {
    $key = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
    try {
        $wrapped = [Security.Cryptography.ProtectedData]::Protect($key, $null, $protection)
        $altered = [byte[]]$wrapped.Clone()
        $altered[-1] = $altered[-1] -bxor 1
        try {
            $unexpected = [Security.Cryptography.ProtectedData]::Unprotect($altered, $null, $protection)
            [Array]::Clear($unexpected, 0, $unexpected.Length)
            throw 'DPAPI accepted the altered key envelope.'
        } catch {
            if ($_.Exception.InnerException -isnot [Security.Cryptography.CryptographicException]) { throw }
        }
        [IO.File]::WriteAllBytes((Join-Path $directory 'key.dpapi'), $wrapped)
        Invoke-LabWorker 'export' $directory $key
    } finally {
        [Array]::Clear($key, 0, $key.Length)
    }
    pwsh -NoProfile -File $PSCommandPath -RestoreDirectory $directory
    if ($LASTEXITCODE -ne 0) { throw 'Independent checkpoint restore failed.' }
} finally {
    $resolved = (Resolve-Path -LiteralPath $directory).Path
    if ($resolved -ne $directory -or [IO.Path]::GetDirectoryName($resolved) -ne $parent.TrimEnd('\')) {
        throw 'Refusing to clean up an unexpected path.'
    }
    Remove-Item -LiteralPath $resolved -Recurse
}
