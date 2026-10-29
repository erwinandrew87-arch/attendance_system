CREATE TABLE `task_checklist_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` int NOT NULL,
	`categoryName` varchar(128) NOT NULL,
	`subCategoryName` varchar(128),
	`itemName` varchar(255) NOT NULL,
	`status` enum('Belum dicek','Ready','Tidak Ready') NOT NULL DEFAULT 'Belum dicek',
	`checkedAt` timestamp,
	`checkedBy` varchar(128),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `task_checklist_items_id` PRIMARY KEY(`id`)
);
