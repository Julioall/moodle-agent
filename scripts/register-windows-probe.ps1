param(
    [Parameter(Mandatory)]
    [ValidateSet('Install', 'Remove')]
    [string]$Action,
    [Parameter(Mandatory)]
    [ValidateSet('Chrome', 'Edge')]
    [string]$Browser,
    [ValidatePattern('^[a-p]{32}$')]
    [string]$ExtensionId
)

$ErrorActionPreference = 'Stop'
$hostName = 'org.moodle_agent.transport_probe'
$vendor = if ($Browser -eq 'Chrome') { 'Google\Chrome' } else { 'Microsoft\Edge' }
$key = "HKCU:\Software\$vendor\NativeMessagingHosts\$hostName"
$root = Split-Path -Parent $PSScriptRoot
$bundle = Join-Path $root 'dist/windows-probe'
$launcher = Join-Path $bundle 'ProbeLauncher.exe'
$manifest = Join-Path $bundle "$hostName.$Browser.json"

if (Test-Path -LiteralPath $key) {
    $current = (Get-Item -LiteralPath $key).GetValue('')
    if ($current -ne $manifest) { throw 'An unrelated host registration already uses this name.' }
}

if ($Action -eq 'Remove') {
    if (Test-Path -LiteralPath $key) { Remove-Item -LiteralPath $key }
    return
}

if (-not $ExtensionId) { throw 'Specify the laboratory extension ID shown by the browser.' }
if (-not (Test-Path -LiteralPath $launcher -PathType Leaf)) { throw 'Build the Windows probe first.' }

$entry = [ordered]@{
    name = $hostName
    description = 'Moodle Agent laboratory transport probe'
    path = $launcher
    type = 'stdio'
    allowed_origins = @("chrome-extension://$ExtensionId/")
}
[IO.File]::WriteAllText($manifest, ($entry | ConvertTo-Json))
New-Item -Path $key -Value $manifest -Force | Out-Null
