from pathlib import Path

path = Path('/home/ubuntu/attendance_system/client/src/pages/AdminPortalMockup.tsx')
source = path.read_text()

old_state = '  const [taskViewMode, setTaskViewMode] = useState<"grid" | "list">("list");\n'
new_state = old_state + '  const [taskKind, setTaskKind] = useState<"Sekali jalan" | "Rutin">("Sekali jalan");\n'
if old_state not in source:
    raise SystemExit('taskViewMode state anchor not found')
source = source.replace(old_state, new_state, 1)

start = source.find('          {activeNav === "Kategori Tugas" && (() => {')
end = source.find('          {activeNav === "Laporan Tugas" && (', start)
if start == -1 or end == -1:
    raise SystemExit('task page anchors not found')

replacement = '''          {activeNav === "Kategori & Subkategori" && (() => {
            const categories = taskCategoriesQuery.data ?? [];
            const mainCategories = categories.filter((category: any) => !category.subCategoryName);
            const subCategories = categories.filter((category: any) => Boolean(category.subCategoryName));
            return (
              <section className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="mb-1 text-sm font-medium text-amber-700">Pengaturan Tugas</p>
                    <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Kategori & Subkategori</h2>
                    <p className="mt-2 text-sm text-slate-500">Kelola struktur pilihan tugas dari satu halaman yang ringkas.</p>
                  </div>
                  <Badge className="w-fit border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50">{mainCategories.length} kategori · {subCategories.length} subkategori</Badge>
                </div>
                <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
                  <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                    <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base">Kategori utama</CardTitle><p className="mt-1 text-xs text-slate-500">Tambahkan bidang besar yang akan dipakai saat membuat tugas.</p></CardHeader>
                    <CardContent className="space-y-4 pt-5">
                      <form onSubmit={(event) => { event.preventDefault(); if (categoryNameInput.trim()) addMainCategoryMutation.mutate({ categoryName: categoryNameInput.trim() }); }} className="flex flex-col gap-3 sm:flex-row">
                        <Input value={categoryNameInput} onChange={(event) => setCategoryNameInput(event.target.value)} placeholder="Contoh: Komunikasi & Administrasi" required />
                        <Button type="submit" disabled={addMainCategoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{addMainCategoryMutation.isPending ? "Menyimpan..." : "Tambah"}</Button>
                      </form>
                      <div className="space-y-2">
                        {mainCategories.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">Belum ada kategori utama.</p> : mainCategories.map((category: any) => <div key={category.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-3"><span className="text-sm font-medium text-slate-800">{category.categoryName}</span><Button type="button" size="sm" variant="outline" onClick={() => deleteTaskCategoryMutation.mutate({ id: category.id })} disabled={deleteTaskCategoryMutation.isPending} className="border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div>)}
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                    <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-base">Subkategori</CardTitle><p className="mt-1 text-xs text-slate-500">Pilih kategori utama, lalu tambahkan subkategori di bawahnya.</p></CardHeader>
                    <CardContent className="space-y-4 pt-5">
                      <form onSubmit={(event) => { event.preventDefault(); if (subCategoryParent && subCategoryNameInput.trim()) addSubCategoryMutation.mutate({ categoryName: subCategoryParent, subCategoryName: subCategoryNameInput.trim() }); }} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                        <div className="space-y-2"><Label>Kategori utama</Label><select value={subCategoryParent} onChange={(event) => setSubCategoryParent(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="">Pilih kategori utama</option>{mainCategories.map((category: any) => <option key={category.id} value={category.categoryName}>{category.categoryName}</option>)}</select></div>
                        <div className="space-y-2"><Label>Nama subkategori</Label><Input value={subCategoryNameInput} onChange={(event) => setSubCategoryNameInput(event.target.value)} placeholder="Contoh: Surat Menyurat" required /></div>
                        <Button type="submit" disabled={!subCategoryParent || addSubCategoryMutation.isPending} className="bg-[#17233d] text-white hover:bg-[#223252]">{addSubCategoryMutation.isPending ? "Menyimpan..." : "Tambah"}</Button>
                      </form>
                      <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                        {subCategories.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">Belum ada subkategori.</p> : subCategories.map((category: any) => <div key={category.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3 py-3"><div className="min-w-0"><p className="truncate text-xs text-slate-400">{category.categoryName}</p><p className="truncate text-sm font-medium text-slate-800">{category.subCategoryName}</p></div><Button type="button" size="sm" variant="outline" onClick={() => deleteTaskCategoryMutation.mutate({ id: category.id })} disabled={deleteTaskCategoryMutation.isPending} className="shrink-0 border-rose-200 text-rose-700 hover:bg-rose-50">Hapus</Button></div>)}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </section>
            );
          })()}

          {activeNav === "Buat Tugas" && (() => {
            const categoriesList = taskCategoriesQuery.data ?? [];
            const uniqueCategories = Array.from(new Set(categoriesList.map((c: any) => c.categoryName)));
            const isRoutine = taskKind === "Rutin";
            return (
              <section className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div><p className="mb-1 text-sm font-medium text-amber-700">Pusat Tugas</p><h2 className="text-2xl font-semibold tracking-tight text-slate-950">Buat Tugas</h2><p className="mt-2 text-sm text-slate-500">Gunakan satu form untuk tugas sekali jalan maupun tugas yang berulang.</p></div>
                  <Badge className="w-fit border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-50">{isRoutine ? "Mode tugas rutin" : "Mode sekali jalan"}</Badge>
                </div>
                <Card className="border-amber-100/95 bg-white/95 shadow-[0_14px_35px_rgba(51,39,20,0.06)]">
                  <CardHeader className="border-b border-slate-100 pb-4"><CardTitle className="text-lg">Informasi penugasan</CardTitle><p className="mt-1 text-xs text-slate-500">Pilih jenis tugas terlebih dahulu. Sistem hanya menampilkan kolom yang diperlukan.</p></CardHeader>
                  <CardContent className="pt-6">
                    <form onSubmit={(event) => { event.preventDefault(); toast.success(isRoutine ? "Tugas rutin berhasil dijadwalkan dan dikirim ke karyawan." : "Tugas berhasil ditambahkan dan dikirim ke karyawan."); }} className="max-w-3xl space-y-5">
                      <div className="rounded-2xl border border-amber-200 bg-[#fff8e8] p-4"><Label className="text-xs uppercase tracking-[0.12em] text-amber-800">Jenis tugas</Label><div className="mt-3 grid gap-3 sm:grid-cols-2"><button type="button" onClick={() => setTaskKind("Sekali jalan")} className={`rounded-xl border p-4 text-left transition ${!isRoutine ? "border-amber-400 bg-white shadow-sm" : "border-white bg-white/60 hover:border-amber-200"}`}><span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><span className={`h-3 w-3 rounded-full border-2 ${!isRoutine ? "border-amber-600 bg-amber-500" : "border-slate-300"}`} />Sekali jalan</span><span className="mt-1 block pl-5 text-xs leading-5 text-slate-500">Memiliki satu tanggal estimasi selesai.</span></button><button type="button" onClick={() => setTaskKind("Rutin")} className={`rounded-xl border p-4 text-left transition ${isRoutine ? "border-violet-400 bg-white shadow-sm" : "border-white bg-white/60 hover:border-violet-200"}`}><span className="flex items-center gap-2 text-sm font-semibold text-slate-900"><span className={`h-3 w-3 rounded-full border-2 ${isRoutine ? "border-violet-600 bg-violet-500" : "border-slate-300"}`} />Rutin</span><span className="mt-1 block pl-5 text-xs leading-5 text-slate-500">Dibuat berulang sesuai hari atau tanggal yang dipilih.</span></button></div></div>
                      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Ditujukan kepada karyawan</Label><select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Semua Staff Fulltimer (Umum)</option>{visibleStaffProfiles.map((staff: any) => <option key={staff.id ?? staff.userId} value={staff.personName ?? staff.name}>{staff.personName ?? staff.name} {staff.divisi ? `(${staff.divisi})` : ""}</option>)}</select></div><div className="space-y-2"><Label>Tingkat prioritas</Label><select defaultValue="Sedang" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="Tinggi">Tinggi</option><option value="Sedang">Sedang</option><option value="Rendah">Rendah</option></select></div></div>
                      <div className="space-y-2"><Label>Nama tugas *</Label><Input placeholder="Contoh: Persiapan Ruang Ibadah & Multimedia" required /></div>
                      <div className="space-y-2"><Label>Deskripsi pekerjaan *</Label><Textarea placeholder="Rincian tugas yang harus dikerjakan..." rows={3} required /></div>
                      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Kategori tugas</Label><select value={selectedTaskAdminCategory} onChange={(event) => { setSelectedTaskAdminCategory(event.target.value); setSelectedTaskAdminSubCategory(""); }} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400"><option value="">Pilih kategori</option>{uniqueCategories.map((category: any) => <option key={String(category)} value={String(category)}>{String(category)}</option>)}</select></div><div className="space-y-2"><Label>Subkategori</Label><select value={selectedTaskAdminSubCategory} onChange={(event) => setSelectedTaskAdminSubCategory(event.target.value)} disabled={!selectedTaskAdminCategory} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-amber-400 disabled:cursor-not-allowed disabled:bg-slate-50"><option value="">{selectedTaskAdminCategory ? "Pilih subkategori" : "Pilih kategori terlebih dahulu"}</option>{categoriesList.filter((category: any) => category.categoryName === selectedTaskAdminCategory && Boolean(category.subCategoryName)).map((category: any) => <option key={category.id} value={String(category.subCategoryName)}>{String(category.subCategoryName)}</option>)}</select></div></div>
                      {!isRoutine ? <div className="space-y-2"><Label>Estimasi waktu selesai *</Label><Input type="date" required /></div> : <div className="space-y-4 rounded-2xl border border-violet-100 bg-violet-50/50 p-4"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Frekuensi pengulangan</Label><select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400" value={routineFreqType} onChange={(event) => setRoutineFreqType(event.target.value)}><option value="Harian">Harian</option><option value="Mingguan">Mingguan</option><option value="Bulanan">Bulanan</option></select></div><div className="space-y-2"><Label>Detail pengulangan</Label>{routineFreqType === "Harian" && <Input placeholder="Setiap hari" defaultValue="Setiap hari" required />}{routineFreqType === "Mingguan" && <select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400"><option>Setiap Senin</option><option>Setiap Selasa</option><option>Setiap Rabu</option><option>Setiap Kamis</option><option>Setiap Jumat</option><option>Setiap Sabtu</option><option>Setiap Minggu</option></select>}{routineFreqType === "Bulanan" && <select className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400">{Array.from({ length: 31 }, (_, index) => <option key={index + 1}>Tanggal {index + 1} setiap bulan</option>)}</select>}</div></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Tanggal mulai *</Label><Input type="date" required /></div><div className="space-y-2"><Label>Tanggal berakhir <span className="font-normal text-slate-400">(opsional)</span></Label><Input type="date" /></div></div><p className="text-xs leading-5 text-violet-800">Tugas rutin akan muncul di kalender dan daftar tugas karyawan sesuai pola pengulangan.</p></div>}
                      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="outline" onClick={() => setActiveNav("Semua Tugas")} className="border-slate-200">Batal</Button><Button type="submit" className="bg-[#17233d] text-white hover:bg-[#223252]">{isRoutine ? "Simpan Tugas Rutin" : "Kirim Tugas ke Staff"}</Button></div>
                    </form>
                  </CardContent>
                </Card>
              </section>
            );
          })()}

'''
source = source[:start] + replacement + source[end:]
source = source.replace('activeNav === "Laporan Tugas"', 'activeNav === "Semua Tugas"')
path.write_text(source)
print('Refactor complete')
