import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import {
  checkInAll,
  createMessage,
  formatCountdown,
  intervalMs,
  nextReleaseAt,
  releaseDue,
  timeUntilRelease,
  validateNewMessage,
} from "./legacy";
import type { IntervalKey, WispMessage } from "./legacy";

const intervalKeyArb = fc.constantFrom<IntervalKey>(
  "demo-30s",
  "1d",
  "3d",
  "7d",
  "30d",
);

const messageArb = fc.record({
  id: fc.uuid(),
  recipient: fc.string({ minLength: 1, maxLength: 80 }),
  text: fc.string({ minLength: 1, maxLength: 500 }),
  intervalKey: intervalKeyArb,
  createdAt: fc.integer({ min: 0, max: 1_700_000_000_000 }),
  lastCheckInAt: fc.integer({ min: 0, max: 1_700_000_000_000 }),
  status: fc.constantFrom("kept", "released"),
  releasedAt: fc.option(fc.integer({ min: 0, max: 1_700_000_000_000 }), {
    nil: null,
  }),
});

const nowArb = fc.integer({ min: 0, max: 1_700_000_000_000 });

function keptMessage(overrides: Partial<WispMessage> = {}): WispMessage {
  return {
    id: "test-id-1",
    recipient: "Mama",
    text: "I love you.",
    intervalKey: "7d",
    createdAt: 1_000,
    lastCheckInAt: 1_000,
    status: "kept",
    releasedAt: null,
    ...overrides,
  };
}

describe("intervalMs", () => {
  it("returns the right milliseconds for every interval", () => {
    expect(intervalMs("demo-30s")).toBe(30_000);
    expect(intervalMs("1d")).toBe(86_400_000);
    expect(intervalMs("3d")).toBe(259_200_000);
    expect(intervalMs("7d")).toBe(604_800_000);
    expect(intervalMs("30d")).toBe(2_592_000_000);
  });
});

describe("validateNewMessage", () => {
  it("accepts a valid input", () => {
    expect(
      validateNewMessage({
        recipient: "Mama",
        text: "I love you.",
        intervalKey: "7d",
      }),
    ).toEqual([]);
  });

  it("reports every problem in order", () => {
    expect(
      validateNewMessage({ recipient: "   ", text: "", intervalKey: "7d" }),
    ).toEqual([
      "Tell us who this light is for.",
      "Write the message first.",
    ]);
  });

  it("rejects an overlong recipient and message", () => {
    expect(
      validateNewMessage({
        recipient: "x".repeat(81),
        text: "y".repeat(501),
        intervalKey: "7d",
      }),
    ).toEqual([
      "Keep the name under 80 characters.",
      "Keep the message under 500 characters.",
    ]);
  });

  it("rejects an unknown interval", () => {
    expect(
      validateNewMessage({
        recipient: "Mama",
        text: "I love you.",
        intervalKey: "nope" as IntervalKey,
      }),
    ).toEqual(["Pick how long the light waits."]);
  });
});

describe("createMessage", () => {
  it("starts kept with both timestamps equal to now", () => {
    const message = createMessage(
      { recipient: "Mama", text: "I love you.", intervalKey: "3d" },
      5_000,
    );
    expect(message.status).toBe("kept");
    expect(message.releasedAt).toBeNull();
    expect(message.createdAt).toBe(5_000);
    expect(message.lastCheckInAt).toBe(5_000);
    expect(message.id.length).toBeGreaterThan(0);
  });
});

describe("releaseDue", () => {
  it("releases a kept light exactly at its due time", () => {
    const message = keptMessage({ intervalKey: "1d", lastCheckInAt: 1_000 });
    const released = releaseDue([message], 1_000 + 86_400_000);
    expect(released[0].status).toBe("released");
    expect(released[0].releasedAt).toBe(1_000 + 86_400_000);
  });

  it("keeps a light one millisecond before its due time", () => {
    const message = keptMessage({ intervalKey: "1d", lastCheckInAt: 1_000 });
    const kept = releaseDue([message], 1_000 + 86_400_000 - 1);
    expect(kept[0].status).toBe("kept");
    expect(kept[0].releasedAt).toBeNull();
  });
});

describe("timeUntilRelease and formatCountdown", () => {
  it("formats each range as specified", () => {
    expect(formatCountdown(6 * 86_400_000 + 23 * 3_600_000)).toBe("6d 23h");
    expect(formatCountdown(23 * 3_600_000 + 59 * 60_000)).toBe("23h 59m");
    expect(formatCountdown(59 * 60_000 + 12_000)).toBe("59m 12s");
    expect(formatCountdown(29_000)).toBe("29s");
    expect(formatCountdown(0)).toBe("0s");
    expect(formatCountdown(-1_000)).toBe("0s");
  });

  it("returns zero for a released light", () => {
    const message = keptMessage({ status: "released", releasedAt: 2_000 });
    expect(timeUntilRelease(message, 9_999_999)).toBe(0);
  });
});

describe("nextReleaseAt", () => {
  it("returns the earliest due time among kept lights", () => {
    const messages = [
      keptMessage({ id: "a", intervalKey: "7d", lastCheckInAt: 1_000 }),
      keptMessage({ id: "b", intervalKey: "1d", lastCheckInAt: 2_000 }),
    ];
    expect(nextReleaseAt(messages)).toBe(2_000 + 86_400_000);
  });

  it("returns null when nothing is kept", () => {
    expect(nextReleaseAt([])).toBeNull();
    expect(
      nextReleaseAt([
        keptMessage({ status: "released", releasedAt: 2_000 }),
      ]),
    ).toBeNull();
  });
});

describe("properties", () => {
  it("release only moves kept lights forward, never touches released ones", () => {
    fc.assert(
      fc.property(
        fc.array(messageArb, { maxLength: 8 }),
        nowArb,
        (messages, now) => {
          const out = releaseDue(messages, now);
          expect(out).toHaveLength(messages.length);
          messages.forEach((message, i) => {
            if (message.status === "released") {
              expect(out[i]).toEqual(message);
            } else {
              const dueAt =
                message.lastCheckInAt + intervalMs(message.intervalKey);
              if (now >= dueAt) {
                expect(out[i].status).toBe("released");
                expect(out[i].releasedAt).toBe(now);
              } else {
                expect(out[i]).toEqual(message);
              }
            }
          });
        },
      ),
    );
  });

  it("check-in only touches kept lights", () => {
    fc.assert(
      fc.property(
        fc.array(messageArb, { maxLength: 8 }),
        nowArb,
        (messages, now) => {
          const out = checkInAll(messages, now);
          messages.forEach((message, i) => {
            if (message.status === "kept") {
              expect(out[i].lastCheckInAt).toBe(now);
            } else {
              expect(out[i]).toEqual(message);
            }
          });
        },
      ),
    );
  });

  it("countdown math matches last check-in plus interval minus now", () => {
    fc.assert(
      fc.property(messageArb, nowArb, (message, now) => {
        if (message.status === "released") {
          expect(timeUntilRelease(message, now)).toBe(0);
        } else {
          expect(timeUntilRelease(message, now)).toBe(
            message.lastCheckInAt + intervalMs(message.intervalKey) - now,
          );
        }
      }),
    );
  });

  it("formatting never lies about zero and names the largest unit", () => {
    fc.assert(
      fc.property(fc.integer({ min: -1_000_000, max: 2_592_000_000 }), (ms) => {
        const text = formatCountdown(ms);
        if (ms < 1000) {
          expect(text).toBe("0s");
        } else {
          expect(text).not.toBe("0s");
          if (ms >= 86_400_000) expect(text).toContain("d");
          else if (ms >= 3_600_000) expect(text).toContain("h");
          else if (ms >= 60_000) expect(text).toContain("m");
          else expect(text).toMatch(/^\d+s$/);
        }
      }),
    );
  });

  it("creation is always clean", () => {
    fc.assert(
      fc.property(
        fc.record({
          recipient: fc.string({ minLength: 1, maxLength: 80 }),
          text: fc.string({ minLength: 1, maxLength: 500 }),
          intervalKey: intervalKeyArb,
        }),
        nowArb,
        (input, now) => {
          const message = createMessage(input, now);
          expect(message.status).toBe("kept");
          expect(message.releasedAt).toBeNull();
          expect(message.createdAt).toBe(now);
          expect(message.lastCheckInAt).toBe(now);
        },
      ),
    );
  });
});
