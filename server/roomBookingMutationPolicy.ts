export function canDeleteRoomBooking(user: { role?: string } | null | undefined, isOwner = false): boolean {
  return user?.role === "admin" && isOwner;
}

export function roomBookingDeleteDeniedMessage(): string {
  return "Hanya owner yang dapat menghapus pemesanan ruangan.";
}

export function buildRoomBookingDeleteConfirmation(bookingCode: string, applicantName: string): string {
  return `Hapus booking ${bookingCode} milik ${applicantName}? Tindakan ini tidak dapat dibatalkan.`;
}

export function buildRoomBookingDeleteSuccessMessage(): string {
  return "Pemesanan ruangan berhasil dihapus oleh owner.";
}
