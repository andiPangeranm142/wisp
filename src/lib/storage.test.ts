import { describe, expect, it } from "vitest";
import { loadMessages, saveMessages } from "./storage";
import type { WispMessage } from "./legacy";

function sampleMessage(overrides: Partial<WispMessage> = {}): WispMessage {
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

describe("storage", () => {
  it("round trips messages through localStorage", () => {
    window.localStorage.clear();
    const messages = [sampleMessage()];
    saveMessages(messages);
    expect(loadMessages()).toEqual(messages);
  });

  it("returns an empty list for malformed stored data", () => {
    window.localStorage.clear();
    window.localStorage.setItem("wisp.messages.v1", "{not json");
    expect(loadMessages()).toEqual([]);
    window.localStorage.setItem("wisp.messages.v1", JSON.stringify({ not: "an array" }));
    expect(loadMessages()).toEqual([]);
  });

  it("drops stored entries that are not well formed messages", () => {
    window.localStorage.clear();
    const stored = [sampleMessage(), { id: "broken" }, "a string", null];
    window.localStorage.setItem("wisp.messages.v1", JSON.stringify(stored));
    expect(loadMessages()).toEqual([sampleMessage()]);
  });
});
