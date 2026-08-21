CREATE TABLE `task_departments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `task_departments_id` PRIMARY KEY(`id`),
	CONSTRAINT `task_departments_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
ALTER TABLE `admin_whitelist` ADD `departmentId` int;--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD `departmentId` int;--> statement-breakpoint
ALTER TABLE `tasks` ADD `departmentId` int;