CREATE TABLE `inventory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`itemName` varchar(255) NOT NULL,
	`serialNumber` varchar(128),
	`branch` enum('Puri','HOB','LOT') NOT NULL,
	`room` varchar(128) NOT NULL,
	`description` text,
	`photoUrl` text,
	`inventoryCode` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `inventory_id` PRIMARY KEY(`id`)
);
