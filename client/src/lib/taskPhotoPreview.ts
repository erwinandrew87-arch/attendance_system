export function taskPhotoPreviewUrl(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("data:image/")) return raw;
  if (raw.startsWith("/api/task-photo/")) return raw;

  const storagePath = raw.startsWith("/manus-storage/")
    ? raw.slice("/manus-storage/".length)
    : (() => {
        try {
          const origin = globalThis.location?.origin ?? "http://localhost";
          const parsed = new URL(raw, origin);
          return parsed.pathname.replace(/^\/+/, "");
        } catch {
          return raw.replace(/^\/+/, "");
        }
      })();

  return storagePath ? `/api/task-photo/${storagePath}` : null;
}
