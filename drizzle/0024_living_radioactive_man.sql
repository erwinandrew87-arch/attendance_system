ALTER TABLE `tasks` ADD `kpiTimelinessScore` int DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `startedAt` timestamp;--> statement-breakpoint
ALTER TABLE `tasks` ADD `completedAt` timestamp;