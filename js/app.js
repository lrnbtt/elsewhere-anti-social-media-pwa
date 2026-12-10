import { events } from "./core/events.js";
import { loadSave, saveGame, clearSave, exportSave } from "./storage.js";
import { DISCOVERIES, OBJECTS } from "./data/discoveries.js";

const $ = (selector) => document.querySelector(selector);
const scene = $("#clearing-scene");
const toast = $("#toast");
const journalDialog = $("#journal-dialog");
const settingsDialog = $("#settings-dialog");
const panel = $("#panel-content");
let state;
let toastTimer;

const SEASONS = ["spring", "summer", "autumn", "winter"];
const SEASON_COPY = {
  spring: "The woods are waking up. Something new is growing beneath the leaves.",
  summer: "The afternoon is long and warm. The pond is full of little sounds.",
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
  $("#scene-caption").textContent = SEASON_COPY[season];
  $("#weather-note").textContent = season === "winter" ? "a little frost in the air" : season === "summer" ? "a warm, slow afternoon" : season === "spring" ? "something is waking up" : "a little after the rain";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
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
  showToast(`Found: ${item.name}`);
  updateCount();
  saveGame(state);
}

function interact(objectId) {
  const definition = OBJECTS[objectId];
  if (!definition) return;
  const count = (state.interactions[objectId] || 0);
  state.interactions[objectId] = count + 1;
  const message = definition.messages[count % definition.messages.length];
  showToast(message);
  if (definition.discovery) discover(definition.discovery);

  if (objectId === "pond") {
    const ripple = scene.querySelector(".pond-ripple");
    ripple?.classList.remove("pond-ripple");
    void ripple?.getBoundingClientRect();
    ripple?.classList.add("pond-ripple");
  }
  if (objectId === "crooked-tree") {
    const tree = $("#obj-tree");
    tree.animate([{ transform:"rotate(0deg)" },{ transform:"rotate(1deg)" },{ transform:"rotate(-.7deg)" },{ transform:"rotate(0deg)" }], { duration:650, easing:"ease-in-out" });
  }
  if (objectId === "mothling") {
    const companion = $("#companion");
    companion.animate([{ transform:"translateY(0) scale(1)" },{ transform:"translateY(-15px) scale(1.04)" },{ transform:"translateY(0) scale(1)" }], { duration:600, easing:"ease-out" });
  }
  if (objectId === "butterfly") {
    const butterfly = $("#obj-butterfly");
    butterfly?.animate([{ transform:"translate(0,0)" },{ transform:"translate(45px,-35px)" },{ transform:"translate(90px,-5px)" }], { duration:900, fill:"forwards" });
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
  if (!target) return;
  interact(target.dataset.objectId);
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

function setPanel(name) {
  document.querySelectorAll(".dock-button").forEach(button => button.classList.toggle("active", button.dataset.panel === name));
  const content = {
    explore: `<h2>Take your time.</h2><p>There is no particular reason to be here. That's rather the point.</p>`,
    journal: `<h2>Your field notes</h2><p>${state.discoveries.length} little ${state.discoveries.length === 1 ? "thing has" : "things have"} found its way into your journal.</p><p class="action-line"><button class="soft-button" id="panel-journal">Open the journal</button></p>`,
    "little-games": `<h2>A tiny moment of noticing</h2><p>Find the butterfly in the clearing. It never stays in quite the same place.</p><p class="action-line"><button class="soft-button" id="find-butterfly">Look for it</button></p>`,
    daydream: `<h2>A small woodland fortune</h2><p id="fortune-text">The woods are thinking of something nice.</p><p class="action-line"><button class="soft-button" id="new-fortune">Another little fortune</button></p>`
  };
  panel.innerHTML = content[name] || content.explore;
  $("#panel-journal")?.addEventListener("click", openJournal);
  $("#find-butterfly")?.addEventListener("click", () => {
    showToast("Look near the middle of the clearing…");
    $("#obj-butterfly")?.scrollIntoView({ behavior:"smooth", block:"center" });
  });
  $("#new-fortune")?.addEventListener("click", () => {
    const fortunes = [
      "A small thing you have misplaced is not lost. It is simply somewhere else.",
      "Today is a perfectly good day to be a little bit strange.",
      "A moth has excellent reasons for choosing the moon.",
      "You will find something lovely in an entirely ordinary place.",
      "The next time it rains, listen for the trees applauding."
    ];
    $("#fortune-text").textContent = fortunes[Math.floor(Math.random() * fortunes.length)];
  });
}

function openJournal() { renderJournal(); journalDialog.showModal(); }
function closeDialog(id) { document.getElementById(id)?.close(); }

async function init() {
  state = await loadSave();
  state.player ||= { firstVisit:null, lastVisit:null };
  state.world ||= { location:"clearing", seasonOverride:"auto" };
  state.companion ||= { name:"Mochi", currentState:"idle", visits:0 };
  state.discoveries ||= [];
  state.interactions ||= {};
  state.settings ||= { reducedMotion:false, sound:false };
  const now = new Date().toISOString();
  state.player.firstVisit ||= now;
  state.player.lastVisit = now;
  state.companion.visits = (state.companion.visits || 0) + 1;

  setupButterfly();
  applySeason();
  updateCount();
  $("#motion-toggle").checked = Boolean(state.settings.reducedMotion);
  $("#sound-toggle").checked = Boolean(state.settings.sound);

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
  document.querySelectorAll(".dock-button").forEach(button => button.addEventListener("click", () => setPanel(button.dataset.panel)));
  $("#season-select").addEventListener("change", event => {
    state.world.seasonOverride = event.target.value;
    applySeason(); saveGame(state);
  });
  $("#motion-toggle").addEventListener("change", event => {
    state.settings.reducedMotion = event.target.checked;
    document.body.classList.toggle("reduce-motion", event.target.checked);
    saveGame(state);
  });
  $("#sound-toggle").addEventListener("change", event => {
    state.settings.sound = event.target.checked;
    saveGame(state);
  });
  $("#export-save").addEventListener("click", () => exportSave(state));
  $("#reset-save").addEventListener("click", async () => {
    if (!confirm("Start a new little world? This will erase discoveries saved on this device.")) return;
    await clearSave();
    location.reload();
  });

  document.body.classList.toggle("reduce-motion", state.settings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  await saveGame(state);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(error => console.warn("Service worker registration failed:", error));
  }
}

init().catch(error => {
  console.error("Elsewhere could not start:", error);
  showToast("Oh dear. The clearing is taking a little longer to wake up.");
});
