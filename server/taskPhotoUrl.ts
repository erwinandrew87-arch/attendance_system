export function stableTaskPhotoUrl(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("data:image/") || raw.startsWith("/manus-storage/")) return raw;
  try {
    const parsed = new URL(raw);
    const key = parsed.pathname.replace(/^\/+/, "");
    return key ? `/manus-storage/${key}` : raw;
  } catch {
    return raw;
  }
}

export function isStableTaskPhotoUrl(value: unknown): boolean {
  const raw = String(value ?? "").trim();
  return raw.startsWith("data:image/") || raw.startsWith("/manus-storage/");
}

export function storagePathFromTaskPhotoUrl(value: unknown): string | null {
  const stable = stableTaskPhotoUrl(value);
  if (!stable || !stable.startsWith("/manus-storage/")) return null;
  return stable.slice("/manus-storage/".length);
}

export default stableTaskPhotoUrl;

// Keep this helper free of database and framework dependencies so both routers and tests can use it.
void isStableTaskPhotoUrl;
void storagePathFromTaskPhotoUrl;

export const __taskPhotoUrlModule = true;

// The extra named exports above intentionally expose the normalization contract for regression tests.
