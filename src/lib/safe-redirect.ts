export function safeNextPath(raw: string | null | undefined, fallback = "/launchpad"): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}