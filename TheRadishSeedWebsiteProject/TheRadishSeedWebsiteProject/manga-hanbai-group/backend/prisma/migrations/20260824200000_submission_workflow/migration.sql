-- AlterTable
-- 五级流水线：新增流程历史字段（管理员查看全流程）
ALTER TABLE `Submission` ADD COLUMN `stageHistory` JSON NULL;

-- AlterTable
-- 状态阶段化：默认进入「待校对」(translation)，后续经 typesetting → supervision → admin_review → approved/rejected
ALTER TABLE `Submission` MODIFY COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'translation';
