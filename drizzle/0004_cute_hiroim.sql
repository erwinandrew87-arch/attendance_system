CREATE TABLE `item_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`personName` varchar(255) NOT NULL,
	`itemName` varchar(255) NOT NULL,
	`description` text,
	`branch` enum('Puri','HOB LOT') NOT NULL,
	`room` varchar(128) NOT NULL,
	`quantity` int NOT NULL,
	`price` varchar(64) NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`adminNote` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `item_requests_id` PRIMARY KEY(`id`)
);
