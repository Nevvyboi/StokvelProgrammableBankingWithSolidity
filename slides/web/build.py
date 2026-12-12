#!/usr/bin/env python3
"""
Builds slides/web/index.html: the deck as one self-contained web page.

Each slide is the PowerPoint export (slides/web/slides/sNN.svg, vector, made with
`pdftocairo -svg` from the deck's PDF), shown inside an HTML/CSS slideshow that steps
like PowerPoint: arrow keys, space, page up/down, click, swipe; F for full screen,
N for speaker notes (from talk/SPEECH.md), G to jump to a slide. The LinkedIn QR
on the last slide is real HTML over the slide.

  python3 build.py
"""
from __future__ import annotations

import base64
import html
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
LINKEDIN = "linkedin.com/in/nevtom"

# Deck slide number -> SPEECH.md section. Slides 1-17 follow the run sheet; 18 and 19 are
# the appendix (A1 threat model, A2 architecture); 20 is the close (section 18).
NOTE_FOR = {n: str(n) for n in range(1, 18)} | {18: "A1", 19: "A2", 20: "18"}


def inline(p: str) -> str:
    p = html.escape(p.replace("★ ", "").strip())
    p = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", p)
    p = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", p)
    return re.sub(r"`([^`]+)`", r"<code>\1</code>", p)


def load_notes() -> dict[str, str]:
    text = (ROOT / "talk" / "SPEECH.md").read_text(encoding="utf-8")
    parts = re.split(r"\n## (\d+|A\d+) · ", text)
    notes: dict[str, str] = {}
    for i in range(1, len(parts), 2):
        body = parts[i + 1].split("\n---")[0]
        body = "\n".join(body.split("\n")[1:]).strip()
        out = []
        for block in re.split(r"\n\s*\n", body):
            block = block.strip()
            if not block:
                continue
            if block.startswith("### "):
                out.append(f"<h4>{inline(block[4:])}</h4>")
            elif block.startswith(("- ", "1. ")):
                items = re.split(r"\n(?=- |\d+\. )", block)
                tag = "ol" if block.startswith("1. ") else "ul"
                lis = "".join(f"<li>{inline(re.sub(r'^(- |\d+\. )', '', it).replace(chr(10), ' '))}</li>" for it in items)
                out.append(f"<{tag}>{lis}</{tag}>")
            else:
                out.append(f"<p>{inline(block)}</p>")
        notes[parts[i]] = "".join(out)
    return notes


def data_uri(path: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def main() -> None:
    svgs = sorted((HERE / "slides").glob("s*.svg"))
    notes = load_notes()
    slide_notes = {str(i): notes.get(NOTE_FOR.get(i, ""), "") for i in range(1, len(svgs) + 1)}
    mono = data_uri(ROOT / "assets" / "fonts" / "jetbrains-mono" / "jetbrains-mono-latin-wght-normal.woff2", "font/woff2")
    qr = (HERE / "linkedin-qr.svg").read_text(encoding="utf-8")

    slides = []
    for i, svg in enumerate(svgs, start=1):
        extra = ""
        if i == len(svgs):
            extra = f"""
      <a class="linkedin" href="https://www.{LINKEDIN}/" target="_blank" rel="noopener" aria-label="LinkedIn: {LINKEDIN}">
        <span class="qr">{qr}</span>
        <span class="cap">{LINKEDIN}</span>
      </a>"""
        slides.append(f"""    <section class="slide" aria-label="Slide {i} of {len(svgs)}">
      <img src="{data_uri(svg, 'image/svg+xml')}" alt="Slide {i}" draggable="false">{extra}
    </section>""")

    page = TEMPLATE.replace("%MONO%", mono).replace("%SLIDES%", "\n".join(slides)).replace("%NOTES%", json.dumps(slide_notes))
    out = HERE / "index.html"
    out.write_text(page, encoding="utf-8")
    print(f"wrote {out} ({len(svgs)} slides, {out.stat().st_size / 1e6:.1f} MB)")


TEMPLATE = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Treasurer Is a Smart Contract</title>
<style>
@font-face { font-family: "JetBrains Mono"; src: url(%MONO%) format("woff2"); font-weight: 100 800; }
:root {
  --bg: #0B1426; --surface: #13203A; --text: #F4F1EA; --muted: #8A96AD; --rule: #2A3B5E;
  --primary: #2EC4B6; --paper: #F4F1EA; --ink: #0B1426;
  --mono: "JetBrains Mono", ui-monospace, Menlo, monospace;
}
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #060c18; color: var(--text); font-family: var(--mono); overflow: hidden; }
body { display: grid; place-items: center; user-select: none; -webkit-user-select: none; }

/* the stage keeps 16:9 and fills the window */
.stage { position: relative; width: min(100vw, calc(100vh * 16 / 9)); aspect-ratio: 16 / 9; background: var(--bg); box-shadow: 0 30px 80px rgba(0, 0, 0, .55); container-type: inline-size; }
.slide { position: absolute; inset: 0; opacity: 0; visibility: hidden; transform: translateX(2.5%); transition: opacity .38s ease, transform .38s cubic-bezier(.2, .7, .2, 1), visibility 0s linear .38s; }
.slide.past { transform: translateX(-2.5%); }
.slide.active { opacity: 1; visibility: visible; transform: none; transition: opacity .38s ease, transform .38s cubic-bezier(.2, .7, .2, 1), visibility 0s; }
.slide > img { display: block; width: 100%; height: 100%; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .slide, .slide.active { transition: none; transform: none; } }

/* LinkedIn QR on the closing slide, under the repository QR (slide units: 960 x 540) */
.linkedin { position: absolute; left: calc(751 / 960 * 100%); top: calc(343 / 540 * 100%); width: calc(110 / 960 * 100%); display: flex; flex-direction: column; align-items: center; gap: .9cqw; text-decoration: none; color: var(--muted); }
.linkedin .qr { display: block; width: 100%; aspect-ratio: 1; background: var(--paper); padding: 6%; border-radius: 1px; transition: transform .2s ease; }
.linkedin .qr svg { display: block; width: 100%; height: 100%; }
.linkedin .cap { font-size: 1.25cqw; letter-spacing: .01em; white-space: nowrap; }
.linkedin:hover .qr, .linkedin:focus-visible .qr { transform: scale(1.04); }
.linkedin:hover .cap, .linkedin:focus-visible .cap { color: var(--primary); }

/* click zones: left third goes back, the rest goes forward */
.zone { position: absolute; top: 0; bottom: 0; z-index: 2; }
.zone.prev { left: 0; width: 33%; cursor: w-resize; }
.zone.next { right: 0; width: 67%; cursor: e-resize; }
.slide.active .linkedin { z-index: 3; }

/* progress and the control bar */
.progress { position: absolute; left: 0; bottom: 0; height: .3cqw; min-height: 2px; background: var(--primary); transition: width .38s cubic-bezier(.2, .7, .2, 1); z-index: 4; }
.bar { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); display: flex; align-items: center; gap: 4px; padding: 5px; border: 1px solid var(--rule); border-radius: 999px; background: rgba(11, 20, 38, .86); backdrop-filter: blur(8px); z-index: 10; opacity: 0; transition: opacity .25s ease; }
body.ui .bar, .bar:hover, .bar:focus-within { opacity: 1; }
.bar button { all: unset; display: grid; place-items: center; height: 30px; min-width: 30px; padding: 0 8px; border-radius: 999px; color: var(--text); font: 500 12px var(--mono); cursor: pointer; }
.bar button:hover, .bar button:focus-visible { background: var(--surface); color: var(--primary); }
.bar svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.bar .count { min-width: 64px; text-align: center; color: var(--muted); font-size: 12px; }
.bar .count b { color: var(--text); font-weight: 600; }
.bar .sep { width: 1px; height: 18px; background: var(--rule); margin: 0 2px; }

/* speaker notes */
.notes { position: fixed; right: 16px; top: 16px; bottom: 64px; width: min(420px, 38vw); padding: 18px 20px; border: 1px solid var(--rule); border-radius: 10px; background: rgba(11, 20, 38, .95); font: 14px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--text); overflow: auto; z-index: 9; transform: translateX(calc(100% + 24px)); transition: transform .3s cubic-bezier(.2, .7, .2, 1); user-select: text; -webkit-user-select: text; }
.notes.open { transform: none; }
.notes h2 { margin: 0 0 10px; font: 600 11px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--primary); }
.notes p { margin: 0 0 .9em; }
.notes em { color: var(--muted); font-style: normal; }
.notes code { font: 12.5px var(--mono); color: var(--primary); }
.notes h4 { margin: 1.3em 0 .6em; padding-top: .9em; border-top: 1px solid var(--rule); font: 600 11px/1.4 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--primary); }
.notes ul, .notes ol { margin: 0 0 .9em; padding-left: 1.2em; }
.notes li { margin: 0 0 .55em; }
.notes strong { color: #fff; font-weight: 600; }
.notes .none { color: var(--muted); }

/* go to slide */
.jump { position: fixed; inset: 0; display: none; place-items: center; background: rgba(6, 12, 24, .6); z-index: 20; }
.jump.open { display: grid; }
.jump input { width: 160px; padding: 14px 16px; border: 1px solid var(--primary); border-radius: 10px; background: var(--bg); color: var(--text); font: 600 22px var(--mono); text-align: center; outline: none; }

/* keyboard help */
.help { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); display: none; padding: 22px 26px; border: 1px solid var(--rule); border-radius: 12px; background: rgba(11, 20, 38, .97); z-index: 20; font-size: 13px; }
.help.open { display: block; }
.help h2 { margin: 0 0 12px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--primary); }
.help dl { display: grid; grid-template-columns: auto auto; gap: 8px 22px; margin: 0; }
.help dt { color: var(--text); }
.help dd { margin: 0; color: var(--muted); }
kbd { display: inline-block; min-width: 22px; padding: 2px 6px; border: 1px solid var(--rule); border-bottom-width: 2px; border-radius: 5px; font: 12px var(--mono); text-align: center; }

/* presenter view: its own window, never the one you share */
body.presenter { display: grid; grid-template-columns: minmax(0, 1fr) minmax(360px, 1.15fr); grid-template-rows: auto auto minmax(0, 1fr); gap: 14px; padding: 14px; place-items: stretch; background: #060c18; }
body.presenter .top { grid-column: 1 / -1; display: flex; align-items: center; gap: 18px; padding: 10px 16px; border: 1px solid var(--rule); border-radius: 10px; background: var(--bg); }
body.presenter .top .lbl { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--primary); }
body.presenter .top .timer { font: 600 26px var(--mono); color: var(--text); font-variant-numeric: tabular-nums; }
body.presenter .top .clock { font: 500 15px var(--mono); color: var(--muted); font-variant-numeric: tabular-nums; }
body.presenter .top .pcount { margin-left: auto; font: 500 15px var(--mono); color: var(--muted); }
body.presenter .top .pcount b { color: var(--text); }
body.presenter .top button { all: unset; padding: 6px 12px; border: 1px solid var(--rule); border-radius: 999px; font: 500 12px var(--mono); color: var(--text); cursor: pointer; }
body.presenter .top button:hover { border-color: var(--primary); color: var(--primary); }
body.presenter .top .link { font-size: 12px; color: var(--muted); }
body.presenter .top .link.ok { color: #3DDC97; }
body.presenter .top .link.off { color: #FF5A5F; }
body.presenter .stage { grid-column: 1; grid-row: 2; width: 100%; align-self: start; box-shadow: none; border: 2px solid var(--primary); border-radius: 6px; overflow: hidden; }
body.presenter .side { display: contents; }
body.presenter .nextbox { grid-column: 1; grid-row: 3; align-self: start; width: 72%; }
body.presenter .notes { grid-column: 2; grid-row: 2 / 4; }
body.presenter .nextbox { border: 1px solid var(--rule); border-radius: 8px; background: var(--bg); padding: 10px; }
body.presenter .nextbox .lbl, body.presenter .notes h2 { font: 600 11px var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); margin: 0 0 8px; }
body.presenter .nextbox img { display: block; width: 100%; aspect-ratio: 16 / 9; border-radius: 4px; background: var(--bg); }
body.presenter .nextbox .end { display: grid; place-items: center; aspect-ratio: 16 / 9; color: var(--muted); font-size: 13px; border: 1px dashed var(--rule); border-radius: 4px; }
body.presenter .notes { position: static; transform: none; width: auto; min-height: 0; padding: 22px 28px; font-size: 23px; line-height: 1.55; }
body.presenter .notes p { margin: 0 0 .8em; }
body.presenter .notes code { font-size: .85em; }
body.presenter .notes h4 { font-size: 14px; }
body.presenter .notes h2 { color: var(--primary); }
body.presenter .bar, body.presenter .progress { display: none; }
body.presenter .slide, body.presenter .slide.active { transition: none; transform: none; }
body.presenter .zone.prev, body.presenter .zone.next { cursor: pointer; }
body:not(.presenter) .top, body:not(.presenter) .nextbox { display: none; }
body:not(.presenter) .side { display: contents; }

@media print {
  html, body { overflow: visible; height: auto; background: none; }
  body { display: block; }
  .stage { width: 100%; box-shadow: none; aspect-ratio: auto; background: none; }
  .slide { position: relative; opacity: 1; visibility: visible; transform: none; aspect-ratio: 16 / 9; break-after: page; }
  .zone, .progress, .bar, .notes, .jump, .help { display: none !important; }
}
</style>
</head>
<body>
  <main class="stage" id="stage">
%SLIDES%
    <div class="zone prev" aria-hidden="true"></div>
    <div class="zone next" aria-hidden="true"></div>
    <div class="progress" id="progress"></div>
  </main>

  <nav class="bar" aria-label="Slide controls">
    <button id="first" title="First slide (Home)" aria-label="First slide"><svg viewBox="0 0 24 24"><path d="M18 18l-6-6 6-6M8 6v12"/></svg></button>
    <button id="prev" title="Previous (Left arrow)" aria-label="Previous slide"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>
    <span class="count" id="count" aria-live="polite"></span>
    <button id="next" title="Next (Right arrow, Space)" aria-label="Next slide"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>
    <button id="last" title="Last slide (End)" aria-label="Last slide"><svg viewBox="0 0 24 24"><path d="M6 18l6-6-6-6M16 6v12"/></svg></button>
    <span class="sep"></span>
    <button id="presBtn" title="Presenter view in its own window (P)" aria-label="Presenter view"><svg viewBox="0 0 24 24"><rect x="2" y="4" width="13" height="10" rx="1"/><path d="M18 8h4M18 12h4M18 16h4M5 20h7M8.5 14v6"/></svg></button>
    <button id="notesBtn" title="Notes over the slide (N), visible if shared" aria-label="Speaker notes"><svg viewBox="0 0 24 24"><path d="M4 5h16M4 10h16M4 15h10M4 20h7"/></svg></button>
    <button id="fullBtn" title="Full screen (F)" aria-label="Full screen"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
    <button id="helpBtn" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">?</button>
  </nav>

  <header class="top">
    <span class="lbl">Presenter view</span>
    <span class="timer" id="timer">00:00</span>
    <button id="timerBtn">Pause</button>
    <button id="resetBtn">Reset</button>
    <span class="clock" id="clock"></span>
    <span class="link" id="link">waiting for the slides window</span>
    <span class="pcount" id="pcount"></span>
  </header>
  <div class="side">
    <div class="nextbox"><div class="lbl">Next</div><div id="nextSlot"></div></div>
    <aside class="notes" id="notes" aria-label="Speaker notes"><h2 id="notesHead"></h2><div id="notesBody"></div></aside>
  </div>
  <div class="jump" id="jump"><input id="jumpIn" type="text" inputmode="numeric" placeholder="slide #" aria-label="Go to slide"></div>
  <div class="help" id="help" role="dialog" aria-label="Keyboard shortcuts">
    <h2>Keyboard</h2>
    <dl>
      <dt><kbd>&rarr;</kbd> <kbd>Space</kbd> <kbd>PgDn</kbd></dt><dd>next slide</dd>
      <dt><kbd>&larr;</kbd> <kbd>PgUp</kbd></dt><dd>previous slide</dd>
      <dt><kbd>Home</kbd> <kbd>End</kbd></dt><dd>first, last</dd>
      <dt><kbd>G</kbd> or a number + <kbd>Enter</kbd></dt><dd>go to a slide</dd>
      <dt><kbd>F</kbd></dt><dd>full screen</dd>
      <dt><kbd>P</kbd></dt><dd>presenter view, in its own window (share only the slides)</dd>
      <dt><kbd>N</kbd></dt><dd>notes over the slide (for practice; shows if shared)</dd>
      <dt><kbd>B</kbd></dt><dd>black screen</dd>
      <dt><kbd>Esc</kbd></dt><dd>close</dd>
    </dl>
  </div>

<script>
(() => {
  const NOTES = %NOTES%;
  const slides = [...document.querySelectorAll(".slide")];
  const total = slides.length;
  const $ = (id) => document.getElementById(id);
  const notes = $("notes"), jump = $("jump"), jumpIn = $("jumpIn"), help = $("help"), stage = $("stage");
  let i = 0, typed = "", typedTimer = 0, uiTimer = 0;
  const PRESENTER = new URLSearchParams(location.search).has("presenter");
  let peer = null; // the other window: the presenter view from the slides, the slides from the presenter view
  if (PRESENTER) {
    document.body.classList.add("presenter");
    document.title = "Presenter view · " + document.title;
    peer = window.opener;
  }
  const srcOf = (k) => slides[k] && slides[k].querySelector("img").src;
  function tell(msg) {
    try { if (peer && !peer.closed) peer.postMessage({ deck: "treasurer", ...msg }, "*"); } catch (_) {}
  }

  function fromHash() {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? n - 1 : 0;
  }

  function show(n) {
    i = Math.max(0, Math.min(total - 1, n));
    slides.forEach((s, k) => {
      s.classList.toggle("active", k === i);
      s.classList.toggle("past", k < i);
      s.setAttribute("aria-hidden", k === i ? "false" : "true");
      s.querySelectorAll("a").forEach((a) => (a.tabIndex = k === i ? 0 : -1));
    });
    $("count").innerHTML = `<b>${i + 1}</b> / ${total}`;
    $("progress").style.width = `${((i + 1) / total) * 100}%`;
    $("notesHead").textContent = `Slide ${i + 1} notes`;
    $("notesBody").innerHTML = NOTES[String(i + 1)] || '<p class="none">No notes for this slide.</p>';
    if (location.hash !== `#${i + 1}`) history.replaceState(null, "", `#${i + 1}`);
    if (PRESENTER) {
      $("pcount").innerHTML = `slide <b>${i + 1}</b> / ${total}`;
      $("nextSlot").innerHTML = i + 1 < total ? `<img src="${srcOf(i + 1)}" alt="Next slide">` : '<div class="end">End of deck</div>';
    }
  }
  function go(n) { show(n); tell({ go: i }); }
  const next = () => go(i + 1);
  const prev = () => go(i - 1);

  function openPresenter() {
    if (PRESENTER) return;
    if (peer && !peer.closed) { peer.focus(); return; }
    const url = location.href.split("#")[0].split("?")[0] + "?presenter#" + (i + 1);
    peer = window.open(url, "treasurer-presenter", "popup,width=1280,height=760");
  }
  window.addEventListener("message", (e) => {
    const m = e.data;
    if (!m || m.deck !== "treasurer") return;
    if (!PRESENTER && e.source && e.source !== window) peer = e.source;
    if (typeof m.go === "number" && m.go !== i) show(m.go);
    if (m.hello) tell({ go: i });
    if (PRESENTER) linkState(true);
  });

  // presenter: timer, clock, link state
  if (PRESENTER) {
    let t0 = Date.now(), paused = 0, pausedAt = 0;
    const pad = (n) => String(n).padStart(2, "0");
    const tick = () => {
      const ms = (pausedAt || Date.now()) - t0 - paused;
      const s = Math.max(0, Math.floor(ms / 1000));
      $("timer").textContent = (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
      const d = new Date();
      $("clock").textContent = pad(d.getHours()) + ":" + pad(d.getMinutes());
      if (!peer || peer.closed) linkState(false);
    };
    $("timerBtn").addEventListener("click", () => {
      if (pausedAt) { paused += Date.now() - pausedAt; pausedAt = 0; $("timerBtn").textContent = "Pause"; }
      else { pausedAt = Date.now(); $("timerBtn").textContent = "Resume"; }
      tick();
    });
    $("resetBtn").addEventListener("click", () => { t0 = Date.now(); paused = 0; if (pausedAt) pausedAt = Date.now(); tick(); });
    setInterval(tick, 500);
    tick();
    tell({ hello: true });
  }
  function linkState(ok) {
    const l = $("link");
    l.className = "link " + (ok ? "ok" : "off");
    l.textContent = ok ? "in sync with the slides window" : "slides window closed: open the deck and press P";
  }

  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }
  function closeAll() {
    jump.classList.remove("open");
    help.classList.remove("open");
  }
  function blackout() {
    stage.style.visibility = stage.style.visibility === "hidden" ? "" : "hidden";
  }
  function pokeUi() {
    document.body.classList.add("ui");
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => document.body.classList.remove("ui"), 1800);
  }

  document.addEventListener("keydown", (e) => {
    if (e.target === jumpIn) {
      if (e.key === "Enter") { go(parseInt(jumpIn.value, 10) - 1); closeAll(); }
      if (e.key === "Escape") closeAll();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      typed += k;
      clearTimeout(typedTimer);
      typedTimer = setTimeout(() => (typed = ""), 1500);
      return;
    }
    if (k === "Enter" && typed) { go(parseInt(typed, 10) - 1); typed = ""; return; }
    if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0);
    else if (k === "End") go(total - 1);
    else if (k === "p" || k === "P") openPresenter();
    else if (k === "f" || k === "F") full();
    else if (k === "n" || k === "N") notes.classList.toggle("open");
    else if (k === "b" || k === "B" || k === ".") blackout();
    else if (k === "g" || k === "G") { jump.classList.add("open"); jumpIn.value = ""; jumpIn.focus(); }
    else if (k === "?") help.classList.toggle("open");
    else if (k === "Escape") { closeAll(); notes.classList.remove("open"); stage.style.visibility = ""; }
  });

  document.querySelector(".zone.next").addEventListener("click", next);
  document.querySelector(".zone.prev").addEventListener("click", prev);
  $("next").addEventListener("click", next);
  $("prev").addEventListener("click", prev);
  $("first").addEventListener("click", () => go(0));
  $("last").addEventListener("click", () => go(total - 1));
  $("presBtn").addEventListener("click", openPresenter);
  $("notesBtn").addEventListener("click", () => notes.classList.toggle("open"));
  $("fullBtn").addEventListener("click", full);
  $("helpBtn").addEventListener("click", () => help.classList.toggle("open"));
  jump.addEventListener("click", (e) => { if (e.target === jump) closeAll(); });

  // swipe on touch screens
  let x0 = null, y0 = 0;
  stage.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    x0 = null;
  });

  // a mouse wheel flick steps one slide
  let wheelAt = 0;
  window.addEventListener("wheel", (e) => {
    if (notes.contains(e.target)) return;
    const now = Date.now();
    if (now - wheelAt < 450 || Math.abs(e.deltaY) < 20) return;
    wheelAt = now;
    (e.deltaY > 0 ? next : prev)();
  }, { passive: true });

  document.addEventListener("mousemove", pokeUi);
  window.addEventListener("hashchange", () => go(fromHash()));
  show(fromHash());
  pokeUi();
})();
</script>
</body>
</html>
"""

if __name__ == "__main__":
    main()
