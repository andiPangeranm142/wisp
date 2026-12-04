import { useEffect, useMemo, useRef, useState } from "react";
import CreateForm from "./components/CreateForm";
import MessageCard from "./components/MessageCard";
import {
  checkInAll,
  createMessage,
  intervalMs,
  nextReleaseAt,
  releaseDue,
} from "./lib/legacy";
import type { NewMessageInput, WispMessage } from "./lib/legacy";
import { loadMessages, saveMessages } from "./lib/storage";

function formatDateTime(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function App() {
  const [messages, setMessages] = useState<WispMessage[]>(() => loadMessages());
  const [now, setNow] = useState<number>(() => Date.now());
  const [announcement, setAnnouncement] = useState("");
  const savedRef = useRef("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const visible = useMemo(() => releaseDue(messages, now), [messages, now]);

  useEffect(() => {
    const serialized = JSON.stringify(visible);
    if (serialized === savedRef.current) return;
    savedRef.current = serialized;
    saveMessages(visible);
    setMessages(visible);
  }, [visible]);

  const releasedCount = visible.filter((m) => m.status === "released").length;
  const prevReleasedRef = useRef(releasedCount);
  useEffect(() => {
    if (releasedCount > prevReleasedRef.current) {
      setAnnouncement("A light was delivered from beyond.");
    }
    prevReleasedRef.current = releasedCount;
  }, [releasedCount]);

  function handleCreate(input: NewMessageInput) {
    const created = createMessage(input, Date.now());
    setMessages((prev) => [...prev, created]);
    setAnnouncement(`A wisp is lit for ${input.recipient}.`);
  }

  function handleCheckIn() {
    setMessages((prev) => checkInAll(prev, Date.now()));
    setAnnouncement("Your light is burning.");
  }

  function handleSimulate() {
    setMessages((prev) => {
      const kept = prev
        .filter((m) => m.status === "kept")
        .sort((a, b) => a.createdAt - b.createdAt);
      if (kept.length === 0) return prev;
      const oldest = kept[0];
      const at = Date.now();
      return prev.map((m) =>
        m.id === oldest.id
          ? { ...m, lastCheckInAt: at - intervalMs(m.intervalKey) - 1000 }
          : m,
      );
    });
    setAnnouncement("A missed check-in was simulated. Watch the light go out.");
  }

  function handleReset() {
    if (!window.confirm("Delete every light? This cannot be undone.")) return;
    setMessages([]);
    setAnnouncement("All lights are out.");
  }

  const kept = [...visible.filter((m) => m.status === "kept")].sort(
    (a, b) => b.createdAt - a.createdAt,
  );
  const released = [...visible.filter((m) => m.status === "released")].sort(
    (a, b) => b.createdAt - a.createdAt,
  );
  const next = nextReleaseAt(visible);

  return (
    <main className="app">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
      <header className="hero">
        <div className="wisp" aria-hidden="true">
          <span className="wisp-glow" />
        </div>
        <h1>Wisp</h1>
        <p className="tagline">Leave a light behind.</p>
        <p className="intro">
          Write a message for someone you love. Check in to show you are still
          here. If you go quiet past the time you chose, your light reaches
          them.
        </p>
      </header>

      <section className="checkin" aria-label="Check in">
        <button type="button" className="button-primary" onClick={handleCheckIn}>
          I am still here
        </button>
        <p>
          {next !== null
            ? `Your light burns until ${formatDateTime(next)}.`
            : "No lights kept yet. Light your first wisp below."}
        </p>
      </section>

      <CreateForm onCreate={handleCreate} />

      <section aria-label="Kept lights">
        <h2>Kept lights</h2>
        {kept.length === 0 ? (
          <p className="empty">Nothing is waiting yet.</p>
        ) : (
          kept.map((message) => (
            <MessageCard key={message.id} message={message} now={now} />
          ))
        )}
      </section>

      <section aria-label="Delivered lights">
        <h2>Delivered from beyond</h2>
        {released.length === 0 ? (
          <p className="empty">No light has gone out yet.</p>
        ) : (
          released.map((message) => (
            <MessageCard key={message.id} message={message} now={now} />
          ))
        )}
      </section>

      <section className="demo" aria-label="Demo tools">
        <h2>Demo tools</h2>
        <p>
          These only affect this demo. Nothing here sends a message to anyone.
        </p>
        <div className="demo-buttons">
          <button
            type="button"
            className="button-ghost"
            onClick={handleSimulate}
            disabled={kept.length === 0}
          >
            Simulate a missed check-in
          </button>
          <button type="button" className="button-ghost" onClick={handleReset}>
            Reset demo
          </button>
        </div>
      </section>

      <footer>
        <p>
          Your messages never leave this device. Wisp stores them only in your
          browser. Wisp is a personal keepsake, not a medical or legal
          instrument.
        </p>
      </footer>
    </main>
  );
}
