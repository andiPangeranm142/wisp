import { useState } from "react";
import { INTERVALS, formatCountdown, timeUntilRelease } from "../lib/legacy";
import type { WispMessage } from "../lib/legacy";

interface MessageCardProps {
  message: WispMessage;
  now: number;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MessageCard({ message, now }: MessageCardProps) {
  const [copyHint, setCopyHint] = useState("");
  const released = message.status === "released";
  const intervalLabel =
    INTERVALS.find((option) => option.key === message.intervalKey)?.label ??
    message.intervalKey;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopyHint("Copied.");
    } catch {
      setCopyHint("Copy it by hand.");
    }
  }

  return (
    <article className={released ? "message-card released" : "message-card"}>
      <h3>For {message.recipient}</h3>
      <p className="message-text">{message.text}</p>
      {released ? (
        <>
          <p className="released-meta">
            Delivered from beyond
            {message.releasedAt !== null &&
              ` on ${formatDate(message.releasedAt)}`}
            .
          </p>
          <button type="button" className="button-ghost" onClick={handleCopy}>
            Copy the message
          </button>
          {copyHint !== "" && <p role="status">{copyHint}</p>}
        </>
      ) : (
        <p className="countdown">
          Releases in {formatCountdown(timeUntilRelease(message, now))} after{" "}
          {intervalLabel} of quiet.
        </p>
      )}
    </article>
  );
}
