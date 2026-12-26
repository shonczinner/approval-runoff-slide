/* Approval Top-Two Runoff · slide deck controller */
(() => {
  "use strict";

  const stage = document.getElementById("stage");
  const viewport = document.getElementById("viewport");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  const params = new URLSearchParams(window.location.search);
  const isStatic = params.get("static") === "1";
  const isEmbedded = params.get("embed") === "1";

  const NOTES = [
    {
      title: "Title",
      time: "0:00–0:18",
      cue: "On screen: tagline, ballot, two finalists, 55% badge. Motion: title lines rise, then the cards and badge settle in. Hold the title for a beat before speaking.",
      text: "Imagine a voting rule that lets you say yes to more than one candidate — and rewards candidates who win broad acceptance, not just a narrow base. It’s called approval voting with a top-two runoff. Here’s why I think it’s the best simple way to pick a single winner."
    },
    {
      title: "The problem",
      time: "0:18–0:48",
      cue: "On screen: “Our current system shapes the choices before most of us vote,” over three cards: one-mark ballot → primary funnel → face-off between the two survivors. Motion: the three cards and arrows enter left to right.",
      text: "Most elections ask you to pick one name. That creates a familiar trap: vote for your true favorite, and you might help the candidate you like least. So voters learn to guess who’s “electable,” and candidates learn to focus on a narrow base. Party primaries can make it worse: a smaller, more motivated group of voters picks the nominees, and everyone else chooses between the survivors. Our current system shapes the choices before most of us vote."
    },
    {
      title: "A better system",
      time: "0:48–1:16",
      cue: "On screen: “A better system, in three steps.” Three cards — APPROVE, ADVANCE, DECIDE — plus two pills at the bottom. Cards rise in sequence; 3 of 4 ballot checks, two finalists above the top-two line, and a 55–45 bar.",
      text: "Here’s a better system. Step one: one open approval round, where every voter can check every candidate they’d be willing to accept. Step two: the two candidates with the most approvals advance. Step three: the runoff. Voters choose between those two, and the majority wins. Unlike a top-two primary, the first round isn’t pick-one. You don’t have to take support away from your favorite to keep another option viable."
    },
    {
      title: "Real-world proof: St. Louis",
      time: "1:16–2:05",
      cue: "On screen: “Real-world proof: St. Louis.” Left card: the March 2 approval primary — Tishaura Jones 57% (25,388), Cara Spencer 46% (20,659), Lewis Reed 39% (17,186), Andrew Jones Jr. 14% (6,428); 44,571 ballots, 1.56 approvals each. Right card: the April 6 runoff — Jones 51.7% (30,166) over Spencer 47.8% (27,865); first Black woman elected mayor. Three feedback cards below: a smooth-rollout quote from elections director Gary Stoff, St. Louis Public Radio’s analysis, and an 81% simplicity finding. Bars fill, the runoff card enters, then the feedback cards, then the source line. Let the numbers land.",
      text: "This isn’t just a thought experiment. In March 2021, St. Louis used approval voting for its mayoral primary. Four candidates, and voters could approve as many as they liked. Tishaura Jones led with 57% approval. Cara Spencer was second with 46%. Both advanced — with an average of 1.56 approvals per ballot. Five weeks later, Jones beat Spencer 51.7% to 47.8%, and became the city’s first Black woman mayor. The elections director reported no confusion. St. Louis Public Radio’s analysis said approval likely helped Spencer reach the runoff. And in a March survey, 81% of voters appreciated how simple it was."
    },
    {
      title: "The center squeeze",
      time: "2:05–2:52",
      cue: "On screen: two meat-lovers, two vegans, and one person who likes a mix of meat and veggies; three restaurants and one pick each. First-choice bars — Steakhouse 2, Bistro 1, Greens 2 — with Bistro in the middle under a “SQUEEZED” callout; pick-one and instant-runoff outcomes; one head-to-head panel showing Bistro beating both rivals 3–2. Bars grow, outcomes enter, then the head-to-head panel and its bars. Let Bistro’s 1 sink in.",
      text: "Suppose we have two meat-lovers, two vegans, and one person who likes a mix of meat and veggies. They’re choosing among three restaurants, and everyone has to pick only one. Here’s how approval top-two prevents a particular kind of premature elimination. Steakhouse and Greens each get two first-choice votes. Bistro gets one. So in a pick-one top-two round, Bistro is out. In instant-runoff, Bistro is eliminated first, and Steakhouse beats Greens, three to two. But put Bistro head-to-head with either rival, and Bistro wins every time, three to two. Most friends prefer Bistro to either rival. First-choice voting counts only first choices, not head-to-head results."
    },
    {
      title: "Spoilers & clones",
      time: "2:52–3:25",
      cue: "On screen: “Too many good options can spoil the dinner.” Suppose nine friends are choosing dinner: four want steak, five want meat + veg, and each suggests a different place. A first-choice chart shows Steakhouse 4, then one vote each for five meat + veg options — Bistro, Trattoria, Taqueria, Noodle Bar, Curry House. The dark result panel says Steakhouse wins with 44%, then defines the spoiler effect and clones. The steak bar fills first, then the five clone bars; the result panel enters around 0.9s and the “NEXT” line lands last. Pause on “44%.”",
      text: "Now suppose nine friends are choosing dinner. Four will only pick Steakhouse. Five want a place with meat and veg options, and each suggests a different one: Bistro, Trattoria, Taqueria, Noodle Bar, Curry House. Under pick-one, Steakhouse gets four votes. Each meat-and-veg option gets one. The meat-and-veg vote splits five ways, so Steakhouse wins with 44%, even though five of nine wanted meat and veg. Each good option is a spoiler — and a clone of the others."
    },
    {
      title: "One consensus pick",
      time: "3:25–4:02",
      cue: "On screen: “One consensus pick.” Six approval bars for the same nine friends: Bistro 9, Steakhouse 4, and 2 each for Trattoria, Taqueria, Noodle Bar, and Curry House. The dark panel takes Bistro from 1 first choice to 9 approvals, then shows Bistro and Steakhouse in the runoff, with Bistro winning 5–4. Bars fill, chips and result panel enter around 1s, the runoff bar fills and the winner badge lands last. Emphasize “approved by all nine.”",
      text: "Now give those same nine friends an approval ballot. Everyone can check more than one place. The five meat-and-veg fans approve Bistro and their own favorite; four also approve one more spot. Bistro is approved by all nine. Steakhouse gets four. Every other meat-and-veg spot gets two. The clones no longer spoil the consensus. The top two are Bistro and Steakhouse. In the runoff, the five meat-and-veg fans back Bistro; the four steak-first friends back Steakhouse. Bistro wins, five to four. One consensus pick — without anyone abandoning their favorite."
    },
    {
      title: "The runoff debate",
      time: "4:02–4:42",
      cue: "On screen: “After approval narrows it, the runoff creates the debate.” Three cards: 1 APPROVAL NARROWS — seven dots funneling to two checked finalists; 2 THE RUNOFF — two finalists over a crowd, “COMPETE FOR THE MAJORITY,” with the line “make their case to everyone”; 3 THE MAJORITY DECIDES — a 55–45 bar. A dark strip below contrasts a typical party primary — run to the base, then everyone else picks from candidates they don’t like — with approval top-two. Cards and arrows enter left to right; let the dark runoff card hold before the contrast strip. Slow down on “Compare that with a party primary.”",
      text: "Now, the runoff is where the debate happens. After the approval round narrows the field, the top two finalists are already broadly acceptable. In the runoff, they have to compete for a majority. They can’t win by appealing only to their own base. They have to make their case to everyone — to undecided voters, and to people who backed someone else first. Compare that with a party primary: candidates run to their base, and everyone else picks from candidates they don’t like in the general election. Here, approval does the narrowing, and the runoff creates a real contest of ideas between two broadly liked finalists."
    },
    {
      title: "Recap & close",
      time: "4:42–5:14",
      cue: "On screen: three benefit cards — Beats the squeeze, Narrows the field, Creates the debate — then the tagline. Cards rise, tagline and kicker arrive last. Slow down on “Approve many. Advance two. Decide together.” Hold the final frame for 2–3 seconds.",
      text: "So here’s the case. Approval top-two stops the squeeze: broad support counts before anyone is eliminated. It beats the spoilers: good options don’t split the vote, so a consensus pick can emerge. And it creates the debate: the runoff makes two broadly liked finalists compete for a majority. Approve many. Advance two. Decide together. If we want elections that reward broad coalitions, our rules should reward them too."
    },
    {
      title: "Appendix — our tie rule",
      time: "APPENDIX · OPTIONAL",
      cue: "APPENDIX — NOT PART OF THE 5:14 MAIN RUNTIME. Use only if someone asks how ties would be handled. On screen: “If the vote ties, vote again.” Two cards: Approval stage — keep everyone at or above second place; one extra approval ballot if more than two remain; then a public random draw if still three or more. Runoff stage — more votes wins; one re-vote if tied; then a public random draw. A context strip notes that St. Louis’s adopted rule is different: verified nominating signatures, then a coin flip under Ordinance 72075. The footnote marks the slide as an optional proposal, not St. Louis law.",
      text: "What if a vote ties? Here’s our proposed rule — separate from St. Louis’s current law. In the approval stage, count approvals and keep every candidate at or above the second-highest total. Ties count at the higher rank. If that leaves more than two candidates, hold one more approval ballot among them, open to every voter. If three or more still remain, fill the remaining runoff spots by public random draw. In the runoff, the candidate with more votes wins. If the two finalists tie, hold one re-vote between the same two candidates. If they tie again, draw lots. More voting first; a public lottery only if the tie survives."
    }
  ];

  const $ = (id) => document.getElementById(id);
  const hud = $("hud");
  const hudCount = $("hudCount");
  const hudTitle = $("hudTitle");
  const notes = $("notes");
  const notesNum = $("notesNum");
  const notesName = $("notesName");
  const notesTime = $("notesTime");
  const notesCue = $("notesCue");
  const notesText = $("notesText");
  const help = $("help");

  let current = 0;
  let notesOpen = false;
  let helpOpen = false;
  let hudHidden = false;
  let idleTimer = null;

  if (isStatic) document.body.classList.add("static");
  if (isEmbedded) document.body.classList.add("embedded");

  /* ── Layout: fit the 1920×1080 stage inside the available viewport ── */
  function resize() {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(rect.width / 1920, rect.height / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(viewport);
  resize();

  /* ── Render helpers ───────────────────────────────────────────────── */
  function renderNotes() {
    const item = NOTES[current];
    if (!item) return;
    notesNum.textContent = String(current + 1).padStart(2, "0");
    notesName.textContent = slides[current].dataset.title || item.title;
    notesTime.textContent = item.time;
    notesCue.textContent = item.cue;
    notesText.textContent = item.text;
    notesText.scrollTop = 0;
  }

  function updateHash() {
    const url = new URL(window.location.href);
    url.hash = String(current + 1);
    try {
      window.history.replaceState(null, "", url);
    } catch (err) {
      /* file:// in some browsers can refuse replaceState; hash still works without it */
      window.location.hash = String(current + 1);
    }
  }

  function goTo(index, options = {}) {
    const nextIndex = Math.max(0, Math.min(total - 1, index));
    if (nextIndex === current && slides[current].classList.contains("is-active")) {
      if (options.updateHash !== false) updateHash();
      renderNotes();
      return;
    }

    slides[current].classList.remove("is-active");
    slides[current].setAttribute("aria-hidden", "true");

    current = nextIndex;
    const slide = slides[current];
    slide.classList.add("is-active");
    slide.removeAttribute("aria-hidden");

    if (options.updateHash !== false) updateHash();

    const item = NOTES[current] || {};
    hudCount.textContent = `${current + 1} / ${total}`;
    hudTitle.textContent = slide.dataset.title || item.title || "";
    document.title = `${current + 1}/${total} · ${slide.dataset.title || item.title || "Slides"} — Approval Top-Two Runoff`;
    renderNotes();
  }

  function next() {
    if (current < total - 1) goTo(current + 1);
  }
  function prev() {
    if (current > 0) goTo(current - 1);
  }

  /* ── Presenter notes ──────────────────────────────────────────────── */
  function setNotes(open) {
    notesOpen = Boolean(open);
    document.body.classList.toggle("notes-open", notesOpen);
    notes.setAttribute("aria-hidden", notesOpen ? "false" : "true");
    renderNotes();
    wake();
    // ResizeObserver catches the viewport height change; call resize as a fallback.
    window.setTimeout(resize, 0);
    window.setTimeout(resize, 300);
  }
  function toggleNotes() {
    if (helpOpen) closeHelp();
    setNotes(!notesOpen);
  }

  /* ── Help overlay ─────────────────────────────────────────────────── */
  function setHelp(open) {
    helpOpen = Boolean(open);
    help.classList.toggle("open", helpOpen);
    help.setAttribute("aria-hidden", helpOpen ? "false" : "true");
    document.body.classList.toggle("help-open", helpOpen);
    if (helpOpen) {
      wake();
      $("helpClose").focus();
    }
  }
  function closeHelp() {
    setHelp(false);
    $("hudHelp").blur();
  }
  function toggleHelp() {
    if (helpOpen) closeHelp();
    else {
      if (notesOpen) setNotes(false);
      setHelp(true);
    }
  }

  /* ── Fullscreen & HUD visibility ──────────────────────────────────── */
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const req = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      if (req && req.catch) req.catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }
  document.addEventListener("fullscreenchange", () => {
    $("hudFs").textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
    window.setTimeout(resize, 60);
  });

  function wake() {
    window.clearTimeout(idleTimer);
    document.body.classList.remove("ui-idle");
    if (isStatic || notesOpen || helpOpen || hudHidden) return;
    idleTimer = window.setTimeout(() => {
      if (!notesOpen && !helpOpen && !hudHidden) document.body.classList.add("ui-idle");
    }, 3200);
  }

  function toggleHud() {
    hudHidden = !hudHidden;
    document.body.classList.toggle("ui-hidden", hudHidden);
    if (!hudHidden) wake();
    else window.clearTimeout(idleTimer);
  }

  /* ── Events ───────────────────────────────────────────────────────── */
  function blurAfter(fn) {
    return (event) => {
      const el = event.currentTarget;
      fn(event);
      if (el && el.blur) el.blur();
    };
  }

  $("hudPrev").addEventListener("click", blurAfter(prev));
  $("hudNext").addEventListener("click", blurAfter(next));
  $("hudNotes").addEventListener("click", blurAfter(toggleNotes));
  $("hudFs").addEventListener("click", blurAfter(toggleFullscreen));
  $("hudHelp").addEventListener("click", blurAfter(toggleHelp));

  $("notesPrev").addEventListener("click", blurAfter(prev));
  $("notesNext").addEventListener("click", blurAfter(next));
  $("notesClose").addEventListener("click", blurAfter(() => setNotes(false)));

  $("helpClose").addEventListener("click", blurAfter(closeHelp));
  help.addEventListener("click", (event) => {
    if (event.target === help) closeHelp();
  });

  window.addEventListener("mousemove", wake, { passive: true });
  window.addEventListener("pointerdown", wake, { passive: true });
  window.addEventListener("touchstart", wake, { passive: true });

  window.addEventListener("keydown", (event) => {
    const key = event.key;

    // Embedded in the viewer: text selection owns the pointer and keyboard.
    // Slide changes and playback shortcuts belong to the viewer controls.
    if (isEmbedded) return;

    // Working-notes drawer is open: let it own the keyboard.
    if (document.body.classList.contains("wn-open")) return;

    if (helpOpen) {
      if (key === "Escape") {
        event.preventDefault();
        closeHelp();
      }
      return;
    }

    // Let modifiers keep their browser meaning (except Shift+Space for previous).
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    switch (key) {
      case "ArrowRight":
      case "PageDown":
        event.preventDefault();
        next();
        break;
      case " ":
        event.preventDefault();
        if (event.shiftKey) prev();
        else next();
        break;
      case "ArrowLeft":
      case "PageUp":
        event.preventDefault();
        prev();
        break;
      case "Home":
        event.preventDefault();
        goTo(0);
        break;
      case "End":
        event.preventDefault();
        goTo(total - 1);
        break;
      case "n":
      case "N":
        event.preventDefault();
        toggleNotes();
        break;
      case "f":
      case "F":
        event.preventDefault();
        toggleFullscreen();
        break;
      case "h":
      case "H":
        event.preventDefault();
        toggleHud();
        break;
      case "?":
      case "/":
        event.preventDefault();
        toggleHelp();
        break;
      case "Escape":
        if (notesOpen) {
          event.preventDefault();
          setNotes(false);
        }
        break;
      default:
        break;
    }
  });

  window.addEventListener("hashchange", () => {
    const n = parseInt(window.location.hash.replace("#", ""), 10);
    if (Number.isFinite(n) && n >= 1 && n <= total && n - 1 !== current) {
      goTo(n - 1, { updateHash: false });
    }
  });

  /* ── Boot ─────────────────────────────────────────────────────────── */
  slides.forEach((slide) => slide.setAttribute("aria-hidden", "true"));
  let initial = 0;
  const hashNum = parseInt(window.location.hash.replace("#", ""), 10);
  if (Number.isFinite(hashNum) && hashNum >= 1 && hashNum <= total) initial = hashNum - 1;
  goTo(initial, { updateHash: false });
  if (isStatic) document.body.classList.add("ui-hidden");
  wake();
  window.setTimeout(resize, 100);

  // Optional public hook for previews / automation.
  window.deck = {
    next,
    prev,
    goTo: (n) => goTo(n - 1),
    openNotes: () => setNotes(true),
    closeNotes: () => setNotes(false)
  };
})();
