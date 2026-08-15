CREATE TABLE `booking_rooms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bookingId` int NOT NULL,
	`roomId` int NOT NULL,
	`roomName` varchar(255) NOT NULL,
	`branch` varchar(64) NOT NULL,
	CONSTRAINT `booking_rooms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `room_bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bookingCode` varchar(64) NOT NULL,
	`applicantName` varchar(255) NOT NULL,
	`applicantEmail` varchar(320) NOT NULL,
	`applicantPhone` varchar(64) NOT NULL,
	`organization` varchar(255),
	`eventPurpose` text NOT NULL,
	`eventDate` varchar(64) NOT NULL,
	`startTime` varchar(32) NOT NULL,
	`endTime` varchar(32) NOT NULL,
	`status` enum('Pending','Disetujui','Ditolak') NOT NULL DEFAULT 'Pending',
	`adminNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `room_bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `room_bookings_bookingCode_unique` UNIQUE(`bookingCode`)
);
--> statement-breakpoint
CREATE TABLE `room_catalogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomName` varchar(255) NOT NULL,
	`branch` enum('Puri','HOB','LOT') NOT NULL,
	`capacity` int NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `room_catalogs_id` PRIMARY KEY(`id`)
);
