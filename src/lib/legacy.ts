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

export function intervalMs(key: IntervalKey): number {
  return INTERVALS.find((option) => option.key === key)?.ms ?? 0;
}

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

export function validateNewMessage(input: NewMessageInput): string[] {
  const errors: string[] = [];
  if (input.recipient.trim() === "") {
    errors.push("Tell us who this light is for.");
  }
  if (input.text.trim() === "") {
    errors.push("Write the message first.");
  }
  if (input.recipient.length > 80) {
    errors.push("Keep the name under 80 characters.");
  }
  if (input.text.length > 500) {
    errors.push("Keep the message under 500 characters.");
  }
  if (!INTERVALS.some((option) => option.key === input.intervalKey)) {
    errors.push("Pick how long the light waits.");
  }
  return errors;
}

export function createMessage(
  input: NewMessageInput,
  now: number,
): WispMessage {
  return {
    id: crypto.randomUUID(),
    recipient: input.recipient,
    text: input.text,
    intervalKey: input.intervalKey,
    createdAt: now,
    lastCheckInAt: now,
    status: "kept",
    releasedAt: null,
  };
}

export function checkInAll(
  messages: WispMessage[],
  now: number,
): WispMessage[] {
  return messages.map((message) =>
    message.status === "kept"
      ? { ...message, lastCheckInAt: now }
      : message,
  );
}

export function releaseDue(
  messages: WispMessage[],
  now: number,
): WispMessage[] {
  return messages.map((message) => {
    if (message.status !== "kept") return message;
    const dueAt = message.lastCheckInAt + intervalMs(message.intervalKey);
    if (now < dueAt) return message;
    return { ...message, status: "released", releasedAt: now };
  });
}

export function timeUntilRelease(message: WispMessage, now: number): number {
  if (message.status === "released") return 0;
  return message.lastCheckInAt + intervalMs(message.intervalKey) - now;
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return "0s";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  if (days > 0) {
    const hours = Math.floor((totalSeconds % 86_400) / 3600);
    return `${days}d ${hours}h`;
  }
  const hours = Math.floor(totalSeconds / 3600);
  if (hours > 0) {
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes > 0) {
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  }
  return `${totalSeconds}s`;
}

export function nextReleaseAt(messages: WispMessage[]): number | null {
  let next: number | null = null;
  for (const message of messages) {
    if (message.status !== "kept") continue;
    const dueAt = message.lastCheckInAt + intervalMs(message.intervalKey);
    if (next === null || dueAt < next) next = dueAt;
  }
  return next;
}
