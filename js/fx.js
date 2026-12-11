// Visual-only effects: particles, ripples and object reactions. No audio anywhere.
const NS = "http://www.w3.org/2000/svg";
let layer = null;
let season = "spring";

const reduced = () => document.body.classList.contains("reduce-motion");
const rand = (a, b) => a + Math.random() * (b - a);

const SHAPES = {
  star:  { d: "M0-7 2-2 7-2 3 1 5 6 0 3-5 6-3 1-7-2-2-2Z", f: "#f6d98a", s: "#b18b4f" },
  heart: { d: "M0 5C-9-1-5-8 0-3 5-8 9-1 0 5Z", f: "#e6a0a8", s: "#9b6a70" },
  leaf:  { d: "M0 7C-6 1-5-6 0-8 5-6 6 1 0 7Z", f: "#c98f5a", s: "#7d5a3e" },
  petal: { d: "M0-5C4-3 4 3 0 5-4 3-4-3 0-5Z", f: "#e8b8b0", s: "#9b7167" },
  dot:   { d: "M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0", f: "#fff1a9", s: "none" },
  spore: { d: "M-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0", f: "#f3e6c9", s: "#b89c7d" },
  snow:  { d: "M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0", f: "#fbfbf6", s: "#b9c9d6" }
};

const ANIMS = {
  wobble: [{ transform: "rotate(0)" }, { transform: "rotate(-6deg)" }, { transform: "rotate(5deg)" }, { transform: "rotate(-3deg)" }, { transform: "rotate(0)" }],
  hop:    [{ transform: "translateY(0)" }, { transform: "translateY(-20px)" }, { transform: "translateY(0)" }],
  spin:   [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }],
  squish: [{ transform: "scale(1)" }, { transform: "scale(1.12,.84)" }, { transform: "scale(.95,1.1)" }, { transform: "scale(1)" }],
  sway:   [{ transform: "rotate(0)" }, { transform: "rotate(1.6deg)" }, { transform: "rotate(-1.1deg)" }, { transform: "rotate(0)" }],
  glow:   [{ filter: "drop-shadow(0 0 0 rgba(255,241,169,0))" }, { filter: "drop-shadow(0 0 14px #fff1a9)" }, { filter: "drop-shadow(0 0 0 rgba(255,241,169,0))" }],
  hide:   [{ opacity: 1 }, { opacity: 0 }, { opacity: 0 }, { opacity: 1 }],
  flit:   [{ transform: "translate(0,0)" }, { transform: "translate(-50px,-30px) rotate(-10deg)" }, { transform: "translate(-90px,-5px)" }, { transform: "translate(-40px,22px)" }, { transform: "translate(0,0)" }]
};

export function initFx(el) { layer = el; }
export function setSeason(value) { season = value; }

export function play(el, name, ms = 650) {
  if (reduced() || !ANIMS[name] || !el.animate) return;
  el.animate(ANIMS[name], { duration: name === "flit" ? 2000 : ms, easing: "ease-in-out" });
}

function make(kind, x, y) {
  const shape = SHAPES[kind];
  const g = document.createElementNS(NS, "g");
  const p = document.createElementNS(NS, "path");
  g.setAttribute("transform", `translate(${x} ${y})`);
  p.setAttribute("d", shape.d);
  p.setAttribute("fill", kind === "leaf" && season !== "autumn" ? "#8fae78" : shape.f);
  p.setAttribute("stroke", shape.s);
  p.setAttribute("stroke-width", "1.5");
  g.append(p);
  layer.append(g);
  return { g, p };
}

export function burst(kind, pt, count = 3, opts = {}) {
  if (!layer || reduced() || !SHAPES[kind]) return;
  for (let i = 0; i < count; i++) {
    const { g, p } = make(kind, pt.x + rand(-10, 10), pt.y + rand(-6, 6));
    const dx = rand(-1, 1) * (opts.spread ?? 44);
    const dy = opts.fall ? rand(50, 110) : rand(-70, -25);
    p.animate([
      { transform: "translate(0,0) rotate(0deg) scale(.5)", opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translate(${dx}px,${dy}px) rotate(${rand(-120, 120)}deg) scale(1)`, opacity: 0 }
    ], { duration: (opts.ms ?? 1200) + rand(0, 400), delay: i * 70, easing: "ease-out", fill: "both" }).onfinish = () => g.remove();
  }
}

export function ring(pt) {
  if (!layer || reduced()) return;
  const e = document.createElementNS(NS, "ellipse");
  e.setAttribute("cx", pt.x); e.setAttribute("cy", pt.y);
  e.setAttribute("rx", 10); e.setAttribute("ry", 3.5);
  e.setAttribute("fill", "none"); e.setAttribute("stroke", "#e8ead3"); e.setAttribute("stroke-width", "2.5");
  layer.append(e);
  e.style.transformBox = "fill-box"; e.style.transformOrigin = "center";
  e.animate([{ transform: "scale(.4)", opacity: 0.9 }, { transform: "scale(3.4)", opacity: 0 }], { duration: 1300, easing: "ease-out" }).onfinish = () => e.remove();
}

// Occasional seasonal drifters: falling leaves, petals, snow, rising fireflies.
export function ambient(isAsleep) {
  setInterval(() => {
    if (!layer || reduced() || document.hidden || isAsleep()) return;
    if (season === "summer") burst("dot", { x: rand(110, 490), y: rand(520, 760) }, 1, { spread: 30, ms: 3200 });
    else burst({ spring: "petal", autumn: "leaf", winter: "snow" }[season], { x: rand(100, 340), y: rand(300, 400) }, 1, { fall: true, spread: 34, ms: 5200 });
  }, 4200);
}
