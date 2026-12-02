param(
    [Parameter(Mandatory)]
    [string]$PlaywrightPath,
    [ValidateRange(1, 1800)]
    [int]$InstallTimeoutSeconds = 900
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$seed = Join-Path $root 'laboratory/moodle/seed-course.php'
$containers = @('moodle-agent-lab45-web-1', 'moodle-agent-lab51-web-1')
$deadline = [DateTime]::UtcNow.AddSeconds($InstallTimeoutSeconds)

function Invoke-DockerLab {
    param([string[]]$DockerArguments)
    & docker @DockerArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Docker laboratory command failed with exit code $LASTEXITCODE."
    }
}

do {
    $installing = @(
        foreach ($container in $containers) {
            $processes = Invoke-DockerLab -DockerArguments @('top', $container, '-eo', 'pid,args')
            if ($processes -match '^\s*\d+\s+php\s+.*admin/cli/install(_database)?\.php(\s|$)') {
                $container
            }
        }
    )
    if ($installing.Count -gt 0) {
        if ([DateTime]::UtcNow -ge $deadline) {
            throw "Timed out waiting for Moodle installer processes: $($installing -join ', ')"
        }
        Start-Sleep -Seconds 5
    }
} while ($installing.Count -gt 0)

foreach ($container in $containers) {
    Invoke-DockerLab -DockerArguments @('exec', $container, 'php', 'admin/cli/upgrade.php', '--is-pending')
    Invoke-DockerLab -DockerArguments @('cp', $seed, "$($container):/tmp/seed-course.php")
    Invoke-DockerLab -DockerArguments @('exec', $container, 'php', '/tmp/seed-course.php')
}

$verify = Join-Path $PSScriptRoot 'verify-moodle-lab-dom.mjs'
node $verify $PlaywrightPath 18045 18051 --teacher
if ($LASTEXITCODE -ne 0) { throw 'The Chromium Moodle scenario failed.' }
