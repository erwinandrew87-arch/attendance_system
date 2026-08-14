ALTER TABLE `task_categories` MODIFY COLUMN `subCategoryName` varchar(128);--> statement-breakpoint
ALTER TABLE `task_categories` ADD `parentId` int;