CREATE TABLE `task_activities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`activityDate` varchar(64) NOT NULL,
	`activityTitle` varchar(255) NOT NULL,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `task_activities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `task_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryName` varchar(128) NOT NULL,
	`subCategoryName` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `task_categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`categoryId` int NOT NULL,
	`dueDate` varchar(64) NOT NULL,
	`priority` enum('Rendah','Sedang','Tinggi','Darurat') NOT NULL DEFAULT 'Sedang',
	`status` enum('Draft','Dalam Proses','Selesai','Tertunda') NOT NULL DEFAULT 'Dalam Proses',
	`staffId` varchar(128) NOT NULL,
	`staffName` varchar(255) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
