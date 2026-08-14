CREATE TABLE `attendance_files` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`filename` varchar(255) NOT NULL,
	`storageKey` text NOT NULL,
	`minDate` varchar(32),
	`maxDate` varchar(32),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendance_files_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`fileId` int,
	`filename` varchar(255) NOT NULL,
	`startDate` varchar(32) NOT NULL,
	`endDate` varchar(32) NOT NULL,
	`employeeCount` int NOT NULL,
	`downloadUrl` text NOT NULL,
	`storageKey` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendance_reports_id` PRIMARY KEY(`id`)
);
