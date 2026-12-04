# Wisp: requirements

Wisp is a client-side single-page app for the Kiroween 2026 Costume Contest.
A person writes a message for someone they love, checks in to show they are
still here, and if they go quiet past the time they chose, the message is
released to that person. All data stays in the browser (localStorage). There
is no server, no account, and no data leaves the device.

## Glossary

- Kept light: a message that is still waiting. Its author has not gone quiet
  past the chosen interval.
- Released light: a message whose author went quiet past the chosen interval.
  It is shown as delivered from beyond.
- Check-in: the author presses "I am still here". It resets the quiet clock
  for every kept light.
- Quiet interval: the time the author chooses per message. Options: 30
  seconds (demo), 1 day, 3 days, 7 days, 30 days.

## Requirements

### R1: Create a light

- WHEN the author fills in a recipient, a message, and a quiet interval and
  submits the form, THE APP SHALL create a kept light with status kept,
  createdAt equal to now, lastCheckInAt equal to now, and releasedAt null.
- WHEN the recipient is empty or only whitespace, THE APP SHALL refuse the
  submit and show "Tell us who this light is for."
- WHEN the message is empty or only whitespace, THE APP SHALL refuse the
  submit and show "Write the message first."
- WHEN the recipient is longer than 80 characters, THE APP SHALL refuse the
  submit and show "Keep the name under 80 characters."
- WHEN the message is longer than 500 characters, THE APP SHALL refuse the
  submit and show "Keep the message under 500 characters."
- WHEN the interval is not one of the five offered options, THE APP SHALL
  refuse the submit and show "Pick how long the light waits."

### R2: Check in

- WHEN the author presses "I am still here", THE APP SHALL set lastCheckInAt
  to now for every kept light and leave released lights untouched.
- WHEN there are no kept lights, THE APP SHALL still accept the check-in and
  show "Your light is burning." (The button is never disabled by emptiness.)

### R3: Release

- WHEN the current time passes lastCheckInAt plus the quiet interval for a
  kept light, THE APP SHALL change its status to released and set releasedAt
  to the time it was noticed.
- WHEN a light is already released, THE APP SHALL never change it again, even
  if more time passes.
- THE APP SHALL re-evaluate release at least once per second while it is open.

### R4: Countdowns

- THE APP SHALL show, for each kept light, the time remaining until release.
- THE APP SHALL show, at the top, the nearest release time across all kept
  lights as a date and time, or "No lights kept yet." when there are none.
- Time remaining SHALL be formatted as whole days and hours when at least one
  day remains ("6d 23h"), hours and minutes when at least one hour remains
  ("23h 59m"), minutes and seconds when at least one minute remains
  ("59m 12s"), and seconds otherwise ("29s"). Zero or negative remaining time
  SHALL format as "0s".

### R5: Lists and copying

- THE APP SHALL list kept lights and released lights in separate sections,
  newest first within each section.
- WHEN a released light is shown, THE APP SHALL offer a Copy button that
  copies its message text to the clipboard and announces "Copied.".
- WHEN the clipboard write fails, THE APP SHALL fall back to selecting the
  text and show "Copy it by hand.".

### R6: Persistence

- THE APP SHALL load saved lights from localStorage on start and save them
  whenever they change.
- WHEN the stored data is missing, malformed, or not an array, THE APP SHALL
  start with an empty list instead of crashing.
- WHEN localStorage is unavailable (for example private mode), THE APP SHALL
  keep working in memory for the session.

### R7: Demo tools

- THE APP SHALL offer a clearly labelled demo control "Simulate a missed
  check-in" that moves the oldest kept light's lastCheckInAt far enough into
  the past that it releases on the next evaluation.
- WHEN there is no kept light, THE APP SHALL disable that control.
- THE APP SHALL offer a "Reset demo" control that deletes every light after
  the author confirms with the browser confirm dialog.

### R8: Presentation and access

- All visible text SHALL be English, natural, and free of em-dashes.
- The page SHALL work at 360px width without horizontal scrolling.
- Interactive elements SHALL be keyboard reachable with a visible focus
  outline.
- State changes that matter (a light released, a message copied, a check-in
  done) SHALL be announced through a live region.
