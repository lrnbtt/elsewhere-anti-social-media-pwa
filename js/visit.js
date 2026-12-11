// The two-minute visit and the nap that follows it.
// Everything is based on wall-clock timestamps saved in state.world, so
// refreshing, closing or backgrounding the app never pauses or resets anything.
import { saveGame } from "./storage.js";

export const VISIT_MS = 2 * 60 * 1000;
export const WAKE_HOLD_MS = 3000;
const DROWSY_MS = 30 * 1000;

const $ = (s) => document.querySelector(s);

export function createVisit(state, { say, onWake }) {
  const world = state.world;
  const screen = $("#sleep-screen");
  const title = $("#sleep-title");
  const copy = $("#sleep-copy");
  const choices = $("#nap-choices");
  const when = $("#sleep-when");
  const wake = $("#wake-button");
  const early = $("#wake-early");
  const bar = $("#wake-progress");
  const fill = bar.querySelector("span");
  const root = document.documentElement;
  let mode = "awake";           // awake | choice | napping | ready
  let holding = false;
  let holdTimer = null;
  const nudges = { yawn: false, settle: false };

  const isAsleep = () => !screen.hidden;

  function setMode(next) {
    if (mode === next) return;
    mode = next;
    screen.hidden = next === "awake";
    choices.hidden = next !== "choice";
    when.hidden = early.hidden = next !== "napping";
    wake.hidden = bar.hidden = next !== "ready";
    if (next === "choice") {
      title.textContent = "Elsewhere would like a little nap.";
      copy.textContent = "Your two minutes are up. How long should it rest?";
    } else if (next === "napping") {
      title.textContent = "Elsewhere is having a little nap.";
      copy.textContent = "Shhh. Even the fireflies are resting.";
    } else if (next === "ready") {
      title.textContent = "Elsewhere is stirring.";
      copy.textContent = world.cutShort ? "You woke it a little early. That's allowed." : "Whenever you're ready.";
    }
    if (next !== "awake") { $("#world-message").classList.remove("show"); document.activeElement?.blur?.(); }
  }

  function drowse(left) {
    const p = left < DROWSY_MS ? 1 - left / DROWSY_MS : 0;
    root.style.setProperty("--dusk", p.toFixed(3));
    root.style.setProperty("--slow", (1 + p * 1.6).toFixed(2));
    document.body.classList.toggle("is-sleepy", p > 0.5);
    if (left < 20000 && !nudges.yawn) { nudges.yawn = true; say("*yawn*", true); }
    if (left < 8000 && !nudges.settle) { nudges.settle = true; say("Mothling is settling down for the night…", false); }
  }

  function tick() {
    const now = Date.now();
    if (world.sleepUntil) {
      if (now < world.sleepUntil) {
        when.textContent = "Waking around " + new Date(world.sleepUntil).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        setMode("napping");
      } else setMode("ready");
      return;
    }
    // A start time in the future means the clock was moved; start again from now.
    if (!world.sessionStartedAt || world.sessionStartedAt > now) { world.sessionStartedAt = now; saveGame(state); }
    const left = VISIT_MS - (now - world.sessionStartedAt);
    if (left <= 0) { setMode("choice"); return; }
    setMode("awake");
    drowse(left);
  }

  function beginNap(minutes) {
    world.sleepUntil = Date.now() + minutes * 60 * 1000;
    world.napMinutes = minutes;
    world.sessionStartedAt = null;
    saveGame(state);
    tick();
  }

  function wakeWorld() {
    cancelHold();
    world.sleepUntil = null;
    world.cutShort = false;
    world.sessionStartedAt = Date.now();
    nudges.yawn = nudges.settle = false;
    root.style.setProperty("--dusk", "0");
    root.style.setProperty("--slow", "1");
    document.body.classList.remove("is-sleepy");
    saveGame(state);
    setMode("awake");
    onWake();
  }

  function startHold(event) {
    if (holding || wake.hidden || event.repeat) return;
    if (event.type === "pointerdown") event.preventDefault();
    holding = true;
    wake.classList.add("holding");
    fill.style.transition = `width ${WAKE_HOLD_MS}ms linear`;
    requestAnimationFrame(() => { if (holding) fill.style.width = "100%"; });
    holdTimer = setTimeout(wakeWorld, WAKE_HOLD_MS);
  }

  function cancelHold() {
    holding = false;
    clearTimeout(holdTimer);
    wake.classList.remove("holding");
    fill.style.transition = "width .2s ease";
    fill.style.width = "0";
  }

  choices.querySelectorAll("[data-nap]").forEach(b => b.addEventListener("click", () => beginNap(Number(b.dataset.nap))));
  early.addEventListener("click", () => { world.sleepUntil = Date.now(); world.cutShort = true; saveGame(state); tick(); });
  wake.addEventListener("pointerdown", startHold);
  ["pointerup", "pointerleave", "pointercancel"].forEach(t => wake.addEventListener(t, cancelHold));
  wake.addEventListener("contextmenu", e => e.preventDefault());
  wake.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); startHold(e); } });
  wake.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") cancelHold(); });
  wake.addEventListener("click", e => e.preventDefault());
  window.addEventListener("blur", cancelHold);
  // Timers are throttled in the background, so re-check as soon as we are back.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  window.addEventListener("pageshow", tick);

  return { start() { tick(); setInterval(tick, 500); }, isAsleep };
}
