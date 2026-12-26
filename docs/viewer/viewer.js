/* Automated slide + narration viewer
 * Plays the finished voiceover as the clock and keeps slides/index.html in sync.
 * No build step and no dependencies. Data comes from ../audio/timing.json.
 */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const audio = $("audio");
  const deckFrame = $("deck");
  const startOverlay = $("startOverlay");
  const startBtn = $("startBtn");
  const startBtnLabel = $("startBtnLabel");
  const playBtn = $("playBtn");
  const muteBtn = $("muteBtn");
  const fsBtn = $("fsBtn");
  const seek = $("seek");
  const seekFill = $("seekFill");
  const ticks = $("ticks");
  const dots = $("dots");
  const curTime = $("curTime");
  const totalTime = $("totalTime");
  const slideCounter = $("slideCounter");
  const slideName = $("slideName");
  const appendixToggle = $("appendixToggle");
  const transcriptBtn = $("transcriptBtn");
  const startTranscriptBtn = $("startTranscriptBtn");
  const transcriptPanel = $("transcriptPanel");
  const transcriptList = $("transcriptList");
  const transcriptClose = $("transcriptClose");
  const factMain = $("factMain");
  const errorPanel = $("errorPanel");
  const errorText = $("errorText");

  const IDLE_MS = 2800;
  const SLIDE_EPSILON = 0.025; // keep a dot click on a cutover from landing on the previous slide

  const state = {
    timing: null,
    entries: [],
    total: 0,
    appendix: false,
    activeSlide: null,
    activeIndex: -1,
    deckReady: false,
    deckError: false,
    audioReady: false,
    ready: false,
    started: false,
    switching: false,
    switchSeq: 0,
    scrubbing: false,
    lastPaint: -1,
    errorShown: false,
    transcriptOpen: false,
    transcriptOpener: null,
    idleTimer: 0
  };

  const painted = {
    timeText: "",
    totalText: "",
    fill: -1,
    counter: "",
    name: "",
    valueText: ""
  };

  /* ── Small helpers ─────────────────────────────────────────────────── */

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatClock(seconds) {
    // Round to the nearest second so the viewer's clocks match the startClock /
    // endClock values in audio/timing.json exactly.
    const whole = Math.max(0, Math.round(Number(seconds) || 0));
    return `${Math.floor(whole / 60)}:${pad2(whole % 60)}`;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function currentTime() {
    if (!state.timing) return 0;
    if (audio.ended) return state.total;
    const value = Number(audio.currentTime);
    if (!Number.isFinite(value)) return 0;
    return clamp(value, 0, state.total);
  }

  function showError(message) {
    if (state.errorShown) return;
    state.errorShown = true;
    audio.pause();
    body.classList.remove("is-loading", "idle");
    body.classList.add("is-error");
    errorText.textContent = message;
    errorPanel.hidden = false;
    startBtn.disabled = true;
  }

  function clearError() {
    state.errorShown = false;
    errorPanel.hidden = true;
    body.classList.remove("is-error");
  }

  /* ── Timeline model ────────────────────────────────────────────────── */

  function deriveEntries(withAppendix) {
    const t = state.timing;
    const main = t.main.slides.map((slide) => ({
      slide: slide.slide,
      title: slide.title,
      start: slide.start,
      end: slide.end,
      clockStart: slide.startClock,
      clockEnd: slide.endClock,
      isAppendix: false
    }));

    if (!withAppendix) return main;

    // The combined track holds the last main slide through the 1.0s gap before
    // the appendix starts, so the appendix clock governs the slide 9 cutover.
    main[main.length - 1] = { ...main[main.length - 1], end: t.full.appendixStart };
    return [
      ...main,
      {
        slide: 10,
        title: t.appendix.detail.title,
        start: t.full.appendixStart,
        end: t.full.runtimeSeconds,
        clockStart: t.full.appendixStartClock,
        clockEnd: formatClock(t.full.runtimeSeconds),
        isAppendix: true
      }
    ];
  }

  function sourcePath(withAppendix) {
    const relative = withAppendix ? state.timing.full.fileMp3 : state.timing.main.fileMp3;
    return `../${relative}`;
  }

  function activeIndexFor(time) {
    let index = 0;
    for (let i = 0; i < state.entries.length; i += 1) {
      if (time + SLIDE_EPSILON >= state.entries[i].start) index = i;
      else break;
    }
    return index;
  }

  function rebuildTimeline(withAppendix) {
    state.appendix = Boolean(withAppendix);
    state.entries = deriveEntries(state.appendix);
    state.total = state.appendix ? state.timing.full.runtimeSeconds : state.timing.main.runtimeSeconds;

    seek.max = String(state.total);
    appendixToggle.checked = state.appendix;
    totalTime.textContent = formatClock(state.total);
    factMain.textContent = formatClock(state.total);

    painted.timeText = "";
    painted.totalText = formatClock(state.total);
    painted.fill = -1;
    painted.counter = "";
    painted.name = "";
    painted.valueText = "";
    state.activeIndex = -1;
    state.lastPaint = -1;

    renderDots();
    renderTicks();
  }

  function renderDots() {
    dots.textContent = "";
    state.entries.forEach((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `dot${entry.isAppendix ? " appendix" : ""}`;
      button.dataset.index = String(index);
      button.setAttribute(
        "aria-label",
        `Jump to slide ${entry.slide}: ${entry.title}${entry.isAppendix ? " (optional appendix)" : ""}`
      );
      button.title = `${pad2(entry.slide)} · ${entry.title} · ${entry.clockStart}`;
      button.addEventListener("click", () => {
        if (!state.timing || state.switching) return;
        seekTo(entry.start);
        button.blur();
        wake();
      });
      dots.appendChild(button);
    });
  }

  function renderTicks() {
    ticks.textContent = "";
    state.entries.forEach((entry, index) => {
      if (index === 0) return;
      const pct = (entry.start / state.total) * 100;
      if (pct <= 0.5 || pct >= 99.5) return;
      const tick = document.createElement("i");
      tick.className = "tick";
      tick.style.left = `${pct.toFixed(4)}%`;
      ticks.appendChild(tick);
    });
  }

  /* ── Transcript ────────────────────────────────────────────────────── */

  function buildTranscript() {
    const t = state.timing;
    if (!t) return;
    transcriptList.textContent = "";

    const items = t.main.slides.map((slide) => ({
      slide: slide.slide,
      title: slide.title,
      text: slide.text,
      start: slide.start,
      timeLabel: `${slide.startClock}–${slide.endClock}`,
      isAppendix: false
    }));
    const appendix = t.appendix.detail;
    items.push({
      slide: 10,
      title: appendix.title,
      text: appendix.text,
      start: t.full.appendixStart,
      timeLabel: `OPTIONAL · ${appendix.startClock}–${appendix.endClock}`,
      isAppendix: true
    });

    items.forEach((item) => {
      const entry = document.createElement("article");
      entry.className = `transcript-entry${item.isAppendix ? " appendix" : ""}`;
      entry.dataset.slide = String(item.slide);

      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "transcript-jump";
      jump.title = "Jump to this section";

      const num = document.createElement("span");
      num.className = "transcript-num";
      num.textContent = item.isAppendix ? "APPENDIX" : pad2(item.slide);

      const title = document.createElement("span");
      title.className = "transcript-title";
      title.textContent = item.title;
      if (item.isAppendix) {
        const pill = document.createElement("span");
        pill.className = "transcript-pill";
        pill.textContent = "OPTIONAL";
        title.appendChild(pill);
      }

      const time = document.createElement("span");
      time.className = "transcript-time";
      time.textContent = item.timeLabel;

      jump.append(num, title, time);
      jump.addEventListener("click", () => {
        jumpToTranscriptSlide(item);
        jump.blur();
        wake();
      });

      const text = document.createElement("p");
      text.className = "transcript-text";
      text.textContent = item.text;

      entry.append(jump, text);
      transcriptList.appendChild(entry);
    });
  }

  function highlightTranscript(index) {
    transcriptList.querySelectorAll(".transcript-entry").forEach((entry, i) => {
      const active = i === index;
      entry.classList.toggle("active", active);
      if (active) entry.setAttribute("aria-current", "true");
      else entry.removeAttribute("aria-current");
    });
  }

  function jumpToTranscriptSlide(item) {
    if (!state.timing || state.switching) return;
    if (item.isAppendix && !state.appendix) {
      appendixToggle.checked = true;
      onAppendixToggle({
        time: item.start,
        resume: state.started && !audio.paused && !audio.ended
      });
    } else {
      seekTo(item.start);
    }
  }

  function setTranscript(open, opener = null) {
    if (!state.timing) return;
    const next = Boolean(open);
    if (next === state.transcriptOpen) {
      if (next) transcriptPanel.focus({ preventScroll: true });
      return;
    }

    state.transcriptOpen = next;
    if (next) {
      state.transcriptOpener = opener === startTranscriptBtn ? opener : null;
    }
    body.classList.toggle("transcript-open", next);
    transcriptPanel.setAttribute("aria-hidden", next ? "false" : "true");
    transcriptPanel.inert = !next;
    transcriptBtn.setAttribute("aria-expanded", next ? "true" : "false");
    transcriptBtn.setAttribute("aria-label", next ? "Hide transcript" : "View transcript");
    transcriptBtn.title = next ? "Hide transcript (T)" : "View transcript (T)";

    if (next) {
      highlightTranscript(state.activeIndex);
      transcriptPanel.focus({ preventScroll: true });
      const active = transcriptList.querySelector(".transcript-entry.active");
      if (active) active.scrollIntoView({ block: "nearest" });
      wake();
    } else {
      const restore = state.transcriptOpener;
      state.transcriptOpener = null;
      if (transcriptPanel.contains(document.activeElement) && document.activeElement.blur) {
        document.activeElement.blur();
      }
      if (restore && document.contains(restore) && !restore.closest("[inert]") && typeof restore.focus === "function") {
        restore.focus({ preventScroll: true });
      }
    }
  }

  function toggleTranscript(opener = null) {
    setTranscript(!state.transcriptOpen, opener);
  }

  /* ── Painting the current frame ────────────────────────────────────── */

  function setActiveSlide(index) {
    const entry = state.entries[index];
    if (!entry) return;
    state.activeIndex = index;

    dots.querySelectorAll(".dot").forEach((dot, i) => {
      dot.classList.toggle("active", i === index);
      dot.classList.toggle("done", i < index);
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });

    const counter = `${pad2(index + 1)} / ${pad2(state.entries.length)}`;
    if (painted.counter !== counter) {
      slideCounter.textContent = counter;
      painted.counter = counter;
    }
    if (painted.name !== entry.title) {
      slideName.textContent = entry.title;
      painted.name = entry.title;
    }

    highlightTranscript(index);

    if (state.activeSlide !== entry.slide) {
      state.activeSlide = entry.slide;
      syncDeckSlide(entry.slide);
    }
  }

  function syncDeckSlide(slideNumber) {
    let win;
    try {
      win = deckFrame.contentWindow;
      if (!win) return;
      if (win.deck && typeof win.deck.goTo === "function") {
        win.deck.goTo(slideNumber);
      } else {
        win.location.hash = String(slideNumber);
      }
    } catch (err) {
      /* deck not ready yet or opened from file://; onDeckLoad will catch up */
    }
  }

  function updateTimeUI(time, options = {}) {
    if (!state.timing || !state.entries.length) return;
    const t = clamp(time, 0, state.total);
    const total = state.total;

    const timeText = formatClock(t);
    if (painted.timeText !== timeText) {
      curTime.textContent = timeText;
      painted.timeText = timeText;
    }

    const pct = clamp((t / total) * 100, 0, 100);
    if (Math.abs(pct - painted.fill) > 0.002) {
      seekFill.style.width = `${pct.toFixed(3)}%`;
      painted.fill = pct;
    }

    if (!state.scrubbing && !options.skipSlider) {
      if (Math.abs(Number(seek.value) - t) > 0.012) seek.value = String(t);
    }

    const index = activeIndexFor(t);
    if (index !== state.activeIndex) setActiveSlide(index);

    if (options.forceAria !== false) {
      const entry = state.entries[index];
      const valueText = `${formatClock(t)} of ${formatClock(total)}, slide ${entry.slide}: ${entry.title}`;
      if (painted.valueText !== valueText) {
        seek.setAttribute("aria-valuetext", valueText);
        painted.valueText = valueText;
      }
    }
  }

  function updateFromAudio(force = false) {
    if (!state.timing || !state.entries.length || state.switching) return;
    const t = currentTime();
    if (!force && Math.abs(t - state.lastPaint) < 0.018) return;
    state.lastPaint = t;
    updateTimeUI(t);
  }

  function frame() {
    updateFromAudio(false);
    window.requestAnimationFrame(frame);
  }

  /* ── Playback & seeking ────────────────────────────────────────────── */

  function safePlay() {
    const attempt = audio.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch((err) => {
        if (err && err.name === "AbortError") return;
        showError("Playback could not start. Press play once more, or check that audio output is available.");
      });
    }
  }

  function markStarted() {
    if (state.started) return;
    state.started = true;
    body.classList.add("overlay-hidden", "started");
    startOverlay.setAttribute("aria-hidden", "true");
    startOverlay.inert = true;
  }

  function startViewing() {
    if (!state.ready || state.started) return;
    markStarted();
    // Normally playback starts at 0:00. If the visitor jumped via the transcript
    // while the start overlay was still up, continue from that chosen section.
    if (currentTime() < 0.05) {
      seekTo(0);
    } else {
      state.lastPaint = -1;
      updateFromAudio(true);
    }
    safePlay();
    wake();
  }

  function togglePlay() {
    if (!state.timing || state.switching) return;
    if (!state.started) {
      startViewing();
      return;
    }
    if (audio.paused || audio.ended) {
      if (audio.ended || currentTime() >= state.total - 0.05) seekTo(0);
      safePlay();
    } else {
      audio.pause();
    }
    wake();
  }

  function restart() {
    if (!state.timing || state.switching) return;
    if (!state.started) markStarted();
    body.classList.remove("ended");
    seekTo(0);
    safePlay();
    wake();
  }

  function seekTo(time) {
    if (!state.timing || state.switching) return;
    const target = clamp(Number(time) || 0, 0, state.total);
    if (audio.readyState >= 1) {
      try {
        audio.currentTime = target;
      } catch (err) {
        /* metadata not ready yet; the next frame will catch up */
      }
    }
    if (target < state.total - 0.03) body.classList.remove("ended");
    state.lastPaint = target;
    updateTimeUI(target, { forceAria: true });
  }

  function seekBy(delta) {
    if (!state.timing || state.switching) return;
    seekTo(currentTime() + delta);
    wake();
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    body.classList.toggle("muted", audio.muted);
    const label = audio.muted ? "Unmute narration" : "Mute narration";
    muteBtn.setAttribute("aria-label", label);
    muteBtn.title = audio.muted ? "Unmute (M)" : "Mute (M)";
    wake();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const request = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      if (request && typeof request.catch === "function") request.catch(() => {});
    } else if (document.exitFullscreen) {
      const exit = document.exitFullscreen();
      if (exit && typeof exit.catch === "function") exit.catch(() => {});
    }
  }

  function toggleUiHidden() {
    if (!state.started) return;
    const hidden = body.classList.toggle("ui-hidden");
    body.classList.remove("idle");
    window.clearTimeout(state.idleTimer);
    if (!hidden) wake();
  }

  function wake() {
    window.clearTimeout(state.idleTimer);
    body.classList.remove("idle");
    if (!state.started || audio.paused || audio.ended) return;
    if (body.classList.contains("ui-hidden")) return;
    state.idleTimer = window.setTimeout(() => {
      if (
        state.started &&
        !audio.paused &&
        !audio.ended &&
        !state.scrubbing &&
        !body.classList.contains("ui-hidden")
      ) {
        body.classList.add("idle");
      }
    }, IDLE_MS);
  }

  /* ── Audio source switching (main ↔ main + appendix) ───────────────── */

  function waitForMetadata() {
    return new Promise((resolve, reject) => {
      let timer = 0;
      const cleanup = () => {
        window.clearTimeout(timer);
        audio.removeEventListener("loadedmetadata", onReady);
        audio.removeEventListener("error", onError);
      };
      const onReady = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject(new Error("The narration audio could not be loaded."));
      };
      timer = window.setTimeout(() => {
        cleanup();
        reject(new Error("The narration audio is taking too long to load."));
      }, 9000);
      audio.addEventListener("loadedmetadata", onReady);
      audio.addEventListener("error", onError);
    });
  }

  async function loadAudioSource(withAppendix, time, resume) {
    const token = ++state.switchSeq;
    state.switching = true;
    audio.pause();
    // pause() does not emit a pause event when load() replaces the source in the
    // same task, so clear the transport state explicitly.
    body.classList.remove("playing", "ended", "idle");
    window.clearTimeout(state.idleTimer);
    appendixToggle.disabled = true;

    const metadata = waitForMetadata();
    audio.src = sourcePath(withAppendix);
    audio.load();

    try {
      await metadata;
    } catch (err) {
      if (token !== state.switchSeq) return false;
      state.switching = false;
      appendixToggle.disabled = false;
      showError(
        "The narration audio could not be loaded. Open the viewer through the local server (npm start) and check that audio/voiceover-main.mp3 and audio/voiceover-full.mp3 are present."
      );
      return false;
    }

    if (token !== state.switchSeq) return false;

    state.audioReady = true;
    rebuildTimeline(withAppendix);

    const target = clamp(Number(time) || 0, 0, state.total);
    try {
      audio.currentTime = target;
    } catch (err) {
      /* ignored; metadata is loaded so this should not happen */
    }

    state.switching = false;
    appendixToggle.disabled = false;
    revealReady();
    state.lastPaint = -1;
    if (!resume && target >= state.total - 0.05) body.classList.add("ended");
    updateFromAudio(true);
    wake();

    if (resume) {
      try {
        await audio.play();
      } catch (err) {
        if (!err || err.name !== "AbortError") {
          showError("Playback could not start. Press play once more, or check that audio output is available.");
        }
      }
    }
    return token === state.switchSeq;
  }

  function onAppendixToggle(options = {}) {
    if (!state.timing || state.switching) {
      appendixToggle.checked = state.appendix;
      return;
    }
    const want = appendixToggle.checked;
    if (want === state.appendix) return;

    const hasTarget = Number.isFinite(options.time);
    const t = hasTarget ? options.time : currentTime();
    const wasPlaying = state.started && !audio.paused && !audio.ended;
    let target = t;
    let resume = typeof options.resume === "boolean" ? options.resume : wasPlaying;

    // Leaving the appendix from inside it: stop at the end of the main cut.
    if (!want && t > state.timing.main.runtimeSeconds) {
      target = state.timing.main.runtimeSeconds;
      resume = false;
    }

    loadAudioSource(want, target, resume).then((ok) => {
      if (ok) wake();
    });
  }

  /* ── Deck frame ────────────────────────────────────────────────────── */

  function onDeckLoad() {
    try {
      const doc = deckFrame.contentDocument;
      if (!doc || !doc.body) throw new Error("Slide deck document unavailable");
      // The viewer owns all controls; keep the deck's own HUD and hotkeys out of the way.
      doc.body.classList.add("ui-hidden");
      // Pointer/keyboard activity inside the deck no longer reaches the parent
      // window, so forward wake-ups to keep the transport bar's auto-hide in sync.
      ["pointermove", "pointerdown", "touchstart", "wheel", "keydown"].forEach((type) => {
        doc.addEventListener(type, wake, { passive: true });
      });
      state.deckReady = true;
      state.activeSlide = null;
      if (state.timing && state.entries.length) {
        setActiveSlide(activeIndexFor(currentTime()));
        // setActiveSlide skips syncing if activeSlide was already nulled, so call explicitly.
        syncDeckSlide(state.entries[state.activeIndex].slide);
      }
      revealReady();
    } catch (err) {
      state.deckError = true;
      showError(
        "The viewer could not connect to the slide deck. Open it through the local server at http://localhost:4173/viewer/ rather than as a local file."
      );
    }
  }

  /* ── Ready state ───────────────────────────────────────────────────── */

  function revealReady() {
    if (state.ready) return;
    if (!state.timing || !state.deckReady || !state.audioReady) return;
    state.ready = true;
    body.classList.remove("is-loading");
    body.classList.add("is-ready");
    startBtn.disabled = false;
    startBtnLabel.textContent = "Play narration";
    startBtn.setAttribute("aria-label", `Play narration with slides (${formatClock(state.total)})`);
  }

  /* ── Wiring ────────────────────────────────────────────────────────── */

  function bindClick(element, handler) {
    element.addEventListener("click", () => {
      handler();
      if (element.blur) element.blur();
    });
  }

  bindClick(startBtn, startViewing);
  bindClick(playBtn, togglePlay);
  bindClick(muteBtn, toggleMute);
  bindClick(fsBtn, toggleFullscreen);
  bindClick(startTranscriptBtn, () => toggleTranscript(startTranscriptBtn));
  bindClick(transcriptClose, () => setTranscript(false));
  transcriptBtn.addEventListener("click", () => toggleTranscript(transcriptBtn));

  appendixToggle.addEventListener("change", onAppendixToggle);
  const appendixLabel = appendixToggle.closest("label");
  if (appendixLabel) {
    // Pointer clicks should hand the keyboard back to the global shortcuts.
    // Keyboard activation (detail === 0) keeps focus on the checkbox.
    appendixLabel.addEventListener("click", (event) => {
      if (event.detail > 0) appendixToggle.blur();
    });
  }

  seek.addEventListener("pointerdown", () => {
    state.scrubbing = true;
    wake();
  });
  seek.addEventListener("input", () => {
    if (!state.timing || state.switching) return;
    seekTo(Number(seek.value));
  });
  seek.addEventListener("change", () => {
    if (!state.scrubbing) {
      if (state.timing && !state.switching) seekTo(Number(seek.value));
    }
  });
  const endScrub = () => {
    if (!state.scrubbing) return;
    state.scrubbing = false;
    if (document.activeElement === seek) seek.blur();
    state.lastPaint = -1;
    updateFromAudio(true);
    wake();
  };
  seek.addEventListener("pointerup", endScrub);
  seek.addEventListener("pointercancel", endScrub);
  window.addEventListener("pointerup", endScrub);

  seek.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      seekBy(event.key === "ArrowLeft" ? -5 : 5);
    } else if (event.key === "Home") {
      event.preventDefault();
      seekTo(0);
      wake();
    } else if (event.key === "End") {
      event.preventDefault();
      seekTo(state.total);
      wake();
    } else if (event.key === " " || event.key === "k" || event.key === "K") {
      event.preventDefault();
      event.stopPropagation();
      togglePlay();
    }
  });

  window.addEventListener("pointermove", wake, { passive: true });
  window.addEventListener("pointerdown", wake, { passive: true });
  window.addEventListener("touchstart", wake, { passive: true });

  window.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    const key = event.key;

    // Transcript shortcuts work before playback starts and regardless of which
    // transcript control has focus.
    if (key === "Escape" && state.transcriptOpen) {
      event.preventDefault();
      setTranscript(false);
      return;
    }
    if ((key === "t" || key === "T") && state.timing) {
      event.preventDefault();
      toggleTranscript();
      return;
    }

    const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "button" || tag === "a" || tag === "textarea" || tag === "select") return;
    if (target && target.isContentEditable) return;

    if (!state.started) {
      if ((key === " " || key === "Enter") && state.ready) {
        event.preventDefault();
        startViewing();
      }
      return;
    }

    switch (key) {
      case " ":
      case "k":
      case "K":
        event.preventDefault();
        togglePlay();
        wake();
        break;
      case "ArrowLeft":
        event.preventDefault();
        seekBy(-5);
        break;
      case "ArrowRight":
        event.preventDefault();
        seekBy(5);
        break;
      case "r":
      case "R":
        event.preventDefault();
        restart();
        break;
      case "m":
      case "M":
        event.preventDefault();
        toggleMute();
        break;
      case "f":
      case "F":
        event.preventDefault();
        toggleFullscreen();
        break;
      case "h":
      case "H":
        event.preventDefault();
        toggleUiHidden();
        break;
      case "a":
      case "A":
        event.preventDefault();
        if (!appendixToggle.disabled) {
          appendixToggle.checked = !appendixToggle.checked;
          onAppendixToggle();
        }
        break;
      default:
        break;
    }
  });

  audio.addEventListener("loadedmetadata", () => {
    if (!state.switching) state.audioReady = true;
  });
  audio.addEventListener("error", () => {
    if (state.switching || !audio.error) return;
    showError("The narration audio stopped unexpectedly. Check the audio files and reload the viewer.");
  });
  audio.addEventListener("play", () => {
    body.classList.remove("ended");
    body.classList.add("playing");
    wake();
  });
  audio.addEventListener("pause", () => {
    body.classList.remove("playing");
    window.clearTimeout(state.idleTimer);
    body.classList.remove("idle");
    if (!audio.ended && state.started) wake();
  });
  audio.addEventListener("ended", () => {
    body.classList.remove("playing");
    body.classList.add("ended");
    state.lastPaint = -1;
    updateFromAudio(true);
    wake();
  });

  document.addEventListener("fullscreenchange", () => {
    const on = Boolean(document.fullscreenElement);
    body.classList.toggle("fs", on);
    fsBtn.setAttribute("aria-label", on ? "Exit fullscreen" : "Enter fullscreen");
    fsBtn.title = on ? "Exit fullscreen (F)" : "Fullscreen (F)";
  });

  /* ── Boot ──────────────────────────────────────────────────────────── */

  async function boot() {
    deckFrame.addEventListener("load", onDeckLoad);
    deckFrame.src = "../slides/index.html?embed=1";

    try {
      const response = await fetch("../audio/timing.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const timing = await response.json();
      if (
        !timing ||
        !timing.main ||
        !Array.isArray(timing.main.slides) ||
        timing.main.slides.length !== 9 ||
        !timing.appendix ||
        !timing.full ||
        !Number.isFinite(timing.main.runtimeSeconds) ||
        !Number.isFinite(timing.full.runtimeSeconds) ||
        !Number.isFinite(timing.full.appendixStart)
      ) {
        throw new Error("timing.json is missing the expected main / appendix / full entries");
      }
      state.timing = timing;
    } catch (err) {
      showError(
        "The timing manifest (audio/timing.json) could not be loaded. Open the viewer through the local server and make sure the audio folder is present."
      );
      return;
    }

    // Build the transcript from the original script text (not TTS pronunciation
    // respellings), then the visible timeline before audio metadata arrives.
    buildTranscript();
    rebuildTimeline(false);
    seek.value = "0";
    updateTimeUI(0, { forceAria: true });
    await loadAudioSource(false, 0, false);
    wake();
  }

  window.requestAnimationFrame(frame);
  boot();
})();
