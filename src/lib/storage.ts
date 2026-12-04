import type { WispMessage } from "./legacy";

const STORAGE_KEY = "wisp.messages.v1";

function isWispMessage(value: unknown): value is WispMessage {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.recipient === "string" &&
    typeof v.text === "string" &&
    typeof v.intervalKey === "string" &&
    typeof v.createdAt === "number" &&
    typeof v.lastCheckInAt === "number" &&
    (v.status === "kept" || v.status === "released") &&
    (v.releasedAt === null || typeof v.releasedAt === "number")
  );
}

export function loadMessages(): WispMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isWispMessage);
  } catch {
    return [];
  }
}

export function saveMessages(messages: WispMessage[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Storage unavailable or full. The app keeps working in memory.
  }
}
