# Docs

Architecture decisions and project notes for Music Mind.

## Contributing

- [Contributing guide](../CONTRIBUTING.md) — local setup, smoke checks, pull requests (humans)
- [Agent notes](../AGENTS.md) — repo map, non-negotiables, verify checklist (AI coding agents)
- [README](../README.md) — features, develop, deploy, iPad install

## Architecture Decision Records

- [0001 – MVP practice architecture](adr/0001-mvp-practice-architecture.md) — Wild Idea Zone SPA; Feedback wait-for-me; MusicXML + OSMD; Web MIDI desktop + Capacitor CoreMIDI on iPad; key-light probe with on-screen keyboard fallback
- [0002 – Listen dual-channel key lights](adr/0002-listen-dual-channel-lights.md) — Listen drives Williams LEDs via Note On on staff-mapped treble/bass channels; click-to-cycle colors on the on-screen keyboard
- [0003 – Listen play/pause from practice](adr/0003-listen-play-pause-from-practice.md) — Dual cursors; Play/Pause remaining from practice index; score click seeks Listen or practice
- [0004 – Piano edge keys as app controls](adr/0004-piano-control-keys.md) — Toggleable control map on extreme keys; practice reset/step; Listen play-pause / next-10 / stop
- [0005 – MuseTrainer remote library](adr/0005-musetrainer-remote-library.md) — Browse/load MuseTrainer public-domain `.mxl` over the network (README catalog + GitHub Pages); keep bundled Quick start samples
- [0006 – Timed mini-games / Falling Lights](adr/0006-timed-falling-lights.md) — Separate timed lifecycle from Feedback; performance clock + MIDI timestamp offset; Falling Lights L/R fixed-key stage
- [0007 – Arabesque remote library](adr/0007-arabesque-remote-library.md) — Second remote catalog via Arabesque `scores.json` + `arabesque.app/scores/`; merged with MuseTrainer in one Remote library UI
- [0008 – Echo Ghost](adr/0008-echo-ghost.md) — Listen→echo mini-game; generated C4–B4 phrases; pitch-order grading (extends 0006)
- [0009 – Balloon Pop](adr/0009-balloon-pop.md) — Sky-pop mini-game; Easy/Medium/Hard; note/chord balloons; presence-window grading + hit SFX (extends 0006)
- [0010 – Listen player-piano MIDI](adr/0010-listen-player-piano-midi.md) — Speaker toggle sends timed MIDI Note On/Off so the piano sounds Listen; mute Web Audio; separate from key lights
- [0011 – Sheet music Write mode](adr/0011-sheet-music-write-mode.md) — Editable WriteDocument + OSMD; step/live entry; Simple/lyrics/Advanced UI; song-form templates; IndexedDB drafts; Listen + Open in Practice
- [0012 – Free Practice mode](adr/0012-free-practice-mode.md) — Genre scales/riffs as melodic helpers; Free scale map + Guided call-and-response; diatonic chords, live intervals, circle of fifths; Williams + on-screen lights
- [0013 – Home and Library pages](adr/0013-home-and-library-pages.md) — Dedicated `home` landing with particle wordmark; Library holds score browse/load; Games/Free Practice/Write mode group; Settings gear
- [0014 – Multi-piano Bluetooth MIDI](adr/0014-multi-piano-bluetooth-midi.md) — Williams + Roland FP-60X; safe I/O pairing; light emission gated by family; top-bar connection indicator
- [0015 – Write riff clip tray](adr/0015-write-riff-clip-tray.md) — Hybrid rolling buffer + clip tray in Write; velocity + pedal retained; insert into score; optional Free Practice user riffs (extends 0011 / 0012)
- [0016 – Write UX declutter](adr/0016-write-ux-declutter.md) — Score-first Write chrome; no empty form panel; opt-in riff tray; File menu for secondary actions (extends 0011 / 0015)
- [0017 – Write note multi-select](adr/0017-write-note-multi-select.md) — Click/Shift/Ctrl·Cmd selection on OSMD; highlight; delete / transpose / duration on the selection (extends 0011 / 0016)
- [0018 – Private Access-gated personal scores](adr/0018-private-access-scores.md) — KV + path-scoped Cloudflare Access + Worker email allowlist; Personal library UI; Quick start stays public-domain only
- [0019 – Library grid and recent scores](adr/0019-library-grid-and-recent.md) — Collapsible Quick start; 4-column catalog grid with search, source, and sort; local recent list (extends 0013)
- [0020 – Stuck-note flash + hand-split hint popover](adr/0020-stuck-note-hints.md) — 4s dwell (or Show hint / 3 wrong) flashes Williams LEDs and shows bass/treble note names; practice listen-bar key-lights toggle (extends 0001)
- [0021 – Holiday curated collection](adr/0021-holiday-curated-collection.md) — Library Holiday disclosure; static remote MuseTrainer + Easy-Piano-Note-System Christmas `.mxl` list; NextScore left as manual Open file (CORS) (extends 0005 / 0007 / 0019)
- [0022 – Client URL routes for app modes](adr/0022-url-mode-routes.md) — BrowserRouter pathnames for home / library / practice / write / free-practice / games (+ subgames); supersedes no-router choice in 0013
- [0023 – Score-driven Falling Lights](adr/0023-score-driven-falling-lights.md) — Practice handoff to piano-roll Falling Lights from LoadedScore; generated C3/C5 mode kept for Games hub (extends 0006)
- [0024 – Falling Lights bar stage](adr/0024-falling-lights-bar-stage.md) — Synthesia-style duration bars + in-canvas keyboard; visual-only duration (extends 0006 / 0023)

