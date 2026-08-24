# ============================================================
# 数据库备份脚本（PowerShell 版，Windows 使用）
# 用法：
#   .\backup.ps1                        # 执行一次备份
#   .\backup.ps1 -Restore <文件>        # 恢复指定备份文件
# 连接信息自动从 backend/.env 的 DATABASE_URL 读取，也可用环境变量覆盖：
#   DB_USER / DB_PASS / DB_NAME / DB_HOST / DB_PORT / KEEP_BACKUPS
# 备份文件保存在 backend/backups/，自动保留最近 KEEP_BACKUPS（默认 7）份
# ============================================================
param([string]$Restore)

$ErrorActionPreference = 'Stop'

$scriptDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Split-Path -Parent $scriptDir
$backupDir  = Join-Path $backendDir 'backups'
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

# ---- 从 backend/.env 读取 DATABASE_URL ----
function Get-EnvValue {
  param([string]$key)
  $envFile = Join-Path $backendDir '.env'
  if (Test-Path $envFile) {
    $m = Select-String -Path $envFile -Pattern "^$key\s*=\s*`"?([^`"\r\n]+)`"?" | Select-Object -First 1
    if ($m) { return $m.Matches[0].Groups[1].Value.Trim() }
  }
  return $null
}

$dbUrl = $env:DB_URL
if (-not $dbUrl) { $dbUrl = Get-EnvValue 'DATABASE_URL' }

$dbUser = $env:DB_USER; $dbPass = $env:DB_PASS; $dbName = $env:DB_NAME; $dbHost = $env:DB_HOST; $dbPort = $env:DB_PORT
if ($dbUrl -match '^mysql://([^:]+):([^@]+)@([^:]+):(\d+)/([^?]+)') {
  if (-not $dbUser) { $dbUser = $Matches[1] }
  if (-not $dbPass) { $dbPass = $Matches[2] }
  if (-not $dbHost) { $dbHost = $Matches[3] }
  if (-not $dbPort) { $dbPort = $Matches[4] }
  if (-not $dbName) { $dbName = $Matches[5] }
}
if (-not $dbUser) { $dbUser = 'root' }
if (-not $dbPass) { $dbPass = 'root' }
if (-not $dbName) { $dbName = 'manga_hanbai_group' }
if (-not $dbHost) { $dbHost = '127.0.0.1' }
if (-not $dbPort) { $dbPort = '3306' }
$keep = if ($env:KEEP_BACKUPS) { [int]$env:KEEP_BACKUPS } else { 7 }

# ---- 定位 mysqldump / mysql（MySQL 8 常见安装路径兜底）----
function Find-MySqlBin {
  param([string]$name)
  $cmd = Get-Command $name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    'C:\Program Files\MySQL\MySQL Server 8.0\bin',
    'C:\Program Files\MySQL\MySQL Server 8.4\bin',
    'C:\Program Files\MySQL\MySQL Server 9.0\bin',
    'C:\xampp\mysql\bin',
    'C:\wamp64\bin\mysql\*'
  )
  foreach ($dir in $candidates) {
    $found = Get-ChildItem -Path $dir -Filter "$name.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) { return $found.FullName }
  }
  return $name
}

$mysqldump = Find-MySqlBin 'mysqldump'
$mysql     = Find-MySqlBin 'mysql'

$env:MYSQL_PWD = $dbPass  # 避免密码出现在命令行参数中

# ---- 恢复模式 ----
if ($Restore) {
  if (-not (Test-Path $Restore)) {
    Write-Error "备份文件不存在: $Restore"
    exit 1
  }
  Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] 正在恢复数据库 $dbName 从 $Restore ..."
  cmd /c "`"$mysql`" -h `"$dbHost`" -P `"$dbPort`" -u `"$dbUser`" `"$dbName`" < `"$Restore`""
  if ($LASTEXITCODE -ne 0) { Write-Error '恢复失败'; exit 1 }
  Write-Host '恢复完成。'
  exit 0
}

# ---- 备份模式 ----
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$outFile   = Join-Path $backupDir "${dbName}_${timestamp}.sql"

Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] 开始备份 $dbName -> $outFile"
cmd /c "`"$mysqldump`" -h `"$dbHost`" -P `"$dbPort`" -u `"$dbUser`" --single-transaction --routines --triggers `"$dbName`" > `"$outFile`""
if ($LASTEXITCODE -ne 0) { Write-Error '备份失败'; exit 1 }
Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] 备份完成: $outFile ($([math]::Round((Get-Item $outFile).Length / 1KB)) KB)"

# ---- 清理旧备份，仅保留最近 $keep 份 ----
$oldFiles = Get-ChildItem -Path $backupDir -Filter "${dbName}_*.sql" | Sort-Object LastWriteTime -Descending | Select-Object -Skip $keep
foreach ($old in $oldFiles) {
  Write-Host "清理旧备份: $($old.FullName)"
  Remove-Item $old.FullName -Force
}

Write-Host '当前备份文件:'
Get-ChildItem -Path $backupDir -Filter "${dbName}_*.sql" | Sort-Object LastWriteTime -Descending | ForEach-Object { "  $($_.Name)  ($([math]::Round($_.Length / 1KB)) KB)" }
