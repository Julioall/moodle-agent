$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$destination = Join-Path $root 'dist/windows-probe'
$project = Join-Path $root 'apps/windows-probe-launcher/ProbeLauncher.csproj'
$runtime = (Get-Command node.exe -CommandType Application -ErrorAction Stop).Source

if (-not (Test-Path (Join-Path $root 'dist/local-engine/transport-probe.js') -PathType Leaf)) {
    throw 'Run npm run build before packaging the launcher.'
}

dotnet publish $project --configuration Release --output $destination -p:BaseIntermediateOutputPath=../../build/windows-probe-launcher/obj/
if ($LASTEXITCODE -ne 0) { throw 'Launcher build failed.' }
Copy-Item -LiteralPath $runtime -Destination (Join-Path $destination 'node.exe')
