CREATE TABLE `inventory_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`inventoryId` int NOT NULL,
	`eventType` enum('Pemakaian','Perbaikan','Kerusakan','Pemindahan','Catatan Umum') NOT NULL DEFAULT 'Catatan Umum',
	`note` text NOT NULL,
	`recordedBy` varchar(255) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inventory_history_id` PRIMARY KEY(`id`)
);
