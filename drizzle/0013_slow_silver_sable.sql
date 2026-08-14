CREATE TABLE `recurring_tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`categoryId` int NOT NULL,
	`priority` enum('Rendah','Sedang','Tinggi','Darurat') NOT NULL DEFAULT 'Sedang',
	`staffId` varchar(128) NOT NULL,
	`staffName` varchar(255) NOT NULL,
	`dayOfWeek` varchar(32) NOT NULL,
	`timeStr` varchar(16) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recurring_tasks_id` PRIMARY KEY(`id`)
);
