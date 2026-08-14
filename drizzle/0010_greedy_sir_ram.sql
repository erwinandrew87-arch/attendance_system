CREATE TABLE `chat_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`senderId` varchar(128) NOT NULL,
	`senderName` varchar(255) NOT NULL,
	`receiverId` varchar(128),
	`message` text NOT NULL,
	`isGeneral` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `chat_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `tasks` MODIFY COLUMN `status` enum('Draft','Dalam Proses','Submit Done','Selesai','Tertunda') NOT NULL DEFAULT 'Dalam Proses';--> statement-breakpoint
ALTER TABLE `tasks` ADD `hasCommunication` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `tasks` ADD `hasCreativity` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `tasks` ADD `isDelayedForOther` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `tasks` ADD `kpiScore` varchar(64);--> statement-breakpoint
ALTER TABLE `tasks` ADD `adminReviewNotes` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `isRecurring` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `tasks` ADD `scheduleCronTaskUid` varchar(65);