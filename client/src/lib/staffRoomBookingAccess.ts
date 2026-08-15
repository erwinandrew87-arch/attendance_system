export type StaffRoomBookingProfile = {
  canManageRoomBooking?: boolean | null;
};

export function hasStaffRoomBookingAccess(profile: StaffRoomBookingProfile | null | undefined) {
  return profile?.canManageRoomBooking === true;
}

export function getStaffOperationalItems(canManageRoomBooking: boolean) {
  return [
    "Inventaris",
    "Pengajuan Barang",
    "Status Pengajuan Barang",
    ...(canManageRoomBooking ? ["Pemesanan Ruangan"] : []),
  ];
}
