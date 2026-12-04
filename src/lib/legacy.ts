export type IntervalKey = "demo-30s" | "1d" | "3d" | "7d" | "30d";

export interface IntervalOption {
  key: IntervalKey;
  label: string;
  ms: number;
}

export const INTERVALS: readonly IntervalOption[] = [
  { key: "demo-30s", label: "30 seconds (demo)", ms: 30_000 },
  { key: "1d", label: "1 day", ms: 86_400_000 },
  { key: "3d", label: "3 days", ms: 259_200_000 },
  { key: "7d", label: "7 days", ms: 604_800_000 },
  { key: "30d", label: "30 days", ms: 2_592_000_000 },
];

export type MessageStatus = "kept" | "released";

export interface WispMessage {
  id: string;
  recipient: string;
  text: string;
  intervalKey: IntervalKey;
  createdAt: number;
  lastCheckInAt: number;
  status: MessageStatus;
  releasedAt: number | null;
}

export interface NewMessageInput {
  recipient: string;
  text: string;
  intervalKey: IntervalKey;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function intervalMs(key: IntervalKey): number {
  const option = INTERVALS.find((i) => i.key === key);
  return option ? option.ms : 0;
}

export function validateNewMessage(input: NewMessageInput): string[] {
  const errors: string[] = [];
  const recipient = input.recipient.trim();
  const text = input.text.trim();
  if (recipient.length === 0) errors.push("Tell us who this light is for.");
  if (text.length === 0) errors.push("Write the message first.");
  if (input.recipient.length > 80) errors.push("Keep the name under 80 characters.");
  if (input.text.length > 500) errors.push("Keep the message under 500 characters.");
  if (!INTERVALS.some((i) => i.key === input.intervalKey)) {
    errors.push("Pick how long the light waits.");
  }
  return errors;
}

export function createMessage(input: NewMessageInput, now: number): WispMessage {
  return {
    id: crypto.randomUUID(),
    recipient: input.recipient.trim(),
    text: input.text.trim(),
    intervalKey: input.intervalKey,
    createdAt: now,
    lastCheckInAt: now,
    status: "kept",
    releasedAt: null,
  };
}

export function checkInAll(messages: WispMessage[], now: number): WispMessage[] {
  return messages.map((m) => (m.status === "kept" ? { ...m, lastCheckInAt: now } : m));
}

export function releaseDue(messages: WispMessage[], now: number): WispMessage[] {
  return messages.map((m) => {
    if (m.status !== "kept") return m;
    if (now >= m.lastCheckInAt + intervalMs(m.intervalKey)) {
      return { ...m, status: "released" as const, releasedAt: now };
    }
    return m;
  });
}

export function timeUntilRelease(message: WispMessage, now: number): number {
  if (message.status === "released") return 0;
  return message.lastCheckInAt + intervalMs(message.intervalKey) - now;
}

export function formatCountdown(ms: number): string {
  if (!(ms > 0)) return "0s";
  if (ms >= DAY) {
    const days = Math.floor(ms / DAY);
    const hours = Math.floor((ms % DAY) / HOUR);
    return `${days}d ${hours}h`;
  }
  if (ms >= HOUR) {
    const hours = Math.floor(ms / HOUR);
    const minutes = Math.floor((ms % HOUR) / MINUTE);
    return `${hours}h ${minutes}m`;
  }
  if (ms >= MINUTE) {
    const minutes = Math.floor(ms / MINUTE);
    const seconds = Math.floor((ms % MINUTE) / SECOND);
    return `${minutes}m ${seconds}s`;
  }
  return `${Math.floor(ms / SECOND)}s`;
}

export function nextReleaseAt(messages: WispMessage[]): number | null {
  let earliest: number | null = null;
  for (const m of messages) {
    if (m.status !== "kept") continue;
    const at = m.lastCheckInAt + intervalMs(m.intervalKey);
    if (earliest === null || at < earliest) earliest = at;
  }
  return earliest;
}
