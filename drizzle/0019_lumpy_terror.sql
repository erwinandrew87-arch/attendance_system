ALTER TABLE `room_bookings` ADD `dailyReminderSentAt` timestamp;--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD `telegramChatId` varchar(128);--> statement-breakpoint
ALTER TABLE `tasks` ADD `deadlineReminderSentAt` timestamp;