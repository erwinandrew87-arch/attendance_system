export function taskPhotoPreviewUrl(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("data:image/")) return raw;
  if (raw.startsWith("/api/task-photo/")) return raw;
  if (raw.startsWith("/manus-storage/")) {
    return `/api/task-photo/${raw.slice("/manus-storage/".length)}`;
  }

  // Evidence links pasted by staff (Drive, OneDrive, Notion, etc.) must open as-is.
  // Rewriting arbitrary external URLs into the internal photo proxy turns a valid
  // link such as /file/d/<id>/view into a non-existent storage key.
  try {
    const parsed = new URL(raw, globalThis.location?.origin ?? "http://localhost");
    const isLegacyStorageHost = parsed.hostname === "cloudfront.net" || parsed.hostname.endsWith(".cloudfront.net");
    if (isLegacyStorageHost || (parsed.origin === (globalThis.location?.origin ?? "http://localhost") && parsed.pathname.startsWith("/manus-storage/"))) {
      const storagePath = parsed.pathname.replace(/^\/manus-storage\//, "").replace(/^\/+/, "");
      return storagePath ? `/api/task-photo/${storagePath}${parsed.search}${parsed.hash}` : raw;
    }
    return raw;
  } catch {
    return raw;
  }
}
