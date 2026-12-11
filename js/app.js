import { events } from "./core/events.js";
import { loadSave, saveGame, exportSave, importSave } from "./storage.js";
import { DISCOVERIES, OBJECTS, DAYDREAMS, SEASON_DAYDREAMS } from "./data/discoveries.js";
import { initFx, setSeason, burst, ring, play, ambient } from "./fx.js";
import { createVisit } from "./visit.js";

const $ = (s) => document.querySelector(s);
const scene = $("#clearing-scene");
const message = $("#world-message");
const journalDialog = $("#journal-dialog");
const settingsDialog = $("#settings-dialog");
const SEASONS = ["spring", "summer", "autumn", "winter"];
const SEASON_COPY = {
  spring: "The woods are waking up. Something new is growing beneath the leaves.",
  summer: "The afternoon is long and warm. Light gathers on the pond.",
  autumn: "The old tree is letting go of its leaves, one at a time.",
  winter: "The clearing is quiet. Even the wind seems to be whispering."
};
let state, visit, messageTimer;
const lastShown = new Map();
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

/* ---------- Seasons and layout ---------- */
function currentSeason() {
  const chosen = state.world.seasonOverride;
  if (chosen && chosen !== "auto") return chosen;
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
  setSeason(season);
  return season;
}

// Tall screens crop a little from the sides (slice); wide screens show the whole scene (meet).
function fitScene() {
  const box = scene.parentElement.getBoundingClientRect();
  scene.setAttribute("preserveAspectRatio", box.width / box.height < 0.625 ? "xMidYMid slice" : "xMidYMid meet");
}

function applyMotion() {
  const reduce = state.settings.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.body.classList.toggle("reduce-motion", reduce);
}

/* ---------- Message area (always the same place under the world) ---------- */
function say(text, sfx = false) {
  clearTimeout(messageTimer);
  message.classList.remove("show", "sfx");
  void message.offsetWidth;
  message.textContent = text;
  message.classList.add("show");
  if (sfx) message.classList.add("sfx");
  messageTimer = setTimeout(() => message.classList.remove("show"), sfx ? 2600 : 5400);
}

function pickMessage(id, def, count) {
  if (count === 0) return { text: def.lines[0], sfx: false };
  const sfx = Math.random() < 0.5;
  const pool = sfx ? def.sfx : def.lines.slice(1);
  let text, tries = 0;
  do { text = pickOne(pool); } while (text === lastShown.get(id) && pool.length > 1 && ++tries < 5);
  lastShown.set(id, text);
  return { text, sfx };
}

/* ---------- Interactions ---------- */
function toSvg(x, y) {
  const p = scene.createSVGPoint();
  p.x = x; p.y = y;
  return p.matrixTransform(scene.getScreenCTM().inverse());
}

function discover(id) {
  if (!id || state.discoveries.includes(id)) return false;
  const item = DISCOVERIES.find(entry => entry.id === id);
  if (!item) return false;
  state.discoveries.push(id);
  events.emit("discovery:found", { id, item });
  return true;
}

function interact(id, el, pt) {
  if (visit.isAsleep()) return;
  const def = OBJECTS[id];
  if (!def) return;
  const count = state.interactions[id] || 0;
  state.interactions[id] = count + 1;
  const m = pickMessage(id, def, count);
  say(m.text, m.sfx);
  const found = [def.discovery, def.seasonal?.[currentSeason()]].map(id => discover(id)).includes(true);
  if (found) burst("star", pt, 3, { spread: 36 });

  const anim = Array.isArray(def.anim) ? pickOne(def.anim) : def.anim;
  if (anim) play(el, anim, anim === "hide" ? 1100 : 650);
  if (def.fx) burst(def.fx.kind, pt, def.fx.n, def.fx.opts);
  if (id === "pond") {
    ring(pt);
    const ripple = scene.querySelector(".pond-ripple");
    ripple?.classList.remove("pond-ripple");
    void ripple?.getBoundingClientRect();
    ripple?.classList.add("pond-ripple");
  }
  saveGame(state);
}

function onSceneClick(event) {
  const el = event.target.closest("[data-object-id]");
  if (el) interact(el.dataset.objectId, el, toSvg(event.clientX, event.clientY));
}

function onSceneKey(event) {
  if (event.key !== "Enter" && event.key !== " ") return;
  const el = event.target.closest("[data-object-id]");
  if (!el) return;
  event.preventDefault();
  const r = el.getBoundingClientRect();
  interact(el.dataset.objectId, el, toSvg(r.left + r.width / 2, r.top + r.height * 0.4));
}

/* ---------- Journal and settings ---------- */
function renderJournal() {
  const container = $("#journal-list");
  const found = DISCOVERIES.filter(item => state.discoveries.includes(item.id));
  container.innerHTML = "";
  $("#journal-progress").textContent = `${found.length} of ${DISCOVERIES.length} found`;
  if (!found.length) {
    container.innerHTML = `<div class="journal-empty">Your pages are empty for now.<br>Go and see what the clearing has to say.</div>`;
    return;
  }
  for (const item of found) {
    const entry = document.createElement("article");
    entry.className = "journal-entry";
    entry.dataset.category = item.category;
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
  for (let i = found.length; i < DISCOVERIES.length; i++) {
    const hidden = document.createElement("article");
    hidden.className = "journal-entry locked";
    hidden.textContent = "Still out there…";
    container.append(hidden);
  }
}

/* ---------- Start ---------- */
async function init() {
  state = await loadSave();
  state.player ||= { firstVisit: null, lastVisit: null };
  state.world ||= { location: "clearing", seasonOverride: "auto" };
  state.companion ||= { name: "Mothling", currentState: "idle", visits: 0 };
  state.discoveries ||= [];
  state.interactions ||= {};
  state.settings ||= { reducedMotion: false };
  delete state.settings.sound;
  const now = new Date().toISOString();
  state.player.firstVisit ||= now;
  state.player.lastVisit = now;
  state.companion.visits = (state.companion.visits || 0) + 1;

  const season = applySeason();
  applyMotion();
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", applyMotion);
  $("#discovery-count").textContent = state.discoveries.length;
  events.on("discovery:found", () => { $("#discovery-count").textContent = state.discoveries.length; });
  $("#motion-toggle").checked = Boolean(state.settings.reducedMotion);
  initFx($("#fx"));
  fitScene();
  new ResizeObserver(fitScene).observe(scene.parentElement);

  scene.addEventListener("click", onSceneClick);
  scene.addEventListener("keydown", onSceneKey);
  $("#journal-open").addEventListener("click", () => { renderJournal(); journalDialog.showModal(); });
  $("#settings-open").addEventListener("click", () => settingsDialog.showModal());
  document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => document.getElementById(b.dataset.close)?.close()));
  $("#season-select").addEventListener("change", e => { state.world.seasonOverride = e.target.value; applySeason(); saveGame(state); });
  $("#motion-toggle").addEventListener("change", e => { state.settings.reducedMotion = e.target.checked; applyMotion(); saveGame(state); });
  $("#export-save").addEventListener("click", () => exportSave(state));
  $("#import-save").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const next = await importSave(file);
      // Keep this device's visit and nap timestamps, so a backup cannot be used to skip a nap.
      const { sleepUntil, sessionStartedAt, napMinutes } = state.world;
      next.world = { ...next.world, sleepUntil, sessionStartedAt, napMinutes };
      await saveGame(next);
      location.reload();
    } catch { alert("That file doesn't look like an Elsewhere backup."); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveGame(state); });
  $("#reset-save").addEventListener("click", async () => {
    if (!confirm("Clear your journal and start the little world fresh? Rest times are not affected.")) return;
    // Only the journal resets. The visit and nap timestamps stay, so this cannot be used to skip a nap.
    state.discoveries = [];
    state.interactions = {};
    state.companion.visits = 1;
    await saveGame(state);
    location.reload();
  });

  visit = createVisit(state, { say, onWake: () => { say("*stretch* Welcome back. The clearing kept your place.", false); document.body.classList.add("waking"); setTimeout(() => document.body.classList.remove("waking"), 1600); } });
  visit.start();
  ambient(() => visit.isAsleep());
  setInterval(() => { if (!visit.isAsleep() && !document.hidden && !message.classList.contains("show")) say(pickOne([...DAYDREAMS, ...SEASON_DAYDREAMS[currentSeason()]]), false); }, 30000);
  if (!visit.isAsleep()) say(SEASON_COPY[season], false);
  await saveGame(state);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker registration failed:", error));
  }
}

init().catch(error => {
  console.error("Elsewhere could not start:", error);
  message.textContent = "Oh dear. The clearing is taking a little longer to wake up.";
  message.classList.add("show");
});
