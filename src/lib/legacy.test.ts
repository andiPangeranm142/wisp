import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  INTERVALS,
  checkInAll,
  createMessage,
  formatCountdown,
  intervalMs,
  nextReleaseAt,
  releaseDue,
  timeUntilRelease,
  validateNewMessage,
  type IntervalKey,
  type WispMessage,
} from "./legacy";

const keyArb = fc.constantFrom<IntervalKey>(...INTERVALS.map((i) => i.key));
const timeArb = fc.integer({ min: 0, max: 4_000_000_000_000 });

const messageArb: fc.Arbitrary<WispMessage> = fc
  .record({
    id: fc.string({ minLength: 1 }),
    recipient: fc.string(),
    text: fc.string(),
    intervalKey: keyArb,
    createdAt: timeArb,
    lastCheckInAt: timeArb,
    status: fc.constantFrom<"kept" | "released">("kept", "released"),
    releasedAt: timeArb,
  })
  .map((m) => ({ ...m, releasedAt: m.status === "released" ? m.releasedAt : null }));

function make(partial: Partial<WispMessage> = {}): WispMessage {
  return {
    id: "a",
    recipient: "Mum",
    text: "Hello",
    intervalKey: "1d",
    createdAt: 1000,
    lastCheckInAt: 1000,
    status: "kept",
    releasedAt: null,
    ...partial,
  };
}

describe("INTERVALS and intervalMs", () => {
  it("offers the five intervals", () => {
    expect(INTERVALS.map((i) => i.key)).toEqual(["demo-30s", "1d", "3d", "7d", "30d"]);
  });
  it("maps keys to milliseconds", () => {
    expect(intervalMs("demo-30s")).toBe(30_000);
    expect(intervalMs("1d")).toBe(86_400_000);
    expect(intervalMs("3d")).toBe(259_200_000);
    expect(intervalMs("7d")).toBe(604_800_000);
    expect(intervalMs("30d")).toBe(2_592_000_000);
  });
});

describe("validateNewMessage", () => {
  const ok = { recipient: "Mum", text: "Hi", intervalKey: "1d" as IntervalKey };
  it("accepts valid input", () => {
    expect(validateNewMessage(ok)).toEqual([]);
  });
  it("rejects empty and whitespace recipient", () => {
    expect(validateNewMessage({ ...ok, recipient: "   " })).toEqual(["Tell us who this light is for."]);
  });
  it("rejects empty and whitespace message", () => {
    expect(validateNewMessage({ ...ok, text: " \n " })).toEqual(["Write the message first."]);
  });
  it("rejects a long recipient", () => {
    expect(validateNewMessage({ ...ok, recipient: "a".repeat(81) })).toEqual([
      "Keep the name under 80 characters.",
    ]);
    expect(validateNewMessage({ ...ok, recipient: "a".repeat(80) })).toEqual([]);
  });
  it("rejects a long message", () => {
    expect(validateNewMessage({ ...ok, text: "a".repeat(501) })).toEqual([
      "Keep the message under 500 characters.",
    ]);
    expect(validateNewMessage({ ...ok, text: "a".repeat(500) })).toEqual([]);
  });
  it("rejects an unknown interval", () => {
    expect(validateNewMessage({ ...ok, intervalKey: "2d" as IntervalKey })).toEqual([
      "Pick how long the light waits.",
    ]);
  });
  it("returns errors in the specified order", () => {
    expect(
      validateNewMessage({ recipient: "", text: "", intervalKey: "x" as IntervalKey }),
    ).toEqual([
      "Tell us who this light is for.",
      "Write the message first.",
      "Pick how long the light waits.",
    ]);
    expect(
      validateNewMessage({
        recipient: "a".repeat(81),
        text: "b".repeat(501),
        intervalKey: "x" as IntervalKey,
      }),
    ).toEqual([
      "Keep the name under 80 characters.",
      "Keep the message under 500 characters.",
      "Pick how long the light waits.",
    ]);
  });
});

describe("createMessage", () => {
  it("builds a kept light", () => {
    const m = createMessage({ recipient: "Mum", text: "Hi", intervalKey: "7d" }, 5000);
    expect(m).toMatchObject({
      recipient: "Mum",
      text: "Hi",
      intervalKey: "7d",
      createdAt: 5000,
      lastCheckInAt: 5000,
      status: "kept",
      releasedAt: null,
    });
    expect(m.id.length).toBeGreaterThan(0);
  });
  it("generates distinct ids", () => {
    const input = { recipient: "A", text: "B", intervalKey: "1d" as IntervalKey };
    expect(createMessage(input, 1).id).not.toBe(createMessage(input, 1).id);
  });
});

describe("checkInAll", () => {
  it("resets kept lights and leaves released ones", () => {
    const kept = make({ id: "k" });
    const released = make({ id: "r", status: "released", releasedAt: 2000 });
    const result = checkInAll([kept, released], 9000);
    expect(result[0].lastCheckInAt).toBe(9000);
    expect(result[1]).toEqual(released);
  });
  it("accepts an empty list", () => {
    expect(checkInAll([], 1)).toEqual([]);
  });
  it("does not mutate its input", () => {
    const kept = make();
    checkInAll([kept], 9000);
    expect(kept.lastCheckInAt).toBe(1000);
  });
});

describe("releaseDue", () => {
  it("keeps a light before the deadline", () => {
    const m = make({ intervalKey: "demo-30s" });
    expect(releaseDue([m], 1000 + 29_999)[0].status).toBe("kept");
  });
  it("releases exactly at the deadline", () => {
    const m = make({ intervalKey: "demo-30s" });
    const r = releaseDue([m], 1000 + 30_000)[0];
    expect(r.status).toBe("released");
    expect(r.releasedAt).toBe(31_000);
  });
  it("never changes a released light", () => {
    const m = make({ status: "released", releasedAt: 2000 });
    expect(releaseDue([m], 10 ** 12)[0]).toEqual(m);
  });
});

describe("timeUntilRelease", () => {
  it("returns the remaining time", () => {
    expect(timeUntilRelease(make({ intervalKey: "demo-30s" }), 11_000)).toBe(20_000);
  });
  it("can be negative", () => {
    expect(timeUntilRelease(make({ intervalKey: "demo-30s" }), 41_000)).toBe(-10_000);
  });
  it("is 0 for a released light", () => {
    expect(timeUntilRelease(make({ status: "released", releasedAt: 5 }), 99)).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("formats days and hours", () => {
    expect(formatCountdown(6 * 86_400_000 + 23 * 3_600_000 + 59 * 60_000)).toBe("6d 23h");
    expect(formatCountdown(86_400_000)).toBe("1d 0h");
  });
  it("formats hours and minutes", () => {
    expect(formatCountdown(23 * 3_600_000 + 59 * 60_000 + 30_000)).toBe("23h 59m");
    expect(formatCountdown(3_600_000)).toBe("1h 0m");
  });
  it("formats minutes and seconds", () => {
    expect(formatCountdown(59 * 60_000 + 12_000)).toBe("59m 12s");
    expect(formatCountdown(60_000)).toBe("1m 0s");
  });
  it("formats seconds", () => {
    expect(formatCountdown(29_000)).toBe("29s");
    expect(formatCountdown(29_999)).toBe("29s");
  });
  it("formats zero and negative as 0s", () => {
    expect(formatCountdown(0)).toBe("0s");
    expect(formatCountdown(-5000)).toBe("0s");
  });
});

describe("nextReleaseAt", () => {
  it("returns null when nothing is kept", () => {
    expect(nextReleaseAt([])).toBeNull();
    expect(nextReleaseAt([make({ status: "released", releasedAt: 1 })])).toBeNull();
  });
  it("returns the earliest deadline among kept lights", () => {
    const a = make({ id: "a", intervalKey: "7d", lastCheckInAt: 0 });
    const b = make({ id: "b", intervalKey: "1d", lastCheckInAt: 1000 });
    const c = make({ id: "c", intervalKey: "demo-30s", lastCheckInAt: 0, status: "released", releasedAt: 1 });
    expect(nextReleaseAt([a, b, c])).toBe(1000 + 86_400_000);
  });
});

describe("properties", () => {
  it("release only moves kept lights forward", () => {
    fc.assert(
      fc.property(fc.array(messageArb), timeArb, (messages, now) => {
        const result = releaseDue(messages, now);
        expect(result).toHaveLength(messages.length);
        result.forEach((after, i) => {
          const before = messages[i];
          if (before.status === "released") {
            expect(after).toEqual(before);
          } else if (after.status === "released") {
            expect(after.releasedAt).toBe(now);
            expect(now).toBeGreaterThanOrEqual(before.lastCheckInAt + intervalMs(before.intervalKey));
          } else {
            expect(after).toEqual(before);
          }
        });
      }),
    );
  });

  it("check-in only touches kept lights", () => {
    fc.assert(
      fc.property(fc.array(messageArb), timeArb, (messages, now) => {
        const result = checkInAll(messages, now);
        expect(result).toHaveLength(messages.length);
        result.forEach((after, i) => {
          const before = messages[i];
          if (before.status === "kept") {
            expect(after.lastCheckInAt).toBe(now);
          } else {
            expect(JSON.stringify(after)).toBe(JSON.stringify(before));
          }
        });
      }),
    );
  });

  it("countdown math matches the formula for kept lights", () => {
    fc.assert(
      fc.property(messageArb, timeArb, (m, now) => {
        const kept = { ...m, status: "kept" as const, releasedAt: null };
        expect(timeUntilRelease(kept, now)).toBe(kept.lastCheckInAt + intervalMs(kept.intervalKey) - now);
      }),
    );
  });

  it("formatting never lies", () => {
    fc.assert(
      fc.property(fc.integer({ max: 0 }), (ms) => {
        expect(formatCountdown(ms)).toBe("0s");
      }),
    );
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10 * 86_400_000 }), (ms) => {
        const out = formatCountdown(ms);
        expect(out.length).toBeGreaterThan(0);
        if (ms >= 86_400_000) expect(out).toMatch(/^\d+d \d+h$/);
        else if (ms >= 3_600_000) expect(out).toMatch(/^\d+h \d+m$/);
        else if (ms >= 60_000) expect(out).toMatch(/^\d+m \d+s$/);
        else expect(out).toMatch(/^\d+s$/);
      }),
    );
  });

  it("creation is clean", () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), keyArb, timeArb, (recipient, text, intervalKey, now) => {
        const m = createMessage({ recipient, text, intervalKey }, now);
        expect(m.status).toBe("kept");
        expect(m.releasedAt).toBeNull();
        expect(m.createdAt).toBe(now);
        expect(m.lastCheckInAt).toBe(now);
      }),
    );
  });
});
