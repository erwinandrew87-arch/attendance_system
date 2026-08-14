import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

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