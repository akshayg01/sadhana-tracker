# Reminder audio

These clips are the selectable reminder tones. The catalog (id → file → label)
lives in `src/lib/reminders.ts` (`SOUNDS`). To add a tone: drop an mp3 here with a
clean web-safe name (lowercase, hyphens, no spaces) and add an entry to `SOUNDS`.

Current clips:

- `prabhupada-message.mp3` — Srila Prabhupada, a message (default)
- `prahlad-hare-krishna.mp3`
- `govinda-hare-krishna.mp3`
- `jai-jagannath.mp3`
- `chant-chant-chant-1.mp3`, `chant-chant-chant-2.mp3`
- `nokia-hare-krishna.mp3`
- `rat-race-1.mp3`, `rat-race-2.mp3`

Keep clips short and reasonably small so they load instantly and get cached by the
service worker. Please ensure you have the right to distribute any recording here.
