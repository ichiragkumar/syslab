# Database routing walkthrough

The landing example adapts the cursorless sequence in the installed Stageshow 1.1.1 payout-flow example. The stage uses only the MIT playback subset, with recorder installation omitted. The diagram is shared with the real playground. No numbers in this illustration represent performance measurements.

The story follows customer 41 to shard 1. After that shard fails, customer 42 can still reach shard 2. The final frame shows recovery. Replay restarts the demonstration. The compact stage uses a shorter aspect ratio and permits a two-line caption. Reduced motion holds the recovery poster.

The reference compiled in a temporary directory. The sandbox denied a loopback listener and Chrome could not launch using either installed Chrome or the Playwright headless shell. Gold still, contact sheets, keyboard interactions, visual review, and gate checks remain BLOCKED. On a machine that can launch Chromium, run the skill’s scripts/film.mjs against the landing route at both widths with the API running. Review the result in both themes and inspect the static reduced-motion poster.

```sh
node scripts/film.mjs http://localhost:3000 --gate --width 1440 --every 750 --count 16 --out wide.png
node scripts/film.mjs http://localhost:3000 --gate --width 390 --every 750 --count 16 --out compact.png
node scripts/film.mjs http://localhost:3000 --still --reduced --out poster.png
```
