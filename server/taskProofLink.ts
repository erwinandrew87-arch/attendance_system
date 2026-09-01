export function preserveTaskProofLink(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  return raw || null;
}

export function isInlineTaskProofImage(value: string): boolean {
  return value.startsWith("data:image/");
}
