import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { handleTelegramWebhook } from "../telegramBot";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { sdk } from "./sdk";
import { getDb } from "../db";
import { roomBookings, bookingRooms, tasks, staffProfiles } from "../../drizzle/schema";
import { eq, and, isNull } from "drizzle-orm";
import { sendTelegramNotification } from "../telegram";
import { runDailyTelegramReminders } from "../dailyTelegramReminders";

const TELEGRAM_PUBLIC_WEBHOOK_URL = "https://absensys-8z3mg8vg.manus.space/api/telegram/webhook";

async function configureTelegramWebhook(token: string) {
  try {
    const getMeRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    const getMeData = await getMeRes.json();
    if (!getMeData.ok) {
      console.error("[Telegram] Bot verification failed:", {
        errorCode: getMeData.error_code,
        description: getMeData.description,
      });
      return;
    }

    console.log(`[Telegram] Bot verified successfully: @${getMeData.result.username}`);

    // Development may use a temporary sandbox webhook configured for manual testing.
    // Only production should claim the stable public webhook URL automatically.
    if (process.env.NODE_ENV !== "production") {
      console.log("[Telegram] Development mode: leaving the existing webhook unchanged");
      return;
    }

    const setWebhookRes = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: TELEGRAM_PUBLIC_WEBHOOK_URL,
        allowed_updates: ["message", "callback_query"],
        drop_pending_updates: false,
      }),
    });
    const setWebhookData = await setWebhookRes.json();
    if (setWebhookData.ok) {
      console.log("[Telegram] Production webhook registered:", TELEGRAM_PUBLIC_WEBHOOK_URL);
    } else {
      console.error("[Telegram] Production webhook registration failed:", {
        errorCode: setWebhookData.error_code,
        description: setWebhookData.description,
      });
    }
  } catch (error) {
    console.error("[Telegram] Webhook configuration exception:", error);
  }
}

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // Cron handler for H-1 room booking reminder
  app.post("/api/scheduled/roomReminder", async (req, res) => {
    try {
      const user = await sdk.authenticateRequest(req);
      if (!user.isCron) {
        return res.status(403).json({ error: "Unauthorized cron caller" });
      }

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split("T")[0];

      const database = await getDb();
      if (!database) {
        return res.status(500).json({ error: "Database not available" });
      }

      const upcomingBookings = await database
        .select()
        .from(roomBookings)
        .where(and(eq(roomBookings.status, "Disetujui"), eq(roomBookings.eventDate, tomorrowStr), isNull(roomBookings.reminderSentAt)));

      let sentCount = 0;
      for (const booking of upcomingBookings) {
        if (booking.telegramId) {
          const rooms = await database.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
          const roomNames = rooms.map((r: any) => `${r.roomName} (${r.branch})`).join(", ");
          const text = `🔔 *PENGINGAT PEMESANAN RUANGAN (H-1)*\n\nHalo ${booking.applicantName},\nPengingat bahwa jadwal peminjaman ruangan Anda akan berlangsung besok (${booking.eventDate}):\n\n- *Kode Booking*: ${booking.bookingCode}\n- *Ruangan*: ${roomNames || "Ruangan Gereja"}\n- *Waktu*: ${booking.startTime} - ${booking.endTime}\n- *Keperluan*: ${booking.eventPurpose}\n\nMohon hadir tepat waktu. Tuhan memberkati!`;

          const success = await sendTelegramNotification(booking.telegramId, text);
          if (success) {
            await database.update(roomBookings).set({ reminderSentAt: new Date() }).where(eq(roomBookings.id, booking.id));
            sentCount++;
          }
        }
      }

      return res.json({ ok: true, sentCount, targetDate: tomorrowStr });
    } catch (error: any) {
      console.error("[RoomReminder] Error executing daily H-1 reminder:", error);
      return res.status(500).json({ error: error.message, stack: error.stack });
    }
  });

  // Daily Telegram reminders at 09:30 Asia/Jakarta: room bookings and task deadlines.
  app.post("/api/scheduled/dailyReminders", async (req, res) => {
    try {
      const user = await sdk.authenticateRequest(req);
      if (!user.isCron) {
        return res.status(403).json({ error: "Unauthorized cron caller" });
      }

      const database = await getDb();
      if (!database) {
        return res.status(500).json({ error: "Database not available" });
      }

      const result = await runDailyTelegramReminders({
        database,
        roomBookingsTable: roomBookings,
        bookingRoomsTable: bookingRooms,
        tasksTable: tasks,
        staffProfilesTable: staffProfiles,
        sendTelegramNotification,
      });

      console.log("[DailyTelegramReminders] Completed:", result);
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      console.error("[DailyTelegramReminders] Error executing 09:30 reminders:", error);
      return res.status(500).json({ error: error.message, stack: error.stack });
    }
  });

  // Telegram webhook endpoint
  app.post("/api/telegram/webhook", async (req, res) => {
    const startedAt = Date.now();
    const updateId = req.body?.update_id;
    try {
      console.log("[Telegram Webhook] Received update:", JSON.stringify(req.body));
      const result = await handleTelegramWebhook(req.body);
      console.log("[Telegram Webhook] Processed update:", {
        updateId,
        ok: result?.ok === true,
        durationMs: Date.now() - startedAt,
      });
      res.status(200).json({ ok: true });
    } catch (err) {
      console.error("[Telegram Webhook] Processing error:", {
        updateId,
        error: err instanceof Error ? err.message : String(err),
      });
      // Telegram retries non-2xx responses. Keep the endpoint healthy while the
      // error is recorded; sendTelegramMessage handles its own delivery failures.
      res.status(200).json({ ok: false });
    }
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      void configureTelegramWebhook(token);
    } else {
      console.warn("[Telegram] TELEGRAM_BOT_TOKEN is not configured");
    }
  });
}

startServer().catch(console.error);
