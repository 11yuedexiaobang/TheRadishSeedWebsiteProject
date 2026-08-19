#!/bin/bash
# ============================================================
# 数据库备份脚本（mysqldump）
# 用法：
#   ./backup.sh                    # 执行一次备份
#   ./backup.sh --restore <file>   # 恢复指定备份文件
# crontab 示例（每天凌晨 3 点）：
#   0 3 * * * /path/to/backend/scripts/backup.sh >> /var/log/manga-backup.log 2>&1
# ============================================================

set -euo pipefail

BACKUP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/backups"
mkdir -p "$BACKUP_DIR"

DB_USER="${DB_USER:-root}"
DB_PASS="${DB_PASS:-root}"
DB_NAME="${DB_NAME:-manga_hanbai_group}"
DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
KEEP_BACKUPS="${KEEP_BACKUPS:-7}"

restore() {
  local file="$1"
  if [[ ! -f "$file" ]]; then
    echo "错误: 备份文件不存在: $file" >&2
    exit 1
  fi
  echo "正在恢复数据库 $DB_NAME 从 $file ..."
  MYSQL_PWD="$DB_PASS" mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$DB_NAME" < "$file"
  echo "恢复完成。"
}

if [[ "${1:-}" == "--restore" ]]; then
  restore "${2:?用法: backup.sh --restore <备份文件>}"
  exit 0
fi

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUTFILE="$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 开始备份 $DB_NAME -> $OUTFILE"
MYSQL_PWD="$DB_PASS" mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" --single-transaction --routines --triggers "$DB_NAME" > "$OUTFILE"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 备份完成: $(du -h "$OUTFILE" | cut -f1)"

# 清理旧备份，仅保留最近 KEEP_BACKUPS 份
ls -1t "$BACKUP_DIR"/${DB_NAME}_*.sql 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | while read -r old; do
  echo "清理旧备份: $old"
  rm -f "$old"
done

echo "当前备份文件:"
ls -1t "$BACKUP_DIR"/${DB_NAME}_*.sql 2>/dev/null
