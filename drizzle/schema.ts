import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const attendanceFiles = mysqlTable("attendance_files", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  storageKey: text("storageKey").notNull(),
  minDate: varchar("minDate", { length: 32 }),
  maxDate: varchar("maxDate", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AttendanceFile = typeof attendanceFiles.$inferSelect;
export type InsertAttendanceFile = typeof attendanceFiles.$inferInsert;

export const attendanceReports = mysqlTable("attendance_reports", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  fileId: int("fileId"),
  filename: varchar("filename", { length: 255 }).notNull(),
  startDate: varchar("startDate", { length: 32 }).notNull(),
  endDate: varchar("endDate", { length: 32 }).notNull(),
  employeeCount: int("employeeCount").notNull(),
  downloadUrl: text("downloadUrl").notNull(),
  storageKey: text("storageKey").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AttendanceReport = typeof attendanceReports.$inferSelect;
export type InsertAttendanceReport = typeof attendanceReports.$inferInsert;

export const taskDepartments = mysqlTable("task_departments", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TaskDepartment = typeof taskDepartments.$inferSelect;
export type InsertTaskDepartment = typeof taskDepartments.$inferInsert;

export const staffProfiles = mysqlTable("staff_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  personId: varchar("personId", { length: 128 }),
  personName: varchar("personName", { length: 255 }).notNull(),
  accessCode: varchar("accessCode", { length: 64 }).notNull().unique(),
  telegramChatId: varchar("telegramChatId", { length: 128 }),
  divisi: text("divisi"),
  departmentId: int("departmentId"),
  departmentIds: varchar("departmentIds", { length: 2048 }).default("[]").notNull(),
  jabatan: varchar("jabatan", { length: 128 }).default("Staff"),
  canManageRoomBooking: boolean("canManageRoomBooking").default(false).notNull(),
  canManageInventory: boolean("canManageInventory").default(false).notNull(),
  status: mysqlEnum("status", ["Aktif", "Terminate"]).default("Aktif").notNull(),
  annualLeaveBalance: int("annualLeaveBalance").default(12).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StaffProfile = typeof staffProfiles.$inferSelect;
export type InsertStaffProfile = typeof staffProfiles.$inferInsert;

export const leaveRequests = mysqlTable("leave_requests", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  personName: varchar("personName", { length: 255 }).notNull(),
  startDate: varchar("startDate", { length: 32 }).notNull(),
  endDate: varchar("endDate", { length: 32 }).notNull(),
  reason: text("reason").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  adminNote: text("adminNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LeaveRequest = typeof leaveRequests.$inferSelect;
export type InsertLeaveRequest = typeof leaveRequests.$inferInsert;

export const itemRequests = mysqlTable("item_requests", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  personName: varchar("personName", { length: 255 }).notNull(),
  itemName: varchar("itemName", { length: 255 }).notNull(),
  description: text("description"),
  branch: mysqlEnum("branch", ["Puri", "HOB", "LOT"]).notNull(),
  room: varchar("room", { length: 128 }).notNull(),
  quantity: int("quantity").notNull(),
  price: varchar("price", { length: 64 }).notNull(), // Disimpan sebagai string/decimal untuk presisi harga
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  adminNote: text("adminNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ItemRequest = typeof itemRequests.$inferSelect;
export type InsertItemRequest = typeof itemRequests.$inferInsert;


export const adminWhitelist = mysqlTable("admin_whitelist", {
  id: int("id").primaryKey().autoincrement(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  permissions: text("permissions").default('["*"]').notNull(), // JSON array of allowed menu names or "*" for full access
  isSuperAdmin: boolean("isSuperAdmin").default(false).notNull(), // Owner-like full admin visibility and review scope
  departmentId: int("departmentId"), // Legacy single Bagian scope retained for backward compatibility
  departmentIds: varchar("departmentIds", { length: 2048 }).default("[]").notNull(), // JSON array of Bagian IDs assigned by Owner
  addedBy: varchar("addedBy", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdminWhitelist = typeof adminWhitelist.$inferSelect;
export type InsertAdminWhitelist = typeof adminWhitelist.$inferInsert;


export const inventory = mysqlTable("inventory", {
  id: int("id").primaryKey().autoincrement(),
  itemName: varchar("itemName", { length: 255 }).notNull(),
  serialNumber: varchar("serialNumber", { length: 128 }),
  branch: mysqlEnum("branch", ["Puri", "HOB", "LOT"]).notNull(),
  room: varchar("room", { length: 128 }).notNull(),
  description: text("description"),
  photoUrl: text("photoUrl"),
  inventoryCode: varchar("inventoryCode", { length: 64 }).notNull(), // e.g. INV-PURI-2026-0001
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InventoryItem = typeof inventory.$inferSelect;
export type InsertInventoryItem = typeof inventory.$inferInsert;


export const taskCategories = mysqlTable("task_categories", {
  id: int("id").primaryKey().autoincrement(),
  categoryName: varchar("categoryName", { length: 128 }).notNull(),
  subCategoryName: varchar("subCategoryName", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TaskCategory = typeof taskCategories.$inferSelect;
export type InsertTaskCategory = typeof taskCategories.$inferInsert;

export const tasks = mysqlTable("tasks", {
  id: int("id").primaryKey().autoincrement(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  categoryId: int("categoryId").notNull(), // references taskCategories.id
  departmentId: int("departmentId"), // Bagian staff/reviewer untuk alur review
  dueDate: varchar("dueDate", { length: 64 }).notNull(), // Estimated completion date
  priority: mysqlEnum("priority", ["Rendah", "Sedang", "Tinggi", "Darurat"]).default("Sedang").notNull(),
  status: mysqlEnum("status", ["Belum Mulai", "Sedang Dikerjakan", "Tertunda", "Selesai", "Draft", "Dalam Proses", "Submit Done"]).default("Belum Mulai").notNull(),
  staffId: varchar("staffId", { length: 128 }).notNull(), // Creator / Assignee staff
  staffName: varchar("staffName", { length: 255 }).notNull(),
  createdByAdminEmail: varchar("createdByAdminEmail", { length: 255 }), // Admin who assigned the task; used for creator-only review access
  // KPI & Review fields
  hasCommunication: int("hasCommunication").default(0), // 0 or 1
  hasCreativity: int("hasCreativity").default(0), // 0 or 1
  isAccurate: int("isAccurate").default(0), // 0 or 1 — ketepatan hasil kerja
  isOnTime: int("isOnTime").default(0), // 0 or 1 — selesai sesuai estimasi
  isDelayedForOther: int("isDelayedForOther").default(0), // 0 or 1 (ditunda karena pihak lain, excluded from KPI)
  kpiScore: varchar("kpiScore", { length: 64 }), // e.g. "5/5"
  kpiAccuracyScore: int("kpiAccuracyScore").default(0), // 1-5 Ketepatan
  kpiCommunicationScore: int("kpiCommunicationScore").default(0), // 1-5 Komunikasi
  kpiCreativityScore: int("kpiCreativityScore").default(0), // 1-5 Kreativitas
  adminReviewNotes: text("adminReviewNotes"),
  proofPhotoUrl: text("proofPhotoUrl"),
  eventAt: timestamp("eventAt"), // Waktu mulai acara UTC; batas pengumpulan checklist adalah 30 menit sebelumnya
  submittedAt: timestamp("submittedAt"), // Waktu pertama kali staff mengirim checklist untuk review
  adminEstimatedDueDate: varchar("adminEstimatedDueDate", { length: 64 }),
  revisionCount: int("revisionCount").default(0).notNull(),
  kpiQualityScore: int("kpiQualityScore").default(0).notNull(),
  kpiTimelinessScore: int("kpiTimelinessScore").default(0).notNull(),
  kpiResponsivenessScore: int("kpiResponsivenessScore").default(0).notNull(), // 1-5 response speed from assignment to start
  kpiDocumentationScore: int("kpiDocumentationScore").default(0).notNull(), // 1-5 notes/activity/photo evidence
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  deadlineReminderSentAt: timestamp("deadlineReminderSentAt"),
  isRecurring: int("isRecurring").default(0), // 1 if weekly recurring
  scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

export const taskActivities = mysqlTable("task_activities", {
  id: int("id").primaryKey().autoincrement(),
  taskId: int("taskId").notNull(), // references tasks.id
  activityDate: varchar("activityDate", { length: 64 }).notNull(),
  activityTitle: varchar("activityTitle", { length: 255 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TaskActivity = typeof taskActivities.$inferSelect;
export type InsertTaskActivity = typeof taskActivities.$inferInsert;

export const taskChecklistItems = mysqlTable("task_checklist_items", {
  id: int("id").primaryKey().autoincrement(),
  taskId: int("taskId").notNull(),
  categoryName: varchar("categoryName", { length: 128 }).notNull(),
  subCategoryName: varchar("subCategoryName", { length: 128 }),
  itemName: varchar("itemName", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["Belum dicek", "Ready", "Tidak Ready"]).default("Belum dicek").notNull(),
  checkedAt: timestamp("checkedAt"),
  checkedBy: varchar("checkedBy", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TaskChecklistItem = typeof taskChecklistItems.$inferSelect;
export type InsertTaskChecklistItem = typeof taskChecklistItems.$inferInsert;

export const chatMessages = mysqlTable("chat_messages", {
  id: int("id").primaryKey().autoincrement(),
  taskId: int("taskId"), // null for general/direct chat; set for task documentation threads
  senderId: varchar("senderId", { length: 128 }).notNull(),
  senderName: varchar("senderName", { length: 255 }).notNull(),
  receiverId: varchar("receiverId", { length: 128 }), // null for general forum, or specific staffId/email for direct chat
  message: text("message").notNull(),
  isGeneral: int("isGeneral").default(0).notNull(), // 1 for public forum, 0 for direct chat
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = typeof chatMessages.$inferInsert;

export const roomCatalogs = mysqlTable("room_catalogs", {
  id: int("id").primaryKey().autoincrement(),
  roomName: varchar("roomName", { length: 255 }).notNull(),
  branch: mysqlEnum("branch", ["Puri", "HOB", "LOT"]).notNull(),
  capacity: int("capacity").notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RoomCatalog = typeof roomCatalogs.$inferSelect;
export type InsertRoomCatalog = typeof roomCatalogs.$inferInsert;

export const roomBookings = mysqlTable("room_bookings", {
  id: int("id").primaryKey().autoincrement(),
  bookingCode: varchar("bookingCode", { length: 64 }).notNull().unique(),
  applicantName: varchar("applicantName", { length: 255 }).notNull(),
  applicantEmail: varchar("applicantEmail", { length: 320 }),
  applicantPhone: varchar("applicantPhone", { length: 64 }).notNull(),
  telegramId: varchar("telegramId", { length: 128 }),
  organization: varchar("organization", { length: 255 }),
  eventTitle: varchar("eventTitle", { length: 255 }),
  eventDetails: text("eventDetails"),
  eventPurpose: text("eventPurpose").notNull(),
  eventDate: varchar("eventDate", { length: 64 }).notNull(),
  startTime: varchar("startTime", { length: 32 }).notNull(),
  endTime: varchar("endTime", { length: 32 }).notNull(),
  status: mysqlEnum("status", ["Pending", "Disetujui", "Ditolak", "Batal"]).default("Pending").notNull(),
  adminNotes: text("adminNotes"),
  reminderSentAt: timestamp("reminderSentAt"), // H-1 reminder
  dailyReminderSentAt: timestamp("dailyReminderSentAt"), // Reminder on event day at 09:30 Asia/Jakarta
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RoomBooking = typeof roomBookings.$inferSelect;
export type InsertRoomBooking = typeof roomBookings.$inferInsert;

export const bookingRooms = mysqlTable("booking_rooms", {
  id: int("id").primaryKey().autoincrement(),
  bookingId: int("bookingId").notNull(), // references roomBookings.id
  roomId: int("roomId").notNull(), // references roomCatalogs.id
  roomName: varchar("roomName", { length: 255 }).notNull(),
  branch: varchar("branch", { length: 64 }).notNull(),
});

export type BookingRoom = typeof bookingRooms.$inferSelect;
export type InsertBookingRoom = typeof bookingRooms.$inferInsert;

export const telegramAccessCodes = mysqlTable("telegram_access_codes", {
  id: int("id").primaryKey().autoincrement(),
  code: varchar("code", { length: 128 }).notNull().unique(),
  mode: mysqlEnum("mode", ["BOOKING", "STAFF", "ROOM_MANAGER"]).default("BOOKING").notNull(),
  description: varchar("description", { length: 255 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdBy: varchar("createdBy", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TelegramAccessCode = typeof telegramAccessCodes.$inferSelect;
export type InsertTelegramAccessCode = typeof telegramAccessCodes.$inferInsert;

export const announcements = mysqlTable("announcements", {
  id: int("id").primaryKey().autoincrement(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  category: varchar("category", { length: 64 }).default("Umum").notNull(),
  createdBy: varchar("createdBy", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = typeof announcements.$inferInsert;

export const inventoryHistory = mysqlTable("inventory_history", {
  id: int("id").primaryKey().autoincrement(),
  inventoryId: int("inventoryId").notNull(), // references inventory.id
  eventType: mysqlEnum("eventType", ["Pemakaian", "Perbaikan", "Kerusakan", "Pemindahan", "Catatan Umum"]).default("Catatan Umum").notNull(),
  note: text("note").notNull(),
  recordedBy: varchar("recordedBy", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InventoryHistory = typeof inventoryHistory.$inferSelect;
export type InsertInventoryHistory = typeof inventoryHistory.$inferInsert;
