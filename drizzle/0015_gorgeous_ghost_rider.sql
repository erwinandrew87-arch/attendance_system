CREATE TABLE `telegram_access_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(128) NOT NULL,
	`description` varchar(255),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdBy` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `telegram_access_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `telegram_access_codes_code_unique` UNIQUE(`code`)
);
