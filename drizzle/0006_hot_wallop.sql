CREATE TABLE `admin_whitelist` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(255) NOT NULL,
	`addedBy` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `admin_whitelist_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_whitelist_email_unique` UNIQUE(`email`)
);
