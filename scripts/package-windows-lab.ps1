$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$changes = git -C $root status --porcelain
if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Package from a clean source checkout.' }
$revision = git -C $root rev-parse HEAD
if ($LASTEXITCODE -ne 0) { throw 'Could not determine the source revision.' }
$version = (Get-Content (Join-Path $root 'dist/extension/manifest.json') -Raw | ConvertFrom-Json).version
$archiveName = "moodle-agent-lab-windows-$version-$($revision.Substring(0, 8)).zip"
$artifactDirectory = Join-Path $root 'artifacts'
$archivePath = Join-Path $artifactDirectory $archiveName
$files = @(
    'laboratory/windows-package/INSTALL.md',
    'scripts/register-windows-probe.ps1',
    'dist/windows-probe/ProbeLauncher.exe',
    'dist/windows-probe/ProbeLauncher.dll',
    'dist/windows-probe/ProbeLauncher.deps.json',
    'dist/windows-probe/ProbeLauncher.runtimeconfig.json',
    'dist/windows-probe/node.exe',
    'dist/local-engine/transport-probe.js',
    'dist/browser-bridge/native-frame.js',
    'dist/browser-bridge/course-evidence.js',
    'dist/extension/manifest.json',
    'dist/extension/background.js',
    'dist/extension/panel.html',
    'dist/extension/panel.css',
    'dist/extension/panel.js',
    'dist/extension/proposal.js',
    'dist/extension/shared/tool-builder/table-manifest.js',
    'dist/extension/shared/tool-runtime/table-recipe.js',
    'dist/extension/shared/tool-runtime/table-review-fixture.js'
)
$files = $files | Sort-Object
foreach ($path in $files) {
    if (-not (Test-Path (Join-Path $root $path) -PathType Leaf)) { throw "Missing build input: $path" }
}

function Add-ArchiveText {
    param($Archive, [string]$Name, [string]$Content)
    $writer = [IO.StreamWriter]::new($Archive.CreateEntry($Name).Open())
    try { $writer.Write($Content) } finally { $writer.Dispose() }
}

New-Item -ItemType Directory -Path $artifactDirectory -Force | Out-Null
$stream = [IO.File]::Open($archivePath, [IO.FileMode]::CreateNew)
try {
    $archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
    try {
        $records = foreach ($path in $files) {
            $source = Join-Path $root $path
            $entry = if ($path -eq 'laboratory/windows-package/INSTALL.md') { 'INSTALL.md' } else { $path }
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $source, $entry) | Out-Null
            [ordered]@{ path = $entry; sha256 = (Get-FileHash -LiteralPath $source).Hash.ToLowerInvariant() }
        }
        $moduleManifest = '{"type":"module"}'
        Add-ArchiveText $archive 'dist/package.json' $moduleManifest
        $moduleHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData(
            [Text.Encoding]::UTF8.GetBytes($moduleManifest))).ToLowerInvariant()
        $records += [ordered]@{ path = 'dist/package.json'; sha256 = $moduleHash }
        $inventory = [ordered]@{ revision = $revision; extensionVersion = $version; files = @($records) }
        Add-ArchiveText $archive 'FILE-SHA256.json' ($inventory | ConvertTo-Json -Depth 5)
    } finally {
        $archive.Dispose()
    }
} finally {
    $stream.Dispose()
}

$hash = (Get-FileHash -LiteralPath $archivePath).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$archivePath.sha256", "$hash  $archiveName" + [Environment]::NewLine)
Write-Output $archivePath
Write-Output $hash
