ALTER TABLE `room_bookings` MODIFY COLUMN `applicantEmail` varchar(320);--> statement-breakpoint
ALTER TABLE `room_bookings` ADD `telegramId` varchar(128);