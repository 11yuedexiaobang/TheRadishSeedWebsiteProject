-- AlterTable
-- 章节号支持小数子话（3.1 / 3.2 / 2.5），Int → DOUBLE
ALTER TABLE `Chapter` MODIFY COLUMN `chapterNumber` DOUBLE NOT NULL;

-- AlterTable
-- 稿件提交的章节号同样支持小数（提交 3.1 话稿件）
ALTER TABLE `Submission` MODIFY COLUMN `chapter` DOUBLE NOT NULL;
