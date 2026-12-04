import { useState } from "react";
import type { FormEvent } from "react";
import { INTERVALS, validateNewMessage } from "../lib/legacy";
import type { IntervalKey, NewMessageInput } from "../lib/legacy";

interface CreateFormProps {
  onCreate: (input: NewMessageInput) => void;
}

export default function CreateForm({ onCreate }: CreateFormProps) {
  const [recipient, setRecipient] = useState("");
  const [text, setText] = useState("");
  const [intervalKey, setIntervalKey] = useState<IntervalKey>("7d");
  const [errors, setErrors] = useState<string[]>([]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: NewMessageInput = { recipient, text, intervalKey };
    const found = validateNewMessage(input);
    setErrors(found);
    if (found.length > 0) return;
    onCreate(input);
    setRecipient("");
    setText("");
    setIntervalKey("7d");
    setErrors([]);
  }

  return (
    <form className="create-form" onSubmit={handleSubmit} noValidate>
      <h2>Light a wisp</h2>
      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <label htmlFor="wisp-recipient">Who is it for?</label>
      <input
        id="wisp-recipient"
        type="text"
        value={recipient}
        maxLength={80}
        onChange={(event) => setRecipient(event.target.value)}
        placeholder="Mama, or the name they will know"
      />
      <label htmlFor="wisp-message">Your message</label>
      <textarea
        id="wisp-message"
        value={text}
        maxLength={500}
        rows={4}
        onChange={(event) => setText(event.target.value)}
        placeholder="The words you want them to hear"
      />
      <p className="char-count">{text.length} / 500</p>
      <label htmlFor="wisp-interval">If I go quiet for...</label>
      <select
        id="wisp-interval"
        value={intervalKey}
        onChange={(event) => setIntervalKey(event.target.value as IntervalKey)}
      >
        {INTERVALS.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
      <button type="submit" className="button-primary">
        Light the wisp
      </button>
    </form>
  );
}
