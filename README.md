# Approve Many. Advance Two. Decide Together.

A narrated, self-playing HTML slide explainer making the case for **approval voting with a top-two runoff** — built as a lightweight prototype of a format: narrated slide decks that play in the browser, with no video file and no server.

The whole published site is about **6 MB**.

## Live site

**https://shonczinner.github.io/approval-runoff-slide/**

That URL opens the **automated viewer**: press **Play narration** and the slides advance in sync with the voice. An optional 44-second tie-rule appendix can be toggled on or off.

## What is in this repo

Only the minimal static build is tracked:

| Path | What it is |
|---|---|
| `docs/` | The complete GitHub Pages site. Nothing else is needed to host it. |
| `docs/index.html` | Opens the viewer. |
| `docs/viewer/` | Automated slide + narration player: play/pause, draggable timeline, selectable slide text, transcript drawer with the original script, slide dots, appendix toggle, mute, fullscreen, auto-hiding controls. |
| `docs/slides/` | The live 16:9 slide deck (9 main slides + optional tie-rule appendix). |
| `docs/audio/` | Audio-only page with players and timing sheet, plus the three MP3 tracks and `timing.json`. |
| `docs/assets/fonts/` | Bundled Space Grotesk and Inter web fonts with their licenses. |
| `docs/.nojekyll` | Tells GitHub Pages to serve the folder as-is. |

Local working files — WAV masters, per-slide audio segments, preview renders, build scripts, the working-notes server, and the detailed production plan — are intentionally left out of version control. The public build has no working-notes UI and makes no API calls.

## The cut

| Track | Length | Notes |
|---|---:|---|
| Main explainer | **5:14** | 9 slides, 741 words |
| Optional appendix | **0:44** | 109 words; proposed tie-handling rule, not St. Louis law |
| Main + appendix | **5:59** | Combined track used when the appendix toggle is on |

Audio is **64 kbps mono MP3, 24 kHz**, encoded from loudness-normalized masters at roughly −16 LUFS. The raw Edge TTS narration source is already 24 kHz mono; downmixing to mono and lowering the bitrate cuts the three published tracks from about 17 MB to about 5.7 MB with no meaningful loss for speech.

Voice: stock Microsoft neural voice `en-US-AndrewMultilingualNeural` via Edge TTS at natural rate (`+0%`), generated per slide and timed with `docs/audio/timing.json`. If you republish or use this commercially, check Microsoft's terms for the Edge read-aloud voice service.

## Viewer controls

| Input | Action |
|---|---|
| `Space` / `K` | Play or pause |
| `←` / `→` | Skip back or forward 5 seconds |
| `A` | Toggle the optional appendix |
| `T` | Open or close the transcript (`Esc` closes it) |
| `R` | Restart from 0:00 |
| `M` | Mute or unmute |
| `F` | Enter or exit fullscreen |
| `H` | Hide or show the transport bar |
| Timeline | Drag or click to seek; with it focused, arrows seek 5s, `Home`/`End` jump to the ends |

The transport bar fades after a couple of seconds while playing; move the pointer to bring it back.

Keyboard shortcuts work whenever focus is on the viewer rather than inside the slide frame. Clicking into a slide gives it focus so you can highlight and copy text; the transport bar, timeline, dots, and buttons keep working normally, or click any control to return to keyboard shortcuts.

**Transcript:** open it with the **Transcript** button (or `View transcript` on the start screen). It shows the narration exactly as written — `Tishaura Jones`, not pronunciation respellings — with selectable text and slide headings that jump to that section. The optional appendix is included.

## Hosting on GitHub Pages

The static site is served from `docs/` on `main` (Settings → Pages → Deploy from a branch → `main` / `/docs`). No build step, GitHub Action, API key, or server is required at runtime, and relative links work under the `/approval-runoff-slide/` project path.

To update the live demo, rebuild `docs/` locally, commit it, and push to `main`:

```bash
uv run --with imageio-ffmpeg python tools/build_site.py
git add docs README.md .gitignore
git commit -m "Update static site"
git push
```

## Notes on the prototype

- The slides are regular HTML/CSS text, not images: highlight and copy text directly inside the viewer. Must-use text selection takes priority over click/keyboard navigation inside the slide frame; moving between slides and playback stay on the viewer HUD and controls, with the selectable transcript as a full-script view.
- The slides, narration text, timings, and audio are all data-driven at playback time via `docs/audio/timing.json`; the viewer itself is generic enough to become the player for future generated decks.
- The example on slide 5 is illustrative, not polling data. Slide 4 uses the real 2021 St. Louis mayoral election under approval voting; the appendix is a proposal and is labeled as not being St. Louis law.
- Seeking uses static file byte-range requests, which GitHub Pages supports.
- Pre-rendered audio is deliberate: it keeps one consistent narrator and deterministic timing on every browser, for about the same size as a single photo.
