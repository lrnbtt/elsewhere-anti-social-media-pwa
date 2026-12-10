import { events } from "./core/events.js";
import { loadSave, saveGame, clearSave, exportSave } from "./storage.js";
import { DISCOVERIES, OBJECTS } from "./data/discoveries.js";

const $ = (selector) => document.querySelector(selector);
const scene = $("#clearing-scene");
const journalDialog = $("#journal-dialog");
const settingsDialog = $("#settings-dialog");
const worldMessage = $("#world-message");
const sleepScreen = $("#sleep-screen");
const napChoices = $("#nap-choices");
const sleepTitle = $("#sleep-title");
const sleepCopy = $("#sleep-copy");
const sleepCountdown = $("#sleep-countdown");
const wakeButton = $("#wake-button");
const wakeHint = $("#wake-hint");
const wakeProgress = $("#wake-progress");
let state;
let clock;
let holdTimer;
let holdStarted = false;
const VISIT_LIMIT_MS = 2 * 60 * 1000;
const WAKE_HOLD_MS = 1400;
const SEASONS = ["spring", "summer", "autumn", "winter"];
const SEASON_COPY = {
  spring: "The woods are waking up. Something new is growing beneath the leaves.",
  summer: "The afternoon is long and warm. Light gathers on the pond.",
  autumn: "The old tree is letting go of its leaves, one at a time.",
  winter: "The clearing is quiet. Even the wind seems to be whispering."
};

function currentSeason() {
  if (state.world.seasonOverride && state.world.seasonOverride !== "auto") return state.world.seasonOverride;
  const month = new Date().getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

function applySeason() {
  const season = currentSeason();
  document.body.classList.remove(...SEASONS.map(s => `season-${s}`));
  document.body.classList.add(`season-${season}`);
  $("#season-select").value = state.world.seasonOverride || "auto";
}

function setMessage(message) {
  worldMessage.textContent = message;
}

function updateCount() {
  $("#discovery-count").textContent = state.discoveries.length;
}

function discover(id) {
  if (!id || state.discoveries.includes(id)) return;
  const item = DISCOVERIES.find(entry => entry.id === id);
  if (!item) return;
  state.discoveries.push(id);
  events.emit("discovery:found", { id, item });
  updateCount();
  saveGame(state);
}

function interact(objectId) {
  if (sleepScreen.hidden === false) return;
  const definition = OBJECTS[objectId];
  if (!definition) return;
  const count = state.interactions[objectId] || 0;
  state.interactions[objectId] = count + 1;
  setMessage(definition.messages[count % definition.messages.length]);
  if (definition.discovery) discover(definition.discovery);

  if (objectId === "pond") {
    const ripple = scene.querySelector(".pond-ripple");
    ripple?.classList.remove("pond-ripple");
    void ripple?.getBoundingClientRect();
    ripple?.classList.add("pond-ripple");
  }
  if (objectId === "crooked-tree" && !state.settings.reducedMotion) {
    $("#obj-tree").animate([{ transform:"rotate(0deg)" },{ transform:"rotate(1deg)" },{ transform:"rotate(-.7deg)" },{ transform:"rotate(0deg)" }], { duration:650, easing:"ease-in-out" });
  }
  if (objectId === "mothling" && !state.settings.reducedMotion) {
    $("#companion").animate([{ transform:"translateY(0) scale(1)" },{ transform:"translateY(-15px) scale(1.04)" },{ transform:"translateY(0) scale(1)" }], { duration:600, easing:"ease-out" });
  }
  if (objectId === "butterfly" && !state.settings.reducedMotion) {
    $("#obj-butterfly")?.animate([{ transform:"translate(0,0)" },{ transform:"translate(45px,-35px)" },{ transform:"translate(90px,-5px)" }], { duration:900, fill:"forwards" });
  }
  saveGame(state);
}

function setupButterfly() {
  if ($("#obj-butterfly")) return;
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.id = "obj-butterfly";
  group.classList.add("world-object");
  group.dataset.objectId = "butterfly";
  group.setAttribute("role", "button");
  group.setAttribute("tabindex", "0");
  group.setAttribute("aria-label", "Follow the butterfly");
  group.innerHTML = `<path d="M0 0 Q-30 -35 -35 -5 Q-30 17 -3 8 Q3 -12 0 0 Q30 -35 35 -5 Q30 17 3 8Z" fill="#e8b2a5" stroke="#866d5b" stroke-width="3"/><path d="M0 -2 L0 13" stroke="#66594b" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-4" r="4" fill="#66594b"/>`;
  group.setAttribute("transform", "translate(720 405)");
  scene.querySelector("#layer-distance").append(group);
}

function handleSceneActivation(event) {
  const target = event.target.closest("[data-object-id]");
  if (target) interact(target.dataset.objectId);
}

function renderJournal() {
  const container = $("#journal-list");
  const found = DISCOVERIES.filter(item => state.discoveries.includes(item.id));
  container.innerHTML = "";
  if (!found.length) {
    container.innerHTML = `<div class="journal-empty">Your pages are empty for now.<br>Go and see what the clearing has to say.</div>`;
    return;
  }
  for (const item of found) {
    const entry = document.createElement("article");
    entry.className = "journal-entry";
    const icon = document.createElement("span");
    icon.textContent = item.icon;
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("strong");
    title.textContent = item.name;
    const description = document.createElement("p");
    description.textContent = item.description;
    entry.append(icon, title, description);
    container.append(entry);
  }
}

function openJournal() { renderJournal(); journalDialog.showModal(); }
function closeDialog(id) { document.getElementById(id)?.close(); }
function formatRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours) return `${hours}h ${String(minutes).padStart(2,"0")}m`;
  return `${minutes}:${String(seconds).padStart(2,"0")}`;
}

function showSleepChoice() {
  sleepScreen.hidden = false;
  napChoices.hidden = false;
  [...napChoices.querySelectorAll("button")].forEach(button => button.disabled = false);
  sleepTitle.textContent = "Time for a little pause.";
  sleepCopy.textContent = "The clearing has had its two minutes. Choose how long it should nap.";
  sleepCountdown.hidden = true;
  wakeButton.hidden = true;
  wakeHint.hidden = true;
  wakeProgress.hidden = true;
  setMessage("The clearing is settling down for a little rest.");
}

function beginNap(minutes) {
  state.world.sleepUntil = Date.now() + minutes * 60 * 1000;
  state.world.sessionStartedAt = null;
  saveGame(state);
  napChoices.hidden = true;
  sleepTitle.textContent = "Shhh. The world is sleeping.";
  sleepCopy.textContent = "Nothing to do here for a little while.";
  sleepCountdown.hidden = false;
  wakeButton.hidden = true;
  wakeHint.hidden = true;
  wakeProgress.hidden = true;
  updateSleepClock();
}

function updateSleepClock() {
  if (sleepScreen.hidden) return;
  const until = state.world.sleepUntil;
  if (!until) return;
  const remaining = until - Date.now();
  if (remaining > 0) {
    sleepCountdown.textContent = `Waking in ${formatRemaining(remaining)}`;
    return;
  }
  sleepCountdown.textContent = "The world is ready when you are.";
  wakeButton.hidden = false;
  wakeButton.disabled = false;
  wakeHint.hidden = false;
  wakeProgress.hidden = false;
  sleepTitle.textContent = "A little light is returning.";
  sleepCopy.textContent = "Hold the button below to wake the clearing.";
}

function startWakeHold(event) {
  if (wakeButton.disabled || wakeButton.hidden || holdStarted) return;
  if (event.type === "pointerdown") event.preventDefault();
  holdStarted = true;
  wakeButton.classList.add("holding");
  const fill = wakeProgress.querySelector("span");
  fill.style.transition = `width ${WAKE_HOLD_MS}ms linear`;
  requestAnimationFrame(() => fill.style.width = "100%");
  holdTimer = setTimeout(wakeWorld, WAKE_HOLD_MS);
}

function cancelWakeHold() {
  if (!holdStarted) return;
  holdStarted = false;
  clearTimeout(holdTimer);
  wakeButton.classList.remove("holding");
  const fill = wakeProgress.querySelector("span");
  fill.style.transition = "width .15s ease";
  fill.style.width = "0";
}

function wakeWorld() {
  holdStarted = false;
  state.world.sleepUntil = null;
  state.world.sessionStartedAt = Date.now();
  saveGame(state);
  sleepScreen.hidden = true;
  setMessage("Welcome back. The clearing kept your place.");
}

function tick() {
  if (!state) return;
  if (state.world.sleepUntil) {
    if (sleepScreen.hidden) sleepScreen.hidden = false;
    updateSleepClock();
    return;
  }
  const started = state.world.sessionStartedAt || Date.now();
  const remaining = VISIT_LIMIT_MS - (Date.now() - started);
  if (remaining <= 0 && sleepScreen.hidden) showSleepChoice();
}

async function init() {
  state = await loadSave();
  state.player ||= { firstVisit:null, lastVisit:null };
  state.world ||= { location:"clearing", seasonOverride:"auto" };
  state.companion ||= { name:"Mochi", currentState:"idle", visits:0 };
  state.discoveries ||= [];
  state.interactions ||= {};
  state.settings ||= { reducedMotion:false };
  delete state.settings.sound;
  const now = new Date().toISOString();
  state.player.firstVisit ||= now;
  state.player.lastVisit = now;
  state.companion.visits = (state.companion.visits || 0) + 1;

  setupButterfly();
  applySeason();
  updateCount();
  $("#motion-toggle").checked = Boolean(state.settings.reducedMotion);

  scene.addEventListener("click", handleSceneActivation);
  scene.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      const target = event.target.closest("[data-object-id]");
      if (target) { event.preventDefault(); interact(target.dataset.objectId); }
    }
  });
  $("#journal-open").addEventListener("click", openJournal);
  $("#settings-open").addEventListener("click", () => settingsDialog.showModal());
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeDialog(button.dataset.close)));
  $("#season-select").addEventListener("change", event => {
    state.world.seasonOverride = event.target.value;
    applySeason(); saveGame(state);
  });
  $("#motion-toggle").addEventListener("change", event => {
    state.settings.reducedMotion = event.target.checked;
    document.body.classList.toggle("reduce-motion", event.target.checked);
    saveGame(state);
  });
  $("#export-save").addEventListener("click", () => exportSave(state));
  $("#reset-save").addEventListener("click", async () => {
    if (!confirm("Start a new little world? This will erase discoveries saved on this device.")) return;
    await clearSave();
    location.reload();
  });

  napChoices.querySelectorAll("[data-nap]").forEach(button => button.addEventListener("click", () => beginNap(Number(button.dataset.nap))));
  wakeButton.addEventListener("pointerdown", startWakeHold);
  ["pointerup", "pointerleave", "pointercancel"].forEach(type => wakeButton.addEventListener(type, cancelWakeHold));
  wakeButton.addEventListener("keydown", event => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) startWakeHold(event);
  });
  wakeButton.addEventListener("keyup", event => {
    if (event.key === " " || event.key === "Enter") cancelWakeHold();
  });
  window.addEventListener("blur", cancelWakeHold);

  document.body.classList.toggle("reduce-motion", state.settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (state.world.sleepUntil && state.world.sleepUntil > Date.now()) {
    sleepScreen.hidden = false;
    napChoices.hidden = true;
    sleepTitle.textContent = "Shhh. The world is sleeping.";
    sleepCopy.textContent = "Nothing to do here for a little while.";
    sleepCountdown.hidden = false;
    updateSleepClock();
  } else if (state.world.sleepUntil && state.world.sleepUntil <= Date.now()) {
    sleepScreen.hidden = false;
    napChoices.hidden = true;
    sleepCountdown.hidden = false;
    updateSleepClock();
  } else {
    state.world.sleepUntil = null;
    state.world.sessionStartedAt ||= Date.now();
    tick();
  }
  await saveGame(state);
  clock = setInterval(tick, 500);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker registration failed:", error));
  }
}

init().catch(error => {
  console.error("Elsewhere could not start:", error);
  setMessage("Oh dear. The clearing is taking a little longer to wake up.");
});
