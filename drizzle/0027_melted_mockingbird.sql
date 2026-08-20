ALTER TABLE `tasks` MODIFY COLUMN `kpiQualityScore` int NOT NULL DEFAULT 0;--> statement-breakpoint
ALTER TABLE `tasks` MODIFY COLUMN `kpiTimelinessScore` int NOT NULL DEFAULT 0;