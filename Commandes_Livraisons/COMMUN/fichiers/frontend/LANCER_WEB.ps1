$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path node_modules)) {
    npm ci
    if ($LASTEXITCODE -ne 0) { throw 'Installation npm echouee.' }
}
npm run dev
