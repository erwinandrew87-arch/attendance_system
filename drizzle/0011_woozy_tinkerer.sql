ALTER TABLE `staff_profiles` ADD `canManageInventory` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `proofPhotoUrl` text;--> statement-breakpoint
ALTER TABLE `tasks` ADD `adminEstimatedDueDate` varchar(64);