[CmdletBinding()]
param(
  [ValidateSet('check', 'install', 'upgrade')]
  [string]$Action = 'upgrade',
  [string]$ProfileDir = $env:DSH_PROFILE_DIR,
  [string]$DshExecutable = $env:DSH_NODE_EXECUTABLE,
  [switch]$AllowUntested,
  [switch]$DryRun
)

# Claude Desktop Atelier 3 — local installer / compatibility gate / one-click update.
# Works with the desktop profile's local "link:" plugin install. It never sends
# anything over the network and never edits DSH model, provider or session data.

$ErrorActionPreference = 'Stop'
$SourceDir = Split-Path -Parent $PSScriptRoot
$SkinId = 'dsh-claude-atelier'
$Utf8 = [Text.UTF8Encoding]::new($false)

function Stop-With([string]$Message, [int]$Code = 1) {
  Write-Host ''
  Write-Host ('[FAIL] ' + $Message) -ForegroundColor Red
  exit $Code
}

function Invoke-ElectronNode {
  param([string]$Exe, [string]$Code, [string[]]$NodeArgs = @())
  $psi = [Diagnostics.ProcessStartInfo]::new($Exe)
  $psi.UseShellExecute = $false
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.StandardOutputEncoding = [Text.Encoding]::UTF8
  $psi.StandardErrorEncoding = [Text.Encoding]::UTF8
  $psi.Environment['ELECTRON_RUN_AS_NODE'] = '1'
  foreach ($arg in @('-e', $Code) + $NodeArgs) { $psi.ArgumentList.Add([string]$arg) }
  $proc = [Diagnostics.Process]::Start($psi)
  $errTask = $proc.StandardError.ReadToEndAsync()
  $out = $proc.StandardOutput.ReadToEnd()
  $proc.WaitForExit()
  if ($proc.ExitCode -ne 0) { throw ('Electron-as-Node exited ' + $proc.ExitCode + ': ' + $errTask.Result.Trim()) }
  return $out.Trim()
}

# ── Package and compatibility manifest ─────────────────────────────────────
try { $pkg = Get-Content -LiteralPath (Join-Path $SourceDir 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json }
catch { Stop-With ('Cannot read package.json beside scripts: ' + $_.Exception.Message) }
if ($pkg.name -ne $SkinId) { Stop-With ('Unexpected package name: ' + $pkg.name) }
try { $compat = Get-Content -LiteralPath (Join-Path $SourceDir 'compat\dsh.json') -Raw -Encoding UTF8 | ConvertFrom-Json }
catch { Stop-With ('Missing compat\dsh.json: ' + $_.Exception.Message) }
if ($compat.skinVersion -ne $pkg.version) { Stop-With ('Manifest version ' + $compat.skinVersion + ' != package version ' + $pkg.version) }

Write-Host ''
Write-Host 'Claude Desktop Atelier 3' -ForegroundColor Cyan
Write-Host ('  skin  ' + $pkg.version + '   action: ' + $Action) -ForegroundColor Gray

# ── Locate running DSH Desktop and read its real packaged version ──────────
if (-not $DshExecutable) {
  $running = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like '*DeepSeek Harness*' -or $_.ProcessName -like '*DeepSeek Harness*' } | Select-Object -First 1
  if ($running -and $running.Path) { $DshExecutable = $running.Path }
}
if (-not $DshExecutable) {
  foreach ($candidate in @(
      (Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness\DeepSeek Harness.exe'),
      (Join-Path $env:ProgramFiles 'DeepSeek Harness\DeepSeek Harness.exe')
    )) { if (Test-Path -LiteralPath $candidate) { $DshExecutable = $candidate; break } }
}
if (-not $DshExecutable -or -not (Test-Path -LiteralPath $DshExecutable)) {
  Stop-With '未找到 DeepSeek Harness.exe。请传入 -DshExecutable "完整路径"。'
}
$DshExecutable = (Resolve-Path -LiteralPath $DshExecutable).Path
$productDir = Split-Path -Parent $DshExecutable

$manifestCandidates = @()
if ($env:DSH_INSTALL_DIR) { $manifestCandidates += (Join-Path $env:DSH_INSTALL_DIR 'package.json') }
$manifestCandidates += (Join-Path $productDir 'resources\app.asar\dsh\node_modules\@deepseek-ai\dsh\package.json')
$manifestCandidates += (Join-Path $productDir 'resources\app\dsh\node_modules\@deepseek-ai\dsh\package.json')
$dshInfo = $null
$readCode = 'const j=require(process.argv[process.argv.length-1]);console.log(JSON.stringify({name:j.name,version:j.version}));'
foreach ($candidate in ($manifestCandidates | Select-Object -Unique)) {
  try {
    $info = Invoke-ElectronNode -Exe $DshExecutable -Code $readCode -NodeArgs @($candidate) | ConvertFrom-Json
    if ($info.name -eq '@deepseek-ai/dsh') { $dshInfo = $info; break }
  } catch { }
}
if (-not $dshInfo) { Stop-With '无法读取已安装 DSH 的版本。请确认 DSH Desktop 完整安装后重试。' }
$dshVersion = [string]$dshInfo.version
Write-Host ('  DSH   ' + $dshVersion + '   ' + $DshExecutable) -ForegroundColor Gray

# ── Compatibility gate: report the truth, never fake a match ────────────────
$tested = @($compat.tested | Where-Object { [string]$_.dsh -eq $dshVersion })
$isMatch = $tested.Count -gt 0
if ($isMatch) {
  Write-Host ('  MATCH verified: skin ' + $pkg.version + ' <-> DSH ' + $dshVersion + ' (' + $tested[0].platform + ')') -ForegroundColor Green
} else {
  Write-Host ('  NOT TESTED: skin ' + $pkg.version + ' has no verification record for DSH ' + $dshVersion) -ForegroundColor Yellow
  Write-Host ('  Verified DSH builds: ' + ((@($compat.tested | ForEach-Object { $_.dsh })) -join ', ')) -ForegroundColor Yellow
}

if ($Action -eq 'check') {
  if ($isMatch) { exit 0 }
  Write-Host '  Result: no exact match. Waiting for / install a newer skin package before upgrading.' -ForegroundColor Yellow
  exit 2
}
if (-not $isMatch -and -not $AllowUntested) {
  Write-Host ''
  Write-Host '已停止：当前皮肤版本没有为这个 DSH 版本做过实机匹配。' -ForegroundColor Yellow
  Write-Host '请先取得包含该 DSH 版本 compat 记录的更新皮肤包，再双击“一键升级匹配.cmd”。' -ForegroundColor Yellow
  Write-Host '若只想先恢复通用的配色/字体/语言切换，可加参数 -AllowUntested（不保证布局100%一致）。' -ForegroundColor DarkYellow
  exit 2
}

# ── Locate the active profile ──────────────────────────────────────────────
if (-not $ProfileDir) { $ProfileDir = Join-Path $HOME '.dsh\profiles\desktop' }
$profileManifest = Join-Path $ProfileDir 'package.json'
if (-not (Test-Path -LiteralPath $profileManifest)) { Stop-With ('未找到 DSH Desktop profile: ' + $ProfileDir) }
$ProfileDir = (Resolve-Path -LiteralPath $ProfileDir).Path
try { $profile = Get-Content -LiteralPath $profileManifest -Raw -Encoding UTF8 | ConvertFrom-Json -AsHashtable }
catch { Stop-With ('无法解析 profile/package.json: ' + $_.Exception.Message) }
if (-not $profile.dependencies) { $profile['dependencies'] = @{} }
if (-not $profile.dsh) { $profile['dsh'] = @{} }
if (-not $profile.dsh.profile) { $profile.dsh['profile'] = @{} }
if (-not $profile.dsh.profile.bundles) { $profile.dsh.profile['bundles'] = @() }

$depSpec = [string]$profile.dependencies[$SkinId]
$linkedTarget = $null
if ($depSpec -match '^(link:|file:)(.+)$') {
  $rawTarget = $Matches[2]
  if ($rawTarget.StartsWith('//')) { $rawTarget = ([Uri]$rawTarget).LocalPath }
  try { $linkedTarget = [IO.Path]::GetFullPath($rawTarget) } catch { $linkedTarget = $null }
} elseif ($depSpec) {
  Stop-With ('当前安装不是本地 link/file 插件，无法安全覆盖：' + $depSpec)
}

$freshInstall = (-not $linkedTarget)
$target = if ($linkedTarget) { $linkedTarget } else { Join-Path $HOME ('.dsh\skins\' + $SkinId) }
$normSource = [IO.Path]::GetFullPath($SourceDir).TrimEnd('\')
$normTarget = [IO.Path]::GetFullPath($target).TrimEnd('\')
$sameDirectory = $normSource.Equals($normTarget, [StringComparison]::OrdinalIgnoreCase)
$junction = Join-Path $ProfileDir ('node_modules\' + $SkinId)

Write-Host ''
Write-Host ('  Profile: ' + $ProfileDir)
if ($freshInstall) { Write-Host ('  Plan: fresh local install -> ' + $target) }
else { Write-Host ('  Plan: update linked plugin -> ' + $target) }
if ($DryRun) {
  Write-Host '  DRY RUN — nothing was changed.' -ForegroundColor Cyan
  exit 0
}

# ── Update the linked source (or perform a fresh local link install) ────────
$backupPath = $null
if (-not $sameDirectory) {
  if (Test-Path -LiteralPath $target) {
    $backupRoot = Join-Path $HOME ('.dsh\skins-backup\' + $SkinId)
    New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
    $backupPath = Join-Path $backupRoot ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [string]$pkg.version)
    Copy-Item -LiteralPath $target -Destination $backupPath -Recurse -Force
    Write-Host ('  Backup: ' + $backupPath) -ForegroundColor DarkGray
  } else {
    New-Item -ItemType Directory -Path $target -Force | Out-Null
  }
  Copy-Item -Path (Join-Path $SourceDir '*') -Destination $target -Recurse -Force
  Write-Host '  Files copied.' -ForegroundColor Green
} else {
  Write-Host '  Source is already the linked plugin directory — no copy needed.' -ForegroundColor Gray
}

if ($freshInstall) {
  $profile.dependencies[$SkinId] = 'link:' + ($normTarget -replace '\\', '/')
  $bundles = @($profile.dsh.profile.bundles)
  if ($bundles -notcontains $SkinId) { $bundles += $SkinId }
  $profile.dsh.profile.bundles = $bundles
  [IO.File]::WriteAllText($profileManifest, (($profile | ConvertTo-Json -Depth 100) + "`n"), $Utf8)
  $nm = Split-Path -Parent $junction
  if (-not (Test-Path -LiteralPath $nm)) { New-Item -ItemType Directory -Path $nm -Force | Out-Null }
  if (-not (Test-Path -LiteralPath $junction)) {
    New-Item -ItemType Junction -Path $junction -Target $normTarget | Out-Null
  }
  Write-Host '  Local plugin link and profile bundle registration created.' -ForegroundColor Green
}

# ── Validate the installed artifact (build if a bundled Node runtime exists) ─
$installedClient = Join-Path $normTarget 'client.js'
$installedVerify = Join-Path $normTarget 'scripts\verify.mjs'
if (-not (Test-Path -LiteralPath $installedClient) -or -not (Test-Path -LiteralPath $installedVerify)) {
  Stop-With ('安装不完整：缺少 client.js 或 scripts/verify.mjs。备份位置：' + $backupPath)
}
$nodes = @(
  (Join-Path $HOME '.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'),
  (Join-Path $env:LOCALAPPDATA 'DeepSeek Harness\resources\runtime\primary-runtime\dependencies\node\bin\node.exe')
)
$node = $nodes | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if ($node) {
  Push-Location -LiteralPath $normTarget
  try { & $node (Join-Path $normTarget 'scripts\verify.mjs') | ForEach-Object { Write-Host ('  ' + $_) -ForegroundColor DarkGray }; $verifyCode = $LASTEXITCODE }
  finally { Pop-Location }
  if ($verifyCode -ne 0) {
    if ($backupPath -and (Test-Path -LiteralPath $backupPath)) {
      Copy-Item -Path (Join-Path $backupPath '*') -Destination $normTarget -Recurse -Force
      Stop-With ('验证失败，已自动还原到：' + $backupPath)
    }
    Stop-With '验证失败。请重新解压完整发布包后重试。'
  }
  Write-Host '  Static verification passed.' -ForegroundColor Green
} else {
  Write-Host '  Node runtime not found; skipped optional static verification.' -ForegroundColor Yellow
}

$hash = (Get-FileHash -LiteralPath $installedClient -Algorithm SHA256).Hash
$report = [ordered]@{
  skin = $SkinId
  version = [string]$pkg.version
  dsh = $dshVersion
  exactMatch = [bool]$isMatch
  installedTo = $normTarget
  checkedAt = (Get-Date).ToString('o')
  clientSha256 = $hash
  backup = $backupPath
}
$reportDir = Join-Path $HOME '.dsh\skins-backup'
New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
[IO.File]::WriteAllText((Join-Path $reportDir 'last-upgrade.json'), (($report | ConvertTo-Json -Depth 6) + "`n"), $Utf8)

Write-Host ''
Write-Host ('[OK] 安装/更新完成: skin ' + $pkg.version + ' -> ' + $normTarget) -ForegroundColor Green
Write-Host ('     client.js SHA-256: ' + $hash) -ForegroundColor Gray
if ($sameDirectory) { Write-Host '     若 DSH 插件热重载未自动刷新，请重启 DSH Desktop。' -ForegroundColor Gray }
else { Write-Host '     请重启 DSH Desktop（或等待插件热重载）查看新皮肤。' -ForegroundColor Gray }
Write-Host ('     Report: ' + (Join-Path $reportDir 'last-upgrade.json')) -ForegroundColor DarkGray
exit 0
