import { getDb } from "./db";
import { roomCatalogs, roomBookings, bookingRooms, telegramAccessCodes, staffProfiles, tasks } from "../drizzle/schema";
import { eq, and, or, inArray } from "drizzle-orm";
import {
  findStaffByChatId,
  formatPendingRoomList,
  formatStaffTaskList,
  getRoomBookingForManager,
  linkStaffChatId,
  jakartaTodayIso,
  listActiveStaffTasks,
  listPendingRoomBookings,
  listStaffDeadlineTasks,
} from "./telegramModes";

// In-memory session store for Telegram chat sessions (persists 24 hours for valid access code)
type TelegramMode = "BOOKING" | "STAFF" | "ROOM_MANAGER";

type TelegramAccess = { code: string; mode: TelegramMode; description?: string | null };

interface TelegramSession {
  authenticated: boolean;
  authExpiresAt: number;
  mode: TelegramMode;
  staffUserId?: number;
  staffName?: string;
  step: "IDLE" | "WAITING_ACCESS_CODE" | "WIZARD_NAME" | "WIZARD_PHONE" | "WIZARD_ROOMS" | "WIZARD_DATE" | "WIZARD_START" | "WIZARD_END" | "WIZARD_PURPOSE";
  wizardData: {
    applicantName?: string;
    applicantPhone?: string;
    selectedRoomIds?: number[];
    eventDate?: string;
    startTime?: string;
    endTime?: string;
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

async function getAccessCode(code: string): Promise<TelegramAccess | null> {
  const normalized = code.toUpperCase().trim();
  const database = await getDb();
  if (database) {
    const matches = await database.select().from(telegramAccessCodes).where(eq(telegramAccessCodes.code, normalized));
    if (matches.length > 0 && matches[0].isActive) {
      return { code: matches[0].code, mode: matches[0].mode as TelegramMode, description: matches[0].description };
    }
  }

  const fallbackModes: Record<string, TelegramMode> = {
    RUANGIC: "BOOKING",
    RUANGPIC: "BOOKING",
    ADMINIC: "ROOM_MANAGER",
    PURIIC: "BOOKING",
  };
  const fallbackMode = fallbackModes[normalized];
  return fallbackMode ? { code: normalized, mode: fallbackMode, description: "Kode bawaan sistem" } : null;
}

function getSession(chatId: number): TelegramSession {
  let session = sessions.get(chatId);
  const now = Date.now();
  if (!session || (session.authenticated && session.authExpiresAt < now)) {
    session = {
      authenticated: false,
      authExpiresAt: 0,
      mode: "BOOKING",
      step: "IDLE",
      wizardData: {},
    };
    sessions.set(chatId, session);
  }
  return session;
}

async function getStaffContext(chatId: number, session: TelegramSession) {
  const database = await getDb();
  if (!database) return { database: null, staff: null };
  const staff = await findStaffByChatId(database, chatId);
  if (staff) {
    session.staffUserId = staff.userId;
    session.staffName = staff.personName;
  }
  return { database, staff };
}

function modeMenu(session: TelegramSession, canManageRooms: boolean) {
  if (session.mode === "STAFF") {
    return "📋 Mode Karyawan\n\n/tugas — Tugas yang sedang dikerjakan atau tertunda\n/deadline — Tugas yang deadline hari ini\n/link KODE_STAFF — Hubungkan Telegram ke profil karyawan\n/myid — Lihat Chat ID Telegram\n/logout — Keluar";
  }
  if (session.mode === "ROOM_MANAGER") {
    return canManageRooms
      ? "🏛️ Mode Pengelola Ruangan\n\n/pendingrooms — Lihat booking yang menunggu persetujuan\n/approve KODE — Setujui booking jika tidak bentrok\n/reject KODE alasan — Tolak booking dengan alasan\n/link KODE_STAFF — Hubungkan Telegram ke profil pengelola\n/logout — Keluar"
      : "🏛️ Mode Pengelola Ruangan\n\nAkun Telegram ini belum terhubung ke profil staff dengan izin mengelola ruangan. Gunakan /link KODE_STAFF atau hubungi Admin.\n\n/myid — Lihat Chat ID Telegram\n/logout — Keluar";
  }
  return "🏛️ Mode Pemesanan Ruangan\n\n/pesan — Ajukan peminjaman ruangan\n/rooms — Lihat daftar ruangan\n/status KODE — Cek status booking\n/mystatus NOMOR_HP — Cek riwayat booking\n/myid — Lihat Chat ID Telegram\n/logout — Keluar";
}

async function sendStaffTasks(chatId: number, session: TelegramSession, onlyToday = false) {
  const { database, staff } = await getStaffContext(chatId, session);
  if (!database || !staff) {
    await sendTelegramMessage(chatId, "Akun Telegram belum terhubung ke profil karyawan. Gunakan /link KODE_STAFF terlebih dahulu.");
    return;
  }
  const taskList = onlyToday
    ? await listStaffDeadlineTasks(database, staff.userId, jakartaTodayIso())
    : await listActiveStaffTasks(database, staff.userId);
  await sendTelegramMessage(chatId, formatStaffTaskList(taskList, staff.personName));
}

async function sendPendingRooms(chatId: number, session: TelegramSession) {
  const { database, staff } = await getStaffContext(chatId, session);
  if (!database || !staff || !staff.canManageRoomBooking) {
    await sendTelegramMessage(chatId, "Akses ditolak. Mode ini hanya dapat digunakan oleh staff yang diberi izin mengelola pemesanan ruangan.");
    return;
  }
  const pendingBookings = await listPendingRoomBookings(database);
  await sendTelegramMessage(chatId, formatPendingRoomList(pendingBookings));
}

async function hasRoomConflict(database: any, booking: any) {
  const currentRooms = await database.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
  const currentRoomIds = new Set(currentRooms.map((room: any) => room.roomId));
  const candidates = await database.select().from(roomBookings).where(
    and(
      eq(roomBookings.eventDate, booking.eventDate),
      or(eq(roomBookings.status, "Pending"), eq(roomBookings.status, "Disetujui")),
    ),
  );
  for (const candidate of candidates) {
    if (candidate.id === booking.id) continue;
    const candidateRooms = await database.select().from(bookingRooms).where(eq(bookingRooms.bookingId, candidate.id));
    const sharesRoom = candidateRooms.some((room: any) => currentRoomIds.has(room.roomId));
    const overlaps = booking.startTime < candidate.endTime && booking.endTime > candidate.startTime;
    if (sharesRoom && overlaps) return candidate;
  }
  return null;
}

async function changeRoomBookingStatus(chatId: number, session: TelegramSession, bookingCode: string, nextStatus: "Disetujui" | "Ditolak", note = "") {
  const { database, staff } = await getStaffContext(chatId, session);
  if (!database || !staff || !staff.canManageRoomBooking) {
    await sendTelegramMessage(chatId, "Akses ditolak. Hanya staff yang memiliki izin mengelola ruangan yang dapat memproses booking.");
    return;
  }
  const booking = await getRoomBookingForManager(database, bookingCode);
  if (!booking) {
    await sendTelegramMessage(chatId, `Booking ${bookingCode.toUpperCase()} tidak ditemukan.`);
    return;
  }
  if (booking.status !== "Pending") {
    await sendTelegramMessage(chatId, `Booking ${booking.bookingCode} sudah berstatus ${booking.status} dan tidak dapat diproses ulang.`);
    return;
  }
  if (nextStatus === "Disetujui") {
    const conflict = await hasRoomConflict(database, booking);
    if (conflict) {
      await sendTelegramMessage(chatId, `Booking tidak dapat disetujui karena bentrok dengan ${conflict.bookingCode} pada ${conflict.eventDate}, ${conflict.startTime}–${conflict.endTime}.`);
      return;
    }
  }
  await database.update(roomBookings).set({ status: nextStatus, adminNotes: note.trim() || null }).where(eq(roomBookings.id, booking.id));
  const applicantChatId = /^-?\d+$/.test(String(booking.telegramId || "")) ? Number(booking.telegramId) : null;
  if (applicantChatId !== null) {
    await sendTelegramMessage(applicantChatId, `Pembaruan booking ${booking.bookingCode}\n\nKegiatan: ${booking.eventPurpose}\nTanggal: ${booking.eventDate}\nStatus: ${nextStatus}${note.trim() ? `\nCatatan: ${note.trim()}` : ""}`);
  }
  await sendTelegramMessage(chatId, `Booking ${booking.bookingCode} berhasil diubah menjadi ${nextStatus}.`);
}

export async function handleTelegramWebhook(update: any) {
  const message = update.message || update.callback_query?.message;
  const chatId = message?.chat?.id;
  if (!chatId) return { ok: true };

  const session = getSession(chatId);
  const text = update.message?.text?.trim() || "";
  const callbackData = update.callback_query?.data;

  // Handle callback queries (inline keyboard room toggle or done)
  if (update.callback_query) {
    const queryId = update.callback_query.id;
    const data = update.callback_query.data;
    await answerCallbackQuery(queryId);

    if (session.step === "WIZARD_ROOMS") {
      if (data === "done_rooms") {
        if (!session.wizardData.selectedRoomIds || session.wizardData.selectedRoomIds.length === 0) {
          await sendTelegramMessage(chatId, "⚠️ Harap pilih minimal 1 ruangan dengan mengklik tombol ruangan di atas, lalu tekan '✅ Selesai Memilih'.");
          return { ok: true };
        }
        session.step = "WIZARD_DATE";
        await sendTelegramMessage(chatId, "📅 Langkah 4/7 — Ketik Tanggal (YYYY-MM-DD), mis. 2026-08-20:");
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
    session.step = "IDLE";
    session.authExpiresAt = 0;
    await sendTelegramMessage(chatId, "🔒 Anda telah keluar. Ketik /start untuk masuk kembali.");
    return { ok: true };
  }

  // If waiting for access code
  if (session.step === "WAITING_ACCESS_CODE") {
    const access = await getAccessCode(text);
    if (access) {
      session.authenticated = true;
      session.authExpiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
      session.mode = access.mode;
      session.step = "IDLE";
      const database = await getDb();
      const [linkedStaff] = database
        ? await database.select().from(staffProfiles).where(eq(staffProfiles.telegramChatId, String(chatId))).limit(1)
        : [];
      if (linkedStaff) {
        session.staffUserId = linkedStaff.userId;
        session.staffName = linkedStaff.personName;
      }
      const modeMessage = access.mode === "STAFF"
        ? "Mode Karyawan aktif. Gunakan /tugas untuk melihat tugas yang sedang berjalan atau tertunda."
        : access.mode === "ROOM_MANAGER"
          ? linkedStaff?.canManageRoomBooking
            ? "Mode Pengelola Ruangan aktif. Gunakan /pendingrooms untuk melihat booking yang menunggu persetujuan."
            : "Kode ini adalah Mode Pengelola Ruangan, tetapi akun Telegram ini belum terhubung ke staff yang memiliki izin mengelola ruangan. Gunakan /link KODE_STAFF atau hubungi Admin."
          : "Mode Pemesanan Ruangan aktif. Gunakan /pesan untuk mengajukan peminjaman ruangan.";
      await sendTelegramMessage(
        chatId,
        `✅ Verifikasi Hak Akses Berhasil!\n\n${modeMessage}\n\nGunakan /menu untuk melihat perintah yang tersedia atau /logout untuk keluar.`
      );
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
  if (text.startsWith("/link ")) {
    const accessCode = text.slice("/link ".length).trim();
    const database = await getDb();
    if (!database) {
      await sendTelegramMessage(chatId, "Sistem database sedang tidak tersedia. Silakan coba lagi nanti.");
      return { ok: true };
    }
    const linkedStaff = await linkStaffChatId(database, accessCode, chatId);
    if (!linkedStaff) {
      await sendTelegramMessage(chatId, "Kode akses staff tidak ditemukan atau tidak aktif. Gunakan kode akses staff yang diberikan Admin.");
      return { ok: true };
    }
    session.staffUserId = linkedStaff.userId;
    session.staffName = linkedStaff.personName;
    const accessNote = session.mode === "ROOM_MANAGER" && !linkedStaff.canManageRoomBooking
      ? "\n\nCatatan: profil ini belum diberi izin mengelola ruangan. Admin perlu mengaktifkan izin tersebut."
      : "";
    await sendTelegramMessage(chatId, `✅ Telegram berhasil dihubungkan ke profil ${linkedStaff.personName}.${accessNote}\n\nGunakan /menu untuk melihat menu yang tersedia.`);
    return { ok: true };
  }

  if (text === "/menu") {
    const { staff } = await getStaffContext(chatId, session);
    await sendTelegramMessage(chatId, modeMenu(session, Boolean(staff?.canManageRoomBooking)));
    return { ok: true };
  }

  if (text === "/tugas") {
    if (session.mode !== "STAFF") {
      await sendTelegramMessage(chatId, "Perintah /tugas hanya tersedia pada Mode Karyawan. Masuk ulang menggunakan kode akses mode Karyawan.");
      return { ok: true };
    }
    await sendStaffTasks(chatId, session);
    return { ok: true };
  }

  if (text === "/deadline") {
    if (session.mode !== "STAFF") {
      await sendTelegramMessage(chatId, "Perintah /deadline hanya tersedia pada Mode Karyawan. Masuk ulang menggunakan kode akses mode Karyawan.");
      return { ok: true };
    }
    await sendStaffTasks(chatId, session, true);
    return { ok: true };
  }

  if (text === "/pendingrooms") {
    if (session.mode !== "ROOM_MANAGER") {
      await sendTelegramMessage(chatId, "Perintah /pendingrooms hanya tersedia pada Mode Pengelola Ruangan.");
      return { ok: true };
    }
    await sendPendingRooms(chatId, session);
    return { ok: true };
  }

  if (text.startsWith("/approve ")) {
    if (session.mode !== "ROOM_MANAGER") {
      await sendTelegramMessage(chatId, "Perintah /approve hanya tersedia pada Mode Pengelola Ruangan.");
      return { ok: true };
    }
    await changeRoomBookingStatus(chatId, session, text.slice("/approve ".length).trim(), "Disetujui");
    return { ok: true };
  }

  if (text.startsWith("/reject ")) {
    if (session.mode !== "ROOM_MANAGER") {
      await sendTelegramMessage(chatId, "Perintah /reject hanya tersedia pada Mode Pengelola Ruangan.");
      return { ok: true };
    }
    const parts = text.slice("/reject ".length).trim().split(/\s+/);
    const bookingCode = parts.shift() || "";
    const reason = parts.join(" ");
    if (!reason) {
      await sendTelegramMessage(chatId, "Format penolakan: /reject KODE alasan penolakan");
      return { ok: true };
    }
    await changeRoomBookingStatus(chatId, session, bookingCode, "Ditolak", reason);
    return { ok: true };
  }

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
    await sendTelegramMessage(chatId, "📋 Pemesanan Ruangan\nLangkah 1/7 — Ketik Nama Lengkap kamu:");
    return { ok: true };
  }

  // Wizard step handling
  if (session.step === "WIZARD_NAME") {
    if (!text) {
      await sendTelegramMessage(chatId, "⚠️ Nama lengkap tidak boleh kosong. Silakan ketik nama Anda:");
      return { ok: true };
    }
    session.wizardData.applicantName = text;
    session.step = "WIZARD_PHONE";
    await sendTelegramMessage(chatId, "📱 Langkah 2/7 — Ketik Nomor HP (WhatsApp):");
    return { ok: true };
  }

  if (session.step === "WIZARD_PHONE") {
    if (!text || text.length < 5) {
      await sendTelegramMessage(chatId, "⚠️ Nomor HP tidak valid. Silakan ketik nomor HP yang benar:");
      return { ok: true };
    }
    session.wizardData.applicantPhone = text;
    session.step = "WIZARD_ROOMS";
    session.wizardData.selectedRoomIds = [];
    await renderRoomSelectionKeyboard(chatId, []);
    return { ok: true };
  }

  if (session.step === "WIZARD_DATE") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      await sendTelegramMessage(chatId, "⚠️ Format tanggal harus YYYY-MM-DD (mis. 2026-08-20). Silakan ketik ulang:");
      return { ok: true };
    }
    session.wizardData.eventDate = text;
    session.step = "WIZARD_START";
    await sendTelegramMessage(chatId, "⏰ Langkah 5/7 — Ketik Jam Mulai (HH:MM), mis. 09:00:");
    return { ok: true };
  }

  if (session.step === "WIZARD_START") {
    if (!/^\d{2}:\d{2}$/.test(text)) {
      await sendTelegramMessage(chatId, "⚠️ Format jam harus HH:MM (mis. 09:00). Silakan ketik ulang:");
      return { ok: true };
    }
    session.wizardData.startTime = text;
    session.step = "WIZARD_END";
    await sendTelegramMessage(chatId, "⏰ Langkah 6/7 — Ketik Jam Selesai (HH:MM), mis. 12:00:");
    return { ok: true };
  }

  if (session.step === "WIZARD_END") {
    if (!/^\d{2}:\d{2}$/.test(text)) {
      await sendTelegramMessage(chatId, "⚠️ Format jam harus HH:MM (mis. 12:00). Silakan ketik ulang:");
      return { ok: true };
    }
    session.wizardData.endTime = text;
    session.step = "WIZARD_PURPOSE";
    await sendTelegramMessage(chatId, "📝 Langkah 7/7 — Ketik Keperluan / Nama Kegiatan:");
    return { ok: true };
  }

  if (session.step === "WIZARD_PURPOSE") {
    if (!text) {
      await sendTelegramMessage(chatId, "⚠️ Keperluan tidak boleh kosong. Silakan ketik keperluan kegiatan:");
      return { ok: true };
    }
    session.wizardData.eventPurpose = text;
    session.step = "IDLE";

    // Finalize booking creation
    await createBookingFromWizard(chatId, session);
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

async function answerCallbackQuery(callbackQueryId: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackQueryId }),
    });
  } catch (err) {}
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
    `📝 Keperluan: ${b.eventPurpose}\n` +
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

  const { applicantName, applicantPhone, selectedRoomIds, eventDate, startTime, endTime, eventPurpose } = session.wizardData;
  if (!applicantName || !applicantPhone || !selectedRoomIds || selectedRoomIds.length === 0 || !eventDate || !startTime || !endTime || !eventPurpose) {
    await sendTelegramMessage(chatId, "❌ Data pemesanan tidak lengkap. Ketik /pesan untuk ulangi.");
    return;
  }

  // Conflict check
  const existingBookings = await db.select().from(roomBookings).where(
    and(
      eq(roomBookings.eventDate, eventDate),
      or(eq(roomBookings.status, "Pending"), eq(roomBookings.status, "Disetujui"))
    )
  );

  for (const booking of existingBookings) {
    const assignedRooms = await db.select().from(bookingRooms).where(eq(bookingRooms.bookingId, booking.id));
    const assignedRoomIds = assignedRooms.map(r => r.roomId);
    const hasSharedRoom = selectedRoomIds.some(id => assignedRoomIds.includes(id));
    if (hasSharedRoom) {
      if (startTime < booking.endTime && booking.startTime < endTime) {
        await sendTelegramMessage(
          chatId,
          `❌ *Pemesanan Bentrok!*\nRuangan sudah dibooking/pending pada tanggal ${eventDate} pukul ${booking.startTime}-${booking.endTime}.\nSilakan ketik /pesan untuk memilih jam atau ruangan lain.`
        );
        return;
      }
    }
  }

  const randCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  const bookingCode = `BK-${randCode}`;

  const catalogs = await db.select().from(roomCatalogs).where(inArray(roomCatalogs.id, selectedRoomIds));

  const [newBooking] = await db.insert(roomBookings).values({
    bookingCode,
    applicantName,
    applicantPhone,
    telegramId: String(chatId),
    organization: "Telegram User",
    eventPurpose,
    eventDate,
    startTime,
    endTime,
    status: "Pending",
  });

  const bookingId = Number((newBooking as any).insertId || (newBooking as any)[0] || 1);

  for (const cat of catalogs) {
    await db.insert(bookingRooms).values({
      bookingId,
      roomId: cat.id,
      roomName: cat.roomName,
      branch: cat.branch,
    });
  }

  const roomNames = catalogs.map(c => c.roomName).join(", ");
  const msg = `✅ *Pemesanan dibuat!*\n` +
    `🆔 *${bookingCode}*\n` +
    `🏛️ ${roomNames}\n` +
    `📅 ${eventDate} ${startTime}-${endTime}\n` +
    `Status: Menunggu persetujuan admin.\n\n` +
    `Gunakan /status ${bookingCode} untuk cek berkala.`;

  await sendTelegramMessage(chatId, msg);
}
