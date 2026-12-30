# Double-click friendly entry: same verified local installer as upgrade-match.ps1.
& (Join-Path $PSScriptRoot 'upgrade-match.ps1') -Action install @args
exit $LASTEXITCODE
