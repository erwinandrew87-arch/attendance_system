ALTER TABLE `staff_profiles` DROP INDEX `staff_profiles_userId_unique`;--> statement-breakpoint
ALTER TABLE `item_requests` MODIFY COLUMN `branch` enum('Puri','HOB','LOT') NOT NULL;--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD `divisi` text;--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD `jabatan` varchar(128) DEFAULT 'Staff';--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD `canManageRoomBooking` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `staff_profiles` ADD `status` enum('Aktif','Terminate') DEFAULT 'Aktif' NOT NULL;