# ============================================================
# 注册 Windows 计划任务：每天 03:00 自动备份数据库
# 用法：以管理员身份运行 PowerShell，执行本脚本
#   .\install-backup-task.ps1
# 其他命令：
#   立即执行一次:    Start-ScheduledTask -TaskName 'MangaHanbaiGroup-DailyBackup'
#   查看上次结果:    Get-ScheduledTaskInfo -TaskName 'MangaHanbaiGroup-DailyBackup'
#   卸载计划任务:    Unregister-ScheduledTask -TaskName 'MangaHanbaiGroup-DailyBackup' -Confirm:$false
# ============================================================
$ErrorActionPreference = 'Stop'

$scriptDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$backupScript = Join-Path $scriptDir 'backup.ps1'
$taskName    = 'MangaHanbaiGroup-DailyBackup'

if (-not (Test-Path $backupScript)) {
  Write-Error "找不到备份脚本: $backupScript"
  exit 1
}

$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$backupScript`""

$trigger = New-ScheduledTaskTrigger -Daily -At 3:00AM

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger `
  -Settings $settings -Description '萝卜子汉化组管理系统 - 每日数据库备份' -Force | Out-Null

Write-Host "✅ 计划任务已注册: $taskName（每天 03:00 自动备份到 backend/backups/）"
Write-Host "   立即手动执行一次: Start-ScheduledTask -TaskName '$taskName'"
Write-Host "   卸载: Unregister-ScheduledTask -TaskName '$taskName' -Confirm:`$false"
