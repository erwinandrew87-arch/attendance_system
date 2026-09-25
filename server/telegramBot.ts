import { getDb } from "./db";
import { roomCatalogs, roomBookings, bookingRooms, telegramAccessCodes } from "../drizzle/schema";
import { eq, and, or, inArray } from "drizzle-orm";
import { hasRoomBookingTimeOverlap, uniqueRoomIds, validateRoomBookingDate, validateRoomBookingWindow } from "./roomBookingValidation";

// In-memory session store for Telegram chat sessions (persists 24 hours for valid access code)
interface TelegramSession {
  authenticated: boolean;
  adminAccess: boolean;
  authExpiresAt: number;
  step: "IDLE" | "WAITING_ACCESS_CODE" | "WIZARD_NAME" | "WIZARD_PHONE" | "WIZARD_ROOMS" | "WIZARD_DATE" | "WIZARD_START" | "WIZARD_END" | "WIZARD_TITLE" | "WIZARD_PURPOSE" | "WIZARD_CONFIRM";
  wizardData: {
    applicantName?: string;
    applicantPhone?: string;
    selectedRoomIds?: number[];
    eventDate?: string;
    startTime?: string;
    endTime?: string;
    eventTitle?: string;
    eventDetails?: string;
    eventPurpose?: string;
  };
}

const sessions = new Map<number, TelegramSession>();

/**
 * Telegram Markdown is fragile when user-provided text contains characters such as
 * underscores or backticks. Messages are intentionally sent as plain text after
 * removing the small formatting subset used by the bot, so names, phone numbers,
 * purposes, and booking notes cannot break delivery.
 */
export function stripTelegramFormatting(text: string): string {
  return text.replace(/[\\*_`]/g, "");
}

async function isValidAccessCode(code: string): Promise<boolean> {
  const database = await getDb();
  if (!database) return code === "RUANGIC"; // fallback
  const normalized = code.toUpperCase().trim();
  const matches = await database.select().from(telegramAccessCodes).where(eq(telegramAccessCodes.code, normalized));
  if (matches.length > 0) {
    return !!matches[0].isActive;
  }
  // Fallback default codes if none seeded. ADMINPIC is an admin-only code.
  return ["RUANGIC", "RUANGPIC", "ADMINIC", "ADMINPIC", "PURIIC"].includes(normalized);
}

export function isAdminAccessCode(code: string): boolean {
  return code.trim().toUpperCase() === "ADMINPIC";
}

function getSession(chatId: number): TelegramSession {
  let session = sessions.get(chatId);
  const now = Date.now();
  if (!session || (session.authenticated && session.authExpiresAt < now)) {
    session = {
      authenticated: false,
      adminAccess: false,
      authExpiresAt: 0,
      step: "IDLE",
      wizardData: {},
    };
    sessions.set(chatId, session);
  }
  return session;
}

export async function handleTelegramWebhook(update: any) {
  const message = update.message || update.callback_query?.message;
  const chatId = message?.chat?.id;
  if (!chatId) return { ok: true };

  const session = getSession(chatId);
  const text = update.message?.text?.trim() || "";
  const callbackData = update.callback_query?.data;

  // Handle callback queries (admin booking actions or room-selection controls)
  if (update.callback_query) {
    const queryId = update.callback_query.id;
    const data = update.callback_query.data || "";
    const adminAction = parseAdminBookingAction(data);

    if (adminAction) {
      if (!session.authenticated || !session.adminAccess) {
        await answerCallbackQuery(queryId, "Sesi admin tidak valid. Masukkan ADMINPIC melalui /start.", true);
        return { ok: true };
      }
      const messageId = update.callback_query.message?.message_id;
      const result = await processAdminBookingAction(chatId, adminAction, messageId);
      await answerCallbackQuery(queryId, result.callbackText, result.isError);
      return { ok: true };
    }

    await answerCallbackQuery(queryId);

    if (session.step === "WIZARD_ROOMS") {
      if (data === "done_rooms") {
        const selectedRoomIds = session.wizardData.selectedRoomIds || [];
        if (selectedRoomIds.length === 0) {
          await sendTelegramMessage(chatId, "⚠️ Harap pilih minimal 1 ruangan dengan mengklik tombol ruangan di atas, lalu tekan '➡️ Selesai Memilih Ruangan'.");
          return { ok: true };
        }

        // Check availability conflict immediately for selected rooms, date, start, end
        const db = await getDb();
        if (db) {
          const eventDate = session.wizardData.eventDate || "";
          const startTime = session.wizardData.startTime || "";
          const endTime = session.wizardData.endTime || "";
          const existingBookings = await db.select().from(roomBookings).where(
            and(
              eq(roomBookings.eventDate, eventDate),
              or(eq(roomBookings.status, "Pending"), eq(roomBookings.status, "Disetujui"))
            )
          );

          let hasConflict = false;
          let conflictRoomNames = "";
          for (const booking of existingBookings) {
            const assignedRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
            const assignedRoomIds = assignedRooms.map(r => r.roomId);
            const shared = selectedRoomIds.some(id => assignedRoomIds.includes(id));
            if (shared) {
              if (startTime < booking.endTime && booking.startTime < endTime) {
                hasConflict = true;
                conflictRoomNames = assignedRooms.map(r => r.roomName).join(", ");
                break;
              }
            }
          }

          if (hasConflict) {
            await sendTelegramMessage(
              chatId,
              `❌ *Maaf, ruangan tersebut tidak tersedia* pada tanggal ${eventDate} pukul ${startTime}-${endTime} (bentrok dengan jadwal lain).\n\nSilakan pilih ruangan lain atau ubah pilihan:`
            );
            // Re-render room list for retry without resetting other wizard data
            await renderRoomSelectionKeyboard(chatId, session.wizardData.selectedRoomIds || []);
            return { ok: true };
          }
        }

        session.step = "WIZARD_TITLE";
        await sendTelegramMessage(chatId, "📝 Langkah 7/8 — Masukkan Nama Kegiatan (contoh: Cool Blessing):");
        return { ok: true };
      } else if (data.startsWith("room_")) {
        const roomId = parseInt(data.replace("room_", ""), 10);
        if (!session.wizardData.selectedRoomIds) {
          session.wizardData.selectedRoomIds = [];
        }
        const idx = session.wizardData.selectedRoomIds.indexOf(roomId);
        if (idx >= 0) {
          session.wizardData.selectedRoomIds.splice(idx, 1);
        } else {
          session.wizardData.selectedRoomIds.push(roomId);
        }
        const messageId = update.callback_query?.message?.message_id;
        await renderRoomSelectionKeyboard(chatId, session.wizardData.selectedRoomIds, messageId);
        return { ok: true };
      }
    }
    return { ok: true };
  }

  // Handle text commands
  if (text.startsWith("/start")) {
    session.step = "WAITING_ACCESS_CODE";
  await sendTelegramMessage(
    chatId,
    "👋 Shalom! Selamat datang di *Puri Intergen Church Room Management Bot*.\n\n🏛️ Bot ini melayani pemesanan dan pengecekan status ruangan di cabang Puri, HOB, dan LOT.\n\n🔐 *Pemeriksaan Hak Akses*:\nMohon masukkan *Kode Akses* aktif yang diberikan oleh Admin/Sekretariat Gereja untuk melanjutkan.\n\n_(Sesi ini berlaku selama 24 jam setelah verifikasi berhasil)._"
  );
    return { ok: true };
  }

  if (text === "/myid") {
    await sendTelegramMessage(chatId, `🆔 Telegram Chat ID Anda: ${chatId}\n\nSampaikan ID ini kepada Admin agar reminder tugas dapat dikirim ke akun Telegram Anda.`);
    return { ok: true };
  }

  if (text === "/logout") {
    session.authenticated = false;
    session.adminAccess = false;
    session.step = "IDLE";
    session.authExpiresAt = 0;
    await sendTelegramMessage(chatId, "🔒 Anda telah keluar. Ketik /start untuk masuk kembali.");
    return { ok: true };
  }

  // If waiting for access code
  if (session.step === "WAITING_ACCESS_CODE") {
    const valid = await isValidAccessCode(text);
    const isAdminCode = isAdminAccessCode(text);
    if (valid) {
      session.authenticated = true;
      session.adminAccess = isAdminCode;
      // Sesi berlaku hingga pukul 00:00 (tengah malam) hari berikutnya (berbasis kalender harian)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      session.authExpiresAt = tomorrow.getTime();
      session.step = "IDLE";
      
      let menuText = "✅ *Verifikasi Hak Akses Berhasil!*\n\nAnda kini memiliki izin untuk menggunakan layanan manajemen ruangan gereja selama 24 jam kedepan.\n\nSilakan pilih salah satu perintah berikut:\n• /pesan — Mulai wizard pemesanan ruangan\n• /rooms — Lihat daftar & kapasitas ruangan\n• /status <KODE> — Cek status pemesanan (mis. /status BK-ABC123)\n• /mystatus <NO_HP> — Cek riwayat pemesanan berdasarkan nomor HP\n• /myid — Lihat Telegram Chat ID untuk reminder staff\n• /logout — Keluar dari sesi ini";
      
      if (isAdminCode) {
        menuText += "\n\n👑 *Menu Admin Terdeteksi (ADMINPIC)*:\n• /admin — Tinjau, setujui, atau tolak pemesanan ruangan pending";
      }

      await sendTelegramMessage(chatId, menuText);
    } else {
      await sendTelegramMessage(
        chatId,
        "❌ *Akses Ditolak*\n\nKode Akses yang Anda masukkan tidak valid atau sudah tidak aktif di sistem gereja.\n\nSilakan periksa kembali kode Anda atau minta kode terbaru dari Admin/Sekretariat, lalu ketik ulang atau kirim /start."
      );
    }
    return { ok: true };
  }

  // Check authentication for other commands/wizard
  if (!session.authenticated) {
    session.step = "WAITING_ACCESS_CODE";
    await sendTelegramMessage(chatId, "🔐 Sesi habis atau belum masuk.\nMohon masukkan Kode Akses Anda (ketik /start untuk mulai):");
    return { ok: true };
  }

  // General commands when authenticated
  if (text === "/rooms") {
    await sendRoomList(chatId);
    return { ok: true };
  }

  if (text.startsWith("/status ")) {
    const code = text.replace("/status ", "").trim();
    await checkBookingStatus(chatId, code);
    return { ok: true };
  }

  if (text.startsWith("/mystatus ")) {
    const phone = text.replace("/mystatus ", "").trim();
    await checkMyBookings(chatId, phone);
    return { ok: true };
  }

  if (text === "/pesan") {
    session.step = "WIZARD_NAME";
    session.wizardData = {};
    await sendTelegramMessage(chatId, "📋 Pemesanan Ruangan\n\n1. Masukkan Nama Lengkap Pemohon:");
    return { ok: true };
  }

  if (text === "/admin" || text === "Admin") {
    if (!session.adminAccess) {
      await sendTelegramMessage(chatId, "⛔ Perintah /admin hanya tersedia untuk admin. Masukkan kode ADMINPIC melalui /start.");
      return { ok: true };
    }
    await sendAdminPendingBookings(chatId);
    return { ok: true };
  }

  // Wizard step handling
  if (session.step === "WIZARD_NAME") {
    if (!text) {
      await sendTelegramMessage(chatId, "⚠️ Nama tidak boleh kosong. Masukkan Nama Lengkap:");
      return { ok: true };
    }
    session.wizardData.applicantName = text;
    session.step = "WIZARD_PHONE";
    await sendTelegramMessage(chatId, "2. Masukkan Nomor Telpon Pemohon:");
    return { ok: true };
  }

  if (session.step === "WIZARD_PHONE") {
    if (!text) {
      await sendTelegramMessage(chatId, "⚠️ Nomor Telpon tidak boleh kosong. Masukkan Nomor Telpon:");
      return { ok: true };
    }
    session.wizardData.applicantPhone = text;
    session.step = "WIZARD_DATE";
    await sendTelegramMessage(chatId, "3. Masukkan Tanggal Pemesanan (YYYY-MM-DD, mis. 2026-08-25):");
    return { ok: true };
  }

  if (session.step === "WIZARD_DATE") {
    try {
      validateRoomBookingDate(text);
    } catch (error) {
      await sendTelegramMessage(chatId, `⚠️ ${(error as Error).message}\n\nContoh yang benar: 2026-08-25 (tahun-bulan-tanggal). Masukkan kembali tanggal:`);
      return { ok: true };
    }
    session.wizardData.eventDate = text;
    session.step = "WIZARD_START";
    await sendTelegramMessage(chatId, "4. Masukkan Jam Mulai (HH:MM, mis. 09:00):");
    return { ok: true };
  }

  if (session.step === "WIZARD_START") {
    if (!/^\d{2}:\d{2}$/.test(text)) {
      await sendTelegramMessage(chatId, "⚠️ Format jam salah (HH:MM). Masukkan kembali jam mulai:");
      return { ok: true };
    }
    session.wizardData.startTime = text;
    session.step = "WIZARD_END";
    await sendTelegramMessage(chatId, "5. Masukkan Jam Selesai (HH:MM, mis. 11:00):");
    return { ok: true };
  }

  if (session.step === "WIZARD_END") {
    if (!/^\d{2}:\d{2}$/.test(text)) {
      await sendTelegramMessage(chatId, "⚠️ Format jam salah (HH:MM). Masukkan kembali jam selesai:");
      return { ok: true };
    }
    session.wizardData.endTime = text;
    session.step = "WIZARD_ROOMS";
    session.wizardData.selectedRoomIds = [];
    await sendTelegramMessage(chatId, "🏛️ Langkah 6/8 — Pilih Ruangan:");
    await renderRoomSelectionKeyboard(chatId, []);
    return { ok: true };
  }

  if (session.step === "WIZARD_TITLE") {
    if (!text) {
      await sendTelegramMessage(chatId, "⚠️ Nama kegiatan tidak boleh kosong. Masukkan Nama Kegiatan:");
      return { ok: true };
    }
    session.wizardData.eventTitle = text;
    session.step = "WIZARD_PURPOSE";
    await sendTelegramMessage(chatId, "8. Masukkan Detail Keperluan (opsional). Ketik - jika tidak ada:");
    return { ok: true };
  }
  if (session.step === "WIZARD_PURPOSE") {
    session.wizardData.eventDetails = text === "-" ? "" : text;
    session.wizardData.eventPurpose = session.wizardData.eventDetails || session.wizardData.eventTitle;
    session.step = "WIZARD_CONFIRM";
    
    // Show summary & confirmation
    const wd = session.wizardData;
    const db = await getDb();
    let roomNames = "Belum dipilih";
    if (db && wd.selectedRoomIds && wd.selectedRoomIds.length > 0) {
      const catalogs = await db.select().from(roomCatalogs).where(inArray(roomCatalogs.id, wd.selectedRoomIds));
      roomNames = catalogs.map(c => c.roomName).join(", ");
    }

    const summaryText = `📋 *Ringkasan Pemesanan Ruangan*\n\n` +
      `1. Nama: *${wd.applicantName}*\n` +
      `2. No Telpon: *${wd.applicantPhone}*\n` +
      `3. Tanggal: *${wd.eventDate}*\n` +
      `4. Jam Mulai: *${wd.startTime}*\n` +
      `5. Jam Selesai: *${wd.endTime}*\n` +
      `6. Ruangan: *${roomNames}*\n` +
      `7. Nama Kegiatan: *${wd.eventTitle}*\n` +
      `8. Detail Keperluan: *${wd.eventDetails || "-"}*\n\n` +
      `Ketik *KIRIM* untuk konfirmasi dan kirim ke admin, atau *BATAL* untuk membatalkan.`;
    
    await sendTelegramMessage(chatId, summaryText);
    return { ok: true };
  }

  if (session.step === "WIZARD_CONFIRM") {
    const upper = text.trim().toUpperCase();
    if (upper === "KIRIM" || upper === "YA") {
      session.step = "IDLE";
      await createBookingFromWizard(chatId, session);
    } else {
      session.step = "IDLE";
      await sendTelegramMessage(chatId, "❌ Pemesanan dibatalkan. Ketik /pesan untuk mulai ulang.");
    }
    return { ok: true };
  }

  // Fallback
  await sendTelegramMessage(
    chatId,
    "🤖 Perintah tidak dikenali.\nGunakan /pesan untuk memesan ruangan, /rooms untuk daftar ruangan, /status <ID> untuk cek status, atau /start untuk bantuan."
  );
  return { ok: true };
}

async function sendTelegramMessage(chatId: number, text: string, replyMarkup?: any) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("[Telegram] Send skipped: TELEGRAM_BOT_TOKEN is missing");
    return;
  }

  const body: Record<string, unknown> = {
    chat_id: chatId,
    text: stripTelegramFormatting(text),
  };
  if (replyMarkup) body.reply_markup = replyMarkup;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.ok) {
      console.error("[Telegram] sendMessage failed:", {
        chatId,
        errorCode: data.error_code,
        description: data.description,
      });
      return;
    }
    console.log("[Telegram] Message sent:", {
      chatId,
      messageId: data.result?.message_id,
    });
  } catch (err) {
    console.error("[Telegram] sendMessage exception:", err);
  }
}

export type AdminBookingAction = {
  action: "approve" | "reject";
  bookingId: number;
};

export function parseAdminBookingAction(data: string): AdminBookingAction | null {
  const match = /^booking_(approve|reject)_(\d+)$/.exec(data.trim());
  if (!match) return null;
  const bookingId = Number(match[2]);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) return null;
  return { action: match[1] as AdminBookingAction["action"], bookingId };
}

export function buildAdminBookingActionKeyboard(bookingId: number) {
  return {
    inline_keyboard: [[
      { text: "✅ Setujui", callback_data: `booking_approve_${bookingId}` },
      { text: "❌ Tolak", callback_data: `booking_reject_${bookingId}` },
    ]],
  };
}

async function answerCallbackQuery(callbackQueryId: string, text?: string, showAlert = false) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        ...(text ? { text: stripTelegramFormatting(text), show_alert: showAlert } : {}),
      }),
    });
  } catch (err) {
    console.error("[Telegram] answerCallbackQuery failed:", err);
  }
}

async function editTelegramMessage(chatId: number, messageId: number, text: string, replyMarkup?: any) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text: stripTelegramFormatting(text),
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
    });
  } catch (err) {
    console.error("[Telegram] editMessageText failed:", err);
  }
}

async function processAdminBookingAction(chatId: number, action: AdminBookingAction, messageId?: number) {
  const db = await getDb();
  if (!db) {
    return { callbackText: "Database tidak tersedia.", isError: true };
  }

  const [booking] = await db.select().from(roomBookings).where(eq(roomBookings.id, action.bookingId));
  if (!booking) {
    return { callbackText: "Booking tidak ditemukan.", isError: true };
  }
  if (booking.status !== "Pending") {
    return { callbackText: `Booking sudah berstatus ${booking.status}.`, isError: true };
  }

  const bookedRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
  if (action.action === "approve") {
    const existingBookings = await db.select().from(roomBookings).where(
      and(
        eq(roomBookings.eventDate, booking.eventDate),
        or(eq(roomBookings.status, "Pending"), eq(roomBookings.status, "Disetujui"))
      )
    );

    for (const existing of existingBookings) {
      if (existing.id === booking.id) continue;
      const existingRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, existing.id));
      const sharedRoom = bookedRooms.some((room) => existingRooms.some((otherRoom) => otherRoom.roomId === room.roomId));
      if (sharedRoom && booking.startTime < existing.endTime && existing.startTime < booking.endTime) {
        const conflictText = `❌ Tidak dapat menyetujui ${booking.bookingCode}. Ruangan bentrok dengan booking ${existing.bookingCode} pada ${existing.eventDate} ${existing.startTime}-${existing.endTime}.`;
        if (messageId) await editTelegramMessage(chatId, messageId, conflictText, buildAdminBookingActionKeyboard(booking.id));
        return { callbackText: "Bentrok. Booking tetap Pending.", isError: true };
      }
    }
  }

  const nextStatus = action.action === "approve" ? "Disetujui" : "Ditolak";
  await db.update(roomBookings)
    .set({ status: nextStatus, adminNotes: action.action === "approve" ? "Disetujui langsung melalui Telegram" : "Ditolak langsung melalui Telegram" })
    .where(eq(roomBookings.id, booking.id));

  const roomNames = bookedRooms.map((room) => room.roomName).join(", ") || "-";
  const resultText = `${action.action === "approve" ? "✅" : "❌"} Booking ${booking.bookingCode} ${nextStatus.toUpperCase()} melalui Telegram.\\n\\nPemohon: ${booking.applicantName}\\nRuangan: ${roomNames}\\nTanggal: ${booking.eventDate} (${booking.startTime}-${booking.endTime})`;
  if (messageId) await editTelegramMessage(chatId, messageId, resultText);

  if (booking.telegramId && /^-?\\d+$/.test(booking.telegramId.trim())) {
    await sendTelegramMessage(
      Number(booking.telegramId),
      `${action.action === "approve" ? "✅ Pemesanan ruangan Anda telah DISETUJUI." : "❌ Pemesanan ruangan Anda telah DITOLAK."}\\n\\nKode Booking: ${booking.bookingCode}\\nRuangan: ${roomNames}\\nTanggal: ${booking.eventDate}\\nPukul: ${booking.startTime}-${booking.endTime}`
    );
  }

  return { callbackText: `Booking ${booking.bookingCode} ${nextStatus}.`, isError: false };
}

async function renderRoomSelectionKeyboard(chatId: number, selectedIds: number[], messageId?: number) {
  const db = await getDb();
  if (!db) return;
  const rooms = await db.select().from(roomCatalogs);
  if (rooms.length === 0) {
    await sendTelegramMessage(chatId, "⚠️ Belum ada ruangan di katalog.");
    return;
  }

  const inlineKeyboard: any[][] = [];
  for (const r of rooms) {
    const isSelected = selectedIds.includes(r.id);
    const check = isSelected ? "✅ " : "⬜ ";
    inlineKeyboard.push([
      {
        text: `${check}${r.roomName} (${r.branch} - Kap ${r.capacity})`,
        callback_data: `room_${r.id}`,
      },
    ]);
  }
  inlineKeyboard.push([
    {
      text: "➡️ Selesai Memilih Ruangan",
      callback_data: "done_rooms",
    },
  ]);

  const text = "📋 Langkah 3/7 — Pilih Ruangan.\nBisa pilih lebih dari satu. Klik ruangan untuk centang/uncheck, lalu tekan ➡️ Selesai Memilih.";
  const replyMarkup = { inline_keyboard: inlineKeyboard };

  if (messageId) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            message_id: messageId,
            text: stripTelegramFormatting(text),
            reply_markup: replyMarkup,
          }),
        });
        const data = await res.json();
        if (data.ok) return;
      } catch (err) {}
    }
  }

  await sendTelegramMessage(chatId, text, replyMarkup);
}

async function sendAdminPendingBookings(chatId: number) {
  const db = await getDb();
  if (!db) {
    await sendTelegramMessage(chatId, "❌ Sistem database error.");
    return;
  }
  const pending = await db.select().from(roomBookings).where(eq(roomBookings.status, "Pending"));
  if (pending.length === 0) {
    await sendTelegramMessage(chatId, "📋 *Admin — Tindak Lanjut*\n\nTidak ada pemesanan ruangan yang berstatus Pending saat ini.");
    return;
  }
  for (const b of pending) {
    const bookedRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, b.id));
    const roomNames = bookedRooms.map((room) => room.roomName).join(", ") || "-";
    const msg = `📋 Pemesanan Pending\n\n🆔 ${b.bookingCode}\n👤 ${b.applicantName} (${b.applicantPhone})\n🏛️ ${roomNames}\n📅 ${b.eventDate} (${b.startTime}-${b.endTime})\n📝 ${b.eventPurpose}\n\nPilih tindakan admin:`;
    await sendTelegramMessage(chatId, msg, buildAdminBookingActionKeyboard(b.id));
  }
}

async function sendRoomList(chatId: number) {
  const db = await getDb();
  if (!db) return;
  const rooms = await db.select().from(roomCatalogs);
  if (rooms.length === 0) {
    await sendTelegramMessage(chatId, "⚠️ Katalog ruangan kosong.");
    return;
  }
  let msg = "🏛️ *Daftar Ruangan Puri Intergen Church*\n\n";
  for (const r of rooms) {
    msg += `• *${r.roomName}* (${r.branch}) — Kapasitas: ${r.capacity} orang\n  _${r.description || "-"}_\n\n`;
  }
  msg += "Ketik /pesan untuk mulai memesan.";
  await sendTelegramMessage(chatId, msg);
}

async function checkBookingStatus(chatId: number, bookingCode: string) {
  const db = await getDb();
  if (!db) return;
  const bookings = await db.select().from(roomBookings).where(eq(roomBookings.bookingCode, bookingCode));
  if (bookings.length === 0) {
    await sendTelegramMessage(chatId, `❌ Pemesanan dengan kode *${bookingCode}* tidak ditemukan.`);
    return;
  }
  const b = bookings[0];
  const rooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, b.id));
  const roomNames = rooms.map(r => r.roomName).join(", ");

  const msg = `🔍 *Status Pemesanan*\n\n` +
    `🆔 Kode: *${b.bookingCode}*\n` +
    `👤 Pemohon: ${b.applicantName}\n` +
    `🏛️ Ruangan: ${roomNames}\n` +
    `📅 Tanggal: ${b.eventDate} (${b.startTime}-${b.endTime})\n` +
    `📝 Nama Kegiatan: ${b.eventTitle || b.eventPurpose}\n` +
    (b.eventDetails ? `📄 Detail Keperluan: ${b.eventDetails}\n` : "") +
    `📌 Status: *${b.status}*\n` +
    (b.adminNotes ? `💬 Catatan Admin: ${b.adminNotes}\n` : "");
  await sendTelegramMessage(chatId, msg);
}

async function checkMyBookings(chatId: number, phone: string) {
  const db = await getDb();
  if (!db) return;
  const bookings = await db.select().from(roomBookings).where(eq(roomBookings.applicantPhone, phone));
  if (bookings.length === 0) {
    await sendTelegramMessage(chatId, `❌ Tidak ada riwayat pemesanan untuk nomor HP *${phone}*.`);
    return;
  }
  let msg = `📋 *Riwayat Pemesanan (HP: ${phone})*\n\n`;
  for (const b of bookings) {
    msg += `• *${b.bookingCode}* | ${b.eventDate} | Status: *${b.status}*\n`;
  }
  await sendTelegramMessage(chatId, msg);
}

async function createBookingFromWizard(chatId: number, session: TelegramSession) {
  const db = await getDb();
  if (!db) {
    await sendTelegramMessage(chatId, "❌ Sistem database error.");
    return;
  }

  const { applicantName, applicantPhone, selectedRoomIds, eventDate, startTime, endTime, eventTitle, eventDetails, eventPurpose } = session.wizardData;
  if (!applicantName || !applicantPhone || !selectedRoomIds || selectedRoomIds.length === 0 || !eventDate || !startTime || !endTime || !eventTitle) {
    await sendTelegramMessage(chatId, "❌ Data pemesanan tidak lengkap. Ketik /pesan untuk ulangi.");
    return;
  }

  const roomIds = uniqueRoomIds(selectedRoomIds);
  validateRoomBookingWindow({ eventDate, startTime, endTime, roomIds });
  const randCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  const bookingCode = `BK-${randCode}`;
  let conflictMessage = "";
  let roomNames = "";

  await db.transaction(async (tx: any) => {
    const catalogs = await tx.select().from(roomCatalogs).where(inArray(roomCatalogs.id, roomIds)).for("update");
    if (catalogs.length !== roomIds.length) throw new Error("Salah satu ruangan tidak ditemukan atau sudah dihapus.");

    const existingBookings = await tx.select().from(roomBookings).where(
      and(
        eq(roomBookings.eventDate, eventDate),
        or(eq(roomBookings.status, "Pending"), eq(roomBookings.status, "Disetujui")),
      ),
    );
    for (const booking of existingBookings) {
      if (!hasRoomBookingTimeOverlap(startTime, endTime, booking.startTime, booking.endTime)) continue;
      const assignedRooms = await tx.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
      const assignedRoomIds = new Set(assignedRooms.map((room: any) => room.roomId));
      const conflictRoom = catalogs.find((room: any) => assignedRoomIds.has(room.id));
      if (conflictRoom) {
        conflictMessage = `❌ Pemesanan bentrok. Ruangan ${conflictRoom.roomName} sudah dibooking/pending pada ${eventDate} pukul ${booking.startTime}-${booking.endTime}. Silakan pilih jam atau ruangan lain.`;
        return;
      }
    }
    if (conflictMessage) return;
    roomNames = catalogs.map((room: any) => room.roomName).join(", ");

    const [newBooking] = await tx.insert(roomBookings).values({
      bookingCode,
      applicantName,
      applicantPhone,
      telegramId: String(chatId),
      organization: "Telegram User",
      eventTitle,
      eventDetails: eventDetails || null,
      eventPurpose: eventPurpose || eventTitle,
      eventDate,
      startTime,
      endTime,
      status: "Pending",
    });
    const bookingId = Number((newBooking as any).insertId || (newBooking as any)[0] || 1);
    for (const cat of catalogs) {
      await tx.insert(bookingRooms).values({ bookingId, roomId: cat.id, roomName: cat.roomName, branch: cat.branch });
    }
  });

  if (conflictMessage) {
    await sendTelegramMessage(chatId, conflictMessage);
    return;
  }


  const msg = `✅ *Pemesanan dibuat!*\n` +
    `🆔 *${bookingCode}*\n` +
    `🏛️ ${roomNames}\n` +
    `📅 ${eventDate} ${startTime}-${endTime}\n` +
    `Status: Menunggu persetujuan admin.\n\n` +
    `Gunakan /status ${bookingCode} untuk cek berkala.`;

  await sendTelegramMessage(chatId, msg);
}
