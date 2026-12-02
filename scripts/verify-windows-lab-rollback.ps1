param(
    [Parameter(Mandatory)][string]$PlaywrightPath,
    [Parameter(Mandatory)][string]$PreviousZip,
    [Parameter(Mandatory)][string]$CandidateZip
)

$ErrorActionPreference = 'Stop'
$parent = [IO.Path]::GetTempPath().TrimEnd('\')
$directory = Join-Path $parent ('moodle-agent-rollback-' + (New-Guid).Guid)
$verifier = Join-Path $PSScriptRoot 'verify-windows-browser-probe.mjs'

function Expand-LabBundle($Zip, $Destination) {
    $path = (Resolve-Path -LiteralPath $Zip).Path
    $expected = ((Get-Content -LiteralPath "$path.sha256" -Raw).Trim() -split '\s+')[0]
    if ($expected -notmatch '^[a-f0-9]{64}$' -or (Get-FileHash -LiteralPath $path).Hash -ne $expected) {
        throw "Invalid archive digest: $path"
    }
    Expand-Archive -LiteralPath $path -DestinationPath $Destination
    $inventory = Get-Content -LiteralPath (Join-Path $Destination 'FILE-SHA256.json') -Raw | ConvertFrom-Json
    return $inventory.revision
}

function Test-LabBundle($Bundle, [switch]$Fails) {
    $arguments = @($verifier, $PlaywrightPath, '--bundle', $Bundle)
    if ($Fails) { $arguments += '--expect-failure' }
    node @arguments
    if ($LASTEXITCODE -ne 0) { throw 'Bundle browser verification failed.' }
}

New-Item -Path $directory -ItemType Directory | Out-Null
try {
    $previous = Join-Path $directory 'previous'
    $candidate = Join-Path $directory 'candidate'
    $previousRevision = Expand-LabBundle $PreviousZip $previous
    $candidateRevision = Expand-LabBundle $CandidateZip $candidate
    if ($previousRevision -notmatch '^[a-f0-9]{40}$' -or $candidateRevision -notmatch '^[a-f0-9]{40}$' -or
        $previousRevision -eq $candidateRevision) { throw 'Supply packages from different revisions.' }
    Test-LabBundle $candidate
    Rename-Item -LiteralPath (Join-Path $candidate 'dist/local-engine/transport-probe.js') -NewName 'transport-probe.disabled'
    Test-LabBundle $candidate -Fails
    Test-LabBundle $previous
    Write-Output "PASS: restored previous diagnostic bundle $previousRevision after simulated failure in $candidateRevision"
} finally {
    $resolved = (Resolve-Path -LiteralPath $directory).Path
    if ($resolved -ne $directory -or [IO.Path]::GetDirectoryName($resolved) -ne $parent) {
        throw 'Refusing to clean up an unexpected path.'
    }
    Remove-Item -LiteralPath $resolved -Recurse
}
