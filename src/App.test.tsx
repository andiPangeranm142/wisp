import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function createLight(recipient = "Mama", text = "I love you.") {
  fireEvent.change(screen.getByLabelText("Who is it for?"), {
    target: { value: recipient },
  });
  fireEvent.change(screen.getByLabelText("Your message"), {
    target: { value: text },
  });
  fireEvent.change(screen.getByLabelText("If I go quiet for..."), {
    target: { value: "demo-30s" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Light the wisp" }));
}

describe("App", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows the empty state", () => {
    render(<App />);
    expect(
      screen.getByText("No lights kept yet. Light your first wisp below."),
    ).toBeInTheDocument();
    expect(screen.getByText("Nothing is waiting yet.")).toBeInTheDocument();
    expect(screen.getByText("No light has gone out yet.")).toBeInTheDocument();
  });

  it("creates a kept light through the form", () => {
    render(<App />);
    createLight();
    expect(screen.getByText("For Mama")).toBeInTheDocument();
    expect(screen.getByText("I love you.")).toBeInTheDocument();
    expect(screen.getByText(/Releases in/)).toBeInTheDocument();
    expect(screen.getByText(/Your light burns until/)).toBeInTheDocument();
  });

  it("shows validation errors for an empty form", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Light the wisp" }));
    expect(screen.getByText("Tell us who this light is for.")).toBeInTheDocument();
    expect(screen.getByText("Write the message first.")).toBeInTheDocument();
  });

  it("keeps the light when the author checks in before the interval ends", () => {
    render(<App />);
    createLight();
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    fireEvent.click(screen.getByRole("button", { name: "I am still here" }));
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(screen.getByText("For Mama")).toBeInTheDocument();
    expect(screen.getByText(/Releases in/)).toBeInTheDocument();
    expect(screen.queryByText(/Delivered from beyond on/)).not.toBeInTheDocument();
  });

  it("releases the light after the demo interval passes", () => {
    render(<App />);
    createLight();
    act(() => {
      vi.advanceTimersByTime(31_000);
    });
    expect(screen.getByText(/Delivered from beyond on/)).toBeInTheDocument();
    expect(screen.getByText("No lights kept yet. Light your first wisp below.")).toBeInTheDocument();
  });

  it("copies a released message", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<App />);
    createLight();
    act(() => {
      vi.advanceTimersByTime(31_000);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy the message" }));
    });
    expect(writeText).toHaveBeenCalledWith("I love you.");
    expect(screen.getByText("Copied.")).toBeInTheDocument();
  });
});
