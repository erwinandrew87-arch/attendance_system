# Preview recovery evidence — 2026-08-14

The managed dev server was restarted successfully at 06:52 local sandbox time. The local root route returned HTTP 200 and the browser opened the public preview at `https://3000-iisrpdzs2lsa9jc20juow-13e213e7.sg1.manus.computer/`.

The browser page title was `Sistem Absensi Karyawan`. The page rendered the Sacred Geometry attendance landing page, including the heading `Sistem Absensi`, the CSV upload drop zone, and the `Pilih File CSV` button. The page was not the temporary-unavailable screen.

The managed log still contains historical transform/import errors from 04:38, but the latest restart at 06:52 reached `Server running on http://localhost:3000/`, and the root route was verified with HTTP 200.

Next validation: run a real CSV-to-XLSX smoke test and, if possible, exercise the upload control in the active browser preview.


Browser verification at 06:55:49 opened the same public proxied preview successfully and showed the upload button. The page footer indicated `Preview mode` and `This page is not live and cannot be shared directly. Please publish to get a public link.` Therefore the proxied URL is useful for internal verification but should not be described as a permanent published link.


The published domain `https://absensys-8z3mg8vg.manus.space/` was checked at 06:56:13 and 06:56:19. It returned a blank page with title `Manus Space` and no interactive elements, so it is not currently a verified application URL and must not be presented as the working link.
