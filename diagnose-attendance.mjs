import { getDb } from "./server/db.ts";
import { storageGetSignedUrl } from "./server/storage.ts";
import { attendanceFiles } from "./drizzle/schema.ts";
import { desc } from "drizzle-orm";

const db = await getDb();
if (!db) throw new Error("Database unavailable");
const [file] = await db.select().from(attendanceFiles).orderBy(desc(attendanceFiles.createdAt)).limit(1);
if (!file) throw new Error("No attendance file found");
const signedUrl = await storageGetSignedUrl(file.storageKey);
const response = await fetch(signedUrl);
const text = await response.text();
const lines = text.split(/\r?\n/).filter(Boolean);
console.log(JSON.stringify({
  file: { id: file.id, filename: file.filename, storageKey: file.storageKey, createdAt: file.createdAt },
  status: response.status,
  bytes: text.length,
  firstLines: lines.slice(0, 5),
}, null, 2));
process.exit(0);
